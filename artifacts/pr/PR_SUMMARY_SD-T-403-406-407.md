Title: [Automated Tests] SD-T-403, SD-T-406, SD-T-407: SD-104 product sorting, the last three tests

## What
Automates the last three manual tests of story SD-104 (product sorting). With this PR every test in the tracker is automated.
- **SD-T-403** (AC1/AC3): the two name sorts. Selects Name (Z to A) and Name (A to Z) and asserts the exact six-name order, the dropdown label and the select value each time, then proves the round trip (the original order is restored, and the Z to A order is its exact reverse). The tracker's Z to A literal is pinned and compared with a list derived from a shared module, so a wrong derivation fails inside the test.
- **SD-T-406** (AC3): changing the sort does not reload the page. A marker is set on the page exactly once (step 2) and then only read, through a retrying poll, after each of the four sorts; the URL is compared with the value stored at step 1; an extra check records main-frame navigations. Each sort also proves the list was re-ordered (first product, label, select value), so "no reload" cannot be confused with "the sort did nothing".
- **SD-T-407** (AC5): changing the sort does not change the cart. Each sort step first proves the sort was applied, then checks the cart is unchanged (badge 2, Remove only on the two chosen products, Add to cart on the other four, none of them showing both). Step 5 opens the cart and checks its title, two lines, prices and quantity 1.

The manual tests were reworked after a first review, re-reviewed, and two weaknesses were fixed in the tracker before sign-off: 406 steps 5 to 7 did not assert the re-order, and 407 steps 2 to 4 did not prove the sort was applied (see the re-review in `artifacts/reviews/`).

Open product owner questions are visible in the code and not asserted: the "immediately" time limit, sort persistence, and the order of the two equal-priced products (covered by SD-T-404/405).

## Tracker
| Test | Story | Task | Priority | Steps |
|---|---|---|---|---|
| SD-T-403 [UI][Sorting] Name sort options order all six products in both directions | SD-104 | AT-403 | Medium | 2 |
| SD-T-406 [UI][Sorting] Changing the sort does not reload the page | SD-104 | AT-406 | Medium | 7 |
| SD-T-407 [UI][Sorting] Changing the sort does not change the cart contents | SD-104 | AT-407 | Medium | 5 |

Current tracker state: tests "Automation In Progress", tasks "IN PROGRESS". They move to "Automation" and "DONE" at close-out, after this PR is open.

## Changes
| File | Change |
|---|---|
| `tests/ui/sorting-SD-T-403.spec.ts` | New spec, 2 tracker steps mapped 1:1 to `test.step` |
| `tests/ui/sorting-SD-T-406.spec.ts` | New spec, 7 tracker steps 1:1 |
| `tests/ui/sorting-SD-T-407.spec.ts` | New spec, 5 tracker steps 1:1 |
| `src/data/catalogue.ts` | **New shared module** (scope note: needed by SD-T-403 and SD-T-407, so it must ship with them): the six product names once, Z to A derived by reversing a copy. Reference data, not random factory data |
| `src/pages/CartPage.ts` | +5 lines, additive: `itemQuantity(name)`. Nothing renamed or removed |
| `tracker/tests/SD-T-403\|406\|407.json`, `tracker/tasks/AT-403\|406\|407.json` | Sign-offs, the two re-review edits (406, 407), status moves and the three new tasks |
| `artifacts/fidelity/fidelity-SD-T-403\|406\|407.md` | Independent fidelity audits |
| `artifacts/reviews/test-cases-SD-104-rereviewed.md`, `artifacts/test-cases/fixes/SD-T-406.fix2.json`, `SD-T-407.fix2.json` | The re-review and the fix inputs applied through the tracker `update` command |
| `artifacts/pr/PR_REVIEW_SD-T-403-406-407.md`, `artifacts/pr/PR_SUMMARY_SD-T-403-406-407.md` | Self-review (PASS, no must-fix) and this summary |
| `.claude/agent-memory/**` | Lessons recorded by the automation and fidelity agents |

## Evidence
- 9/9 passing for these three tests with `--repeat-each=3` (3 tests x 3 runs; the login setup test is not counted).
- Full suite after the shared changes: 28/28 passed.
- Fidelity: `VERDICT: FIXED` for each of the three. The audits proved by runs that the tests fail when the app is wrong, for example: the page reloads (the marker reads `undefined` while the URL check still passes), the sort does nothing (dropdown or list unchanged), a swapped name in the shared list, a third product added to the cart after a sort.
- Self-review: `REVIEW: PASS`, no must-fix findings (`artifacts/pr/PR_REVIEW_SD-T-403-406-407.md`).
- `npm run check` (lint, typecheck, tracker validation, 10 tracker and gate tests, 7 hook tests) and `npm run format:check` pass. The typecheck covers all three new specs.
- Each spec passed the promotion gate: ESLint with the sandbox ignore lifted, then 3 consecutive green runs.

## Follow-ups (not in this PR)
- SD-T-402 still keeps its own copy of the six names; a small refactor PR should make it import `src/data/catalogue.ts` and keep its tracker literal.
- The promotion gate should also run Prettier and the typecheck: both tools skip the gitignored `tests/.temp/` sandbox (three of these specs needed a formatting fix after promotion).

## How to run
```bash
npx playwright test --grep "@SD-T-403|@SD-T-406|@SD-T-407"
```

## Checklist
- [x] Specs green locally with `--repeat-each=3` (9/9 passing)
- [x] Fidelity reports: `VERDICT: FIXED` (artifacts/fidelity/)
- [x] Self review: `REVIEW: PASS` (artifacts/pr/)
- [x] Tracker steps map 1:1 to `test.step()`; no weakened assertions
- [x] ID-first titles, `@regression` + `@<ID>` tags, tracker annotation
- [x] Page objects / fixtures reused; new locators live in `src/pages`; shared reference data lives in `src/data`
- [x] No `waitForTimeout`, `force: true`, `test.only`, hardcoded URLs or credentials
- [x] `npm run check` passes
- [x] Nothing from `tests/.temp/` committed
