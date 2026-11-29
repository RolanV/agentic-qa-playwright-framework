import { test, expect } from '@fixtures';
import { PRODUCT_NAMES_A_TO_Z, PRODUCT_NAMES_Z_TO_A } from '@data/catalogue';

/**
 * SD-T-403 — [UI][Sorting] Name sort options order all six products in both directions
 * Story: SD-104 (AC1 options, AC3 re-order on choice) · Priority: Medium · Labels: ui, sorting, regression, positive
 * Precondition: Standard user is logged in and is on the Products page showing the default order (Name A to Z). Price sorting is covered by SD-T-404 and SD-T-405.
 *
 * Shared data: the A to Z names come from `@data/catalogue` (single source of truth, see the re-review note
 * on SD-T-403/SD-T-402 overlap); the Z to A list there is derived by reversal. To avoid circular logic, the
 * tracker's step-1 literal is pinned below and compared with the derived list INSIDE step 1, so a wrong
 * derivation fails visibly in this test (attributed to SD-T-403), not at module load. A catalogue that no
 * longer matches the live app is caught even earlier, by the precondition's check of the default order.
 */

/** Tracker literal, step 1 expected (Name (Z to A)), verbatim order. */
const TRACKER_STEP_1_Z_TO_A = [
  'Test.allTheThings() T-Shirt (Red)',
  'Sauce Labs Onesie',
  'Sauce Labs Fleece Jacket',
  'Sauce Labs Bolt T-Shirt',
  'Sauce Labs Bike Light',
  'Sauce Labs Backpack',
];

test(
  'SD-T-403 [UI][Sorting] Name sort options order all six products in both directions',
  {
    tag: ['@regression', '@SD-T-403'],
    annotation: { type: 'tracker', description: 'SD-T-403' },
  },
  async ({ inventoryPage }) => {
    // Precondition: Products page showing the default order (Name A to Z). Proven, not assumed: otherwise
    // step 2's "original order is restored" would compare against an unverified starting point.
    await inventoryPage.goto();
    await expect(inventoryPage.title).toHaveText('Products');
    await expect(inventoryPage.activeSortOption).toHaveText('Name (A to Z)');
    await expect(inventoryPage.sortSelect).toHaveValue('az');
    await expect(inventoryPage.itemNames).toHaveText([...PRODUCT_NAMES_A_TO_Z]);
    const originalOrder = await inventoryPage.getNames();

    let zToAOrder: string[] = [];

    await test.step('1. Select "Name (Z to A)"', async () => {
      // Pin the tracker literal against the shared, derived list (guards the derivation and the catalogue).
      expect(PRODUCT_NAMES_Z_TO_A, 'derived Z to A list equals the SD-T-403 step 1 literal').toEqual(
        TRACKER_STEP_1_Z_TO_A,
      );

      await inventoryPage.sortBy('za');
      await expect(inventoryPage.activeSortOption).toHaveText('Name (Z to A)');
      await expect(inventoryPage.sortSelect).toHaveValue('za');
      // Web-first: retries until the list has re-rendered; array = exact count + order + full text.
      await expect(inventoryPage.itemNames).toHaveText(TRACKER_STEP_1_Z_TO_A);

      // Read only after the retrying assertion; independent check that the rendered order is descending
      // (code-unit order, locale-independent).
      zToAOrder = await inventoryPage.getNames();
      expect(zToAOrder, 'Z to A order is reverse alphabetical').toEqual([...zToAOrder].sort().reverse());
    });

    await test.step('2. Select "Name (A to Z)"', async () => {
      await inventoryPage.sortBy('az');
      await expect(inventoryPage.activeSortOption).toHaveText('Name (A to Z)');
      await expect(inventoryPage.sortSelect).toHaveValue('az');
      // Tracker literal for step 2 (same six names as SD-T-402, shared via @data/catalogue).
      await expect(inventoryPage.itemNames).toHaveText([...PRODUCT_NAMES_A_TO_Z]);

      // Round trip: the order is RESTORED to exactly what the page showed before step 1, and the Z to A
      // order seen in step 1 is a true reversal of it (not merely "some" correct order in each direction).
      const restoredOrder = await inventoryPage.getNames();
      expect(restoredOrder, 'A to Z order equals the original order read before step 1').toEqual(
        originalOrder,
      );
      expect(zToAOrder, 'step 1 Z to A order is the exact reverse of the restored A to Z order').toEqual(
        [...restoredOrder].reverse(),
      );
    });
  },
);
