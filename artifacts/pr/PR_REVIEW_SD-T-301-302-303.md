# PR review (batch): SD-T-301, SD-T-302, SD-T-303 (story SD-103, checkout)

Scope: three promoted specs, one data file and additive page-object methods.
- `tests/ui/checkout-SD-T-301.spec.ts` (81 lines): complete a purchase of two products (`@smoke`)
- `tests/ui/checkout-SD-T-302.spec.ts` (93 lines) and `tests/ui/test-SD-T-302.data.json`: each required field is validated (3 dataset rows, 3 tests)
- `tests/ui/checkout-SD-T-303.spec.ts` (137 lines): overview totals are calculated correctly (`@regression`)
- `src/pages/CheckoutPage.ts` (+17 lines): `overviewItem(name)` and `field(key)`

Inputs: `tracker/tests/SD-T-301|302|303.json`, `artifacts/fidelity/fidelity-SD-T-301|302|303.md`.

## Checklist

### Correctness and fidelity
- [x] Every tracker step has a `test.step` with a real assertion, and each fidelity report says FIXED.
  - SD-T-301: tracker has 5 steps; steps at lines 38, 43, 50, 64, 69. `VERDICT: FIXED`.
  - SD-T-302: tracker has 3 steps and a 3-row dataset; steps at lines 63, 77, 83, one test per row. `VERDICT: FIXED`.
  - SD-T-303: tracker has 5 steps; steps at lines 81, 86, 104, 119, 127. `VERDICT: FIXED`.
- [x] No weakened assertions. Exact texts and prices are asserted with retrying `toHaveText` / `toHaveCount`; the totals test pins the tracker literals and computes the expected values independently in integer cents (the SD-T-303 audit proved by scratch runs that a wrong tax, total, item total, or a drifted rate fails). A pattern search for `toBeTruthy`, `.catch(`, `.soft`, `.only` found nothing in any of the three specs.
- [x] The dataset file `tests/ui/test-SD-T-302.data.json` is identical to the tracker dataset (3 rows) and the spec reads it, with no retyped copies.

### Framework conventions
- [x] ID-first titles (301 line 22, 302 line 38, 303 line 55), tags (301 `@smoke` line 24; 302 and 303 `@regression` lines 40 and 57), tracker annotations (lines 25, 41, 58). Tags match the tracker labels (301 carries `smoke`).
- [x] Fixtures and page objects used. No raw selectors in the specs. The two new locator helpers live in `src/pages/CheckoutPage.ts`.
- [x] `getByTestId` / `getByRole` locators. No XPath or CSS chains (search for `.locator(`, `xpath`, `nth-child` found nothing).
- [x] Web-first assertions. No `waitForTimeout`, `force: true`, `test.only`, `page.pause` (search found nothing).
- [x] No hardcoded URLs or credentials (search for `http(s)://` found nothing). Random valid data comes from `buildCheckoutInfo()`.

### Hygiene
- [x] `npm run lint`, `npm run typecheck`, `npm run validate` pass. Validation reports 20 test tags across 10 specs all resolving to tracker tests.
- [x] Nothing from `tests/.temp/` is staged; the sandbox holds only `.gitkeep`.
- [x] Page-object change is additive and backwards compatible. Full suite after the change: 25 of 25 passed.
- [ ] **`npm run check` passes: NO** (see must-fix 1).
- [ ] **`npm run format:check` passes: NO** (see must-fix 2).

## Findings

### Must-fix (blocks the PR; CI would fail on both)

