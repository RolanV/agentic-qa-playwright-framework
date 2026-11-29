# QA Re-review: SD-104 Product sorting, reworked SD-T-403, SD-T-406, SD-T-407

Reviewer: QA review agent (advisory only; no sign-off given, no status moved, no tracker write).
Inputs: first review `artifacts/reviews/test-cases-SD-104-reviewed.md`, rewrite inputs `artifacts/test-cases/fixes/SD-T-403|406|407.fix.json` (identical in content to the tracker records), `tracker/stories/SD-104.md`, `tracker/tests/SD-T-403|406|407.json` (all "Review Needed for Manual Test", 0 sign-offs), siblings SD-T-401/402/404/405 (status Automation, specs in `tests/ui/sorting-SD-T-40{1,2,4,5}.spec.ts`).
Note: SD-T-403 and SD-T-407 now have no dataset (`dataset: null` in the fix files); all placeholders are gone.

## 1. Score table (1-5), after rework (first-review score in brackets)

| Test | Title | Precondition | Atomicity | Expected verifiable | Data coverage | Language | Total /30 |
|---|---|---|---|---|---|---|---|
| SD-T-403 | 5 (3) | 5 (3) | 4 (3) | 5 (2) | 4 (3) | 5 (3) | 28 (17) |
| SD-T-406 | 4 (4) | 4 (3) | 3 (2) | 3 (3) | 4 (2) | 4 (4) | 22 (18) |
| SD-T-407 | 4 (4) | 4 (3) | 3 (3) | 4 (4) | 4 (3) | 3 (3) | 22 (20) |

### One-line reasons

**SD-T-403**
- Title 5: "Name sort options order all six products in both directions" now matches the two steps exactly.
- Precondition 5: default order stated, and it names 404/405 as the owner of price sorts, so the scope is explicit.
- Atomicity 4: each step is one select plus one verification; each `expected` bundles two checks (dropdown value and full order, steps 1 and 2). Acceptable, but two assertions per step.
- Verifiable 5: both steps give the complete six-name order, no placeholders, no tie. Z to A (step 1) is the exact reverse of A to Z (step 2).
- Data 4: two directions, all six names. No negative applies; the state-restoring step 2 is non-vacuous now.
- Language 5: Gherkin and steps use the same wording and the same option labels as 401.

**SD-T-406**
- Title 4: clear, "does not reload" is exactly AC3's second half.
- Precondition 4: DevTools console and the "immediately" assumption are stated (good). Does not say which URL or that typing (not pasting) the command avoids the browser paste warning.
- Atomicity 3: steps 1 and 2 are now separate (good), but steps 4 to 7 each combine two actions (select, then run console command; step 4: read URL, then run console).
- Verifiable 3: marker mechanism is exact and the proof statement is explicit (step 2). But steps 5 to 7 only verify the marker; none checks that the list re-ordered, although the Gherkin says "re-ordered every time". Step 1 expected ("The URL is the Products page URL") gives no value.
- Data 4: all four options used (steps 3, 5, 6, 7). Step 3 verifies the re-order for Price (high to low) only.
- Language 4: consistent with the Gherkin. "Marker" is now defined (step 2).

**SD-T-407**
- Title 4: clear.
- Precondition 4: empty cart and default sort pinned; no dataset so no state-between-rows problem.
- Atomicity 3: step 1 still adds two products in one step; step 5 `expected` bundles four checks (two names, two prices, quantity, badge).
- Verifiable 4: concrete and checkable ($29.99, $7.99, quantity 1, badge 2 at step 5). Steps 2 to 4 never confirm that the sort was actually applied (see N3).
- Data 4: three non-default sorts, two products at opposite ends of the A-Z list, cart page now checks quantity and price. Still no add/remove after a sort.
- Language 3: steps 2, 3, 4 carry a word-for-word identical `expected` sentence; reads as copy-paste and makes failures hard to localise in a report.

## 2. Original must-fix tracking

