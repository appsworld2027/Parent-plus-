# Feature Contract: Coach "Needs you" list

Status: approved by founder (Ankit) on 2026-11-21 — pilot feature for the AI Org quality system (AGENTS.md §7A)
Prototype reference: `founders/prototypes/ParentPlus_Coach_Tutor_App.html`, Coach Today screen, section "Needs you" (line ~322)
Roadmap: M2-41 Coach "Today" and "Needs you" list

## Why this feature
Coaches open Today to see what they must do next. Children who have not received feedback for a week quietly fall behind on the
Parent side. "Needs you" puts that work in front of the coach with one tap to act.

## In scope / Out of scope
- In: a "Needs you" section on Coach Today with one real item — children who need feedback — and an "All caught up" state.
- Out (later slices, need their own contracts): trial requests and parent messages (those features don't exist yet);
  fees overdue (needs an agreed definition of "overdue"); load-error state (the shared test fixture cannot yet simulate a
  load failure); attendance metrics tiles.

## Definitions
- **Child who needs feedback:** a student who is not archived, has an enrolment active today in any batch, and has NO
  *recorded* feedback (status "recorded", not draft) naming them as a recipient in the last 7 days (7 × 24 hours).

## Acceptance criteria
| ID | Given (starting situation) | When (user does) | Then (user sees) | Prototype |
|---|---|---|---|---|
| AC-01 | a signed-in coach with an academy | opens Today | a heading "Needs you", placed above "Your teaching workspace" | Needs you section |
| AC-02 | 1 enrolled student (Ria) with no feedback ever | opens Today | one tappable item "1 child needs feedback" with the line "No update for over a week" | star row |
| AC-03 | 2 enrolled students, neither with feedback | opens Today | the item says "2 children need feedback" | star row |
| AC-04 | Ria got recorded feedback today; Zoya has none | opens Today | "1 child needs feedback" (only Zoya is counted) | — |
| AC-05 | Ria (the only student) got recorded feedback today | opens Today | "All caught up" and "New requests will show here"; no feedback item | All caught up |
| AC-06 | Ria has only a draft (not recorded) feedback | opens Today | "1 child needs feedback" (drafts don't count) | — |
| AC-07 | Ria's only recorded feedback is 8 days old | opens Today | "1 child needs feedback" | — |
| AC-08 | besides Ria, an archived student and a student whose enrolment ended | opens Today | "1 child needs feedback" (only Ria is counted) | — |
| AC-09 | the feedback item is showing | taps it | a list headed "Children who need feedback" shows those children; tapping a child opens "Post update" for that child (contract change 6 Dec 2026, founder-requested, QA-DEF-1912) | chevron |
| AC-10 | an academy with no students | opens Today | "All caught up" and "New requests will show here" | All caught up |

## Decisions agents may make alone (no founder needed)
- How the data is loaded, component and file names, caching, and code structure.
- Visual styling, following the prototype's Coach theme (star icon, chevron, card style) via `src/ui/prototypeTheme`.
- Changes to shared test support outside `e2e/acceptance/` if a fixture query is missing — recorded in the Demo Pack.

## Must ask the founder if
- A user-visible behaviour is needed that no AC covers.
- An AC cannot be met as written.
- The change affects money, privacy, child safety, or data that users can't get back.

## Tests
Locked acceptance tests: `e2e/acceptance/coach-needs-you.spec.ts` — one test per AC, titled with its AC ID.

## One Save on Feedback (QA-PC-005, 7 Dec 2026)
**Status: PROVISIONAL (founder-approved direction; the draft mechanism below is AI-drafted, not separately approved).**
Founder decision "A" (7 Dec 2026, in chat to P28): the Feedback screen merges "Save feedback" and "Save draft to workspace" into
one **"Save"**, then **"Review and share"** (spinner while the review loads, built in #392). The v4 prototype has "Save draft" plus
"Publish to parent app"; the founder decision overrides it here. With one Save, how does a draft arise (AC-06 still needs one)?

| Option | What happens | Verdict |
|---|---|---|
| **1. Leaving keeps a draft (Recommended, built)** | "Save" records the note and shows "Review and share". A written note the coach leaves without saving (another tab, Back) is kept in the workspace as a **draft** automatically, from the copy already saved on the phone. If that save fails (offline), the phone copy stays for "Resume". | One button; no lost work; Needs you still lists the child (drafts don't count). |
| 2. Workspace autosave while typing | Every pause in typing saves a workspace draft. | Rejected: many server revisions and conflicts with the one-Save flow. |
| 3. Drafts on the phone only | Only the device draft exists; no workspace draft. | Rejected: AC-06 and other devices lose the draft; history hides unfinished notes. |

Rules kept: a draft is never recorded and never shared; nothing reaches a parent until the coach taps "Review and share" and
confirms; edits the coach chose to discard ("Discard and leave") are not kept; an empty note is not kept.
Session rules (P115 fix, 7 Dec 2026, after the full e2e run found SS-05/06/08 failing): the automatic draft happens **only** when a
signed-in coach moves to another screen inside the app (tab, menu or Back). It never runs on session end (M18 / SIGNED_OUT), on
sign-out or on an academy switch. It never removes the phone copy: that copy stays locked to the coach who wrote it (another
coach signing in parks it), and "Resume" checks it against the workspace draft. Another coach in the same workspace does not see a
colleague's unrecorded draft note in Workspace history (residual risk: the database read rule still lets academy members read drafts;
the screen hides them). If keeping the draft fails, the coach sees a notice with no child content and the phone copy stays.
Tests: `tests/component/FeedbackSingleSave.test.tsx` (FSS-01..11); locked AC-06 now makes its draft by leaving with an unsaved note;
locked SS-05, SS-06, SS-08 pass unchanged.

## Change log
| Date | AC | Change | Founder decision link |
|---|---|---|---|
| 2026-12-07 | AC-04, AC-05, AC-06 (test helper) | `writeFeedback` taps the one "Save"; the draft case leaves Feedback with an unsaved note (QA-PC-005) | Founder "A" in chat to P28, 7 Dec 2026 |
