import { test, expect } from '@fixtures';
import { buildCheckoutInfo } from '@data/factories';

/**
 * SD-T-303 — [UI][Checkout] Overview totals are calculated correctly
 * Story: SD-103 (AC3, AC4) · Priority: High · Labels: ui, checkout, regression, calculation
 * Precondition: Standard user is logged in on the Products page with an empty cart.
 *
 * Starts authenticated via storageState; the cart lives in localStorage, so a fresh context should be
 * empty — the precondition block asserts that instead of assuming it (same style as SD-T-301).
 *
 * WHY BOTH LITERALS AND A COMPUTATION (avoid the tautology):
 * - EXPECTED_* below are computed independently of the page, from the catalogue prices in
 *   tests/context/app-map.md, in INTEGER CENTS (no floating-point error):
 *     item total = 2999 + 4999            = 7998 cents → '$79.98'
 *     tax        = Math.round(7998 * 0.08) = Math.round(639.84) = 640 cents → '$6.40'
 *     total      = 7998 + 640            = 8638 cents → '$86.38'
 * - The tracker's literal values ('$79.98', '$6.40', '$86.38') are ALSO pinned. The first assertions
 *   inside the test fail if the computation and the literals ever disagree, so a drift in EITHER the
 *   app or the spec's arithmetic turns THIS test red (attributed to SD-T-303) instead of silently
 *   "agreeing with itself".
 * - Page values are never compared only to other page values: every displayed amount is checked
 *   against the independent expectation; the page-vs-page sums are extra consistency checks.
 */

const BACKPACK = 'Sauce Labs Backpack';
const FLEECE_JACKET = 'Sauce Labs Fleece Jacket';

// Catalogue prices in cents (tests/context/app-map.md: Backpack 29.99 · Fleece Jacket 49.99),
// next to the tracker's literal price for the same product (step 2).
const PRODUCTS = [
  { name: BACKPACK, priceCents: 2999, price: '$29.99' },
  { name: FLEECE_JACKET, priceCents: 4999, price: '$49.99' },
] as const;
const TAX_RATE = 0.08; // AC4: Tax = 8% of item total, rounded to cents.

/** 7998 → '$79.98' (the overview's display format). */
const formatCents = (cents: number): string => `$${(cents / 100).toFixed(2)}`;
/** Parsed money (e.g. 79.98) → integer cents (7998); Math.round absorbs binary float noise. */
const toCents = (amount: number): number => Math.round(amount * 100);

// Independent expectations (from constants, not from the page).
const EXPECTED_SUBTOTAL_CENTS = PRODUCTS.reduce((sum, p) => sum + p.priceCents, 0); // 7998
const EXPECTED_TAX_CENTS = Math.round(EXPECTED_SUBTOTAL_CENTS * TAX_RATE); // 640
const EXPECTED_TOTAL_CENTS = EXPECTED_SUBTOTAL_CENTS + EXPECTED_TAX_CENTS; // 8638

// Tracker literals (SD-T-303 steps 3–5; step 2 prices live in PRODUCTS). Kept verbatim on purpose — see header comment.
const TRACKER = {
  subtotal: '$79.98',
  tax: '$6.40',
  total: '$86.38',
} as const;

test(
  'SD-T-303 [UI][Checkout] Overview totals are calculated correctly',
  {
    tag: ['@regression', '@SD-T-303'],
    annotation: { type: 'tracker', description: 'SD-T-303' },
  },
  async ({ inventoryPage, cartPage, checkoutPage }) => {
    const info = buildCheckoutInfo();

    // Spec-data sanity (not a tracker step): the independent computation must reproduce the tracker's
    // literals exactly. Asserted here, not at module load, so a mismatch is reported as a failure of
    // THIS test (SD-T-303) rather than as "No tests found" for the whole file.
    for (const { priceCents, price } of PRODUCTS) {
      expect(formatCents(priceCents), 'catalogue price in cents vs tracker literal').toBe(price);
    }
    expect(formatCents(EXPECTED_SUBTOTAL_CENTS), 'computed item total vs tracker literal').toBe(
      TRACKER.subtotal,
    );
    expect(formatCents(EXPECTED_TAX_CENTS), 'computed tax vs tracker literal').toBe(TRACKER.tax);
    expect(formatCents(EXPECTED_TOTAL_CENTS), 'computed total vs tracker literal').toBe(TRACKER.total);

    // Precondition: logged in on Products with an EMPTY cart (asserted, not assumed).
    await inventoryPage.goto();
    await expect(inventoryPage.title).toHaveText('Products');
    await inventoryPage.expectCartCount(0);
    for (const { name } of PRODUCTS) {
      await expect(inventoryPage.item(name).getByRole('button', { name: 'Add to cart' })).toBeVisible();
    }

    await test.step('1. Add "Sauce Labs Backpack" and "Sauce Labs Fleece Jacket" to the cart', async () => {
      await inventoryPage.addToCart(BACKPACK, FLEECE_JACKET);
      await inventoryPage.expectCartCount(2);
    });

    await test.step('2. Go through Checkout with valid information to the Overview page', async () => {
      await inventoryPage.openCart();
      await expect(cartPage.title).toHaveText('Your Cart');
      await cartPage.checkout();
      await expect(checkoutPage.title).toHaveText('Checkout: Your Information');
      await checkoutPage.fillInformation(info);
      await checkoutPage.continue();
      await expect(checkoutPage.title).toHaveText('Checkout: Overview');

      // Exactly two lines; each product appears once with its catalogue price (order not required).
      await expect(checkoutPage.overviewItems).toHaveCount(PRODUCTS.length);
      for (const { name, price } of PRODUCTS) {
        const line = checkoutPage.overviewItem(name);
        await expect(line).toHaveCount(1);
        await expect(line.getByTestId('inventory-item-price')).toHaveText(price);
      }
    });

    await test.step('3. Read Item total', async () => {
      // Exact label + tracker literal (web-first, retries).
      await expect(checkoutPage.subtotal).toHaveText(`Item total: ${TRACKER.subtotal}`);

      const amounts = await checkoutPage.getAmounts();
      // Independent check: parsed item total == sum of the CATALOGUE prices (computed in the spec).
      expect(toCents(amounts.subtotal)).toBe(EXPECTED_SUBTOTAL_CENTS);

      // CONSISTENCY CHECK (page vs page): item total == sum of the item prices DISPLAYED on the lines.
      // Not a substitute for the check above — it catches a total that ignores/duplicates a line.
      const displayedLinesCents = amounts.items.map(toCents).reduce((sum, c) => sum + c, 0);
      expect(amounts.items).toHaveLength(PRODUCTS.length);
      expect(toCents(amounts.subtotal)).toBe(displayedLinesCents);
    });

    await test.step('4. Read Tax', async () => {
      await expect(checkoutPage.tax).toHaveText(`Tax: ${TRACKER.tax}`);

      // Independent check: 8% of the expected item total, rounded to cents (640 = round(639.84)).
      const { tax } = await checkoutPage.getAmounts();
      expect(toCents(tax)).toBe(EXPECTED_TAX_CENTS);
    });

    await test.step('5. Read Total', async () => {
      await expect(checkoutPage.total).toHaveText(`Total: ${TRACKER.total}`);

      const { subtotal, tax, total } = await checkoutPage.getAmounts();
      // Independent check against the computed total.
      expect(toCents(total)).toBe(EXPECTED_TOTAL_CENTS);
      // CONSISTENCY CHECK (page vs page, cents arithmetic): Total == displayed Item total + displayed Tax.
      expect(toCents(total)).toBe(toCents(subtotal) + toCents(tax));
    });
  },
);
