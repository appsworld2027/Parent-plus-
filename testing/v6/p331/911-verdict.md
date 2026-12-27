# P331: #911, the small faults and C3 (P327)

Reviewed 27 Dec 2026: `v6/bl-screens` = **`0117ee52e`**, against `1784f001b`. A verdict counts only for this commit. Fictional data only; nothing hosted was touched.

## May it go into `v6/backlog-1`? **CHANGES NEEDED.** One line, and one conflict; the rest is right

**B1 (must).** `testing/v6/compare.ts:45`. Four tests of `testing/v6/parts.spec.ts` fail: here, and on GitHub in `v6-screens (6)`, so `ready-to-merge` is red.
- They say: missing button "Next class, open plan"; not in V6: button "Next class, in 2 h 10 m 00 s, Mon, 4 – 5 PM, 6 students · course confirmed, open plan".
- **Why:** the new line gives V6's band its longer name only when the whole phone (`#p1`) is measured. `parts.spec.ts` cuts the band out first and measures `#cut`. The app is right; the test tool is only half changed.
- **Repair, tried in my own copy and not pushed:** `if (root === '#p1' || root === '#cut')` and the selector `'#p1 .nxc, #cut .nxc'`. Then `parts`, `names-seen` and `pixels` give 61 of 61.
- See it: `npm run test:v6 -- testing/v6/parts.spec.ts`

**B2 (must, at the join).** `testing/QA_SESSION_STATE.md` conflicts with `v6/backlog-1` = `7cdf0cfab` (P330's results are in it). It is the only file that does.

## Is the comparison with V6 weaker now? **No**
- Its new name is made from the words V6 itself draws on the band, in their order, plus "open plan". It takes nothing from the app. Every seen word, place, colour and picture is compared as before.
- I made the app wrong in three ways and ran `today.spec.ts` each time: the old short name, "6 students" left out, day and clock in the wrong order. Red each time.
- What it can no longer see: a change of V6's own hidden name for this one band. The prototype is locked, so that is acceptable and stands in 05-DECISIONS section 24.
- `pixels.ts` (`schedule.spec.ts:14`): no limit is wider. Before, a photograph could borrow its height from an earlier test; now only from the other half of its own comparison. The cause named is the real one. `schedule.spec.ts` passes.

## The other parts
| Part | Verdict |
|---|---|
| **C3**, shared sign-in on GitHub | Right. One switch now sets both the tests and the app, so half a setting cannot happen. 68 of 68 here (2.1 minutes) and on GitHub (2.3 minutes, whole job 4.4 of its 15). `app-builds` is in `ready-to-merge`; it may be missing only for documents. Permissions and other jobs unchanged. "offline" matches four files on purpose |
| **13450**, languages keep their capital | Right |
| **504**, names hold the words that are seen | Right in the app and the parent app |
| **W4**, a comma between two days | Right. The 70 sentences of `v64/sentences.json` read as before, none different |
| **W4**, "at Riya home" | Right as far as it goes, and never looser than before |

## Findings that do not block
| | Sev. | What |
|---|---|---|
| F1 | S3, older | A child's name still stays in the place when words follow or come before: "at Riya's home in Kothrud", "at Riya home, Kothrud", "at Riya's old home", "at my student Riya home". Same on `1784f001b`. I did not follow who reads the place afterwards |
| F2 | S4 | `SOMEONES_HOME`: `\b` does not know accents, so "Théa home" ends in the ordinary word "a" and the name stays. `(?<!\p{L})` and `(?!\p{L})` in place of `\b` would do |
| F3 | S4 | A hall called "Happy Home" is now "Home". It follows the ruling (rather leave out than keep); the coach sees it before saving |
| F4 | S4 | CI-12 would not notice `continue-on-error` or `if:` on the new step, nor a later test file that reads the switch and has no "offline" in its name |
| F5 | S4 | The band's name now holds the running seconds. Whether a screen reader repeats them while it stands there can only be heard on a phone |

## Ran by me on `0117ee52e`
Type check clean; 832 unit tests (week, week-read, checks, wording) and 776 component tests (`V6*`) pass; browser: 153 tests of five files, 149 pass, the 4 of B1 fail; 68 of 68 in shared mode. GitHub: every other part green.

## When does it become a YES?
When the new commit differs only by B1's line, the join with `v6/backlog-1` and documents, and `ready-to-merge` is green on it, I need no second read. F2 may come along; then send it to me.

## NOT RUN
The whole suites here (GitHub ran them); real phone, screen reader, real Safari; the server function `week-read` with its new rule (not deployed); anything hosted.

# Second read: `36c39cbb8`: **YES**, once `ready-to-merge` is green on it

27 Dec 2026. Read: the code difference from `0117ee52e`. The verdict counts only for this commit.
- B1 closed: the longer name is given wherever V6's band stands (`.nxc`, a class only the prototype has), the cut-out part included. B2 closed by the join.
- CI-12 now also finds a test file that reads the switch and is not in the job (part of F4). Nothing else in `src`, `supabase`, `.github` or the tests changed.
- NOT RUN by me on this commit: any suite. GitHub was still running when this was written, so its green is the condition.
