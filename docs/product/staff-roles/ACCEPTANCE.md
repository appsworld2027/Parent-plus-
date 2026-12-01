# Feature Contract: Coach Plus G7 step 1 — read-only assistant (attendance only)

AI-drafted 30 Nov 2026 under founder direction (AGENTS.md Part 1 and "Founder direction replaces brainstorming approval"); **not separately approved by the founder**. Option B, step 1 of 3. Trace step "Staff and roles" (REQUIREMENTS C2, F04, F27). Used: writing-plans, test-driven-development, verification-before-completion.
Status: step 1 BUILT as candidate `supabase/candidates/202611300079_staff_assistant_attendance.sql` (see Evidence at the bottom for what ran). Steps 2 (invite by link) and 3 (role editing) are NOT built.

## Finding (evidence, unchanged)
- The staff lifecycle exists only as private candidates `202611170015..021` (workspace tables, grants, invites, offers). They expose no public function and no client grant.
- Every application table is guarded by `coach_private.owns_academy` (owner only). Replacing it with a role-aware check across ~25 tables and ~40 functions is an access-control rewrite.

## Decision (recommended option taken)
Option B step 1, built so the owner-only rules are **not touched**: an assistant gets no table access at all, only a few narrow functions (assistant_my_access, assistant_classes, assistant_class_roster, assistant_save_attendance) plus the owner's grant/revoke/list that each re-check an active, unexpired, unrevoked grant for the exact batch. Isolation of the existing app is therefore unchanged. Reversible: drop the 3 new tables and the 7 public functions.
Rejected: A (rewrite owns_academy now: high blast radius on the shared dev database), C (cosmetic list, misleading).
Choices taken inside step 1: the owner adds an assistant by the email of an existing, verified, non-anonymous account (invite links are step 2); a grant lasts 1 to 365 days (default 90) and then fails closed; marking is allowed only for classes starting between 3 days ago and 1 day ahead; an assistant can mark or re-mark attendance but cannot use the owner's "correct with reason" path; at most 20 active assistants per academy and 50 batches per grant.

## What the assistant can do
Sign in, see only the classes of assigned batches in a short window, open a class roster (student first names as stored, current marks), and save attendance (present, late, absent, excused). Nothing else: no fees, parent messages, support cases, contacts, reports, other batches, student ages or safety notes.

## Acceptance criteria (stable IDs; tests in the Evidence list)
| ID | Criterion |
|---|---|
| ST-R1 | An assistant lists, opens and marks attendance only for classes in batches assigned to them. |
| ST-R2 | An assistant has no read or write access to any application table (fees, messages, support cases, students, other batches) and cannot call owner functions; a class of an unassigned batch or another academy is "unavailable". |
| ST-R3 | The owner can remove an assistant; the very next request from the assistant fails (list, roster, save). |
| ST-R4 | Every grant, removal and attendance save by an assistant is logged with actor and time; the log cannot be updated or deleted by anyone (including the owner and service role). Attendance history already records the assistant as the changer. |
| ST-R5 | Only the academy owner can grant or remove. A parent, another academy's coach, a stranger or anon gets "Not available". Targets must be an existing verified non-anonymous account other than the owner; an unknown email gives the same generic answer. |
| ST-R6 | Fail closed: an expired grant, revoked grant, cancelled class, stale revision or changed class context, class outside the marking window, student not enrolled, repeated or invalid mark, or a partial roster each save nothing. |
| ST-R7 | Boundaries: 1 to 50 distinct batches, none archived, all of this academy; 1 to 365 days; at most 20 active assistants; one active grant per person per academy; 1 to 500 marks. |
| ST-R8 | App: the owner sees an "Assistants" card (add by email with batch picks, list with expiry, remove with confirm, error and empty states). A signed-in assistant with no academy sees an attendance-only screen (loading, empty, error, saved states), never the academy setup or owner screens. |

## Risks and traps
- Not run: the preview walk on Vercel, real email-confirmed accounts, Android. Candidate 079 is validated on a disposable PGlite database; applying it to `parentplus-dev` is recorded in `docs/engineering/DATABASE_CHANGES.md`.
- `owns_academy` is deliberately unchanged, so an assistant cannot be shown any existing owner screen; adding more assistant powers later means new narrow functions, not widening this one.
- Cezar was not run (not installed here).

