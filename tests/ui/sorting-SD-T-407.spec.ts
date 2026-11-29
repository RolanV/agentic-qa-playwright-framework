import { test, expect } from '@fixtures';
import type { InventoryPage } from '@pages/index';
import { PRODUCT_NAMES_A_TO_Z } from '@data/catalogue';

/**
 * SD-T-407 — [UI][Sorting] Changing the sort does not change the cart contents
 * Story: SD-104 (AC5: the chosen sort does not change the cart contents) · Priority: Medium · Labels: ui, sorting, cart, regression, positive
 * Precondition: Standard user is logged in on the Products page with an empty cart and the default sort (Name A to Z).
 *
 * Avoiding the WEAK version (re-review N6): a cart-state check on a page whose sort silently did nothing
 * would pass trivially. Every sort step therefore first proves the sort took effect (dropdown label, select
 * value and the exact first product, all retrying) and only then runs the cart-state check. The first
 * product differs at every step (Backpack -> Red T-Shirt -> Onesie -> Fleece Jacket), so a no-op sort
 * fails the step it happens in.
 *
 * The cart-state check is identical in steps 2 to 4, so it lives in ONE local helper
 * (`expectOnlyChosenProductsInCart`). It stays in the spec, not in InventoryPage, because the "exactly these
 * two in the cart" oracle is specific to this test; the page object keeps the reusable primitives it uses.
 * The four "other" products are derived from `@data/catalogue` minus the two chosen names (no retyped list).
 */

const BACKPACK = 'Sauce Labs Backpack';
const ONESIE = 'Sauce Labs Onesie';

/** The two products put in the cart, with the tracker's step 5 prices. */
const IN_CART = [
  { name: BACKPACK, price: '$29.99' },
  { name: ONESIE, price: '$7.99' },
] as const;
const IN_CART_NAMES: readonly string[] = IN_CART.map(({ name }) => name);
/** Every other catalogue product: must show "Add to cart" (and no "Remove") after each sort. */
const NOT_IN_CART_NAMES: readonly string[] = PRODUCT_NAMES_A_TO_Z.filter(
  (name) => !IN_CART_NAMES.includes(name),
);

/**
 * Cart-state oracle for steps 2 to 4: badge 2, "Remove" ONLY on the two chosen products, "Add to cart" on
 * every other catalogue product. Web-first throughout.
 */
async function expectOnlyChosenProductsInCart(inventoryPage: InventoryPage): Promise<void> {
  await inventoryPage.expectCartCount(IN_CART_NAMES.length);
  // Page-wide guard: exactly two "Remove" buttons, so no product outside the catalogue list can be in the cart.
  await expect(inventoryPage.items.getByRole('button', { name: 'Remove', exact: true })).toHaveCount(
    IN_CART_NAMES.length,
  );
  for (const name of IN_CART_NAMES) {
    const card = inventoryPage.item(name);
    await expect(card, `exactly one card for ${name}`).toHaveCount(1);
    await expect(
      card.getByRole('button', { name: 'Remove', exact: true }),
      `${name} shows Remove`,
    ).toBeVisible();
    await expect(
      card.getByRole('button', { name: 'Add to cart', exact: true }),
      `${name} has no Add to cart`,
    ).toHaveCount(0);
  }
  for (const name of NOT_IN_CART_NAMES) {
    const card = inventoryPage.item(name);
    await expect(card, `exactly one card for ${name}`).toHaveCount(1);
    await expect(
      card.getByRole('button', { name: 'Add to cart', exact: true }),
      `${name} shows Add to cart`,
    ).toBeVisible();
    await expect(
      card.getByRole('button', { name: 'Remove', exact: true }),
      `${name} has no Remove`,
    ).toHaveCount(0);
  }
}

test(
  'SD-T-407 [UI][Sorting] Changing the sort does not change the cart contents',
  {
    tag: ['@regression', '@SD-T-407'],
    annotation: { type: 'tracker', description: 'SD-T-407' },
  },
  async ({ inventoryPage, cartPage }) => {
    // Precondition: Products page, empty cart, default sort Name (A to Z). Asserted, not assumed.
    await inventoryPage.goto();
    await expect(inventoryPage.title).toHaveText('Products');
    await inventoryPage.expectCartCount(0);
    await expect(inventoryPage.activeSortOption).toHaveText('Name (A to Z)');
    await expect(inventoryPage.sortSelect).toHaveValue('az');
    // The shared catalogue matches the live page (so the derived "other four" list is the real other four).
    await expect(inventoryPage.itemNames).toHaveText([...PRODUCT_NAMES_A_TO_Z]);
    expect(NOT_IN_CART_NAMES, 'catalogue minus the two chosen products leaves four').toHaveLength(4);
    await expect(inventoryPage.items.getByRole('button', { name: 'Remove', exact: true })).toHaveCount(0);

    await test.step('1. Add "Sauce Labs Backpack" and "Sauce Labs Onesie" to the cart', async () => {
      await inventoryPage.addToCart(BACKPACK, ONESIE);
      await inventoryPage.expectCartCount(2);
      for (const name of IN_CART_NAMES) {
        await expect(
          inventoryPage.item(name).getByRole('button', { name: 'Remove', exact: true }),
          `${name} shows Remove`,
        ).toBeVisible();
      }
    });

    await test.step('2. Select "Name (Z to A)"', async () => {
      await inventoryPage.sortBy('za');
      // The sort was applied (before the cart checks, so they cannot pass on an unsorted page).
      await expect(inventoryPage.activeSortOption).toHaveText('Name (Z to A)');
      await expect(inventoryPage.sortSelect).toHaveValue('za');
      await expect(inventoryPage.itemNames.first()).toHaveText('Test.allTheThings() T-Shirt (Red)');
      await expectOnlyChosenProductsInCart(inventoryPage);
    });

    await test.step('3. Select "Price (low to high)"', async () => {
      await inventoryPage.sortBy('lohi');
      await expect(inventoryPage.activeSortOption).toHaveText('Price (low to high)');
      await expect(inventoryPage.sortSelect).toHaveValue('lohi');
      await expect(inventoryPage.itemNames.first()).toHaveText(ONESIE);
      await expectOnlyChosenProductsInCart(inventoryPage);
    });

    await test.step('4. Select "Price (high to low)"', async () => {
      await inventoryPage.sortBy('hilo');
      await expect(inventoryPage.activeSortOption).toHaveText('Price (high to low)');
      await expect(inventoryPage.sortSelect).toHaveValue('hilo');
      await expect(inventoryPage.itemNames.first()).toHaveText('Sauce Labs Fleece Jacket');
      await expectOnlyChosenProductsInCart(inventoryPage);
    });

    await test.step('5. Open the cart', async () => {
      await inventoryPage.openCart();
      // Title FIRST: an item-count check can pass on the wrong page.
      await expect(cartPage.title).toHaveText('Your Cart');
      // Exactly two lines, and each expected product is one of them (order is not a requirement).
      await expect(cartPage.items).toHaveCount(IN_CART.length);
      for (const { name, price } of IN_CART) {
        const line = cartPage.item(name);
        await expect(line, `exactly one cart line for ${name}`).toHaveCount(1);
        await expect(line.getByTestId('inventory-item-price'), `${name} price`).toHaveText(price);
        await expect(cartPage.itemQuantity(name), `${name} quantity`).toHaveText('1');
      }
      await cartPage.expectCartCount(2);
    });
  },
);
