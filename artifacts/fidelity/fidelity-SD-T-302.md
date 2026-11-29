# Fidelity report SD-T-302 (review mode, spec not edited)

Spec: tests/.temp/test-SD-T-302-each-required-information-field-is-validated.spec.ts
Data: tests/.temp/test-SD-T-302.data.json (identical to the tracker dataset, 3 rows)
Run: `--repeat-each=3` gave 10 passed (1 setup + 9 tests = 3 rows x 3 repeats).

## Step comparison

| Tracker step | Spec step | Assertion for the "expected" | OK |
|---|---|---|---|
| 1. Fill every field except {{field}} -> Form is partially filled | `1. Fill every field except {{field}}` | other two fields toHaveValue(typed value), omitted field toHaveValue(''), error toBeHidden | yes |
| 2. Click Continue -> Error "{{error}}" is shown | `2. Click Continue` | `error` toHaveText(row.error) (exact full text) | yes |
| 3. Look at the page -> stays on "Checkout: Your Information" | `3. Look at the page` | title toHaveText, URL ends in checkout-step-one.html, not step-two, Continue visible | yes |

## Questions 1, 3, 4

| Q | Scenario | Caught by | Proof |
|---|---|---|---|
| 1 | Row "First Name" expecting "Last Name is required" | step 2 toHaveText(row.error): exact match, the app would show "First Name is required" so it fails | reasoning only (toHaveText with a string is an exact full match) |
| 3 | App shows no error | step 2 toHaveText fails (element missing) | reasoning |
| 3 | Error for a different field | step 2 exact text differs | reasoning |
| 3 | Same error for all three fields | two of three rows fail (each row has its own text) | reasoning |
| 3 | Continue navigates to overview despite empty field | step 2 (error missing) and step 3 (title, URL, not step-two) fail | reasoning |
| 4 | Typo in dataset field name | `fieldKey()` throws with the known fields listed; failure happens at test start, inside the test, so it is red, never silent | reading only (no run: scratch copy cannot resolve the repo aliases without editing config; not run) |

## Answers
(2) Step titles with literal `{{field}}` / `{{error}}`: acceptable under the 1:1 rule, since the numbers and wording match the tracker exactly, and the row values are in the test title. Recommendation: still interpolate (e.g. `1. Fill every field except ${row.field}`) because the step number and intent are unchanged and the report then shows the row in the step tree. The impact is readability only, low to medium; it is not a fidelity defect. Optional improvement.
(5) The extras (omitted field empty, filled fields hold values, error hidden before Continue, URL still step one) are acceptable. They make "Form is partially filled" and "stays on the form" concrete and do not contradict the tracker. The error-hidden check relies on SauceDemo not showing an error on load, which held in all runs.
(6) The precondition block is outside any test.step. Acceptable: the tracker keeps it as a precondition, not a step, and it is asserted (not assumed), so 1:1 step mapping is preserved. It would be slightly nicer in a labelled helper or a `Precondition` step, but not required.
(7) Gaps: none against the tracker's expected results. All 3 dataset rows are executed (3 tests per run, confirmed in the run output). Dataset is read from the JSON, with no retyped copies; random data comes from `buildCheckoutInfo`; no hardcoded URLs or credentials (URL assertions are relative regex only). Title starts with the ID, tags `@regression @SD-T-302`, tracker annotation present, step labels numbered.

## Findings
- No weakened assertions, no soft asserts, no catch/conditional skips, no fixme.
- Minor: placeholders not interpolated in step titles (see 2).
- Minor: field-error text is not tied to AC2 in a second place, but the dataset equals the AC2 texts verbatim.
- Not proven by run: Q1, Q3, Q4 negatives (reasoning/reading only).
- Lint could not be verified (tests/.temp is eslint-ignored).

VERDICT: FIXED
