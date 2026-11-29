# Fidelity: SD-T-303 (review mode, spec not edited)
Spec: tests/.temp/test-SD-T-303-overview-totals-are-calculated-correctly.spec.ts
Run: --repeat-each=3 -> 3/3 green (plus setup).

## Step comparison
| # | Tracker step / expected | Spec step | Assertion(s) | OK |
|---|---|---|---|---|
| 1 | Add Backpack + Fleece Jacket / Badge shows 2 | `1. Add ...` | addToCart; expectCartCount(2) | yes |
| 2 | Checkout with valid info to Overview / both products, $29.99 and $49.99 | `2. Go through Checkout ...` | titles Your Cart / Your Information / Overview; overviewItems count 2; per product count 1 + price toHaveText exact | yes |
| 3 | Item total $79.98 | `3. Read Item total` | toHaveText "Item total: $79.98"; cents == 7998; == sum of displayed lines | yes |
| 4 | Tax $6.40 | `4. Read Tax` | toHaveText "Tax: $6.40"; cents == 640 | yes |
| 5 | Total $86.38 | `5. Read Total` | toHaveText "Total: $86.38"; cents == 8638; total == subtotal+tax (page) | yes |

Traceability: title starts with SD-T-303, tags @regression + @SD-T-303, tracker annotation present, steps numbered. Labels ui/checkout/regression/calculation: only @regression is a tag (matches repo convention). Data: buildCheckoutInfo() factory; no URLs/credentials.

## Q1-Q3
| Scenario | Catching assertion | Independent of page? | Proof |
|---|---|---|---|
| Tax shown $6.41 | step 4 toHaveText "Tax: $6.40" (cents check would also) | yes (literal) | RUN: failed at step 4 |
| Total shown $86.39 | step 5 toHaveText "Total: $86.38" | yes | RUN: failed at step 5 |
| Item total shown $79.99 | step 3 toHaveText "Item total: $79.98" | yes | RUN: failed at step 3 |
| Spec and app drift together (rate 10%, constant updated, tracker literal kept) | module guard throws (literal $6.40 != $7.80) | yes | RUN: load-time throw, "No tests found" |
| Spec drifts incl. literals, app unchanged | step 4 literal vs page | yes | RUN: failed at step 4 (Expected $8.00, Received $6.40) |
Page-vs-page only: lines-sum == subtotal (step 3), subtotal+tax == total (step 5). Everything else is vs a constant/literal. Experiments used scratch copies with a DOM-mutating init script (under scratchpad, nothing in repo changed).

## Q4 guard
Sound: pure deterministic arithmetic on constants, cannot throw spuriously (every term is a literal; toFixed on integer/100 values is exact to 2dp here). Drawbacks: a load-time throw fails the whole file as an error with "No tests found" (proven), not a red test with an ID, and it duplicates what the in-test literal assertions already catch (the toHaveText literals fire alone if the computation drifts). Recommendation: acceptable, but better to move it into the test as `expect(formatCents(EXPECTED_TAX_CENTS)).toBe(TRACKER.tax)` etc. (inside a step or a leading "precondition" check) so a failure is attributed to SD-T-303 in the report. Non-blocking.

## Q5 arithmetic
2999+4999=7998; 7998*0.08=639.84 -> Math.round = 640 (no near-half case, so float representation of 0.08 is irrelevant); total 8638. formatCents: 7998/100=79.98 -> toFixed(2) "79.98"; 640 -> "6.40"; 8638 -> "86.38" (guard confirms). toCents(79.98)=Math.round(7997.999..)=7998, fine. money() regex captures up to 2 decimals; OK. Proven by green runs (guard passes, literals match page).

## Q6 rounding
Acceptable. Story says "rounded to cents" without a mode; 639.84 is not near a half, and with the catalogue prices (whole cents) a half-cent exactly requires subtotal*8 = x.5 mod 100, which is possible in general (e.g. subtotal 0.0625 multiples are not) but not for this cart. Asserting only the tracker case is fine; note rounding mode is unspecified in the story (info finding, possible spec question for the product owner).

## Q7 precondition
Outside any test.step but asserts empty state (title Products, badge 0, both Add buttons visible), consistent with SD-T-301. Acceptable, minor. Gaps, small:
- Badge-0 check: expectCartCount(0) relies on hidden badge; the add-button visibility is the stronger proof. Fine.
- Step 2 lists both products with prices, but does not assert the overview lines contain ONLY those two in a specific order (order not required by tracker); count 2 + per-name count 1 covers it. No gap.
- No assertion that item names text appear besides the filter (the filter itself is by exact name), fine.

## Findings
- None blocking. No weakening, no soft asserts, no conditionals, no catch blocks, no raw selectors in the spec (page object adds getByTestId).
- Minor: guard location (Q4); precondition outside a step; getAmounts() reads textContent once (non-retrying) but is always preceded by a retrying toHaveText on the same locator, so no race (3/3 green).
- Lint not verifiable (tests/.temp ignored).

VERDICT: FIXED
