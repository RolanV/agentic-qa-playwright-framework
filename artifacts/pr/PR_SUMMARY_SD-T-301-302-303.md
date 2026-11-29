Title: [Automated Tests] SD-T-301, SD-T-302, SD-T-303: SD-103 checkout (purchase flow, field validation, overview totals)

## What
Automates the three signed-off manual tests for story SD-103 (checkout), the last group of signed-off tests that was still manual.
- **SD-T-301** (`@smoke`, AC1/AC3/AC5): a standard user buys two products end to end and sees "Thank you for your order!". The empty-cart precondition is asserted, the overview must list exactly the two products with their catalogue prices, and after the order the badge is gone **and** the cart page lists zero items (a small addition beyond the tracker step that follows the gherkin "the cart is empty"; see the fidelity report).
- **SD-T-302** (AC2): each required field is validated. One data-driven test with a 3-row dataset (First Name, Last Name, Postal Code) becomes three Playwright tests; each row can only pass with its own field's exact error text.
- **SD-T-303** (AC3/AC4): overview totals. The expected item total, tax and total are computed independently in integer cents from the catalogue prices, and the tracker's literal values ($79.98, $6.40, $86.38) are pinned as well, so a drift in either the app or the test's arithmetic fails the test.

Open product owner questions are visible in the code and not asserted: the story gives no rounding rule for tax (no real cart can produce a half cent at 8%), and the live form shows one error at a time in a fixed order.

## Tracker
| Test | Story | Task | Priority | Steps |
|---|---|---|---|---|
| SD-T-301 [UI][Checkout] Standard user completes a purchase of two products | SD-103 | AT-301 | Critical | 5 |
| SD-T-302 [UI][Checkout] Each required information field is validated | SD-103 | AT-302 | High | 3 (+ 3 dataset rows) |
| SD-T-303 [UI][Checkout] Overview totals are calculated correctly | SD-103 | AT-303 | High | 5 |

Current tracker state: tests "Automation In Progress", tasks "IN PROGRESS". They move to "Automation" and "DONE" at close-out, after this PR is open.

## Changes
| File | Change |
|---|---|
| `tests/ui/checkout-SD-T-301.spec.ts` | New spec, 5 tracker steps mapped 1:1 to `test.step` |
| `tests/ui/checkout-SD-T-302.spec.ts` | New data-driven spec, 3 tracker steps 1:1, one test per dataset row |
| `tests/ui/test-SD-T-302.data.json` | The dataset (identical to the tracker's); the spec reads it, nothing is retyped |
| `tests/ui/checkout-SD-T-303.spec.ts` | New spec, 5 tracker steps 1:1 |
| `src/pages/CheckoutPage.ts` | +17 lines, additive: `overviewItem(name)` and `field(key)`. Nothing renamed or removed |
| `scripts/tracker.test.ts` | **Scope note: not a checkout test.** +14 lines in the test setup only: the unit tests now reset the checkout fixtures (SD-T-301..303 `Manual`, AT-301..303 `TO DO`) in their throwaway tracker copy. Without it, the task-board unit test failed as soon as AT-301 moved, which would have turned the required CI check red. Found by the PR review (see below) |
| `tracker/tests/SD-T-301\|302\|303.json`, `tracker/tasks/AT-301\|302\|303.json` | Status moves made during Step 5 (approved at each prompt) |
| `artifacts/fidelity/fidelity-SD-T-301\|302\|303.md` | Independent fidelity audits |
| `artifacts/pr/PR_REVIEW_SD-T-301-302-303.md`, `artifacts/pr/PR_SUMMARY_SD-T-301-302-303.md` | Self-review (CHANGES REQUIRED, fixes applied, re-review PASS) and this summary |
| `.claude/agent-memory/**` | Lessons recorded by the automation and fidelity agents |

## Evidence
- 15/15 passing for these three tests with `--repeat-each=3` (SD-T-301 x3, SD-T-302 three rows x3, SD-T-303 x3; the login setup is not counted).
- Full suite after the page-object change: 25/25 passed.
- Fidelity: `VERDICT: FIXED` for each of the three (`artifacts/fidelity/`). The audits showed (by reasoning, and for SD-T-302 and SD-T-303 by scratch runs) that the tests fail when the app is wrong: a wrong confirmation text, a wrong field's error, a wrong tax, total or item total, and an app and calculation that drift together.
- Self-review: first pass `CHANGES REQUIRED` (a unit test depended on live tracker data, and one spec was not Prettier-formatted; both would have failed CI), fixed with `/fix-review`, second pass `REVIEW: PASS` (`artifacts/pr/PR_REVIEW_SD-T-301-302-303.md`).
- `npm run check` (lint, typecheck, tracker validation, 10 tracker and gate tests, 7 hook tests) and `npm run format:check` pass.
- Each spec passed the promotion gate: ESLint with the sandbox ignore lifted, then 3 consecutive green runs.

## How to run
```bash
npx playwright test --grep "@SD-T-301|@SD-T-302|@SD-T-303"
```

## Checklist
- [x] Specs green locally with `--repeat-each=3` (15/15 passing)
- [x] Fidelity reports: `VERDICT: FIXED` (artifacts/fidelity/)
- [x] Self review: `REVIEW: PASS` after one fix round (artifacts/pr/)
- [x] Tracker steps map 1:1 to `test.step()`; no weakened assertions
- [x] ID-first titles, `@smoke` / `@regression` + `@<ID>` tags, tracker annotation
- [x] Page objects / fixtures reused; new locators live in `src/pages`
- [x] No `waitForTimeout`, `force: true`, `test.only`, hardcoded URLs or credentials
- [x] `npm run check` passes
- [x] Nothing from `tests/.temp/` committed
