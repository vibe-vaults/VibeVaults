/**
 * Main Responsibility: /best-website-feedback-tools, the SEO listicle for
 * "website feedback tool" and "website review tool" (both ~500 searches a
 * month, Keyword Planner Dec 2026; "feedback" has the lower competition, so it
 * leads the title and URL). Ranks VibeVaults and every competitor that has a
 * /compare page, with a quick table, one section per tool, and an FAQ.
 *
 * Sensitive Dependencies:
 * - Every competitor fact (price, client setup, console logs, integrations,
 *   MCP, trial) is read from the rows in lib/compare-data.ts, never retyped
 *   here, so it cannot drift from the comparison pages. Adding a comparison
 *   there adds a tool here.
 * - VibeVaults' own facts come from the same rows' `vibevaults` side. Its
 *   strengths and weak spots below are hand-written product claims: keep them
 *   true (CLAUDE.md, widget flow) and keep the weak spots in, the page's
 *   credibility rests on the disclosure.
 * - Competitor names only, no logos (trademark guidelines).
 * - Public route: excluded from the auth gate in src/lib/supabase/proxy.ts.
 *   Listed in sitemap.ts, the footer and llms.txt.
 */

import type { Metadata } from "next";
import Link from "next/link";
import { SiteHeader } from "@/components/landing/site-header";
import { SiteFooter } from "@/components/landing/site-footer";
import { HeroCtas } from "@/components/landing/hero-ctas";
import { DetailsFaq, type FaqItem } from "@/components/landing/details-faq";
import { ClosingCta } from "@/components/landing/closing-cta";
import { Cell } from "@/components/compare/comparison-page";
import {
    allComparisons,
    BEST_TOOLS_PATH,
    compareValue,
    CONSOLE_NOT_LISTED,
    type CompareValue,
    type ComparisonData,
} from "@/lib/compare-data";

const TITLE = "The Best Website Feedback Tools for Agencies (2026) | VibeVaults";
const DESCRIPTION =
    "9 website feedback and review tools compared for agencies: price, whether clients need an account, console logs, integrations and AI agents. Checked November 2026.";

export const metadata: Metadata = {
    title: TITLE,
    description: DESCRIPTION,
    alternates: { canonical: BEST_TOOLS_PATH },
    openGraph: { title: TITLE, description: DESCRIPTION, url: BEST_TOOLS_PATH, type: "article" },
};

const L = {
    price: "Starting price",
    setup: "Client setup",
    console: "Console logs captured",
    integrations: "Native integrations (Jira, Trello, GitHub…)",
    mcp: "AI agent access (MCP)",
    trial: "Free trial",
} as const;

/** VibeVaults' own values are identical on every comparison; read them from the first. */
const ours = allComparisons[0];
const vv = (label: string): CompareValue => compareValue(ours, label, "vibevaults");
const them = (c: ComparisonData, label: string): CompareValue => compareValue(c, label, "competitor");

type Tool = {
    name: string;
    bestFor: string;
    value: (label: string) => CompareValue;
    href: string;
    linkLabel: string;
};

const tools: Tool[] = [
    {
        name: "VibeVaults",
        bestFor: "Small agencies and studios whose clients review live sites before launch",
        value: vv,
        href: "/demo",
        linkLabel: "Try the live demo",
    },
    ...allComparisons.map((c) => ({
        name: c.competitorName,
        bestFor: c.bestFor,
        value: (label: string) => them(c, label),
        href: `/compare/${c.slug}`,
        linkLabel: `VibeVaults vs ${c.competitorName}: full comparison`,
    })),
];

const vibeStrengths = [
    "Clients pin feedback right on the live site with no account and no browser extension.",
    "Every report arrives with a screenshot, the page, browser and device, console logs and failed network requests, captured automatically.",
    "Unlimited clients on every plan, and threads you answer in real time inside the same widget.",
    "AI agents such as Claude Code and Cursor can read the reports through MCP, on every plan.",
];

