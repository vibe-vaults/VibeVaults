/**
 * Widget keyboard isolation
 *
 * Key events are `composed`, so without a guard a keystroke typed into the
 * widget crosses the shadow boundary and bubbles to the customer's own
 * document listeners. A trialing agency's Angular app fired its keyboard
 * shortcuts while a reviewer typed feedback. These tests pin that:
 *
 *   1. Typing in the composer never reaches the host page's key listeners.
 *   2. The widget's own key handlers (Ctrl+Enter submit, Escape) still work.
 *   3. Escape still disarms placement when focus is inside the widget.
 *   4. Keys typed into the host page itself are untouched.
 *
 * Harness only (no DB, no dev server): the real public/widget.js runs against
 * stubbed endpoints.
 */
import { test, expect, type Page } from '@playwright/test';
import { mountWidget } from './utils/widget-harness';

const BODY = `
  <div style="padding:60px">
    <h1>Host app</h1>
    <input id="host-input" />
    <div id="target" style="height:200px;background:#eef">target</div>
  </div>
  <script>
    window.__hostKeys = [];
    for (const t of ['keydown', 'keyup', 'keypress']) {
      document.addEventListener(t, (e) => window.__hostKeys.push(t + ':' + e.key));
      window.addEventListener(t, (e) => window.__hostKeys.push('win-' + t + ':' + e.key));
    }
  </script>`;

const hostKeys = (page: Page) => page.evaluate(() => (window as unknown as { __hostKeys: string[] }).__hostKeys);
const resetHostKeys = (page: Page) => page.evaluate(() => { (window as unknown as { __hostKeys: string[] }).__hostKeys = []; });
const composerOpen = (page: Page) =>
    page.evaluate(() => document.querySelector('#vibe-vaults-widget-host')!.shadowRoot!.querySelector('#vv-composer')!.classList.contains('open'));
const chromeHidden = (page: Page) =>
    page.evaluate(() => !!document.querySelector('#vibe-vaults-widget-host')!.shadowRoot!.querySelector('.chrome-hidden'));

async function openComposer(page: Page) {
    await page.evaluate(() => (document.querySelector('#vibe-vaults-widget-host')!.shadowRoot!.querySelector('.trigger-btn') as HTMLElement).click());
    await page.waitForTimeout(150);
    await page.evaluate(() => (document.querySelector('#vibe-vaults-widget-host')!.shadowRoot!.querySelector('#vv-action-pin') as HTMLElement).click());
    await page.waitForTimeout(120);
    const box = (await page.locator('#target').boundingBox())!;
    await page.mouse.move(box.x + 40, box.y + 40);
    await page.waitForTimeout(60);
    await page.mouse.click(box.x + 40, box.y + 40);
    await expect.poll(() => composerOpen(page)).toBe(true);
    await page.evaluate(() => (document.querySelector('#vibe-vaults-widget-host')!.shadowRoot!.querySelector('#vv-composer-text') as HTMLElement).focus());
}

test.describe('widget keyboard isolation', () => {
    test('typing in the composer does not reach host page key listeners', async ({ page }) => {
        const w = await mountWidget(page, { body: BODY });
        await openComposer(page);
        await resetHostKeys(page);

        // Typical single-key shortcuts an app might bind (j/k, /, ?, s, space).
        await page.keyboard.type('j k / ? s');
        expect(await page.evaluate(() =>
            (document.querySelector('#vibe-vaults-widget-host')!.shadowRoot!.querySelector('#vv-composer-text') as HTMLTextAreaElement).value)).toBe('j k / ? s');
        expect(await hostKeys(page)).toEqual([]);

        // The widget's own shortcut still works.
        await page.keyboard.press('Control+Enter');
        await expect.poll(() => w.submitted()?.content ?? null).toBe('j k / ? s');
        expect(await hostKeys(page)).toEqual([]);
    });

    test('Escape in the composer closes it without reaching the host page', async ({ page }) => {
        await mountWidget(page, { body: BODY });
        await openComposer(page);
        await resetHostKeys(page);

        await page.keyboard.press('Escape');
        await expect.poll(() => composerOpen(page)).toBe(false);
        expect(await hostKeys(page)).toEqual([]);
    });

    test('Escape disarms placement while focus is inside the widget', async ({ page }) => {
        await mountWidget(page, { body: BODY });
        await page.evaluate(() => (document.querySelector('#vibe-vaults-widget-host')!.shadowRoot!.querySelector('.trigger-btn') as HTMLElement).click());
        await page.waitForTimeout(150);
        // Focus the Pin button as a real click would, then arm.
        await page.evaluate(() => {
            const btn = document.querySelector('#vibe-vaults-widget-host')!.shadowRoot!.querySelector('#vv-action-pin') as HTMLElement;
            btn.focus();
            btn.click();
        });
        await expect.poll(() => chromeHidden(page)).toBe(true);

        await page.keyboard.press('Escape');
        await expect.poll(() => chromeHidden(page)).toBe(false);
    });

    test('keys typed into the host page still reach its own listeners', async ({ page }) => {
        await mountWidget(page, { body: BODY });
        await resetHostKeys(page);
        await page.locator('#host-input').click();
        await page.keyboard.type('j');
        expect(await hostKeys(page)).toContain('keydown:j');
        expect(await hostKeys(page)).toContain('win-keyup:j');
    });
});
