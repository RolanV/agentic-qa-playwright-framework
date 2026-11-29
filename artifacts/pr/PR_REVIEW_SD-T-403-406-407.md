# PR review (batch): SD-T-403, SD-T-406, SD-T-407 (story SD-104, product sorting, last three tests)

Scope: three promoted specs and two shared additions.
- `tests/ui/sorting-SD-T-403.spec.ts` (80 lines): name sorts in both directions, round trip (`@regression`)
- `tests/ui/sorting-SD-T-406.spec.ts` (138 lines): changing the sort does not reload the page (`@regression`)
- `tests/ui/sorting-SD-T-407.spec.ts` (141 lines): changing the sort does not change the cart contents (`@regression`)
- `src/data/catalogue.ts` (new): the six product names once (A to Z, Z to A derived by reversing a copy), reference data, not factory data
- `src/pages/CartPage.ts` (+5 lines): `itemQuantity(name)`

Inputs: `tracker/tests/SD-T-403|406|407.json`, `artifacts/fidelity/fidelity-SD-T-403|406|407.md`, `artifacts/reviews/test-cases-SD-104-rereviewed.md`.

## Checklist

### Correctness and fidelity
- [x] Every tracker step has a `test.step` with a real assertion, and each fidelity report says FIXED.
  - SD-T-403: tracker has 2 steps; steps at lines 44 and 62. `VERDICT: FIXED`.
  - SD-T-406: tracker has 7 steps; steps at lines 92, 98, 107, 111, 119, 124, 129. `VERDICT: FIXED`.
  - SD-T-407: tracker has 5 steps; steps at lines 90, 101, 110, 118, 126. `VERDICT: FIXED`.
- [x] No weakened assertions. Exact name lists, labels, select values and first products are asserted with retrying `toHaveText` / `toHaveValue`. The audits showed (by runs for the key cases) that the tests fail when the app is wrong: a sort that does nothing, a Z to A order that is wrong, a swapped shared catalogue, a page reload (marker `Expected 1, Received undefined`, with the URL check still passing), and a cart that changes. A pattern search for `toBeTruthy`, `.catch(`, `.soft`, `.only` found nothing in any of the three specs.
- [x] The re-review's must-fix items (SD-T-406 first product per sort; SD-T-407 prove the sort was applied) are carried into the code: 406 steps 5 to 7 and 407 steps 2 to 4 each assert the first product, label and select value.

### Framework conventions
- [x] ID-first titles, `@regression` + `@SD-T-40x` tags (403 line 29, 406 line 70, 407 line 75), tracker annotations (lines 30, 71, 76). Tags match the tracker labels (all three carry `regression`).
- [x] Fixtures and page objects used. No raw selectors in the specs. The new locator method lives in `src/pages/CartPage.ts`; the six names live in `src/data/catalogue.ts`.
- [x] `getByTestId` / `getByRole` locators. No XPath or CSS chains (search for `.locator(`, `xpath`, `nth-child` found nothing).
- [x] Web-first assertions; the marker is read through a retrying `expect.poll`. No `waitForTimeout`, `force: true`, `test.only`, `page.pause` (search found nothing).
- [x] No hardcoded URLs or credentials (search for `http(s)://` found nothing). SD-T-406 stores `page.url()` at step 1 and compares at step 4; it asserts only the relative `/inventory.html` ending.
- [x] The no-reload marker is set exactly once (step 2) and every other use is a read-only read (confirmed by reading `setMarkerOnce` and `readMarker` in the spec).

### Hygiene
- [x] `npm run lint`, `npm run typecheck`, `npm run validate` pass (23 test tags across 13 specs all resolve to tracker tests). `npm run check` passes (10 tracker and gate tests, 7 hook tests). `npm run format:check` passes.
- [x] Typecheck covers the three new specs (3 of 3 in the TypeScript file list); this matters because `tests/.temp/` is not covered (see nice-to-have 2).
- [x] Nothing from `tests/.temp/` is staged (0 staged files); the sandbox holds only `.gitkeep`.
- [x] Shared code is additive and backwards compatible: one new `readonly`-style method in `CartPage` and one new data module; nothing renamed or removed. Full suite after the change: 28 of 28 passed.
- [x] Formatting: three promoted specs (403, 406, 407) had been unformatted, because Prettier silently ignores the gitignored sandbox. Found by running the gates before this review and fixed with `prettier --write` (line wrapping only); the three specs then re-ran green (10 of 10 with the login setup).

## Findings

**Must-fix:** none.

**Nice-to-have / follow-ups**
1. **Duplicate list in SD-T-402.** It still has its own `EXPECTED_DEFAULT_ORDER` copy of the six names. Acceptable now (402 is merged and pins its own tracker literal; a catalogue change would fail both tests loudly with array diffs). Do a small separate refactor PR to import `PRODUCT_NAMES_A_TO_Z`, keeping the tracker literal pinned, rather than touching a finished test here.
2. **The promotion gate is blind to its sandbox in two more ways.** `promote-test` lints (added earlier) but does not run Prettier (Prettier skips gitignored files) or the typecheck (`tsconfig` include patterns skip dot-folders). Recommend adding both to the gate in a small PR.
3. SD-T-407 step 5 reads the cart price with a raw `getByTestId('inventory-item-price')` in the spec; a `CartPage.itemPrice(name)` would match `itemQuantity`. Cosmetic.
4. Precondition assertions sit outside `test.step` in all three specs (not numbered tracker steps); a precondition failure is not attributed to a step.
5. SD-T-406: the tracker precondition "DevTools console is open" is manual-only and is documented in a comment; "immediately" is untimed (open product owner question); the `framenavigated` extra check does not see same-document navigations (not reloads); one type-only `import type { Page }` differs in style from the siblings.
6. Open product owner questions, visible in the code and not asserted: tie order of the two $15.99 products (covered by 404/405), sort persistence, and the "immediately" time limit.

## Scope for the branch step
Stage by name, never `git add -A`:
- the three specs: `tests/ui/sorting-SD-T-403.spec.ts`, `tests/ui/sorting-SD-T-406.spec.ts`, `tests/ui/sorting-SD-T-407.spec.ts`
- **the shared pieces the specs depend on:** `src/data/catalogue.ts` (new, untracked) and `src/pages/CartPage.ts`. Missing either one would break the specs on a clean checkout.
- the artifacts: `artifacts/fidelity/fidelity-SD-T-403|406|407.md`, `artifacts/reviews/test-cases-SD-104-rereviewed.md`, `artifacts/test-cases/fixes/SD-T-406.fix2.json`, `artifacts/test-cases/fixes/SD-T-407.fix2.json`, `artifacts/pr/PR_REVIEW_SD-T-403-406-407.md`, `artifacts/pr/PR_SUMMARY_SD-T-403-406-407.md` (to be written)
- `.claude/agent-memory/**`
- the tracker records changed during the work: `tracker/tests/SD-T-403|406|407.json` (sign-offs, updates, status) and `tracker/tasks/AT-403|406|407.json` (new tasks)

The batch branch `test/SD-104-sorting-rest-batch` already exists and is checked out; the branch-creation step is skipped.

REVIEW: PASS
