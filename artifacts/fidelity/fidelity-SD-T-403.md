# Fidelity SD-T-403 (review mode, read-only on spec and src)

Spec: tests/.temp/test-SD-T-403-name-sort-options-order-all-six-products-in-both-d.spec.ts
Shared module: src/data/catalogue.ts
Run: `--repeat-each=3` green (3/3 + setup). Lint not verifiable (tests/.temp is eslint-ignored).

## Step comparison

| Tracker step | Spec step | Assertions for the "expected" | OK |
|---|---|---|---|
| Precondition: Products page, default order A to Z | outside test.step | title "Products"; activeSortOption "Name (A to Z)"; select value "az"; itemNames toHaveText(A to Z array); originalOrder saved | ok (see Q6) |
| 1. Select "Name (Z to A)" - dropdown shows Z to A, six names in listed order | `1. Select "Name (Z to A)"` | sortBy('za'); activeSortOption toHaveText('Name (Z to A)'); select value 'za'; itemNames toHaveText(tracker literal, exact count+order+text); derived list toEqual literal; getNames equals own sort().reverse() | ok |
| 2. Select "Name (A to Z)" - dropdown shows A to Z, original order restored | `2. Select "Name (A to Z)"` | sortBy('az'); label; value 'az'; itemNames toHaveText(A to Z); restoredOrder toEqual originalOrder; zToAOrder toEqual reverse(restoredOrder) | ok |

Traceability: title starts with SD-T-403; tags @regression + @SD-T-403; annotation tracker/SD-T-403; steps numbered 1 and 2; no hardcoded URL or credentials (goto() via baseURL); no soft asserts, no catch, no conditionals, no waitForTimeout.

## Questions 1-3

| Q | Scenario | Caught by | Proof |
|---|---|---|---|
| 1 | Z to A has swapped neighbours | step 1 `itemNames toHaveText(TRACKER_STEP_1_Z_TO_A)` (exact order), and the `sort().reverse()` check | reasoning (array toHaveText is order-exact) |
| 1 | List not reversed at all (stays A to Z) | step 1 label/value pass only if the select changed; toHaveText(literal) fails; reverse check fails | reasoning |
| 1 | A to Z order shown for Z to A | same toHaveText(literal) fails; also step 2 `zToAOrder == reverse(restored)` fails | reasoning |
| 2 | Restore gives a different correct-looking order than original | step 2 `restoredOrder toEqual originalOrder` AND `toHaveText(A to Z)`. Note originalOrder is itself proven equal to the A to Z literal in the precondition, so a different order is also caught by the literal; the round trip is partly redundant but real | reasoning |
| 2 | Label says "Name (A to Z)" but select value wrong | `sortSelect toHaveValue('az')` in step 2 (and 'za' in step 1); activeSortOption alone would not catch it | reasoning |
| 3 | PRODUCT_NAMES_A_TO_Z edited wrongly (two names swapped) | precondition `itemNames toHaveText(A to Z)` fails against the real app; if the app were also changed the same way, step 1 `expect(PRODUCT_NAMES_Z_TO_A).toEqual(TRACKER_STEP_1_Z_TO_A)` fails | RUN (scratch copy with Backpack/Bike Light swapped): red at precondition line 38, diff shows the swapped pair. The step 1 pin is reasoning only |
| 3 | Does the single Z to A literal guard both lists? | Yes: Z_TO_A = reverse(copy of A_TO_Z) and Z_TO_A must equal the literal, so A_TO_Z must equal reverse(literal). Any single edit to A_TO_Z breaks the equality. The A to Z side is therefore pinned indirectly, not by an independent literal. Residual: the spec never compares against a tracker A to Z literal; the pin is "exact reverse of the Z to A literal", which is equivalent for these six unique names | reasoning plus the run above |

## Answers 4-6

(4) Leaving SD-T-402's own EXPECTED_DEFAULT_ORDER copy is acceptable for now (402 is merged, green, and has its own tracker-literal pin). Drift risk: if the catalogue changes (a product added or renamed), 402 fails first or at the same time as 403, since both compare against the live app. 402's failure message is clear (array diff on item names) but does not point at catalogue.ts, and 403 would then fail at the precondition line (also clear diff). Because 402 holds a separate copy, someone could fix catalogue.ts and 403 and leave 402 stale; it would still fail visibly, so the risk is noisy, not silent. Recommendation: do NOT touch 402 in the SD-104 sorting PR for 403. Follow-up owned by the test automation engineer, in the same SD-104 batch only if 402 is re-opened, otherwise a small separate refactor PR ("refactor(sorting): use @data/catalogue in SD-T-402") after the batch merges. Keep the tracker literal pinned in 402 when it is switched, per the catalogue header.

(5) src/data/catalogue.ts is a sensible home: CLAUDE.md says test data lives in src/data and reuse before write; factories.ts is for random data, and the file header states this is fixed reference data, so keeping it out of factories.ts is right. Minor naming nit: `catalogue` (British spelling) vs SauceDemo "inventory"/"products"; `products.ts` or `catalogue.ts` is fine, just keep it consistent (the `@data/*` alias already resolves it, import worked). One wrinkle: `Object.freeze` plus `readonly string[]` is double protection; harmless.

(6) The precondition block outside test.step is acceptable: the tracker states it as a precondition, not a step, and it is more than the tracker requires (it proves default order, label and value, and saves the baseline). Small gap: if the precondition fails the report shows a failure with no step, and the catalogue-vs-app mismatch (as in the scratch run) reports outside any step, so it is not attributed to step 1 or 2. Also, the precondition asserts the A to Z literal that the tracker only states in step 2 expected, which is correct data but means step 2's expected is partly pre-asserted (harmless). Not a blocking gap.

## Findings

- F1 (minor): precondition failures are outside test.step; no blocking effect.
- F2 (minor): header comment says the pin is "compared INSIDE step 1" which is true; but a catalogue change surfaces first at precondition line 38, so the comment's attribution claim is only half true.
- F3 (minor): the A to Z side has no independent tracker literal, only the reverse pin (equivalent here).
- F4 (follow-up): duplicate EXPECTED_DEFAULT_ORDER in SD-T-402 spec.
- F5 (housekeeping): my scratch experiment directory tests/.temp/zz-scratch403/ (cat.ts, mut.spec.ts) could not be deleted because the environment denied the rm command. It must be removed manually: `rm -r tests/.temp/zz-scratch403`.

No weakened assertions, no vacuous passes found.

VERDICT: FIXED
