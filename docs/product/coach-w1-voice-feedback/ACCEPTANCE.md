# Feature Contract: Coach Wave 1, voice feedback (speak, draft per child, approve) and parent receive

AI-drafted under the founder's 5 Dec 2026 directive; **not separately approved**. Plan and order: `docs/product/coach-build/wave-1-voice-feedback.md`; design: `docs/superpowers/specs/2026-12-04-coach-home-tutor-design.md`. Slug: `coach-w1-voice-feedback`.

## Options and recommendation (reversible; recorded, not asked)
| Decision | Options | Taken (Recommended) |
|---|---|---|
| Which RPC contract wins when the recorder, function and database disagreed | (a) change the database to match the callers; (b) change callers to match the tested database | (b) for names and args already tested in the database; (a) only for the three RPCs the function needs and that did not exist (`reserve_voice_note`, `voice_note_roster`, `save_voice_draft`), plus an optional `note_mime` argument |
| Retry safety on approve | (a) new tables to track sends; (b) reuse the draft item id as the observation id and the review request id | (b): `save_observation` and `queue_parent_feedback` already repeat the same answer for the same ids |
| Unassigned text | (a) guess a child; (b) block sending until the tutor picks a child or skips it | (b) |
| A sentence naming two children | (a) copy it to both parents; (b) leave it unassigned for the tutor | (b) (independent review, 5 Dec): a note must never reach another child's parent by default |
| Where the "voice drafts waiting" row lives | (a) edit `src/today/NeedsYou.tsx` here; (b) provide the pure row builder and let the Today lane wire it | (b): `src/today` belongs to the shell lane (BRANCH_REGISTER lane map) |

## Criteria
| ID | Then |
|---|---|
| VF-01 | A tutor records up to 180 seconds (auto-stop at 180) or uploads a recording; failures keep the recording and offer Try again; microphone refusal gives a plain message |
| VF-02 | The recorder creates the note with `create_voice_note(target_academy, target_batch, target_session, seconds, note_mime)` (seconds 1 to 180), uploads to `<academy>/<note>.audio`, and asks `voice-draft` with `{note}` |
| VF-03 | The draft has one item per named child and the rest as unassigned text; two children with the same first name are not guessed; the function stores it with `save_voice_draft` and removes the audio |
| VF-04 | Approve creates one recorded observation per child with only that child as recipient and one parent handoff per child (`queue_parent_feedback`), never a class-wide recipient list |
| VF-05 | Unassigned or undecided text blocks sending until the tutor chooses a child or skips it; a chosen child is saved on the draft item (`assign_voice_draft_item`) before anything is sent, so the draft can close |
| VF-06 | The tutor can edit each note; the edited text is what the parent snapshot carries; an empty note cannot be approved |
| VF-07 | Approving twice (retry, double tap) creates no second observation and no second handoff |
| VF-08 | Discard removes the drafts, deletes the storage row and queues the blob for removal; the note stays as `discarded` |
| VF-09 | Audio is gone after draft, discard, or 24 hours; transcripts and unapproved drafts are gone after 7 days; approved drafts stay |
| VF-10 | Only the owning coach reads or changes notes, drafts and items; another coach, a parent and anon get nothing; the service-only RPCs refuse every signed-in role |
| VF-11 | No child text goes to WhatsApp or push: the review screen has no WhatsApp action, the Needs-you row carries counts only |
| VF-12 | The free provider is used unless `VOICE_PAID_ENABLED=true` |
| VF-13 | A failed save, handoff or discard shows a plain message and keeps the draft open; if an earlier child was already sent the message says so and a retry sends each note once |
| VF-14 | Voice drafts waiting appear as a Needs-you row with a next action ("Review and send to parents") |
| VF-15 | A parent sees only the approved note for their own child (Wave 1 parent receive path, #178) |
| VF-16 | The spoken-to-approved flow works end to end in the browser against the stubbed backend |
| VF-17 | (P35, 5 Dec 2026, PROVISIONAL, not separately approved) A group remark ("everyone did well today", "the class was noisy") becomes one batch-scoped draft item with no child; on approval it creates one in-app update for every child enrolled in the class and never names a child (a batch note naming a child is refused) |
| VF-18 | (P35, PROVISIONAL) A safety remark (injury, distress, harm, disclosure) is flagged on its item, starts skipped, can never be approved for parents (the app and `finish_voice_draft` both refuse), and appears to the coach as a safety glance and a counts-only Needs-you line. Wording flags (ranking, label-word) only warn and may be sent after editing |
Accepted residual risk (P35): the safety flag is a keyword list, not understanding; a remark in words the list misses reaches the tutor's review screen unflagged and defaults to approve. The tutor's review is the guard; the list is widened as misses are found (add the sentence to VB-12 or VB-15 first). Server order: the app refuses a flagged item before any send, `finish_voice_draft` refuses after the handoff queue, so the app check is the primary guard (reads the flag from the database, the tutor cannot clear it); a later change should move the check into the queue path. A group note with a lowercase misspelt name would still pass.
Accepted residual risk (recorded 5 Dec): a retry with edited text after a partial send raises a revision error and the tutor reloads; `finish_voice_draft` is owner-callable and the app is the only enforcer of 'handoff exists'; failed attempts count toward the monthly quota; the blob delete in the function can fail, in which case the queued path is removed by the wave 6 purge job.
Out of scope here: live provider quality and latency (DEBT-17, NOT RUN), native microphone engine (no device), purge scheduling (pg_cron check on dev, otherwise a scheduled Edge Function in wave 6).

## Tests (names are the evidence; statuses in SCENARIOS.csv)
Batch note and safety flags (VF-17, VF-18): `tests/voice-batch-safety-database.test.ts` VB-DB-01..08, `tests/voice-batch-safety.test.ts` VB-01..11, `tests/component/ReviewDraft.batchSafety.test.tsx` RDB-01..04, safety recall VB-12..17 (two independent reviews: recall, over-flagging, name-like words in a group note), `testing/v4/eval` (strict, 82 cases).
Database (PGlite): `tests/voice-notes-database.test.ts` VN-DB-01..18, `tests/voice-approve-database.test.ts` VA-DB-01..06. Unit: `tests/voice-service.test.ts`, `tests/voice-approve.test.ts` VA-01..13, `tests/voice-split.test.ts`, `tests/voice-draft-handler.test.ts`. Component: `tests/component/Recorder.interact.test.tsx`, `tests/component/ReviewDraft.interact.test.tsx` RD-01..09. End to end: `e2e/voice-feedback.spec.ts`.
