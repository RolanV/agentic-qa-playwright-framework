import { test, expect } from '@fixtures';
import { buildCheckoutInfo } from '@data/factories';

/**
 * SD-T-301 — [UI][Checkout] Standard user completes a purchase of two products
 * Story: SD-103 (AC1, AC3, AC5) · Priority: Critical · Labels: ui, checkout, smoke, positive
 * Precondition: Standard user is logged in on the Products page with an empty cart.
 *
 * Starts authenticated via storageState; the cart lives in localStorage, so a fresh context should be
 * empty — the precondition block asserts that instead of assuming it.
 */

const BACKPACK = 'Sauce Labs Backpack';
const BIKE_LIGHT = 'Sauce Labs Bike Light';
// Catalogue prices (tests/context/app-map.md) — AC3: the overview lists every product WITH its price.
const PRODUCTS = [
  { name: BACKPACK, price: '$29.99' },
  { name: BIKE_LIGHT, price: '$9.99' },
] as const;

test(
  'SD-T-301 [UI][Checkout] Standard user completes a purchase of two products',
  {
    tag: ['@smoke', '@SD-T-301'],
    annotation: { type: 'tracker', description: 'SD-T-301' },
  },
  async ({ inventoryPage, cartPage, checkoutPage }) => {
    const info = buildCheckoutInfo();

    // Precondition: logged in on Products with an EMPTY cart (asserted, not assumed).
    await inventoryPage.goto();
    await expect(inventoryPage.title).toHaveText('Products');
    await inventoryPage.expectCartCount(0);
    for (const name of [BACKPACK, BIKE_LIGHT]) {
      await expect(inventoryPage.item(name).getByRole('button', { name: 'Add to cart' })).toBeVisible();
    }

    await test.step('1. Add "Sauce Labs Backpack" and "Sauce Labs Bike Light" to the cart', async () => {
      await inventoryPage.addToCart(BACKPACK, BIKE_LIGHT);
      await inventoryPage.expectCartCount(2);
    });

    await test.step('2. Open the cart and click Checkout', async () => {
      await inventoryPage.openCart();
      await expect(cartPage.title).toHaveText('Your Cart');
      await cartPage.checkout();
      await expect(checkoutPage.title).toHaveText('Checkout: Your Information');
    });

    await test.step('3. Enter first name, last name and postal code, then click Continue', async () => {
      await checkoutPage.fillInformation(info);
      await checkoutPage.continue();
      await expect(checkoutPage.title).toHaveText('Checkout: Overview');

      // Exactly two lines, and each expected product is one of them (order is not a requirement).
      await expect(checkoutPage.overviewItems).toHaveCount(2);
      for (const { name, price } of PRODUCTS) {
        const line = checkoutPage.overviewItem(name);
        await expect(line).toHaveCount(1);
        await expect(line.getByTestId('inventory-item-price')).toHaveText(price);
      }
    });

    await test.step('4. Click Finish', async () => {
      await checkoutPage.finish();
      await expect(checkoutPage.completeHeader).toHaveText('Thank you for your order!');
    });

    await test.step('5. Look at the cart icon', async () => {
      // Tracker expected: the cart badge is no longer shown.
      await checkoutPage.expectCartCount(0);

      // BEYOND THE TRACKER STEP: the gherkin's "And the cart is empty" (AC5 "empties the cart").
      // A hidden badge alone does not prove the cart contents were cleared, so open the cart and
      // assert it lists zero items. Title first, so toHaveCount(0) cannot pass on the wrong page.
      await checkoutPage.openCart();
      await expect(cartPage.title).toHaveText('Your Cart');
      await expect(cartPage.items).toHaveCount(0);
    });
  },
);
