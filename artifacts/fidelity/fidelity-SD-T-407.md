# Fidelity SD-T-407 (review mode, spec and src not edited)

Spec: tests/.temp/test-SD-T-407-changing-the-sort-does-not-change-the-cart-content.spec.ts
Run: `--repeat-each=3` -> 4 passed (1 setup + 3 spec), green. Lint not verifiable (tests/.temp is eslint-ignored).

## Step comparison
| Tracker step | Spec step | Assertions for the tracker "expected" | OK |
|---|---|---|---|
| Precondition | outside test.step | title Products, badge 0, dropdown A to Z, select value az, names == catalogue, derived others == 4, zero Remove buttons | OK (see Q7) |
| 1 Add Backpack + Onesie; badge 2, both Remove | "1. Add ..." | addToCart, expectCartCount(2), Remove visible on BOTH chosen cards (loop) | OK |
| 2 Z to A; dropdown, Red T-Shirt first, badge 2, Remove only on two, other four Add | "2. Select ..." | active-option text, select value za, first name exact, helper | OK |
| 3 Price low to high; Onesie first | "3. ..." | same pattern, first = Onesie | OK |
| 4 Price high to low; Fleece Jacket first | "4. ..." | same pattern, first = Fleece Jacket | OK |
| 5 Open cart; exactly Backpack $29.99 + Onesie $7.99, qty 1, badge 2 | "5. Open the cart" | cart title first, items count 2, per product: 1 line, price exact, quantity exact '1', badge 2 | OK |

## Questions 1 to 4
| Q | Scenario | Catching assertion | Proof |
|---|---|---|---|
| 1 | Sort does nothing (dropdown unchanged), steps 2/3/4 | activeSortOption toHaveText("Name (Z to A)" / "Price (low to high)" / "Price (high to low)") and sortSelect toHaveValue | RUN for step 2 (mutation: sortBy replaced by a no-op; failed with Expected "Name (Z to A)", Received "Name (A to Z)"); steps 3/4 by reasoning (same code) |
| 1 | Dropdown changes but list does not | itemNames.first() toHaveText: step 2 Red T-Shirt (default first is Backpack), step 3 Onesie, step 4 Fleece Jacket. First product differs at every step, so a no-op at any step fails at that step | Reasoning only |
| 2 | Sort ADDS an item | badge 3 (expectCartCount(2)); page-wide Remove count 3 vs 2; the formerly Add card fails "Add to cart visible" | Reasoning only |
| 2 | Sort REMOVES one | badge 1; Remove count 1; chosen card "Remove visible" fails | Reasoning only |
| 2 | Sort DUPLICATES (qty 2) | Inventory page has no quantity; badge would be 3, caught there. If badge stayed 2, step 5 quantity toHaveText('1') and cart lines count 2 catch it | Reasoning only |
| 3 | Helper passing wrongly | Every negative (toHaveCount(0)) is paired with a positive on the same card: card count 1 + opposite button visible; page-wide Remove count is a positive count of 2; badge assertion first. On a wrong page card count 1 would fail | Reasoning only |
| 4 | Wrong first product | first-name assertions above | Reasoning |
| 4 | Wrong cart price / qty not 1 | price toHaveText exact per line, itemQuantity toHaveText('1') (exact full text) | Reasoning |
| 4 | Title before items | cartPage.title toHaveText('Your Cart') precedes item assertions | Read in code |

## Answers 5 to 7
5. NOT_IN_CART_NAMES = PRODUCT_NAMES_A_TO_Z minus the two chosen names; spec asserts `toHaveLength(4)` (synchronous expect, in precondition). If a seventh product appears in the shop: the precondition `itemNames toHaveText([...six names])` fails on count (fails loudly, not silently); if the catalogue is updated to seven, the length-4 assertion fails (derived list would be 5). Either way a human must revisit the test, which is intended. Reasoning only.
6. `itemQuantity(name)` = `this.item(name).getByTestId('item-quantity')`: sound. Scoped to the cart line, uses the testid locator style (getByTestId, same as the rest of CartPage), returns Locator without logic, JSDoc present. Passing run shows the testid exists and holds "1".
7. Precondition gaps (minor): (a) it sits outside test.step, so a precondition failure is not attributed to a numbered step (acceptable; keeps the 1:1 step mapping). (b) It asserts zero Remove buttons and badge 0 but does not assert "Add to cart" on all six; zero Remove plus badge 0 covers an empty cart, so this is cosmetic. (c) Step 1 asserts Remove on both chosen products (yes) and badge 2. Not covered by the tracker either: nothing beyond that.

## Findings
- No weakening: no regex, no soft asserts, no catch, no conditionals, no skip. All expectations exact text.
- Minor: step 5 reads `inventory-item-price` with a raw getByTestId in the spec (no CartPage price accessor); allowed locator style, but a `CartPage.itemPrice(name)` would be more consistent with the new itemQuantity.
- Minor: the repeated per-step cart check is a spec-local helper; acceptable and documented.
- Re-review N6 (sort silently doing nothing) is CLOSED: dropdown label, select value and exact first product asserted before the cart check in each step; no-op mutation was run and failed at the right assertion.
- Mutation hygiene: one temp file created in tests/.temp, deleted in the same command; `ls` afterwards shows only the real spec.
- Tracker file tracker/** not touched.

VERDICT: FIXED
