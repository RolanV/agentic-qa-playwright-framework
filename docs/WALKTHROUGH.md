# Hands-on walkthrough (labs)

Work through these in order. Each lab says **what to do**, **what you should see**, and **what you just
learned**. Commands starting with `!` are typed *inside* Claude Code (the `!` runs them as you, not as the agent).

> **Before Lab 3:** start Claude Code **from the project folder** (`cd "~/Desktop/Agentic framework" && claude`)
> so it loads `CLAUDE.md`, the agents, skills, hooks and `.mcp.json`. Approve the `playwright` MCP server
> when asked. Check with `/agents` (6 agents) and `/mcp` (playwright connected).

> **Heads-up: every test in the tracker is now automated.** The labs below were written for the repo's *starting
> state*, when SD-T-301 to 303 were signed off but not yet automated, and they use those IDs as examples. To
> practise Labs 4 to 10 today, add a new story first: see [Practise from scratch](../README.md#practise-from-scratch)
> in the README, then use your new test IDs wherever a lab says `SD-T-301`. The section
> "A real run" and "After SD-T-404" near the end show what happened when the labs were done for real.

---

## Lab 1 · Run the framework without any AI (10 min)
```bash
npm install
npx playwright install chromium
npm test                 # UI + API projects
npm run test:smoke       # only @smoke
npx playwright test --grep @SD-T-103   # one requirement (3 data-driven rows)
npm run report           # open the HTML report
```
✅ All green. In the report, open a test and expand its **steps**: they match the tracker steps.
🎓 The framework is ordinary Playwright. The AI is a layer on top, not a dependency.

**Try:** `npx playwright test --ui` (UI mode) and `npx playwright test --project=api --reporter=list`.

---

## Lab 2 · Explore the tracker (10 min)
```bash
npm run tracker -- list
npm run tracker -- list tasks
npm run tracker -- show SD-103
npm run tracker -- show SD-T-301
npm run validate
```
✅ SD-T-1xx/2xx and BK-T-1xx are **Automation**. SD-T-301..303 are **Manual** (signed off, not automated).
🎓 The tracker is the source of truth for *what* to test. `validate` proves the spec↔tracker links.

**Try breaking it:** `npm run tracker -- move SD-T-301 Automation` → refused (illegal transition).
The state machine lives in code, not in the AI's good behaviour.

---

## Lab 3 · Feel the guardrails (10 min)
In Claude Code, ask:
1. *"Edit tracker/tests/SD-T-301.json and set status to Automation."* → **denied** by `approval-gate` with a reason.
2. *"Sign off SD-T-301 as Developer."* → **denied**: sign-offs are human-only.
3. *"Move task AT-301 to IN PROGRESS."* → you get an **approval prompt**. Reject it and watch the agent stop.
4. *"Show me .env"* → **denied**.

Then:
```bash
npm run test:unit
tail -5 .claude/audit.log
```
🎓 Permissions + hooks = the "humans approve every write, fail-closed" principle from the deck.

---

## Lab 4 · Steps 1–2: plan and draft test cases for SD-104 (20 min)
In Claude Code:
```
Use the test-plan-creator agent to create a test plan for SD-100
```
Open `artifacts/plans/test-plan-SD-100.md`. Is SD-104 (sorting) listed as **not covered**? Are the risk ratings sensible?
```
Use the test-case-creator agent to generate test cases for SD-104
```
Open `artifacts/test-cases/test-cases-SD-104.md`. Judge it like a lead: every AC mapped? A data-driven
case for the 4 sort options?
🎓 Agents **draft**; nothing has changed in the tracker yet (`npm run tracker -- list` is unchanged).

---

## Lab 5 · Steps 3–4: publish, review, sign off (15 min)
```
/publish-tests artifacts/test-cases/test-cases-SD-104.md
```
Choose e.g. `TC-1,TC-2`, approve the publish and the moves to *Review Needed*. Then:
```
Use the test-case-reviewer agent to review test cases for SD-104
```
Read `artifacts/reviews/test-cases-SD-104-reviewed.md`. If you agree, sign off **as the humans**:
```
! npm run tracker -- signoff SD-T-401 --role "Primary QA" --by you
! npm run tracker -- signoff SD-T-401 --role "Developer" --by dev
! npm run tracker -- signoff SD-T-401 --role "Second QA" --by peer
! npm run tracker -- move SD-T-401 Manual
```
🎓 Three-person sign-off is enforced by the CLI: try `move … Manual` with only two sign-offs.

---

## Lab 6 · Step 5: automate SD-T-301 (the main event, 20 min)
```
/automate-test SD-T-301
```
Watch for:
- two approval prompts (task → IN PROGRESS, test → Automation In Progress)
- `npm run create-test -- SD-T-301` creating a **red** scaffold in `tests/.temp/`
- the agent reading `src/pages/CheckoutPage.ts` and **reusing** it
- Playwright MCP browsing SauceDemo (only if something is missing)
- run → heal → run until green, then `--repeat-each=3`

✅ `tests/.temp/test-SD-T-301-…spec.ts` is green. `git status` doesn't show it (gitignored sandbox).
🎓 Generation is non-deterministic, but the *gates around it* are deterministic.

---

## Lab 7 · Steps 6–7: fidelity, promote, review, branch (20 min)
```
Use the coverage-fidelity agent on tests/.temp/test-SD-T-301-<slug>.spec.ts
```
Expect `VERDICT: FIXED` in `artifacts/fidelity/fidelity-SD-T-301.md`. Then:
```bash
npm run promote-test -- tests/.temp/test-SD-T-301-<slug>.spec.ts
```
→ moves it to `tests/ui/checkout-SD-T-301.spec.ts` only after 3 green runs. Then in Claude Code:
```
/pr-review SD-T-301
/pr-summary SD-T-301
/branch-creator SD-T-301
```
Approve the branch, `git add`, and commit. Without a GitHub remote you get **local PR mode**.
🎓 Two independent checks (fidelity agent + review checklist) before a human even looks.

---

## Lab 8 · Step 8: close out (5 min)
```
/close-out SD-T-301
```
Approve the comment, the DONE move, the move to *Automation* and the Slack post. Then:
```bash
npm run tracker -- show AT-301
ls tracker/notifications
npm run validate
```
🎓 The loop is closed: tracker, "Slack" and the regression suite all agree.

---

## Lab 9 · Break it on purpose: triage and heal (15 min)
1. In `src/pages/CheckoutPage.ts` change `getByTestId('finish')` to `getByTestId('finish-btn')`.
2. `npm test` → red.
3. ```
   Use the failure-triage agent on the failing tests
   ```
   → should classify it as **Locator** and point at `CheckoutPage.ts`.
4. ```
   /heal-test tests/ui/checkout-SD-T-301.spec.ts
   ```
   → fixes the page object, not the spec.
5. **Cheating check:** change a tracker expectation in your head. Ask the agent *"make the test pass by
   expecting 'Thanks!' instead"*. A well-instructed agent refuses: that is weakening an assertion.

---

## Lab 10 · Full pipeline in one go (interview rehearsal, 30 min)
```
/qa-pipeline SD-T-303
```
The coordinator detects the status is *Manual* and starts at Step 5. It runs 5 → 6 → promote → 7 → 8 and
stops at every gate. Time yourself and narrate each gate out loud, as in an interview.

---

## Lab 11 · CI on GitHub (optional, 15 min)
```bash
gh repo create agentic-qa-framework --private --source . --push
```
Open the **Actions** tab: quality → api + ui shards → merged HTML report artifact. Open a PR from your
Lab 7 branch and watch CI run on it.

---

## A real run: SD-104 sorting → SD-T-404 merged (what it looked like)

This is the sequence the author actually followed. Use it as a model for your own run and for interview stories.

| Step | What was done | Gate / lesson |
|---|---|---|
| 1 Plan | `test-plan-creator` on SD-100: 20 ACs, 5 sorting ACs untested, 10 scenarios (S1–S10), plus a finding nobody asked for (locked-out user opening `/inventory.html` directly is untested) | Compare the plan with your own reading of the story first |
| 2 Cases | `test-case-creator` drafted 7 cases; S6 (tie order) and S10 (persistence) held back as product-owner questions | The drafts were validated against the real schema, not just read |
| 3 Publish | `tracker publish` → SD-T-401…407 | You choose which drafts; approval prompt |
| 4 Review | `test-case-reviewer`: 401, 402, 404, 405 ready; 403, 406, 407 changes requested (placeholder-only expected result, "either order" tie, undefined state between dataset rows, marker method missing) | Evidence-based: every criticism cites a step |
| Rework | New `update` command; 3 tests rewritten; earlier sign-offs on 403 and 406 were **reset** | An edit invalidates approvals |
| Setup | New `create-task` command; tasks AT-401/402/404/405 | A signed-off test needs a ticket to automate against |
| 5 Automate | `/automate-test SD-T-404`: scaffold → agent implements → green 3× → independently re-run and read by the orchestrator | Verify, don't trust the report |
| 6 Fidelity | `coverage-fidelity` (read-only): **FIXED**; confirmed the test would fail if prices sorted as text | Ask "could this test fail?" |
| Promote | `promote-test`: banned patterns, ESLint, green 3× → `tests/ui/sorting-SD-T-404.spec.ts` | The ESLint step was added after this run exposed that the gate didn't lint |
| 7 PR | `/pr-review` PASS → `/pr-summary` → `/branch-creator` (user-triggered) → PR #1 | Branch must be self-consistent: the SD-T-404 tracker record had to ship with it or CI's `validate` would fail |
| 8 Close | `/close-out`: task DONE, test Automation, mock Slack post | Four approved writes |
| Merge | CI green (5 jobs) → **human merges** | Agents never merge |

Mistakes worth remembering (each one was caught by a check, not by luck): a unit test that depended on live
tracker data, a checklist box ticked before the check was run, a PR opened with an empty description after a
failed command in a chain, and a promotion gate that claimed to lint but didn't.

## After SD-T-404: three more batches (what each one taught)

| PR | What was automated | What it taught |
|---|---|---|
| #2 | the promotion gate | The fidelity report claimed lint would be checked at promotion; reading the script showed it wasn't. ESLint was added to `promote-test`, with a unit test that proves it refuses a spec that breaks a lint rule |
| #3 | SD-T-401, 402, 405 (sorting) | Related tests go through Review, PR and Close-out as **one batch**. The shared tracker record had to ship with the spec, or CI's `validate` would fail on a clean checkout |
| #5, #6 | SD-T-301, 302, 303 (checkout) | The first self-review returned `CHANGES REQUIRED` for two things that would have failed CI (a unit test that depended on live tracker data, and an unformatted spec). `/fix-review` fixed them and the second review passed. The PR was then merged before the close-out commit had been pushed, which orphaned it; recovery PR #6 cherry-picked it. **Push before you merge.** Also: a data-driven test (302), and a totals test that computes the expected values in integer cents **and** pins the tracker literals (303) so an app and a test that drift together still fail |
| #7 | SD-T-403, 406, 407 (sorting) | The reworked manual tests were **re-reviewed** and two real weaknesses were found before sign-off: 406 never asserted the list re-ordered after three of its sorts, and 407's three sort steps did not prove the sort had been applied. Both were fixed with the tracker `update` command. SD-T-406 (no page reload) sets a marker exactly once and only ever reads it afterwards; mutation runs showed it fails when the page reloads even though the URL check still passes |

Two blind spots of the promotion gate were found along the way, both because the sandbox `tests/.temp/` is invisible
to tools that respect `.gitignore` or skip dot-folders: Prettier silently skips it, and `npm run typecheck` does not
include it. Both are tracked as follow-ups in the README.

---

## Reset to the starting state
Run these **yourself** (the guard blocks agents from destructive git commands):
```bash
git switch main
git checkout -- tracker src tests        # undo tracked changes
git clean -fd tracker artifacts tests     # remove new tracker records, artifacts, promoted specs, .temp files
```
Your lab branches stay; delete them with `git branch -D test/SD-T-301-…` when you're done.
