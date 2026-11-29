# Fidelity SD-T-406 (review mode, spec not edited)
Spec: tests/.temp/test-SD-T-406-changing-the-sort-does-not-reload-the-page.spec.ts. Run: --repeat-each=3 green (3/3). Mutation run: page.reload() inserted before step 6 sort in a throwaway copy: FAILED at step 6 marker poll (Expected 1, Received undefined). Copy deleted; ls shows only .gitkeep and the real spec.

## Steps
| Tracker step | Spec step | Assertions | OK |
|---|---|---|---|
| 1 note URL, ends /inventory.html | 1 | toHaveURL(/\/inventory\.html$/), stored, toMatch | yes |
| 2 set marker, console prints 1 | 2 | pre-check undefined; setter returns 1; poll ==1 | yes |
| 3 hilo, Fleece Jacket first | 3 | label, select value, first=Fleece Jacket | yes |
| 4 URL same, marker 1 | 4 | toHaveURL(stored), page.url toBe, poll marker, framenavigated [] | yes |
| 5 za, T-Shirt (Red) first, marker 1 | 5 | label, value, first, marker | yes |
| 6 lohi, Onesie first, marker 1 | 6 | label, value, first, marker | yes |
| 7 az, Backpack first, marker 1 | 7 | label, value, first, marker, navs [], URL | yes |

## Q1-Q4
| Q | Answer | Proof |
|---|---|---|
| 1 reload after marker | Step 3: no marker check there; caught by step 4 marker poll (and by a reload resetting sort to az, first-product check). Step 5/6/7: own marker poll; step 6 proven by run. Step 4 and 7 also framenavigated. Reload during sort: SauceDemo resets to az, so sort assertions fail as well. | step 6 by run; others reasoning (same helper) |
| 2 test re-creating marker | setMarkerOnce called once (step 2). readMarker is a bare property read; no assignment, default, or ?. write. poll and sortAndExpectFirst only call readMarker / sortBy. Pre-check undefined is sound (fresh page after goto; storageState does not carry window props). sortBy is selectOption (change event, SPA); a hidden reload would still wipe the marker. | reasoning + grep of the spec |
| 3 framenavigated | Attached after precondition, main frame only, before step 1. Would miss same-document (pushState/hash) navigation, which is not a reload; misses nothing a reload does (reload is main-frame navigation). Spurious fail unlikely (no navigation after listener). Asserted at steps 4 and 7 only: sufficient since the array is cumulative, 7 covers all; 4 localises early. Not proven by a run (marker caught the mutation first). | reasoning |
| 4 sort does nothing | Step 3/5/6/7: first product changes each step (Backpack, Fleece, T-Shirt, Onesie, Backpack), label and select value also differ, so no-op fails at its own step. Step 7 az after lohi: Onesie first vs Backpack, distinct. No reload vs no-op distinguishable: marker/navs vs list assertions. | reasoning (not mutated) |

## Q5-Q8
5. Sound: stored page.url() compared by exact string; relative /inventory.html regex only; no hardcoded base URL (goto uses baseURL). Minor: toHaveURL(string) with baseURL-relative semantics is fine for absolute string.
6. Acceptable: DevTools precondition informational, documented in header comment. "Immediately" untested, PO question, noted only.
7. Retrying poll vs one-shot read: the marker cannot reappear, so a pass at any time implies it never disappeared; transient reload is impossible to hide. Poll only adds tolerance if the evaluate raced a navigation (errors retried), which would show as undefined anyway. Marginal gap: a read during a context-destroyed retry could pass only after a reload if the marker came back, which nothing does. Tracker steps 3 and 5 to 7 also say sort "with no further action": met. Step 3 has no own marker read (tracker has none either).
8. import type { Page } from '@playwright/test' is type-only and erased; fixtures rule targets runtime test/expect; minor deviation from siblings, acceptable.

## Findings
- No weakened assertions, no hardcoded URLs, traceability complete (ID title, @regression @SD-T-406, tracker annotation, numbered steps).
- Minor: precondition code (goto + default-order asserts) sits outside test.step; extra assertions beyond tracker (labels, select values, framenavigated) are additive.
- Minor: only the step 6 reload mutation was run; other steps by reasoning. Lint not verifiable (tests/.temp eslint-ignored).
- Minor: framenavigated blind to same-document navigations (not reloads).

VERDICT: FIXED