| # | Original must-fix | Status | Evidence |
|---|---|---|---|
| 403-a | Step 2 `expected` was bare `{{order}}`; step 1 `data` was "dataset row" | FIXED | Steps 1 and 2 now carry full literal sentences with the six names; no dataset and no `data` field are needed. |
| 403-b | Rows 3-4 "either order" tie; prose cells with prices | FIXED | Price rows removed; precondition says price sorting belongs to 404/405. No tie in any remaining expected (steps 1, 2). |
| 403-c | Overlap with 402/404/405, vacuous row 1, idempotence step 3 vacuous | FIXED (minor residue) | Scope narrowed to name sorts. Step 2 is a real return trip from Z to A to A to Z. Residue: step 2's six-name order is the same assertion as 402 step 2 (see section 4). |
| 406-a | Step 1 did not say HOW to set a marker; two actions in one step | FIXED | Step 1 is URL only; step 2 gives the exact command `window.__sortMarker = 1`. |
| 406-b | State in step 3 that the marker, not the URL, is the proof | FIXED | Step 2 expected: "the proof of no reload (the URL alone is not...)"; step 4 expected repeats it. |
| 406-c (nice) | No-reload checked for all four options | FIXED for the reload half, NOT FIXED for the re-order half | Marker checked after all four options (steps 4 to 7); re-order only asserted at step 3. |
| 407-a | Dataset row state undefined between rows; step 3 leaves tester on the cart page | FIXED | Dataset removed; one linear flow, cart page opened once at the end (step 5). |
| 407-b | Row 1 selected default option (no-op) | FIXED | Steps 2 to 4 select the three non-default options. |
| 407-c (nice) | Quantities/prices on cart page, not names only | FIXED | Step 5: "$29.99 ... $7.99, quantity 1 each". |
| 407-d (nice) | Sort-then-add/remove | NOT FIXED | No step adds or removes after a sort (still missing scenario M5). |
| 403/407 (nice) | Same placeholder syntax in Gherkin and steps | FIXED (moot) | Placeholders removed entirely. |

## 3. New findings introduced by the rework

**SD-T-406**
- N1 (must-fix, small). Steps 5 to 7 check only the marker. The Gherkin promises "the list is re-ordered every time", but only step 3 asserts a re-order (and only Fleece Jacket first). A sort that silently does nothing would pass steps 5 to 7. Add the expected first product (or the order) to each: Z to A first is `Test.allTheThings() T-Shirt (Red)`, Price low to high first is `Sauce Labs Onesie`, A to Z first is `Sauce Labs Backpack` (all consistent with 403, 404, 405 and 402).
- N2 (should-fix). Steps 4 to 7 combine two actions in each step ("Select X, then run window.__sortMarker"). Step 4 is "Read the URL, then run...". Splitting would double the step count (now seven). Seven steps is long for the claim being tested. Alternative that keeps it short: set the marker once, then use a single "for each option" step with a four-row table in the step text. Judgment call, but be explicit about it; the current form hides which half failed.
- N3 (should-fix). Step 1 expected "The URL is the Products page URL" gives no value to compare; step 4's "unchanged" compares against nothing written down. Say "the tester notes the URL, e.g. ends in /inventory.html" or define step 4 as "equals the URL noted in step 1".
- N4 (minor). Manual-only tooling: the step requires DevTools. Chrome shows a paste warning for console input; tell the tester to type the command. The URL check is intentionally weak (stated in step 2), so keeping it as its own step 1 plus step 4 is low value but harmless.
- N5 (minor). The marker proves no document reload only; a full-page navigation that restores state is not distinguishable. Acceptable for AC3.

**SD-T-407**
- N6 (must-fix, small). Steps 2 to 4 do not confirm the sort was applied. They check only the badge and the Remove/Add buttons. If the dropdown did nothing, the three steps still pass. That makes the test weak as an AC5 check in isolation (sorting tests 401 to 405 do cover the sort itself, so this is not an AC gap, but each case should fail independently). Add one clause per step, for example "dropdown shows Name (Z to A) and Sauce Labs Onesie is listed first" (Z to A, Price low to high: Onesie first, Price high to low: Fleece Jacket first; check against 403/404/405).
- N7 (should-fix). Identical `expected` text in steps 2, 3 and 4. Reword per step once N6 is done (each then differs by dropdown value and first product), or merge the three into one step with a three-row table.
- N8 (should-fix). Step 5 bundles badge, two names, two prices and quantities in one expected. Keep, but note it is five assertions.
- N9 (nice). Sort-then-add/remove still not exercised (M5 in the first review). Unchanged.

**SD-T-403**
- N10 (minor). The title says "all six products" but the checks are order only; fine. Step 1 `expected` bundles two assertions (dropdown value and order); acceptable.
- N11 (minor). "Immediately" (AC3) is not asserted anywhere; same open PO question as before (plan Q1), now stated only in 406's precondition.
- N12 (nice). Product-to-price mapping after a name sort is not checked; belongs to nobody. Low priority.

## 4. Overlap and AC coverage

### Overlap with automated 401, 402, 404, 405

