# Fidelity review: SD-T-301 [UI][Checkout] Standard user completes a purchase of two products

> **Provenance note:** the `coverage-fidelity` agent (review mode, read-only) produced this review but did not write the file, saying its standing rules forbid report files. The orchestrating session transcribed the agent's hand-back below. The content is the agent's; only the formatting was adapted. The agent changed no spec or source file (it appended one lesson to its memory file).

Spec: `tests/.temp/test-SD-T-301-standard-user-completes-a-purchase-of-two-products.spec.ts`
Tracker test: SD-T-301 · Story SD-103 (AC1, AC3, AC5)

**Run evidence (proven by a run):** `npx playwright test <spec> --repeat-each=3` gave 3/3 green plus the auth setup (4 passed). Everything under "Would it fail" below is reasoning only; no mutation scratch specs were run.

## Step-by-step comparison

| # | Tracker step / expected | Spec step | Assertion inside the step | Result |
|---|---|---|---|---|
| 1 | Add Backpack and Bike Light / badge shows 2 | `1. Add "Sauce Labs Backpack" and "Sauce Labs Bike Light" to the cart` | `expectCartCount(2)` gives `toHaveText('2')` | ✔ |
| 2 | Open cart, click Checkout / title "Checkout: Your Information" | `2. Open the cart and click Checkout` | Cart title "Your Cart" (AC1 navigation proof), then `toHaveText('Checkout: Your Information')` | ✔ |
| 3 | Enter random valid first name, last name and postal code, Continue / overview lists both products | `3. Enter first name, last name and postal code, then click Continue` | Title "Checkout: Overview"; `overviewItems` `toHaveCount(2)`; per product, `overviewItem(name)` `toHaveCount(1)` and price `toHaveText('$29.99')` / `('$9.99')` | ✔ (goes beyond the tracker: AC3 prices) |
| 4 | Click Finish / header "Thank you for your order!" | `4. Click Finish` | `completeHeader` `toHaveText('Thank you for your order!')` | ✔ |
| 5 | Look at the cart icon / badge no longer shown | `5. Look at the cart icon` | `expectCartCount(0)` gives `toBeHidden()`. Extra: `openCart`, title "Your Cart", `cart.items` `toHaveCount(0)` | ✔ (plus extra) |

- **Order and numbering:** steps are in order, numbered 1 to 5, none merged or skipped.
- **Data:** `buildCheckoutInfo()` supplies random data from the factory.
- **Hardcoded URLs and credentials:** none.
- **Raw selectors in the spec:** none.
- **Traceability:** the title starts with the ID, the tags are `@smoke` and `@SD-T-301`, and the tracker annotation is correct.
- **Weakening:** none found. No soft asserts, no `.catch`, no conditional `isVisible` skips, no `fixme`, no regexes where exact text was specified.
- **Page object change:** `CheckoutPage.overviewItem(name)` is a legitimate extension of the existing page object, using the same pattern as CartPage and InventoryPage.

## Would it fail? (reasoning only, not run)

| Q | Mutation | Fails? | Why |
|---|---|---|---|
| 2 | Header "Thank you for your order" (no "!") or different wording | Yes | `toHaveText('string')` is a case-sensitive exact full-text match (only whitespace is normalised) |
| 4 | Overview lists only one product | Yes | `overviewItems` `toHaveCount(2)` |
| 4 | Wrong product shown | Yes | `overviewItem(name)` uses an exact-name `getByText`, so `toHaveCount(1)` fails for the missing one |
| 4 | Duplicated product | Yes | Total count 2 is satisfied only if the other product is absent, and then `toHaveCount(1)` for the missing one fails |
| 4 | Wrong price | Yes | The price is asserted per line against the literal |
| 4 | Order of lines swapped | No, by design | Order is not a tracker requirement |
| 5 | Badge visible after the order | Yes | `toBeHidden()` |
| 5 | Badge hidden but cart still holds items | Yes, only because of the extra check | `cart.items` `toHaveCount(0)`, guarded by the "Your Cart" title so it cannot pass on the wrong page |

The badge check alone is not sufficient for AC5 "empties the cart". The extra check closes that gap.

## Answers to the specific questions

**(1) Extra check in step 5.** Acceptable. It sits inside step 5, adds no step, only strengthens, and does not contradict the tracker. The gherkin ("And the cart is empty") and AC5 do require cart emptiness, which the tracker step's "badge not shown" does not fully prove. Recommendation: keep it, and have a human amend the tracker with a new step 6 ("Open the cart", expected "Cart lists no items"). Opening the cart is an action, and the 1:1 rule means the spec should then split it into `test.step('6. ...')`. Until the tracker changes, the spec comment already flags the check as beyond the tracker. Tracker edits are human-gated, so nothing was changed.

**(3) Totals.** The test does not cover totals, and that is correct. SD-T-301's tracker steps do not mention totals. AC4 (item total, tax, total) is SD-T-303's job. AC1, AC3 and AC5 are covered. This is not a gap against SD-T-301.

**(6) Precondition block outside `test.step`.** Acceptable, a minor note only. It asserts an honest empty cart (`expectCartCount(0)` plus both "Add to cart" buttons visible), which is stronger than assuming. The cost is that a failure there is not attributed to a step in the report.

**(7) Small gaps (none critical).**
- Step 1 proves the badge count only, not that the two named products are the ones added. The tracker expects only the badge, and step 3 later proves the product names.
- Step 4 does not assert the complete-page title ("Checkout: Complete!") or URL. The tracker does not ask for it.
- The price literals ($29.99, $9.99) are hardcoded in the spec, taken from the catalogue in `tests/context/app-map.md`. Acceptable.
- Lint is not verifiable for `tests/.temp/`, which is eslint-ignored (the orchestrator ran ESLint with the ignore lifted: clean).

**Verdict basis:** all steps and assertions are faithful, the run is green 3/3, and the "no raw selectors" and repeat-each checks both pass. Lint is unverifiable inside the sandbox, so that is 2 of 3 extra checks.

VERDICT: FIXED
