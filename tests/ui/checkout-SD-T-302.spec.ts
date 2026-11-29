import { test, expect } from '@fixtures';
import { buildCheckoutInfo, type CheckoutInfo } from '@data/factories';
import dataset from './test-SD-T-302.data.json' with { type: 'json' };

/**
 * SD-T-302 — [UI][Checkout] Each required information field is validated
 * Story: SD-103 (AC2) · Priority: High · Labels: ui, checkout, regression, negative
 * Precondition: Standard user has 1 product in the cart and is on "Checkout: Your Information".
 *
 * Data-driven: every row of test-SD-T-302.data.json becomes its own Playwright test, and each row can
 * only pass with ITS OWN field's exact error text (toHaveText with a string = exact full-text match).
 * Starts authenticated via storageState; the precondition is built and asserted inside each test.
 */

const PRODUCT = 'Sauce Labs Backpack';

/** Dataset field label (tracker wording) → CheckoutInfo key. */
const FIELD_KEYS: Readonly<Record<string, keyof CheckoutInfo>> = {
  'First Name': 'firstName',
  'Last Name': 'lastName',
  'Postal Code': 'postalCode',
};
const ALL_KEYS = Object.values(FIELD_KEYS);

/** Fails loudly on an unknown label, so a typo in the dataset can never silently fill every field. */
function fieldKey(label: string): keyof CheckoutInfo {
  const key = FIELD_KEYS[label];
  if (!key) {
    throw new Error(
      `SD-T-302 dataset: unknown field "${label}". Known fields: ${Object.keys(FIELD_KEYS).join(', ')}`,
    );
  }
  return key;
}

for (const row of dataset) {
  test(
    `SD-T-302 [UI][Checkout] Each required information field is validated — ${row.field} empty shows "${row.error}"`,
    {
      tag: ['@regression', '@SD-T-302'],
      annotation: { type: 'tracker', description: 'SD-T-302' },
    },
    async ({ inventoryPage, cartPage, checkoutPage }) => {
      const omitted = fieldKey(row.field);
      const filled = ALL_KEYS.filter((key) => key !== omitted);
      const info = buildCheckoutInfo();
      const partial: Partial<CheckoutInfo> = { ...info };
      delete partial[omitted];

      // Precondition: exactly ONE product in the cart and on "Checkout: Your Information" (asserted, not assumed).
      await inventoryPage.goto();
      await expect(inventoryPage.title).toHaveText('Products');
      await inventoryPage.expectCartCount(0);
      await inventoryPage.addToCart(PRODUCT);
      await inventoryPage.expectCartCount(1);
      await inventoryPage.openCart();
      await expect(cartPage.title).toHaveText('Your Cart');
      await expect(cartPage.items).toHaveCount(1);
      await expect(cartPage.item(PRODUCT)).toHaveCount(1);
      await cartPage.checkout();
      await expect(checkoutPage.title).toHaveText('Checkout: Your Information');

      await test.step('1. Fill every field except {{field}}', async () => {
        await checkoutPage.fillInformation(partial);

        // "Form is partially filled" — made concrete (slightly beyond the tracker wording): the other
        // fields hold exactly what was typed AND the field under test is empty, proving the intended
        // situation was created before Continue is clicked.
        for (const key of filled) {
          await expect(checkoutPage.field(key)).toHaveValue(info[key]);
        }
        await expect(checkoutPage.field(omitted)).toHaveValue('');
        // No error yet, so the error in step 2 is caused by the Continue click.
        await expect(checkoutPage.error).toBeHidden();
      });

      await test.step('2. Click Continue', async () => {
        await checkoutPage.continue();
        // Exact text: a row passes only with its own field's message, never another field's.
        await expect(checkoutPage.error).toHaveText(row.error);
      });

      await test.step('3. Look at the page', async () => {
        await expect(checkoutPage.title).toHaveText('Checkout: Your Information');
        // Staying on the form matters: still on step one, never moved on to the overview.
        // (SPA: assert the URL only, never response status codes.)
        await expect(checkoutPage.page).toHaveURL(/\/checkout-step-one\.html$/);
        await expect(checkoutPage.page).not.toHaveURL(/checkout-step-two\.html/);
        await expect(checkoutPage.continueButton).toBeVisible();
      });
    },
  );
}