| Check | 401 | 402 | 403 | 404 | 405 | 406 | 407 |
|---|---|---|---|---|---|---|---|
| Four option labels | steps 1-2 | no | no (uses two labels) | no | no | no (uses all four as inputs) | no |
| A to Z full order | no | step 2 | step 2 (restore) | no | no | no | no |
| Z to A full order | no | no | step 1 (unique) | no | no | no | no |
| Price low to high prices | no | no | no | steps 1-4 | no | no (only a click, step 6) | no (only a click, step 3) |
| Price high to low prices | no | no | no | no | steps 1-4 | step 3 first product only | no (only a click, step 4) |
| No page reload | no | no | no | no | no | steps 2-7 (unique) | no |
| Cart unchanged by sort | no | no | no | no | no | no | steps 1-5 (unique) |

Verdict on overlap: acceptable.
- 403 step 2 repeats 402 step 2's six-name order. It is justified as the "restored" assertion; do not drop it, but in the automated spec reuse one constant (`src/data`) rather than a third copy of the list (402 spec already holds the array).
- 406 step 3 (Fleece Jacket first) repeats a single fact from 405 step 2 ($49.99 first). Harmless.
- 407 uses the sort options purely as actions; its oracles (cart) are not tested elsewhere.
- No test is now run three times for the same behaviour, as it was in the first review.

### AC matrix

| AC | Covered by | Double | Gap |
|---|---|---|---|
| AC1 four options | 401 | no | none |
| AC2 default A to Z | 402 | no | persistence not covered (plan Q4, still open) |
| AC3 re-orders immediately, no reload | Re-order: 403 steps 1-2, 404, 405, 406 step 3. No reload: 406 | re-order covered 4 times by design (different options); no-reload once | "Immediately" has no threshold (plan Q1). Re-order for 3 of 4 options inside 406 not asserted (N1) |
| AC4 numeric price sort | 404, 405 | no (403 price rows removed) | tie order of two $15.99 items deliberately unasserted (plan Q2) |
| AC5 sort does not change cart | 407 | no | sort-then-add/remove not covered; sort not asserted applied (N6) |

No AC is uncovered; no AC is redundantly covered beyond the intended AC3 spread.

### Missing scenarios still open
| # | Scenario | AC | Priority |
|---|---|---|---|
| M1 | Tie order of the two $15.99 products, after PO answer | AC4 | Low |
| M2 | Sort persistence after cart navigation / re-login, after PO answer | AC2 | Low |
| M5 | Add/remove a product from a re-sorted list; check the right product is affected, badge and cart page | AC5 | Medium |
| M8 | Timing threshold for "immediately", after PO answer | AC3 | Low |

## 5. Automation feasibility (for the next step)

Existing helpers: `InventoryPage.sortBy(option)` (uses `sortSelect.selectOption`), `InventoryPage.addToCart(...names)`, `BasePage.cartBadge` (`shopping-cart-badge`, with a count-check helper in `BasePage`), sort options locator. Check for a Cart page object before writing a new one (rule 6).

**SD-T-403, fully automatable.**
- Steps 1 and 2: `inventory.sortBy('Name (Z to A)')`, then `expect(sortSelect).toHaveValue('za')` and `expect(productNames).toHaveText([...six names])`. Reuse the name array constant already in the 402 spec (move to `@data/*` if not there).
- Reverse list can be derived (`[...names].reverse()`) but keep the literal expected list from the tracker to avoid circular logic.
- Not manual-only anywhere.

**SD-T-406, automatable with a wording gap.**
- Step 2: `await page.evaluate(() => { (window as any).__sortMarker = 1; })`. Steps 4 to 7: `expect.poll(() => page.evaluate(() => (window as any).__sortMarker)).toBe(1)` after each `sortBy`.
- Steps 1 and 4: store `page.url()` in a variable in step 1 and `await expect(page).toHaveURL(stored)` in step 4; the tracker says "the Products page URL" without a value, so the spec must derive it (no hardcoded URL, rule 3).
- Stronger oracle available that the manual test cannot use: `page.on('framenavigated')` or `page.waitForRequest` filter on document requests, assert zero after each select. Adding it is allowed as an extra assertion, but it must not replace the marker (tracker steps map 1:1).
- The tracker wording "DevTools console" is manual-only; in code it becomes `page.evaluate`. The precondition "DevTools console is open" is not translatable and should be treated as informational. If the human reviewers want the tracker text to match the automation exactly, reword in this review round, because after sign-off a change resets sign-offs.
- Steps 5 to 7: the marker assertions pass without a re-order check (N1); the spec must not invent assertions the tracker does not have (rule 1/2 spirit). Fix N1 in the tracker first.
- Seven `test.step`s mapped 1:1 per CLAUDE.md.

