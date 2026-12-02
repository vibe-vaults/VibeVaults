'use client'

import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from '@/components/ui/card'
import { Check, Copy, Code, Zap, CircleCheck, CircleDashed, TriangleAlert } from 'lucide-react'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import { ActivateWidgetButton } from '@/components/activate-widget-button'
import { Badge } from '@/components/ui/badge'
import { AD_BLOCKER_HINT, type WidgetEmbedState } from '@/lib/widget-embed-state'
import { useWidgetEmbedDetected } from '@/hooks/use-widget-embed-detected'

const EMBED_PILL: Record<WidgetEmbedState, { label: string; Icon: typeof Check; className: string }> = {
    not_detected: { label: 'Not detected', Icon: CircleDashed, className: 'bg-slate-100 text-slate-600 border-slate-200' },
    embedded: { label: 'Embedded', Icon: CircleCheck, className: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
    stale: { label: 'Not seen in 7 days', Icon: TriangleAlert, className: 'bg-amber-50 text-amber-800 border-amber-200' },
}

type EmbedWidgetCardProps = {
    project: {
        id: string
        api_key: string
        name: string
        website_url?: string | null
    }
    /** Computed on the server from `widget_last_seen_at` (see widget-embed-state.ts). */
    embedState: WidgetEmbedState
}

export function EmbedWidgetCard({ project, embedState: serverEmbedState }: EmbedWidgetCardProps) {
    // While the server says "not detected", poll so the pill and the Activate
    // button flip the moment the snippet goes live, without a page refresh.
    const detected = useWidgetEmbedDetected(project.id, serverEmbedState !== 'not_detected')
    const embedState: WidgetEmbedState = serverEmbedState === 'not_detected' && detected ? 'embedded' : serverEmbedState
    const pill = EMBED_PILL[embedState]
    const [copied, setCopied] = useState(false)
    const baseUrl = process.env.NEXT_PUBLIC_APP_URL!
    const scriptTag = `<script src="${baseUrl}/widget.js" data-key="${project.api_key}" async></script>`

    const copyToClipboard = () => {
        navigator.clipboard.writeText(scriptTag)
        setCopied(true)
        setTimeout(() => setCopied(false), 2000)
    }

    return (
        <Card className="border-blue-100 bg-blue-50/30">
            <CardHeader>
                <div className="flex items-center justify-between">
                    <div className="space-y-1">
                        <CardTitle className="text-blue-900 flex flex-wrap items-center gap-2">
                            <Code className="w-5 h-5" />
                            Embed widget
                            <Badge
                                variant="outline"
                                data-testid="widget-embed-status"
                                data-state={embedState}
                                className={pill.className}
                            >
                                <pill.Icon />
                                {pill.label}
                            </Badge>
                        </CardTitle>
                        <CardDescription className="text-blue-700/80">
                            Embed the widget on your site just before the closing &lt;/body&gt; tag to start collecting feedback.
                        </CardDescription>
                    </div>
                </div>
            </CardHeader>
            <CardContent>
                <div className="flex gap-2">
                    <Input
                        value={scriptTag}
                        readOnly
                        className="bg-white font-mono text-sm border-blue-100"
                    />
                    <Tooltip>
                        <TooltipTrigger asChild>
                            <Button
                                variant="outline"
                                size="icon"
                                onClick={copyToClipboard}
                                className="shrink-0 bg-white hover:bg-blue-50 cursor-pointer border-blue-100"
                            >
                                {copied ? (
                                    <Check className="w-4 h-4 text-green-600" />
                                ) : (
                                    <Copy className="w-4 h-4 text-gray-600" />
                                )}
                            </Button>
                        </TooltipTrigger>
                        <TooltipContent>
                            <p>{copied ? 'Copied!' : 'Copy widget script'}</p>
                        </TooltipContent>
                    </Tooltip>
                </div>
                <p className="text-sm text-blue-700/80 mt-3">
                    This snippet is uniquely generated for <strong>{project.name}</strong>.
                </p>

                <div className="mt-5 pt-4 border-t border-blue-100/70">
                    <CardTitle className="text-blue-900 mb-1 flex items-center gap-2">
                        <Zap className="w-5 h-5" />
                        Activate widget
                    </CardTitle>
                    {embedState === 'not_detected' ? (
                        // Hidden, not disabled: before the snippet is live the
                        // activation link lands on a page with nothing to plant
                        // the token, so the click would silently do nothing.
                        <>
                        <p data-testid="activate-widget-waiting" className="text-sm text-blue-700/80">
                            Activate becomes available once the widget loads on your site. Open your site after pasting the snippet.
                        </p>
                        <p data-testid="activate-widget-adblock-hint" className="text-xs text-blue-700/70 mt-2">{AD_BLOCKER_HINT}</p>
                        </>
                    ) : (
                        <>
                            <p className="text-sm text-blue-700/80 mb-3">
                                Use this whenever the widget doesn&apos;t appear on <strong>{project.website_url || 'your site'}</strong> — typically the first time you visit on each new device or browser, or after you&apos;ve cleared your browser data. Each click activates the widget for your account on the current device.
                            </p>
                            <ActivateWidgetButton projectId={project.id} disabled={!project.website_url} />
                            {!project.website_url && (
                                <p className="text-xs text-amber-700 mt-2">
                                    Add a website URL above to enable this.
                                </p>
                            )}
                            <p className="text-sm text-blue-700/80 mt-3">
                                If the widget was removed or the site was rebuilt, add the snippet back, otherwise activation won&apos;t work.
                            </p>
                        </>
                    )}
                </div>
            </CardContent>
        </Card>
    )
}
