/**
 * Widget identity persistence: IndexedDB backup + revocation guard
 *
 * A trialing agency's Angular app clears localStorage during its own login
 * flow, which silently signed reviewers out of the widget (the token vanished
 * minutes after activation). Two guarantees are pinned here:
 *
 *   1. Backup. The token (and a review-link key remap) is mirrored into this
 *      origin's IndexedDB and restored when localStorage loses it. A genuine
 *      revocation must clear the backup too, or a removed client would come
 *      back on the next load.
 *   2. Only OUR rejection revokes. A 401/403 wipes the token only when it is
 *      our API's JSON error, never a corporate proxy's HTML page.
 *
 * Harness only (no DB, no dev server): the real public/widget.js runs against
 * stubbed endpoints.
 */
import { test, expect, type Page } from '@playwright/test';
import { mountWidget, HOST } from './utils/widget-harness';

const BODY = `<div style="padding:60px"><h1>Host app</h1></div>`;
const EMBED_KEY = 'harness-key';

/** The backed-up identity record, or null. Only call after the widget booted. */
const backup = (page: Page) => page.evaluate((key) => new Promise<unknown>((resolve) => {
    const open = indexedDB.open('vibevaults-widget');
    open.onerror = () => resolve(null);
    open.onsuccess = () => {
        const db = open.result;
        if (!db.objectStoreNames.contains('identity')) { db.close(); return resolve(null); }
        const get = db.transaction('identity').objectStore('identity').get(key);
        get.onsuccess = () => { db.close(); resolve(get.result ?? null); };
        get.onerror = () => { db.close(); resolve(null); };
    };
}), EMBED_KEY);

const deleteBackup = (page: Page) => page.evaluate((key) => new Promise<void>((resolve) => {
    const open = indexedDB.open('vibevaults-widget');
    open.onsuccess = () => {
        const tx = open.result.transaction('identity', 'readwrite');
        tx.objectStore('identity').delete(key);
        tx.oncomplete = () => { open.result.close(); resolve(); };
    };
}), EMBED_KEY);

const storedToken = (page: Page) => page.evaluate((key) => localStorage.getItem(`vv_token_${key}`), EMBED_KEY);
const isVisible = (page: Page) => page.evaluate(() =>
    (document.querySelector('#vibe-vaults-widget-host') as HTMLElement | null)?.style.display !== 'none');

/** Reloads the host page without any bootstrap param, as a returning visitor. */
async function revisit(page: Page) {
    await page.goto(`${HOST}/`);
    await page.waitForFunction(() => !!document.querySelector('#vibe-vaults-widget-host'));
}

async function openWidget(page: Page) {
    await page.evaluate(() => (document.querySelector('#vibe-vaults-widget-host')!.shadowRoot!
        .querySelector('.trigger-btn') as HTMLElement).click());
}

test.describe('widget token backup', () => {
    test('the token survives the host app calling localStorage.clear()', async ({ page }) => {
        await mountWidget(page, { body: BODY });
        await expect.poll(() => backup(page)).toEqual({ token: 'harness-token', apiKey: null });

        await page.evaluate(() => localStorage.clear());
        await revisit(page);

        await expect.poll(() => isVisible(page)).toBe(true);
        expect(await storedToken(page)).toBe('harness-token');
    });

    test('a review-link key remap is restored along with the token', async ({ page }) => {
        const w = await mountWidget(page, { body: BODY, extraParams: '&vv_key=remapped-key' });
        await expect.poll(() => backup(page)).toEqual({ token: 'harness-token', apiKey: 'remapped-key' });

        await page.evaluate(() => localStorage.clear());
        await revisit(page);

        await expect.poll(() => isVisible(page)).toBe(true);
        expect(await page.evaluate((k) => localStorage.getItem(`vv_apikey_${k}`), EMBED_KEY)).toBe('remapped-key');
        expect(w.lastConfigKey()).toBe('remapped-key');
    });

    test('an identity stored before the backup existed is backfilled', async ({ page }) => {
        await mountWidget(page, { body: BODY });
        await expect.poll(() => backup(page)).not.toBeNull();
        await deleteBackup(page);

        await revisit(page);
        await expect.poll(() => isVisible(page)).toBe(true);
        await expect.poll(() => backup(page)).toEqual({ token: 'harness-token', apiKey: null });
    });
});

test.describe('widget revocation guard', () => {
    test('our JSON 401 revokes the token and its backup, for good', async ({ page }) => {
        await mountWidget(page, {
            body: BODY,
            feedbackResponse: { status: 401, contentType: 'application/json', body: JSON.stringify({ error: 'Invalid token' }) },
        });
        await openWidget(page);

        await expect.poll(() => isVisible(page)).toBe(false);
        expect(await storedToken(page)).toBeNull();
        await expect.poll(() => backup(page)).toBeNull();

        // Nothing left to restore: a revoked person stays out.
        await revisit(page);
        await page.waitForTimeout(300);
        expect(await isVisible(page)).toBe(false);
        expect(await storedToken(page)).toBeNull();
    });

    test("a proxy's HTML 403 does not sign the reviewer out", async ({ page }) => {
        await mountWidget(page, {
            body: BODY,
            feedbackResponse: { status: 403, contentType: 'text/html', body: '<html><body>Access denied by policy</body></html>' },
        });
        await openWidget(page);
        await page.waitForTimeout(300);

        expect(await isVisible(page)).toBe(true);
        expect(await storedToken(page)).toBe('harness-token');
        expect(await backup(page)).toEqual({ token: 'harness-token', apiKey: null });
    });
});