const vibeWeakSpots = [
    "No Jira, Trello or Linear integration yet: feedback lives in the VibeVaults dashboard.",
    "No public mode that shows the widget to every visitor: reviewers join through an invite or the shareable review link, which anyone you send it to can use.",
    "No video feedback.",
    "A young product from a small team, with fewer years behind it than most tools on this list.",
];

/** Tools whose starting-price cell mentions a free plan, derived so the FAQ never drifts. */
const freePlanTools = allComparisons
    .filter((c) => String(them(c, L.price)).toLowerCase().includes("free plan"))
    .map((c) => c.competitorName);
const consoleAll = ["VibeVaults", ...allComparisons.filter((c) => them(c, L.console) === true).map((c) => c.competitorName)];
const consoleHigherPlans = allComparisons
    .filter((c) => {
        const value = them(c, L.console);
        return typeof value === "string" && value !== "" && value !== CONSOLE_NOT_LISTED;
    })
    .map((c) => `${c.competitorName} (${String(them(c, L.console)).replace(/\s*\(([^)]*)\)/, ", $1")})`);
/** Plans that don't list it (CONSOLE_NOT_LISTED) and plain crosses: in both cases our own trial found none. */
const consoleNone = allComparisons
    .filter((c) => them(c, L.console) === false || them(c, L.console) === CONSOLE_NOT_LISTED)
    .map((c) => c.competitorName);
const listJoin = (names: string[]) =>
    names.length < 2 ? names.join("") : `${names.slice(0, -1).join(", ")} and ${names[names.length - 1]}`;

const faqs: FaqItem[] = [
    {
        question: "What is a website feedback tool?",
        answer: "A website feedback tool lets clients, testers or colleagues point at the exact spot on a website and comment on it, usually with a screenshot and browser details attached. Agencies use one during review rounds so feedback arrives in one place instead of scattered across email, chat and calls.",
    },
    {
        question: "Is a website review tool the same as a website feedback tool?",
        answer: "For agencies, mostly yes: both names describe tools for collecting comments on a site during review. Some \"website review\" tools are something else, such as SEO audit tools that grade a site, or widgets that collect customer star ratings. Every tool on this page is the first kind.",
    },
    {
        question: "Which website feedback tool is best for agencies?",
        answer: "It depends on where your feedback should end up. If clients review live sites and you answer them directly, a lightweight widget such as VibeVaults fits. If every report has to become a ticket in Jira or Linear, BugHerd, Marker.io or Feedbucket fit better. The table at the top of this page compares them side by side.",
    },
    {
        question: "Do clients need an account to leave feedback?",
        answer: "Not with most modern tools. VibeVaults, BugHerd, Marker.io, Userback, Usersnap, Pastel, Ruttl and Feedbucket all let clients comment without an account, though some use a browser extension on sites where their script isn't installed. The Client setup column in the table shows what each tool needs.",
    },
    {
        question: "Is there a free website feedback tool?",
        answer: `${listJoin(freePlanTools)} offer a free plan. VibeVaults has no free plan, but every paid plan starts with a 14-day free trial and no credit card.`,
    },
    {
        question: "Which tools capture console logs with each report?",
        answer: `In our checks, ${listJoin(consoleAll)} capture console logs on every plan. ${listJoin(consoleHigherPlans)} include them on higher plans only. ${listJoin(consoleNone)} don't list console logs in their plans, and we found none when we tried them.`,
    },
];

const itemListJsonLd = {
    "@context": "https://schema.org",
    "@type": "ItemList",
    name: "The best website feedback tools for agencies",
    itemListElement: tools.map((t, i) => ({ "@type": "ListItem", position: i + 1, name: t.name })),
};

function Facts({ tool }: { tool: Tool }) {
    const rows: [string, string][] = [
        ["Starting price", L.price],
        ["Client setup", L.setup],
        ["Console logs", L.console],
        ["Integrations", L.integrations],
        ["AI agents (MCP)", L.mcp],
        ["Free trial", L.trial],
    ];
    return (
        <dl className="grid sm:grid-cols-2 gap-x-8 gap-y-3 rounded-xl border border-gray-200 bg-gray-50 p-5">
            {rows.map(([label, key]) => (
                <div key={label} className="flex items-baseline justify-between gap-4 sm:block">
                    <dt className="text-xs font-semibold uppercase tracking-wider text-gray-500">{label}</dt>
                    <dd className="mt-0.5 [&>svg]:mx-0">
                        <Cell value={tool.value(key)} />
                    </dd>
                </div>
            ))}
        </dl>
    );
}

