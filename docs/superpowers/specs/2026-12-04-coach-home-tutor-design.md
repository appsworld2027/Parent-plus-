# Coach Plus for home tutors: design (4 December 2026)

Status: APPROVED by the founder on 4 Dec 2026. Update 4 Dec 2026: use the Free provider for now; Paid stays built but off and is not being evaluated yet. Nothing is built. Based on code at 752505b (`MM/development`), the PRD status map and a read-only integration review by Ravi. Hosted database state was not queried.

## Intent and why
Home tutors (phonics, art, craft, in societies) must be able to give each child's parent useful feedback in well under a minute per batch. Today feedback is typed per child. The founder wants the tutor to speak once, review, and approve. Parent Plus must be the secure place where tutors and parents share; child reports must not go to WhatsApp.

## Goals
1. A tutor records one spoken summary per class and gets per-child drafts in about a minute, including approval.
2. Parents see approved feedback only inside Parent Plus.
3. Tutor gets paid on time: UPI link on invoices, tutor confirms payment.
4. Growth without rework: skill checklists, home practice, portfolio come after, on the same foundations.

## Non-goals (this design)
Phone OTP, referrals, workshops and camps, material kit fees, payment gateway, several academies per tutor, public marketplace search, Parent-side new screens beyond showing approved feedback and a monthly report.

## Anti-goals (a failure even if it works)
- The AI states anything the tutor did not say.
- Audio kept after approval or discard.
- Any child report, name or photo sent outside Parent Plus.
- A bill the founder has not approved.
- Rework of the parent feedback contract.

## Constraints
- Additive database changes only, on the development project only; record each in DATABASE_CHANGES.md with a checkpoint before and read-back after.
- One small test-first change per pull request into `MM/development`; independent review; no release to `main` without the founder's `/approve`; no branch deletion; no force push (AGENTS.md, BRANCH_MANAGEMENT.md).
- No real child data in the repo or development database; fictional data only.
- Provider keys are supplied by the founder through a secure route, never in code or chat.
- No paid service starts without the founder's approval of the provider and a monthly cap.

## Approaches considered (voice feedback)
A. Two steps on the server: audio to transcript, then transcript split by child. Tutor sees the transcript.
B. Phone dictation only. Free, but weak for mixed Hindi and English and for splitting.
C. One AI call, audio in and drafts out. Fewest parts, no transcript to check.
**Founder choice (4 Dec): keep Free and Paid options both; start with Free.** Approach A behind a swappable provider adapter. The Free provider is the default. The Paid provider is built to the same interface but stays off until the founder approves a provider, a key and a monthly cap. If Free fails the quality gate below, the founder decides whether to switch on Paid.

## Design
### Voice pipeline
1. Tutor taps the mic in the Post/Today flow, picks the batch and session, speaks. The app uploads audio to a private storage bucket through a signed upload.
2. An Edge Function (modelled on `scan-roster`: login check, owner check, size cap, timeouts, monthly limit, no content in logs) calls the transcription adapter, then the split step.
3. The split step may only quote or tidy the transcript. It maps each statement to a child enrolled in that batch on the session date. A name it cannot match is flagged "unclear", never guessed. Children not mentioned get no individual draft; the tutor can add a class summary.
4. The tutor reviews the transcript and per-child drafts, edits, approves. Approval writes the existing feedback records (`save_observation`, then `queue_parent_feedback`), so parents see it through the existing reviewed-feedback path unchanged.
5. Audio is deleted when the tutor approves or discards, and by a time limit if neither happens.
6. If transcription fails or times out, the tutor gets a clear retry or a typing fallback. Offline recordings wait on the phone.

### Data (additive)
New tables `voice_notes` (academy, batch, session, storage path, state, expiry), `voice_drafts`, `voice_draft_items` (child or null, name_unclear, text, status). New private bucket. RLS through the existing `owns_academy` helper, with `academy_id` on every row so a later move to workspaces stays possible. The existing observation, handoff and parent contracts do not change. Skill checklists get their own tables later. Audio clips (portfolio) need a media kind and a consent flag, added when that step starts.

### Privacy conditions for the cloud provider (founder agreed 4 Dec; not legal advice, a lawyer must review before real families use it)
1. Parents consent through the tutor's invite, and the notice says voice transcription is used and names the provider type.
2. The provider must not keep or train on submitted audio. This is a hard test in the provider memo, ahead of Hindi quality.
3. Collect little: audio is deleted on approval or discard and after 24 hours at most; unapproved transcripts and drafts are deleted after 7 days; tutors may say first names only; recordings are at most 3 minutes.
4. Fictional data only until the lawyer review and a founder-approved launch.
5. If no free provider meets condition 2, Free becomes phone-only dictation and Paid becomes a self-hosted model; the founder decides the cost.

### Free versus Paid providers
Both implement one interface (transcribe audio, return text and segments). Free candidates to evaluate: a free-tier cloud speech service, or an open model on the AI org's free tier. Quotas, prices and Hindi quality are unverified and must be checked before choosing. A fake provider is used for all automated tests.

### Quality gate for Free (my proposal, founder may change)
Test with fictional, adult-spoken Hindi, English and mixed samples, including noisy-room samples. Free passes if names are matched correctly in at least 9 of 10 samples and the tutor needs to correct no more than one in five drafts. Otherwise report to the founder with the cost of Paid.

### Privacy changes in the first step
Hide WhatsApp sharing of child content (class-close share, per-child feedback, monthly report). Make push notices content-free (fixed text, no batch name or message). Fee reminders on WhatsApp stay for now, pending the founder decision.

## Build order (each step one small pull request)
1. Remove WhatsApp child content paths; content-free push.
2. UPI link on invoices and the tutor's UPI ID (tutor still confirms payment).
3. Provider evaluation memo and founder approval of key and cap.
4. Voice capture, storage, deletion.
5. Transcribe and split (fake provider first, then Free provider).
6. Review, approve, delete audio.
7. Skill checklists, home practice suggestions, portfolio with reading clips (consent flag first).
8. In-app monthly report for parents. Phone OTP is out of scope until the founder decides on SMS cost.

## Calls made by the author (founder to check)
- Names match children enrolled on the class date; the tutor corrects misses; an optional alias list for nicknames and Hindi spellings comes later.
- "About a minute including approval" is a target, not a hard rule; processing may run in the background with a progress state.
- Fee reminders on WhatsApp stay untouched in step 1. Content-free push covers all coach-to-parent notices and can still open the right screen.
- UPI link is a plain payment link; the tutor stores their own UPI ID and confirms payment. No gateway.
- Parents already log in with email and password and read approved feedback in the Parent app; step 1 does not remove that path.
- Existing function signatures (owns_academy, save_observation, queue_parent_feedback) are assumed from Ravi's read of the code and are re-verified at the start of each step, as the hosted database was not queried.

## Left to the builder
Screen layouts within the existing V3 navigation; table column names; exact limits and timeouts; test sample set content; deletion schedule mechanism (needs checking, no scheduler in repo today).

## Open decisions for the founder
1. Approve the Free provider (chosen only from providers that meet the privacy conditions) and supply its key. Paid provider, key and monthly cap are parked until Free fails the quality gate or the founder asks.
2. Whether fee reminders may stay on WhatsApp.
3. Whether the quality gate above is right.
