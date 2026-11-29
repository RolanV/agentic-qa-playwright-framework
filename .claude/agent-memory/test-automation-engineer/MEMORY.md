# test-automation-engineer — lessons learned
Read at the start of every run; append 1–3 short lessons at the end. Keep it under 50 lines.

- SauceDemo exposes `data-test` on every interactive element; config sets `testIdAttribute: 'data-test'` → use `getByTestId`.
- Product cards contain more than one button; scope with `item(name).getByRole('button', { name: 'Remove' })`.
- Cart badge is absent (not "0") when the cart is empty → assert `toBeHidden()` (see `BasePage.expectCartCount`).
- Checkout money labels look like `Item total: $39.98`, `Tax: $3.20` → parse with `CheckoutPage.money()`.
- UI tests start logged in via storageState; login specs must reset it with `test.use({ storageState: { cookies: [], origins: [] } })`.
- Sort dropdown: native `<select data-test="product-sort-container">` (values az/za/lohi/hilo); its visible label is `data-test="active-option"` → `InventoryPage.activeSortOption`.
- Price sorts have a $15.99 tie (Bolt T-Shirt, Red T-Shirt); tie order is an open PO question → assert prices/relative positions, never the tie's name order.
- For order checks: first a web-first `toHaveText([...])` on the list (waits for re-render), then read `getPrices()`/`getNames()` for numeric/position asserts.
- Name sorts: for the 6-product catalogue, default `[...names].sort()` (code-unit) == `localeCompare('en')`; prefer code-unit (locale-independent). They diverge only on mixed case/punctuation (e.g. 'a' vs 'B').
- Text-sort trap, descending: `['$..'].sort().reverse()` = `$9.99 $7.99 $49.99 $29.99 $15.99 $15.99` → for hilo, "Bike Light after both $15.99" + "Onesie last" are the discriminating checks.
- "X is last" steps: use web-first `itemNames.last()`/`itemPrices.last()` `toHaveText`, plus `item(name).getByTestId('inventory-item-price')` to tie the name to its price.
- Default-state tests (no `sortBy()`): fresh context = no sort chosen (not persisted); assert both `activeSortOption` label and `sortSelect` `toHaveValue('az')`.
- Sort options: `InventoryPage.sortOptions` = `sortSelect.getByRole('option')` (a11y name "Sort products"); native options resolve without clicking → "open the dropdown" = assert select visible+enabled, never fake a click.
- List-content checks: pair `toHaveCount(n)` with `toHaveText([...])` (array = exact length + order + full text, retrying); count alone misses misspelled/re-ordered items.
- Checkout overview reuses `inventory-item` / `-name` / `-price` ids → `CheckoutPage.overviewItem(name)`; when order isn't required, assert `overviewItems` count + each `overviewItem(name)` count 1 + its price.
- `toHaveCount(0)` passes on ANY page with no items → assert the page `title` first (e.g. "Your Cart") before an empty-list check.
- Live SauceDemo is an SPA: deep links (`/cart.html`) answer HTTP 404 then render client-side; navigate via UI (`openCart()`) where possible, never assert response status. Complete page now has a "Generate PDF order" button; empty cart link a11y name = "Cart, empty".
- Checkout step-one validation is sequential, ONE error at a time: First Name → Last Name → Postal Code (all empty shows only First Name). A per-field row must fill the other two, or it tests the wrong message. URL stays `/checkout-step-one.html`.
- Dataset specs: map tracker field labels → `CheckoutInfo` keys via a lookup that throws on unknown labels; `CheckoutPage.field(key)` gives the input for `toHaveValue`. Mutation check = throwaway copy + swapped-error JSON in tests/.temp (temp testDir), run, then delete.
- Totals specs: compute the expected values in integer cents from catalogue constants, pin the tracker literals with exact `toHaveText('Tax: $6.40')`, and add a load-time guard that throws if the two disagree. A load-time throw stops the WHOLE run, so run mutation copies one at a time.
- Tax math: every catalogue price ends in .99, so for n items the raw tax cents end in .92/.84/.76/.68/.60/.52. Rounding always goes up and truncation is always one cent lower. A true half-cent case can't happen at 8% (8×cents mod 100 is always a multiple of 4), so the PO's half-cent rounding question can't be observed in SauceDemo.
- Overview label ids (live-verified): `subtotal-label` "Item total: $X", `tax-label` "Tax: $X", `total-label` "Total: $X". Call `getAmounts()` only AFTER the web-first `toHaveText`, because it reads once and doesn't retry.
