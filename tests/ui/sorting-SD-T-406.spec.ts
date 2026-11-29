import { test, expect } from '@fixtures';
import type { Page } from '@playwright/test';
import type { InventoryPage, SortOption } from '@pages/index';

/**
 * SD-T-406 — [UI][Sorting] Changing the sort does not reload the page
 * Story: SD-104 (AC3: choosing an option re-orders the list immediately, without a page reload) · Priority: Medium · Labels: ui, sorting, regression, positive
 * Precondition: Standard user is logged in and is on the Products page. The browser DevTools console is open. Assumption: "immediately" means the new order is visible with no action beyond choosing the option; a time limit is not tested (pending product owner answer).
 *
 * Manual-to-code translation: "type/run ... in the DevTools console" becomes `page.evaluate` (the DevTools
 * precondition is manual-only and informational here).
 *
 * Avoiding the FALSE PASS:
 * - The marker `window.__sortMarker` is SET EXACTLY ONCE, in step 2 (`setMarkerOnce`). Every later check
 *   uses `readMarker`, which only reads. A reload wipes the marker and nothing re-creates it, so a reload
 *   cannot be hidden.
 * - Sanity check in step 2, before setting: the marker is `undefined`, so the test cannot pass because the
 *   marker already existed.
 * - The marker is compared as a VALUE (`toBe(1)`), not as truthiness.
 * - Every sort step also proves the list was re-ordered (dropdown label, select value and the exact first
 *   product, all retrying). The first product changes at every step (Backpack -> Fleece Jacket -> Red
 *   T-Shirt -> Onesie -> Backpack), so a sort that does nothing fails in the step where it happens.
 *
 * EXTRA oracle (not a tracker step; the marker stays the primary proof): a `framenavigated` listener on the
 * MAIN frame is attached after the precondition. Steps 4 and 7 assert that it recorded zero navigations, so a
 * real document navigation is caught even if the page somehow restored the marker.
 */

const BACKPACK = 'Sauce Labs Backpack';

/** The page's window with the test's marker property (types are erased in the browser, so this is safe in `evaluate`). */
type MarkedWindow = Window & { __sortMarker?: unknown };

/** Step 2 only: sets the marker and returns what the assignment evaluates to (what the console would print). */
async function setMarkerOnce(page: Page): Promise<unknown> {
  return page.evaluate(() => ((window as MarkedWindow).__sortMarker = 1));
}

/** Read-only: returns the marker's current value (`undefined` after a reload). Never sets anything. */
async function readMarker(page: Page): Promise<unknown> {
  return page.evaluate(() => (window as MarkedWindow).__sortMarker);
}

/** Retrying read of the marker; it must still equal 1 (the page was not reloaded). */
async function expectMarkerStillSet(page: Page, when: string): Promise<void> {
  await expect
    .poll(() => readMarker(page), { message: `window.__sortMarker is still 1 ${when} (no reload)` })
    .toBe(1);
}

/** Selects a sort option and proves it was applied: dropdown label, select value, exact first product (all web-first). */
async function sortAndExpectFirst(
  inventoryPage: InventoryPage,
  option: SortOption,
  label: string,
  firstProduct: string,
): Promise<void> {
  await inventoryPage.sortBy(option);
  await expect(inventoryPage.activeSortOption).toHaveText(label);
  await expect(inventoryPage.sortSelect).toHaveValue(option);
  await expect(
    inventoryPage.itemNames.first(),
    `${firstProduct} is listed first after "${label}"`,
  ).toHaveText(firstProduct);
}

test(
  'SD-T-406 [UI][Sorting] Changing the sort does not reload the page',
  {
    tag: ['@regression', '@SD-T-406'],
    annotation: { type: 'tracker', description: 'SD-T-406' },
  },
  async ({ inventoryPage }) => {
    const page = inventoryPage.page;

    // Precondition: Products page. The default order (A to Z, Backpack first) is asserted so that step 3's
    // "Fleece Jacket first" is a real re-order.
    await inventoryPage.goto();
    await expect(inventoryPage.title).toHaveText('Products');
    await expect(inventoryPage.activeSortOption).toHaveText('Name (A to Z)');
    await expect(inventoryPage.sortSelect).toHaveValue('az');
    await expect(inventoryPage.itemNames.first()).toHaveText(BACKPACK);

    // EXTRA oracle: record every main-frame navigation from now on (expected: none).
    const mainFrameNavigations: string[] = [];
    page.on('framenavigated', (frame) => {
      if (frame === page.mainFrame()) mainFrameNavigations.push(frame.url());
    });

    let stepOneUrl = '';

    await test.step('1. Note the current page URL', async () => {
      await expect(page).toHaveURL(/\/inventory\.html$/);
      stepOneUrl = page.url();
      expect(stepOneUrl, 'noted URL ends with /inventory.html').toMatch(/\/inventory\.html$/);
    });

    await test.step('2. In the DevTools console, type (do not paste; browsers may warn on paste): window.__sortMarker = 1', async () => {
      // SANITY (not a tracker step): the marker does not exist yet, so it cannot pass vacuously.
      expect(await readMarker(page), 'window.__sortMarker is not set before step 2').toBeUndefined();

      // The ONLY place the marker is set. The assignment evaluates to 1 (what the console prints).
      expect(await setMarkerOnce(page), 'console prints 1').toBe(1);
      await expectMarkerStillSet(page, 'right after setting it');
    });

    await test.step('3. Select "Price (high to low)"', async () => {
      await sortAndExpectFirst(inventoryPage, 'hilo', 'Price (high to low)', 'Sauce Labs Fleece Jacket');
    });

    await test.step('4. Read the URL, then run window.__sortMarker in the console', async () => {
      // Same URL as noted in step 1 (exact string match against the stored value, no hardcoded base URL).
      await expect(page).toHaveURL(stepOneUrl);
      expect(page.url(), 'URL unchanged since step 1').toBe(stepOneUrl);
      await expectMarkerStillSet(page, 'after "Price (high to low)"');
      expect(mainFrameNavigations, 'EXTRA: no main-frame navigation after the first sort').toEqual([]);
    });

    await test.step('5. Select "Name (Z to A)", then run window.__sortMarker in the console', async () => {
      await sortAndExpectFirst(inventoryPage, 'za', 'Name (Z to A)', 'Test.allTheThings() T-Shirt (Red)');
      await expectMarkerStillSet(page, 'after "Name (Z to A)"');
    });

    await test.step('6. Select "Price (low to high)", then run window.__sortMarker in the console', async () => {
      await sortAndExpectFirst(inventoryPage, 'lohi', 'Price (low to high)', 'Sauce Labs Onesie');
      await expectMarkerStillSet(page, 'after "Price (low to high)"');
    });

    await test.step('7. Select "Name (A to Z)", then run window.__sortMarker in the console', async () => {
      await sortAndExpectFirst(inventoryPage, 'az', 'Name (A to Z)', BACKPACK);
      await expectMarkerStillSet(page, 'after all four options were used');
      expect(mainFrameNavigations, 'EXTRA: no main-frame navigation during the whole sort sequence').toEqual(
        [],
      );
      await expect(page, 'URL still unchanged after all four options').toHaveURL(stepOneUrl);
    });
  },
);