**SD-T-407, automatable.**
- Step 1: `inventory.addToCart('Sauce Labs Backpack', 'Sauce Labs Onesie')`, badge `toHaveText('2')`, `getByTestId('remove-sauce-labs-backpack')` and the onesie one visible.
- Steps 2 to 4: loop-free but three `test.step`s calling one local helper `expectCartStateUnchanged()` (badge 2, the two `remove-*` test ids visible, the other four `add-to-cart-*` visible). This answers the repeated-text complaint on the code side.
- Step 5: open cart, assert two rows, names, prices ($29.99, $7.99), quantity 1 each, badge 2. Needs a Cart page object with item name/price/quantity locators (verify it exists in `src/pages` before creating one).
- Test data: names are fixed catalogue products, not factory data, same as 401 to 405 (accepted precedent). Standard user fixture, empty cart is the fresh-login state; cart badge `toBeHidden` check is optional pre-step.

## 6. Verdict per test

| Test | Verdict | Reasons |
|---|---|---|
| SD-T-403 | **READY FOR SIGN-OFF** | All three original must-fixes resolved (steps 1, 2 literal; no tie; scope narrowed, step 2 a real return trip). Residue only: bundled assertions per step and one shared constant with 402 for automation. "Immediately" remains untested by every test (PO question). |
| SD-T-406 | **CHANGES REQUESTED** | Original must-fix items fixed, but the rewrite left steps 5 to 7 with no re-order assertion (N1) while the Gherkin claims one; step 1 and step 4 have no concrete URL (N3); each of steps 4 to 7 is two actions (N2). Small edit, then ready. |
| SD-T-407 | **CHANGES REQUESTED** | Original must-fix items fixed, but steps 2 to 4 never verify that the sort was applied (N6) and repeat one sentence three times (N7). Small edit, then ready. Sort-then-add/remove (N9) is a nice-to-have, can be a separate test. |

Honest note: the rework was largely good. 403 is clean. 406 and 407 each need one small edit before the automation step, because the automated specs must follow the tracker text 1:1 and would otherwise inherit the weak oracles.

## 7. Draft comment to the author

> Thanks for the rework. The first-review must-fix items are resolved in all three tests: 403 is now a clean two-step name-sort test with literal expected results, 406 gives the exact marker command and says why the URL alone is not proof, and 407 is a single linear flow with non-default sorts and a cart-page check of names, prices and quantity.
>
> **SD-T-403:** no blocking issues. Nice-to-have: nothing for the tracker; the automation should reuse the name list constant from the 402 spec.
>
> **Must-fix (blocks sign-off)**
> 1. **SD-T-406, steps 5, 6, 7:** each checks only `window.__sortMarker`. The Gherkin says the list is re-ordered every time, but nothing asserts it. Add the first product per option: Name (Z to A) starts with `Test.allTheThings() T-Shirt (Red)` (step 5), Price (low to high) starts with `Sauce Labs Onesie` (step 6), Name (A to Z) starts with `Sauce Labs Backpack` (step 7).
> 2. **SD-T-407, steps 2, 3, 4:** these do not confirm the sort was applied, and the expected text is identical in all three. Add the dropdown value and the first product per step (Z to A: Test.allTheThings() T-Shirt (Red); low to high: Sauce Labs Onesie; high to low: Sauce Labs Fleece Jacket), which also makes the three steps distinct.
>
> **Should-fix**
> - **SD-T-406, steps 1 and 4:** give a concrete URL expectation (or write "equals the URL noted in step 1") so the comparison has a reference value.
> - **SD-T-406, steps 4 to 7:** each combines two actions; split them or state in the step that the check is part of the same action, so a failure can be located.
> - **SD-T-407, step 1:** adds two products in one step; consider two steps.
>
> **Nice-to-have**
> - 407: a separate test for sort-then-add/remove (checks the right product is affected after re-ordering).
> - Open PO questions still unaddressed by any test: "immediately" threshold, $15.99 tie order, sort persistence.
> - 406 precondition: say to type, not paste, the console command (browser paste warning).

## 8. Human actions remaining (agents cannot do these)

I have not signed off anything, moved any status, or edited any tracker record. For each test they accept (403 after no changes; 406 and 407 after the author applies the edits above and re-submits), three humans must sign off: **Primary QA, Developer, Second QA**. Each runs the `signoff` tracker command themselves with the `!` prefix in the Claude Code prompt (agents are blocked from it by design). The move from "Review Needed for Manual Test" to Manual, and any later move to Automation In Progress, is also a human action via `npm run tracker -- move`. Edits to 406 and 407 go through `npm run tracker -- update` with human approval, and any edit resets existing sign-offs.