1. **A unit test depends on live tracker data and now fails.**
   - `scripts/tracker.test.ts` line 79, test "task board moves in order and records comments": it fails at line 80 (`assert.equal(cli('move', 'AT-301', 'DONE').ok, false)`; actual `true`, expected `false`).
   - Cause: the test uses task AT-301 as a fixture and assumes it is `TO DO`. In this batch AT-301 is `IN PROGRESS` (and will be `DONE` after close-out), so `IN PROGRESS -> DONE` is a legal move and the first assertion breaks. The test copies the real tracker, so any status change to AT-301 breaks it.
   - Impact: `ci.yml` line 34 runs `npm run test:unit`, so the `Lint · typecheck · tracker · hooks` required check would go red.
   - Note: the same class of fragility was fixed twice before (SD-T-4xx records, AT-4xx tasks). The cause this time is AT-301.
   - Fix: make the test independent of the live status, for example by resetting AT-301 in the throwaway copy to `TO DO` with an empty history in the test setup (`before`). This touches `scripts/tracker.test.ts`, which is outside the checkout tests; it is a small, necessary scope addition and should be called out in the PR description.

2. **`tests/ui/checkout-SD-T-303.spec.ts` is not Prettier-formatted.**
   - Line 69: `expect(formatCents(EXPECTED_SUBTOTAL_CENTS), 'computed item total vs tracker literal').toBe(TRACKER.subtotal);` is over the 110-character limit; Prettier wants the `.toBe(...)` argument on its own line.
   - Impact: `ci.yml` line 31 runs `npm run format:check`; the same required check would fail.
   - Fix: `npx prettier --write tests/ui/checkout-SD-T-303.spec.ts` (formatting only, no behaviour change).

### Nice-to-have
1. SD-T-301, step 5 goes beyond the tracker step (it also opens the cart and asserts zero items, per the gherkin "the cart is empty"). The fidelity audit accepted it and recommends a human add a step 6 to the tracker so the manual and automated tests match. Tracker edits to a signed-off test are human-gated; left as is.
2. SD-T-302 step titles keep the literal tracker placeholders (`{{field}}`); the row values are in the test title. Faithful to the 1:1 rule; interpolating `${row.field}` would read better in reports.
3. Precondition assertions sit outside `test.step` in all three specs. Acceptable (not numbered tracker steps), at the cost of a precondition failure not being attributed to a step.
4. SD-T-303 `getAmounts()` reads values once with no retry; each call is preceded by a retrying `toHaveText` on the same value, so it is safe in the current order.
5. Observations to raise with the product owner (not defects): the live checkout validates one field at a time in a fixed order; the app now shows a "Generate PDF order" button on the order-complete page (no test case); the Checkout button stayed enabled on an empty cart after an order (unverified, could be a new test case); the story gives no rounding rule for tax (no real cart can produce a half cent at 8%).

## Scope note for the branch step
Intended in this PR: the three specs, the data file, `src/pages/CheckoutPage.ts`, the three fidelity reports, this review and the PR summary, `.claude/agent-memory/**`, and the tracker moves for SD-T-301 to 303 and AT-301 to 303. Must-fix 1 adds `scripts/tracker.test.ts`. The branch `test/SD-103-checkout-batch` already exists and is checked out.

REVIEW: CHANGES REQUIRED

---

## Fixes applied (by /fix-review)

| Must-fix | What changed | Where |
|---|---|---|
| 1. Unit test depended on live tracker data (AT-301 status) | The test setup now resets the checkout fixtures in the throwaway tracker copy to their seeded state (SD-T-301..303 = `Manual`, `automation: null`; AT-301..303 = `TO DO`, empty comments and history). The tests themselves are unchanged; they no longer depend on whatever status the real tracker holds. The real tracker is never touched (AT-301..303 still `IN PROGRESS` after the run). | `scripts/tracker.test.ts` lines 33 to 43 (reset block in `before`) |
| 2. SD-T-303 spec not Prettier-formatted | `npx prettier --write` wrapped the over-long `.toBe(...)` argument onto its own lines. Formatting only, no change in behaviour or assertions. | `tests/ui/checkout-SD-T-303.spec.ts` lines 69 to 71 |

Rules respected: no assertion weakened, no tracker step title changed, no test logic changed.

Re-verification after the fixes:
- `scripts/tracker.test.ts`: 9 of 9 pass (including the previously failing "task board moves in order and records comments").
- The three checkout specs with `--repeat-each=3`: 16 of 16 pass = 15 test runs (SD-T-301 x3, SD-T-302 three dataset rows x3 = 9, SD-T-303 x3) plus the login setup.
- `npm run lint`, `npm run typecheck`, `npm run validate` pass; `npm run check` passes (10 tracker and gate tests, 7 hook tests); `npm run format:check` passes.
- Full suite: 25 of 25.