export default function BestWebsiteFeedbackToolsPage() {
    return (
        <div className="min-h-screen flex flex-col">
            <SiteHeader />
            <main className="flex-1 hero-glow-top">
                <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(itemListJsonLd) }} />

                <section className="max-w-4xl mx-auto px-4 md:px-8 pt-20 pb-12">
                    <span className="inline-block text-sm font-bold uppercase tracking-wider text-primary mb-4">
                        Website feedback and review tools, compared
                    </span>
                    <h1 className="text-4xl md:text-6xl font-semibold tracking-tight leading-tight mb-6 text-gray-900 text-balance">
                        The best website feedback tools for agencies in 2026
                    </h1>
                    <p className="text-lg text-gray-500 leading-relaxed mb-4">
                        A website feedback tool, also called a website review tool, lets your client point at the exact
                        spot on a site and comment on it, so a review round stops being a pile of emails and screenshots.
                        Here are {tools.length} of them, with what each one is best for.
                    </p>
                    <p className="text-sm text-gray-500 leading-relaxed rounded-xl border border-primary/20 bg-primary/5 p-4">
                        <strong className="text-gray-900">Disclosure:</strong> we build VibeVaults, so it&apos;s listed
                        first, with its weak spots. Every other fact comes from each tool&apos;s own pricing page and our
                        own trials, checked in November 2026, with monthly prices.
                    </p>
                </section>

                {/* Quick verdict table */}
                <section id="compare" className="max-w-6xl mx-auto px-4 md:px-8 pb-16 scroll-mt-24">
                    <h2 className="text-2xl md:text-3xl font-semibold tracking-tight mb-6 text-gray-900">
                        The quick comparison
                    </h2>
                    <div className="overflow-x-auto rounded-2xl border border-gray-200 bg-white">
                        <table className="w-full min-w-[860px] text-left">
                            <thead className="bg-gray-50 text-xs uppercase tracking-wider text-gray-500">
                                <tr>
                                    <th className="p-4 font-semibold">Tool</th>
                                    <th className="p-4 font-semibold">Best for</th>
                                    <th className="p-4 font-semibold">Starting price</th>
                                    <th className="p-4 font-semibold">Client setup</th>
                                    <th className="p-4 font-semibold text-center">Console logs</th>
                                    <th className="p-4 font-semibold text-center">AI agents (MCP)</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-gray-100">
                                {tools.map((t, i) => (
                                    <tr key={t.name} className={i === 0 ? "bg-primary/5" : undefined}>
                                        <td className="p-4 font-semibold text-gray-900 whitespace-nowrap">
                                            <a href={`#tool-${i + 1}`} className="hover:text-primary">
                                                {i + 1}. {t.name}
                                            </a>
                                        </td>
                                        <td className="p-4 text-sm text-gray-600">{t.bestFor}</td>
                                        <td className="p-4">
                                            <Cell value={t.value(L.price)} />
                                        </td>
                                        <td className="p-4">
                                            <Cell value={t.value(L.setup)} />
                                        </td>
                                        <td className="p-4 text-center">
                                            <Cell value={t.value(L.console)} />
                                        </td>
                                        <td className="p-4 text-center">
                                            <Cell value={t.value(L.mcp)} />
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </section>

                {/* What to look for */}
                <section className="bg-gray-50 border-y border-gray-200 py-16">
                    <div className="max-w-4xl mx-auto px-4 md:px-8">
                        <h2 id="what-makes-a-good-website-review-tool" className="text-2xl md:text-3xl font-semibold tracking-tight mb-6 text-gray-900">
                            What makes a good website review tool
                        </h2>
                        <ul className="grid gap-4 text-gray-600 leading-relaxed list-disc pl-5">
                            <li>
                                <strong className="text-gray-900">Clients can start in one click.</strong> Every account or
                                browser extension you ask for costs you reviewers.
                            </li>
                            <li>
                                <strong className="text-gray-900">Context is captured for them.</strong> A screenshot, the
                                page, browser and device, and ideally console logs, so you skip the &ldquo;which page, which
                                button?&rdquo; round.
                            </li>
                            <li>
                                <strong className="text-gray-900">It works on the live site.</strong> That is where forms,
                                CMS content and embeds behave as visitors will see them.
                            </li>
                            <li>
                                <strong className="text-gray-900">Pricing fits how you work.</strong> Per-reviewer or
                                per-seat pricing gets expensive when the whole client team reviews.
                            </li>
                            <li>
                                <strong className="text-gray-900">Feedback ends up where you work.</strong> In the
                                tool&apos;s own dashboard, in your issue tracker, or in your AI coding tool.
                            </li>
                        </ul>
                    </div>
                </section>

                {/* One section per tool */}
                <section className="max-w-4xl mx-auto px-4 md:px-8 py-16 flex flex-col gap-14">
                    {tools.map((t, i) => {
                        const c = i === 0 ? null : allComparisons[i - 1];
                        return (
                            <article key={t.name} id={`tool-${i + 1}`} className="scroll-mt-24">
                                <h2 className="text-2xl md:text-3xl font-semibold tracking-tight text-gray-900">
                                    {i + 1}. {t.name}
                                </h2>
                                <p className="mt-2 mb-5 text-gray-600">
                                    <strong className="text-gray-900">Best for:</strong> {t.bestFor}.
                                </p>
                                <Facts tool={t} />
                                <div className="mt-6 grid gap-6 md:grid-cols-2">
                                    <div>
                                        <h3 className="text-sm font-bold uppercase tracking-wider text-gray-500 mb-3">
                                            Where it shines
                                        </h3>
                                        <ul className="list-disc pl-5 text-gray-600 leading-relaxed space-y-2">
                                            {(c ? c.competitorWins.slice(0, 3) : vibeStrengths).map((w) => (
                                                <li key={w}>{w}</li>
                                            ))}
                                        </ul>
                                    </div>
                                    <div>
                                        <h3 className="text-sm font-bold uppercase tracking-wider text-gray-500 mb-3">
                                            {c ? "Pick it if" : "Weak spots"}
                                        </h3>
                                        {c ? (
                                            <p className="text-gray-600 leading-relaxed">{c.tldrCompetitor}</p>
                                        ) : (
                                            <ul className="list-disc pl-5 text-gray-600 leading-relaxed space-y-2">
                                                {vibeWeakSpots.map((w) => (
                                                    <li key={w}>{w}</li>
                                                ))}
                                            </ul>
                                        )}
                                    </div>
                                </div>
                                <Link href={t.href} className="mt-5 inline-block font-semibold text-primary hover:underline">
                                    {t.linkLabel} &rarr;
                                </Link>
                            </article>
                        );
                    })}
                </section>

                {/* Method */}
                <section className="max-w-4xl mx-auto px-4 md:px-8 pb-16">
                    <h2 id="how-we-compared" className="text-2xl md:text-3xl font-semibold tracking-tight mb-4 text-gray-900">
                        How we compared
                    </h2>
                    <p className="text-gray-600 leading-relaxed">
                        Prices are the lowest monthly paid plan, from each tool&apos;s own pricing page in November 2026.
                        Features like console capture were checked against the plans and in our own trials; a cross means the
                        plans don&apos;t list it and we did not find it when we looked. We update this page when a tool changes its
                        plans. Spotted something out of date? Write to us and we&apos;ll fix it.
                    </p>
                    <div className="mt-8">
                        <HeroCtas align="start" />
                    </div>
                </section>

                <DetailsFaq title="Website feedback tools FAQ" faqs={faqs} />

                <ClosingCta
                    title="Run your next review round"
                    accent="on the live site."
                    subtitle="14-day free trial. No credit card. Unlimited clients on every plan."
                />
            </main>
            <SiteFooter />
        </div>
    );
}