## Independent review (fresh agent, 30 Nov 2026) and fixes
Verdict APPROVE WITH FIXES; no way found for an assistant to reach data outside assigned batches. Fixed with tests: F1 (assistant in two academies failed on save), F3 (roster now has the same -3/+1 day window as save), banned account test added. Accepted/deferred: F2 owner can probe whether an email is a verified account (same as any invite; client shows one generic message), F4 an expired but not removed grant must be removed before re-granting, and the access screen shows one academy (the first active grant) though classes of all grants are listed (single-academy UI is a step 2 item).

<<<<<<< HEAD
# Step 2 contract: invite by link (AI-drafted 30 Nov 2026; not separately approved)
Option B step 2. Owner creates a single-use invite link for chosen batches; the invitee signs in (or signs up and verifies), opens the link, and becomes the same read-only attendance assistant as in step 1. Step 1 grant-by-email stays. Founder row 101 (step 1 preview walk) is DEFERRED by the founder (30 Nov); it stays NOT RUN.
Candidate: `supabase/candidates/202611300080_staff_assistant_invites.sql`. Decisions: token is 64 hex characters made on the server, only its SHA-256 is stored, shown to the owner once; an invite is valid 7 days and single-use; at most 20 pending invites; assistant access length (1-365 days, default 90) starts when the invite is redeemed; an invitee who already owns an academy cannot redeem in the app yet (the no-academy screen is the only redeem path); every redeem failure is one generic "Invite unavailable".
| ID | Criterion |
|---|---|
| IN-1 | Only the academy owner can create, list or revoke invites; parent, other coach and anon get "Not available". |
| IN-2 | The token is returned once at creation; the database stores only its hash; the list never shows it. |
| IN-3 | A valid token redeemed by a verified, non-anonymous account creates the same grant as step 1 (same batches, expiry from redemption) and logs `granted` with the actor; the invite becomes redeemed and cannot be used again (second use, or concurrent use, gives one winner). |
| IN-4 | Fail closed, one generic message, nothing created: unknown or malformed token, expired, revoked, already redeemed, unverified/anonymous/banned/deleted caller, caller is the owner of that academy, caller already an active assistant there, all chosen batches archived, signed-out caller. |
| IN-5 | Boundaries: 1-50 distinct active batches of this academy, 1-365 days, 20 pending invites max. |
| IN-6 | App: owner can create a link (shown once, copy), see pending invites with expiry, and revoke; invitee opening `?assistant_invite=<token>` while signed in without an academy is joined and sees the attendance screen; the token is removed from the address bar and storage after use or failure; an invite pending while signed out survives sign-in (device storage only, same tab). |

## Step 2 independent review (fresh agent, 30 Nov 2026)
APPROVE WITH FIXES, no HIGH. Fixed with tests: MED-1 (an expired, never-removed grant blocked a fresh invite; redeem now closes it and logs it), MED-2 (a user who already has an academy no longer leaves an invite token in the tab), LOW-4 (capture now runs at module load, before any gate). Accepted: LOW-1 (no storage: invitee asks for a new link), LOW-2 (the database lets an owner or assistant of another academy redeem; the app only offers redeem on the no-academy screen, so this is a UI rule, documented), LOW-3 (the link stays in the owner's card until Hide), step 1's `grant_assistant` still says "remove first" for an expired grant.
=======
## Remediation DEF-B1 (decision D-15), 1 Dec 2026
The audit (`docs/product/coach-plus/reconciliation/AUDIT.md`) found the assistant could overwrite saved marks with no reason. Fixed by candidate `supabase/candidates/202611300081_assistant_first_marks_only.sql` (new version of `assistant_save_attendance`: refused once any mark exists or the revision is above 0) and a read-only roster in the app. Criterion ST-R1 now reads: an assistant sees and saves FIRST marks only for assigned batches; corrections stay with the owner (`correct_class_attendance`, reason required). The earlier tests that expected re-marking to work were changed deliberately.
>>>>>>> origin/MM/development
