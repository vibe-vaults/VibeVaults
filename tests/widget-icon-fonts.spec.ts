/**
 * Widget screenshots: ligature icon fonts (Angular <mat-icon>)
 *
 * Material Icons / Material Symbols are text ("home") that the font turns into
 * a glyph. snapdom only rasterizes them for the exact `.material-icons` class or
 * `material-symbols-*`, so two common Angular Material forms broke screenshots
 * (reported by a trialing agency):
 *
 *   1. Outlined / Round / Sharp / Two-tone sets (`material-icons-outlined`)
 *      came out as clipped raw text.
 *   2. `<mat-icon fontIcon="menu">`, drawn by `::before { content: attr() }`,
 *      vanished. Firefox also reports that content as an unresolved `attr(x)`.
 *   3. A font stack with a fallback (`"Material Icons", sans-serif`), even
 *      with the default class: snapdom mangles the quotes and draws the
 *      ligature name as text, so the plugin draws it and hides it from
 *      snapdom's pass.
 *
 * The fix is a snapdom `afterClone` plugin in widget.js. This spec extracts the
 * real block and runs it against a fake clone map in a browser page. It stays
 * offline: the font itself never loads, so it checks what the plugin does to
 * the clone, not the pixels (those were verified by hand in all three engines
 * against real snapdom and Google Fonts).
 */
import { test, expect } from '@playwright/test';
import { readFileSync } from 'node:fs';
import path from 'node:path';

const START_MARKER = '    const ICON_FONT_RE';
const END_MARKER = '    const captureViewport';

function pluginSource() {
    const src = readFileSync(path.resolve(__dirname, '../public/widget.js'), 'utf8');
    const start = src.indexOf(START_MARKER);
    const end = src.indexOf(END_MARKER);
    if (start < 0 || end < 0) throw new Error('widget.js icon-font plugin markers not found — did the block move?');
    return `(() => {\n${src.slice(start, end)}\nwindow.__vvIconPlugin = ligatureIconPlugin;\n})();`;
}

const PAGE = `<!doctype html><html><head><style>
  @font-face { font-family: 'Material Icons'; src: local('vv-not-installed'); }
  @font-face { font-family: 'Material Icons Outlined'; src: local('vv-not-installed'); }
  .material-icons { font-family: 'Material Icons'; }
  .material-icons-outlined { font-family: 'Material Icons Outlined'; }
  .material-icons.fallback-stack { font-family: 'Material Icons', sans-serif; }
  .mat-icon { display: inline-block; width: 24px; height: 24px; font-size: 24px; }
  .mat-icon.mat-ligature-font[fontIcon]::before { content: attr(fontIcon); }
</style></head><body>
  <mat-icon id="default" class="mat-icon material-icons mat-ligature-font">home</mat-icon>
  <mat-icon id="outlined" class="mat-icon material-icons-outlined mat-ligature-font">delete</mat-icon>
  <mat-icon id="font-icon" class="mat-icon material-icons mat-ligature-font" fonticon="menu"></mat-icon>
  <mat-icon id="font-icon-outlined" class="mat-icon material-icons-outlined mat-ligature-font" fonticon="delete"></mat-icon>
  <mat-icon id="fallback-stack" class="mat-icon material-icons fallback-stack mat-ligature-font">expand_more</mat-icon>
  <span id="prose" class="material-icons-outlined">two words</span>
  <p id="plain">home</p>
</body></html>`;

/** Runs the plugin on a deep clone of <body> and reports what changed per id. */
async function runPlugin(page: import('@playwright/test').Page) {
    await page.setContent(PAGE);
    await page.addScriptTag({ content: pluginSource() });
    return page.evaluate(async () => {
        const body = document.body;
        const clone = body.cloneNode(true) as HTMLElement;
        const nodeMap = new Map<Element, Element>();
        const walk = (c: Element, o: Element) => {
            nodeMap.set(c, o);
            for (let i = 0; i < o.children.length; i++) walk(c.children[i], o.children[i]);
        };
        walk(clone, body);
        const plugin = (window as unknown as { __vvIconPlugin: { afterClone: (ctx: unknown) => Promise<void> } }).__vvIconPlugin;
        await plugin.afterClone({ clone, nodeMap });
        const out: Record<string, { classes: string; text: string; imgAlt: string | null }> = {};
        for (const el of Array.from(clone.querySelectorAll('[id]'))) {
            out[el.id] = {
                classes: el.getAttribute('class') || '',
                text: (el.textContent || '').trim(),
                imgAlt: el.querySelector('img')?.getAttribute('alt') ?? null,
            };
        }
        return { out, hasSuppressStyle: !!clone.querySelector('style')?.textContent?.includes('vv-icon-no-before') };
    });
}

test.describe('widget screenshot: ligature icon fonts', () => {
    test('outlined/round sets are opted into snapdom\'s icon pass', async ({ page }) => {
        const { out } = await runPlugin(page);
        expect(out.outlined.classes.split(' ')).toContain('material-icons');
        expect(out.outlined.text).toBe('delete');
    });

    test('fontIcon (::before) icons are drawn into the clone and their pseudo suppressed', async ({ page }) => {
        const { out, hasSuppressStyle } = await runPlugin(page);
        for (const [id, glyph] of [['font-icon', 'menu'], ['font-icon-outlined', 'delete']]) {
            expect(out[id].imgAlt).toBe(glyph);
            expect(out[id].classes.split(' ')).toContain('vv-icon-no-before');
        }
        expect(hasSuppressStyle).toBe(true);
    });

    test('a fallback font stack is drawn by the plugin and kept out of snapdom\'s pass', async ({ page }) => {
        const { out } = await runPlugin(page);
        expect(out['fallback-stack'].imgAlt).toBe('expand_more');
        expect(out['fallback-stack'].classes.split(' ')).not.toContain('material-icons');
    });

    test('leaves the default form, prose and non-icon text alone', async ({ page }) => {
        const { out } = await runPlugin(page);
        expect(out.default.classes).toBe('mat-icon material-icons mat-ligature-font');
        expect(out.prose.classes).toBe('material-icons-outlined');
        expect(out.plain.classes).toBe('');
    });

    test('the live page is never modified', async ({ page }) => {
        await runPlugin(page);
        const live = await page.evaluate(() => ({
            outlined: document.getElementById('outlined')!.className,
            fontIcon: document.getElementById('font-icon')!.innerHTML,
        }));
        expect(live).toEqual({ outlined: 'mat-icon material-icons-outlined mat-ligature-font', fontIcon: '' });
    });
});