Scope note updated: this PR now also changes `scripts/tracker.test.ts` (test setup only). The PR description should say so.

**Status: fixes applied, re-review pending.** The verdict above stands until `/pr-review` is run again.

---

## Re-review (second pass, after /fix-review)

Every check below was re-run from scratch; the fixes were not taken on trust.

### The two previous must-fix items
- [x] **Must-fix 1 (unit test depended on live tracker data): fixed.** `scripts/tracker.test.ts` lines 33 to 43 reset SD-T-301..303 to `Manual` and AT-301..303 to `TO DO` inside the throwaway tracker copy. `npm run check` now reports 10 of 10 tracker and gate tests and 7 of 7 hook tests passing, with no failures. The real tracker was not touched by the run (AT-301, 302, 303 still `IN PROGRESS`).
- [x] **Must-fix 2 (SD-T-303 spec not formatted): fixed.** `tests/ui/checkout-SD-T-303.spec.ts` lines 69 to 71 now wrap the `.toBe(...)` argument; `npm run format:check` reports "All matched files use Prettier code style!". The spec grew from 137 to 139 lines (formatting only).

### Full checklist, re-verified
- [x] Steps and fidelity: SD-T-301 steps at lines 38, 43, 50, 64, 69 (5 of 5); SD-T-302 steps at lines 63, 77, 83 (3 of 3, one test per dataset row); SD-T-303 steps at lines 83, 88, 106, 121, 129 (5 of 5). All three fidelity reports end `VERDICT: FIXED`.
- [x] Tags and annotations unchanged and correct (301 `@smoke` line 24; 302 and 303 `@regression` lines 40 and 57; annotations lines 25, 41, 58).
- [x] No banned patterns in any of the three specs (searched file by file, each search ran on a real file): no `waitForTimeout`, `force: true`, `test.only`, `page.pause`, hardcoded URLs, XPath/CSS chains, `toBeTruthy`, `.catch(`, `.soft`.
- [x] Dataset file identical to the tracker dataset (3 rows).
- [x] `npm run lint`, `npm run typecheck`, `npm run validate` pass (20 test tags across 10 specs all resolve to tracker tests); `npm run check` passes; `npm run format:check` passes.
- [x] Full suite after the page-object change: 25 of 25 passed.
- [x] Nothing from `tests/.temp/` is staged (0 staged files); the sandbox holds only `.gitkeep`.

### Remaining findings
Must-fix: none. The nice-to-have items from the first review stand unchanged (SD-T-301 step 5 goes beyond the tracker step and a human may add a tracker step 6; literal `{{field}}` placeholders in SD-T-302 step titles; precondition assertions outside `test.step`; `getAmounts()` read without retry but always after a retrying assertion; product-owner observations).

### Scope for the branch step (updated)
Stage by name, never `git add -A`:
- the three specs and the data file: `tests/ui/checkout-SD-T-301.spec.ts`, `tests/ui/checkout-SD-T-302.spec.ts`, `tests/ui/checkout-SD-T-303.spec.ts`, `tests/ui/test-SD-T-302.data.json`
- `src/pages/CheckoutPage.ts`
- `scripts/tracker.test.ts` (test setup fix; explain in the PR description)
- `artifacts/fidelity/fidelity-SD-T-301|302|303.md`, `artifacts/pr/PR_REVIEW_SD-T-301-302-303.md`, `artifacts/pr/PR_SUMMARY_SD-T-301-302-303.md` (to be written)
- `.claude/agent-memory/**`
- the tracker moves already made: `tracker/tests/SD-T-301|302|303.json`, `tracker/tasks/AT-301|302|303.json`

The branch `test/SD-103-checkout-batch` already exists and is checked out; the branch-creation step is skipped.

REVIEW: PASS
