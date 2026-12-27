# Coach Plus V6: W0 module audit

**Snapshot of the morning of 23 Dec 2026** (before the V6 lanes' work). It says what existed to build from, not what exists now: for that read `TRACE.csv`, the code and `docs/engineering/DATABASE_CHANGES.md`. Gaps that have since got a database candidate are marked "Since 23 Dec" below; a candidate is not applied, and the gap is not closed, until `DATABASE_CHANGES.md` says so.

Owner: lane W0 (P268). Built from code and SQL files on `v6/w0-foundation`; the hosted database was not queried, and a file in `supabase/candidates/` is not proof it is applied. `src/` paths may be written without `src/`. Decision: reuse, adapt, replace or new. Every V6 screen is new UI (LANES.md rule 3); the decision is about the engine behind it.

## W2 First five minutes (and W1 starting modules)

Audited on the current branch (other lanes build W2 on `v6/w2-setup` and siblings; their code is not covered). Names grep-checked in `src/` and `supabase/`; "candidate" SQL is not proof it is applied. `src/` paths may be written without `src/`.

### Screens

| ID | V6 item | Decision | Module(s) | Why | Rule lives in | Database stores what V6 needs? |
|---|---|---|---|---|---|---|
| V6-SCR-01 | Welcome | replace (already built on this branch) | `onboarding/Welcome.tsx`, `onboarding/welcomeSlides.ts`, `auth/AuthGate.tsx` | Eight slides exist; only photos, invited wording and review left | none (UI) | n/a |
| V6-SCR-02 | Create account | adapt (already built) | `auth/AccountForm.tsx`, `AuthGate.tsx`, `passwordReveal.ts`, `googleAuth.ts` | Form in V6 look over the existing sign-up | `usePasswordReveal`, `googleAuthEnabled`, `startGoogleSignIn` | Yes (auth) |
| V6-SCR-03 | Your profile | replace screen, adapt engine | `onboarding/SetupWizard.tsx`, `wizard.ts`, `profile.ts`, `academyNaming.ts`, `curriculum/classify.ts` | Keep validation, save, draft, resume; V6 has no role control or phone, and requires gender | `validateProfileStep`, `save_coach_profile`, `save_coach_profile_extras` | Yes: `coach_profile.gender/expertise`, call name (extras). Typed "Other" subject is dropped by `save_coach_profile` (only `^[a-z_]{1,40}$` codes); stored only in the academy name and device |
| V6-SCR-04 | Name your academy | adapt | `onboarding/academyNaming.ts`, `LinkAcademy.tsx`, `inviteLookup.ts`, `inviteParser.ts`, `nameSuggestions.ts` | Naming, paste, invite preview and join already work | `buildAcademyNames`, `create_academy`, `invite_preview`, `academy_lookup`, `accept_coach_invite` | Yes for name and invite. `academy_lookup` returns name and area only, so a name search cannot link (needs the owner's invite). "Unlink": no coach-side function found (Unknown) |
| V6-SCR-05 | Tell us when you teach / Add a class | new | reuse `voice/Recorder.tsx`, `classes/service.ts` (`saveClass`), `classes/repeat.ts` | Nothing reads a week from voice, photo or text: `voice-draft` writes feedback, `scan-roster` reads student lists | `planWeekdays`/`planRepeats`, `save_class_session` | No standing weekly rule: only dated sessions, at most 12 weeks (`MAX_WEEKS`). A schedule reader (speech, photo, text) is missing; no paid service allowed |
| V6-SCR-06 | Your week | new screen, adapt writers | `quickstart/plan.ts` (`runQuickStart` pattern), `classes/repeat.ts`, `classes/service.ts` | Retry-safe fixed-ID creation is reusable; the review list does not exist | `runQuickStart`, `save_class_session` | Partly: classes and sessions yes; "weekly" as above |
| V6-SCR-07 | Building your space | new | (`quickstart/QuickStart.tsx` is a one-class form, not this) | Four real steps: page draft, classes, plan, observations | `draftFromPersona`, `ensure_coach_page_draft`, `buildPlan`, `scheduleObservations` | Yes |
| V6-SCR-08 | Your coaching page is ready | new screen, adapt services | `space/pageDraft.ts`, `space/ensureDraft.ts`, `coachpage/service.ts`, `creative/qr.ts` | Draft, link and QR exist; the tabbed snapshot does not | `ensure_coach_page_draft`, `pageQr` | Partly: no programme outcomes per subject in the library (same as W6 G2) |
| V6-SCR-09 | Make it yours | replace screen, adapt | `library/index.ts`, `library/look.ts`; `space/PersonaSettings.tsx` and `identity/theme.ts` superseded | V6 choices are the library's 12 themes and 20 palettes, not six accents | `resolveLook`, table `coach_look` | Yes: `coach_look` (theme, palette, avatar, tone, font, size; owner-only) |
| V6-SCR-10 | Your invitation | adapt | `spaces/CoachInviteScreen.tsx`, `inviteCapture.ts`, `links.ts` | Capture, preview, accept, decline exist | `preview_coach_invite`, `accept_coach_invite` | Partly: preview gives academy and class name, not the owner's name ("Invited by") |
| V6-SCR-11 | Verify your number | new, or skip (OD-5 default) | `onboarding/phone.ts` (validation only) | No phone code exists; texts cost money | `validatePhone` | No verification store; not needed if skipped |
| V6-SCR-12 | Your role | new screen | `staff/roles.ts`, `roleService.ts` (`myRole`) | Role read exists; "ask the owner to change it" does not | `staff_role` | No: nothing records a role-change request |
| V6-SCR-13 | Your profile (invited) | reuse the V6-SCR-03 screen | as SCR-03; prefill from invite `profile` | Same component | `save_coach_profile` | Yes |
| V6-SCR-14 | Your classes, set up by your academy | new screen, adapt reads | `staff/staffBatches.ts`, `spaces/links.ts` | Assigned classes read exists | `staff_batch_list` | No for days, times and ages: `staff_batch_list` returns name, room, instructor only; `batches` has no age band. Whether a coach can read `class_sessions` for days: Unknown |
| V6-SCR-31 | Library | new screen | `library/index.ts` (`LOOK`, `createLibrary`), `library/media.ts`, `identity/avatars` | Content library is built, not connected | `resolveLook`, `characterFor` | Yes |

### Actions and stages

| ID | V6 item | Decision | Module(s) | Why | Rule lives in | Database stores what V6 needs? |
|---|---|---|---|---|---|---|
| V6-ACT-06 | Sign in to existing account | reuse | `auth/AuthGate.tsx`, `flows.ts` | Exists, V6 look only | auth | Yes |
| V6-ACT-07 | Choose/clear subject, max 3 | adapt | `onboarding/wizard.ts` (`toggleExpertise`) | Limit logic exists | `toggleExpertise`, `SUBJECT_LIMIT` | Yes |
| V6-ACT-08, 09 | Subject search and pick | adapt | `academyNaming.ts` (`validateOtherSubject`), `curriculum/classify.ts` | Free-text Other exists; search list is new | `validateOtherSubject`, `classifyWith` | No for a typed subject (see SCR-03) |
| V6-ACT-10 | Gender sets starting avatar | new | `library/look.ts`, `library/media.ts` | Rule not written | `characterFor` | Yes: `coach_profile.gender`, `coach_look.avatar_id` |
| V6-ACT-11 | Show/hide password | reuse | `auth/passwordReveal.ts` | Exists | `usePasswordReveal` | n/a |
| V6-ACT-12 to 17, 19 | Avatar, theme, palette, text size, tone, font, reset | adapt | `library/look.ts` | Resolver exists; writer for `coach_look` is new | `resolveLook` | Yes: `coach_look` (reset = delete row) |
| V6-ACT-18 | Library tab | new (UI) | none | navigation | n/a | n/a |
| V6-ACT-20, 21 | Clear / suggested academy name | reuse | `academyNaming.ts` | Exists | `buildAcademyNames` | Yes |
| V6-ACT-22, 23, 24 | Paste invite, not this one, join | reuse | `LinkAcademy.tsx` logic, `inviteParser.ts`, `inviteLookup.ts` | Exists | `parseInvite`, `previewInvite`, `accept_coach_invite` | Yes |
| V6-ACT-25, 26 | Link / unlink another academy | adapt / new | `spaces/links.ts` (`my_academy_links`) | Link is by invite; unlink by the coach not found | `accept_coach_invite` | `academy_links.status='ended'` exists; a coach-side end function: Unknown |
| V6-ACT-27, 29 | Remove a class, pick days | new | `classes/repeat.ts` | UI before saving | `planWeekdays` | n/a until confirm |
| V6-ACT-28, 32 | Voice/Photo/Text/Manual, read the input | new | `voice/Recorder.tsx` | No schedule reader | none | No (see SCR-05) |
| V6-ACT-33 | I'll add this later | adapt | `onboarding/homeGate.ts`, `HomeGateMount.tsx` | Today the Home gate blocks until a class or student exists; V6 lets the coach skip | `coach_home_ready`, `coach_onboarding_set` | Yes (`coach_onboarding.step`); the gate must accept a skip |
| V6-ACT-34 | Finish a step | adapt | `onboarding/wizard.ts`, `steps.ts` | Server step names are profile, academy, launchpad, done | `coach_onboarding_set` | Yes |
| V6-ACT-61 | Page snapshot tab | new (UI) | none | 3 s rotation | n/a | n/a |
| V6-STG-01, 02 | New; profile and workspace | adapt | `onboarding/homeGate.ts`, `wizard.ts` (`resumeStep`) | Facts already exist | `coach_onboarding_get` | Yes |

### W1 rows with a starting module

| ID | V6 item | Decision | Module(s) | Why | Rule lives in | Database stores what V6 needs? |
|---|---|---|---|---|---|---|
| all 12 theme and 20 palette rows | Themes and palettes | reuse | `library/data/look.json`, `library/look.ts` | Already in the library and SQL; `identity/theme.ts` (six accents) is superseded, keep `contrastRatio` | `resolveLook`, `npm run check:library` | Yes: `library_item`, `coach_look` |
| 6 avatar rows | Avatars | reuse | `library/data/look.json`, `identity/avatars` for drawing | Six ids are in the library; check the drawings against V6 in W1 | `resolveLook` | Yes |

## W3 Today

Names checked against `src/` and `supabase/` on `v6/w0-foundation`. "Unknown" means not verified. Hosted application of candidates was not checked. `src/` paths are written without the `src/` prefix.

| ID | V6 item | Decision | Module(s) | Why | Rule lives in | Database stores what V6 needs? |
|---|---|---|---|---|---|---|
| V6-SCR-15 | Today | adapt (screen new, engine partly reused) | `experience/context.ts`, `experience/compose.ts`, `today/TodayTop.tsx` (`loadPersonalInput`); screen parts `TodayFeed`, `PersonalHero`, `NextClassCard`, `RoadmapTeaser` replaced | V6 layout is fixed and chosen by 12 stages; the current card registry, scoring, rotation and dismissals have no place in V6 | `buildContext`, `loadPersonalInput`, `loadScheduleOverview` | Mostly. Missing: course confirmed and course style; rhythm needs attendance history beyond the 30-day `loadScheduleOverview` window (read change, not a column) |
| V6-STG-03 | First batch created (classes only) | adapt | `experience/context.ts`, `compose.ts` (`stageHero`) | Facts `teaching.batches`, `studentCount` exist; current stages are different (celebration card) | `buildContext`; `stageHero` | Yes for classes and students; "no course" cannot be told from "course": see STG-06 |
| V6-STG-04 | Students only | adapt | `compose.ts` (`starterCards`, `studentsOnly`) | The fact exists; "Turn them into a class" with names is a new card | `stageHero`, `starterCards`; `save_class_session`, `add_batch_students` | Yes |
| V6-STG-05 | Students + classes, no course | adapt | `buildContext` + new stage selector | Current code has no "course chosen" fact | new pure selector | No: nothing records the coach's chosen course. `batch_teaching_paths` exists but `publish_teaching_path_versioned` shows it to parents, so it is not a private "course confirmed" flag |
| V6-STG-06 | Classes + course, no students | adapt | `registry.ts` `addStudents` idea | As STG-05 | new pure selector | No: same missing course fact |
| V6-STG-07 | Course confirmed | adapt | `experience/context.ts` (next class, `roadmapBatchId`), `teaching/nextSession.ts` | Next class logic reusable; rhythm card and "Explore what's ready" rail are new | `nextSession`, `buildContext` | No: course fact. Rhythm (weeks in a row, x of y) computable from `class_sessions` + `attendance_revision` (definition of a "done" class is not written in V6) |
| V6-STG-08 | Class in progress | adapt | `context.ts` `classNow` | Running class is found from start and end times; time-left, Mark attendance, Quick note, End class are new | `buildContext` (`classNow`) | Partly: no `started_at` / `ended_at` on `class_sessions`, so Start class and an early End class cannot be remembered (`status='completed'` via `save_class_session` can mark the end) |
| V6-STG-09 | Class completed | adapt | `context.ts` `endedToday`; `compose.ts` `classComplete` | Current trigger also needs an urgent item; V6 shows "That's N this week" then Share | `buildContext` (`endedToday`) | Yes for time-based; early end as STG-08 |
| V6-STG-10 | Feedback review | adapt | `today/TodayTop.tsx` `operational.update_held` | Count of waiting drafts is passed in as `voiceDrafts.length` (App.tsx); drafts list, "Approve and send all" are W5 flows | `loadPersonalInput` input `heldUpdates` | Yes for voice drafts (`finish_voice_draft`, `save_voice_draft`); typed/quick drafts in the same queue: Unknown (W5 audit) |
| V6-STG-11 | Returning, active | adapt | `context.ts` `lifecycleOf`; `service.ts` `markSeen`, `behaviourFromPrefs` | Current rule is one 14-day step; V6 build uses 7 and 30 days; "what happened meanwhile" is new | `lifecycleOf`; `coach_persona_save` (`lastSeenAt`) | Yes for last seen. Source for "what happened meanwhile": Unknown |
| V6-STG-12 | Returning, inactive | adapt | same as STG-11; `compose.ts` `welcomeBack` | "Pick up", "my schedule changed", "remind me later" | `lifecycleOf` | No: no place for "remind me later" (`coach_persona.prefs.dismissed` accepts card types only; `coach_persona_save` allow-list needs a new key) |

### Notes for the W3 lane
- Stage order is the ruling in 01-PRODUCT-SPEC section 3 (first true line wins). Write it as one new pure function; do not bend `stageHero`.
- V6-FIX-11: next class, rhythm counts and dates come from `class_sessions`; holidays are passed as `[]` today (`loadPersonalInput`).
- V6-R-17 timer: nothing existing ticks each second.

## W4 Classes and teaching

Names checked against `src/` and `supabase/` on `v6/w0-foundation`. "Unknown" means not verified. Hosted application of candidates was not checked.

### Screens

| ID | V6 item | Decision | Module(s) | Why | Rule lives in | Database stores what V6 needs? |
|---|---|---|---|---|---|---|
| V6-SCR-16 | Your plan | adapt | `teaching/planner.ts` (reuse); `space/PlanStudio.tsx` (replace); `teaching/sessionPlansService.ts` | Engine gives timed stages and materials; V6 screen has no length/batch/equipment chips | `buildPlan`, `nextSuggestion`, `todaySafePack`; `save_session_plan` | Yes (`session_plans`). Age band/equipment asked only when needed (V6-R-37): where stored is Unknown |
| V6-SCR-17 | Prepare your class | replace screen, adapt service | `sessionPlansService.ts` | No free-text "my own plan" screen exists | `savePlan` / `save_session_plan` | Partly: `session_plans.plan` is jsonb (16 KB) and can hold own text, but `SessionPlan` has no such shape and `loadSessionPlan` returns it as `SessionPlan`; define the shape (no new column needed). One row per class, so own plan and suggested plan overwrite each other |
| V6-SCR-18 | Try this today | adapt | `teaching/tryThis.ts` (reuse), `space/TryThisScreen.tsx` (replace), `savedItemsService.ts` | Same content; V6 has one button "Add to my next class" | `pickTryThis`, `safeTryThis`; `coach_saved_item_mark`, `save_session_plan` | Yes. "Why it works" text in pack data: `objective` can serve, not verified as matching |
| V6-SCR-19 | Ideas | new screen, adapt service | `savedItemsService.ts`, `tryThis.ts`, `preferences.ts` (`rankByPreference`) | No Ideas list screen in the V6 shape | `loadIdeaHistory`, `loadSavedIdeas`, `saveIdeaState` | No for V6-R-38: `coach_saved_items` keeps one row per idea with no dismissal count, so "dismissed twice" cannot be known |
| V6-SCR-20 | Course roadmap | adapt engine, replace screen | `teaching/roadmap.ts`, `space/RoadmapStudio.tsx`, `teachingpath/bridge.ts` | Engine gives 4 weeks; V6 has style choice and "Use this course", no editing | `buildRoadmap`, `chooseVariant`; `approveRoadmapPath`, `publish_teaching_path_versioned`, `save_teaching_path_draft` | No: no private "course confirmed" + style (Playful/Structured/Exam-focused) store. Publishing a teaching path shows it to parents |
| V6-SCR-21 | Classes | adapt | `classes/scheduleView.ts`, `service.ts` (reuse); `ClassesScreen.tsx` (replace) | V6 is a 7-day strip, rows, one selected class; current screen is a 557-line list with many tools | `loadClasses`, `weeklyRhythm`, `eligibleStudents` | Yes |
| V6-SCR-22 | Class detail | new screen | parts of `ClassesScreen.tsx` (attendance state), `sessionPlansService.ts` | No single class page today (`roster/BatchDetail.tsx` is a batch page) | `loadAttendance`, `loadSessionPlan` | Yes except start of class (see ACT-40) |
| V6-SCR-23 | Change a class | replace screen, adapt rules | `classes/cancel.ts`, `service.ts`, `scheduleNotice.ts`; `ScheduleChangeV4plus.tsx` dropped; `makeupFlow.ts` parked (V6-R-47) | V6 screen only says "select a class"; the flows are the four actions | `cancel_class`, `save_class_session`, `send_batch_announcement`, `preview_batch_announcement`, `mark_class_notice_sent` | Yes; reschedule history by trigger `coach_private.record_reschedule`. `cancel_class` has no past-class check (OD-7: add it) |
| V6-SCR-24 | Attendance | adapt | `classes/attendanceRules.ts`, `service.ts`, `drafts.ts`, `offlineSave.ts` (reuse); UI new | Rules, offline draft and conflict handling exist; V6 offers Present/Absent only and "Done" | `save_class_attendance_checked`, `correct_class_attendance`, `saveRoute`, `rosterReview` | Yes (also allows late/excused, which V6 does not offer). Correcting saved marks needs a reason that V6 does not show |

### Actions

| ID | V6 item | Decision | Module(s) | Why | Rule lives in | Database stores what V6 needs? |
|---|---|---|---|---|---|---|
| V6-ACT-30 | Add a class on the empty day | adapt | `classes/repeat.ts` (`planWeekdays`, `createRepeats`), `service.saveClass` | OD-7: weekly repeat | `planWeekdays`; `save_class_session` | No standing weekly rule: repeats are created as dated rows, at most 12 weeks; "repeats weekly" runs out unless something extends it |
| V6-ACT-31 | Leave the add form | new (UI only) | none | navigation | n/a | n/a |
| V6-ACT-35 | Use this course | adapt | `teachingpath/bridge.ts` | See SCR-20 | `approveRoadmapPath` | No: course-confirmed store |
| V6-ACT-36 | Playful / Structured / Exam-focused | new | `teaching/roadmap.ts` | No style input; `teachStyle` persona field holds different values (see `TEACH_STYLES`, not compared) | `coach_persona_save` (`teachStyle`) | No for per-course style; possibly `teachStyle` if its values are widened |
| V6-ACT-38 | Present / Absent | reuse | `classes/service.ts` | exists | `save_class_attendance_checked` | Yes |
| V6-ACT-39 | Choose a day, clears selection | adapt | `scheduleView.dateStrip` | selection of a class is new | UI state | n/a |
| V6-ACT-40 | Start class | new | `experience/context.ts` (`classNow` is time-only) | no start action exists | none | No: `class_sessions` has no `started_at` |
| V6-ACT-41 | End class | adapt | `service.saveClass` with status `completed` | status exists; end time is not recorded | `save_class_session` | Partly: no `ended_at` |
| V6-ACT-42 | Save my own plan | adapt | `sessionPlansService.savePlan` | See SCR-17 | `save_session_plan` | Yes (jsonb), shape to define |

### Notes for the W4 lane
- V6-R-21/22: build one pure function (the day's classes + selected class → actions). None exists.
- Provide feedback: today `onWriteFeedback` requires saved attendance; V6 offers it on any selected class.
- Broadcast: use `preview_batch_announcement` + `send_batch_announcement` (not `post_batch_announcement`), after the coach approves the exact text (V6-R-24).
- Cancel/reschedule are owner-only (`coach_private.owns_academy` in `cancel_class`); employed coaches' rights for reschedule: Unknown.
- V6-FIX-09: one time formatter for "4 – 5 PM" does not exist (`sessionLabel` prints 24-hour time).

## W5 Students and feedback

Read from code on `v6/w0-foundation` (= `v6/w1-look`) and the SQL files in the repo. Hosted database state not checked.

| ID | V6 item | Decision | Module(s) | Why (one line) | Rule lives in | Database stores what V6 needs? |
|---|---|---|---|---|---|---|
| V6-SCR-25 | Students | adapt | `src/roster/RosterScreen.tsx`, `src/roster/service.ts` (`loadRoster`) | Screen is new; the paged, fail-safe read and Coach fallback are reused | RLS; `loadStaffBatches` | Yes |
| V6-SCR-26 | Add students | adapt | `src/onboarding/model.ts` (`namesFromLines`), `src/onboarding/ScanRosterScreen.tsx`, `src/roster/service.ts` (`saveStudent`) | Name-per-line parsing and photo scan exist; the V6 type/paste box is new | `save_student_profile` → `save_student` | Yes (names need no class, repeats allowed). Owner only: an assistant cannot add students |
| V6-SCR-27 | Student | adapt | `src/roster/ProfileCards.tsx`, `ParentLinkCard.tsx`, `service.ts` (`loadParentConnection`), `src/teachingpath/{SkillsChecklist,skills,store}` | Parent link and consent engine reused; progress card is new | `issue_parent_link_invite`, `disconnect_parent_link` | Partly. Missing: per-child progress (milestones, "n of m skills growing"). Skill ticks are on the device only (`skillticks:v1:*`); skill lists exist only for clay, phonics, art, craft, dance |
| V6-SCR-28 | Feedback | replace | screen new; engine `src/voice/{Recorder,service}`, `supabase/functions/voice-draft`, `src/observations/{chips,assistant,service}` | `FeedbackStudio` is flag-gated, one child, text only; V6 has three ways, group, skills, confidence, effort | `save_observation`, `create_voice_note` | No. `observations` holds only `note`. Missing: skills seen, confidence, effort, topic, milestone, next step, try at home; V6 skill lists per subject |
| V6-SCR-29 | Review and approve | adapt | `src/voice/ReviewDraft.tsx`, `src/voice/service.ts` (`approveVoiceDraft`) | Approve, edit, other-child guard and retry safety exist; V6 look and one exact-text card are new | `save_observation`, `queue_parent_feedback`, `finish_voice_draft` | Yes. But `queue_parent_feedback` is owner only (`owns_academy`): a Coach can save but not send |
| V6-SCR-30 | Sent to parents | new | (`src/ui/ActionFeedback.tsx` is only a toast) | Celebration, weekly rhythm and parent-view link do not exist | none | Data can be derived from `parent_feedback_handoffs.reviewed_at` and `class_sessions` (owner read only). No rhythm function: "weeks in a row" must be written |
| V6-SCR-51 | Parent Plus: an update | adapt | `src/parent/ChildFeedbackList.tsx`, `src/parent/model.ts` (`feedbackForChild`), `src/messages/rules.ts` (`sendMessage`) | Child-scoped list and reply engine exist; single-update V6 card is new | view `parent_feedback_feed`; `send_family_message` | Partly. Snapshot has note, academy, student; missing coach name and subject for "From Ananya · Drawing & Art" |
| V6-ACT-37 | Add students; same names kept and warned | adapt | `RosterScreen.tsx` (twin check), `onboarding/model.ts` (`matches`) | Today one child needs a second press; V6 adds all and warns | `save_student` (no unique name), trigger `students_name_guard` | Yes. No bulk function: one call per name, fixed IDs for retry |
| V6-ACT-43 | Quick, Voice or Type | adapt | `src/voice/SpeakScreen.tsx`, `voice/service.ts` (`createTypedVoiceNote`, `requestTypedDraft`) | Voice and Type exist; Quick (chips only) is new, and `prepareFeedback` refuses no words | `create_voice_note`, voice-draft function | Yes for voice/type drafts. Transcriber on dev may be fake (DEBT-20) |
| V6-ACT-44 | Skills seen | new | (`observations/chips.ts` gives pack areas, max 8) | V6 skills are their own list per subject | none | No: no column; lists missing |
| V6-ACT-45 | Confidence | new | none | Not in today's app | none | No: no column |
| V6-ACT-46 | Effort | new | none | Not in today's app | none | No: no column |
| V6-ACT-47 | Whole group or one child | reuse | `src/observations/model.ts` (`validateObservation`) | Audience `batch` or `student` is exactly this | `save_observation` (`audience_kind`, `recipient_ids`) | Yes |
| V6-ACT-48 | Clear up an unclear name | reuse | `ReviewDraft.tsx`, `functions/voice-draft/splitByChild.ts` | Never guesses; coach assigns | `assign_voice_draft_item`, `voice_draft_items.name_unclear` | Yes |
| V6-ACT-49 | Feedback for this child | adapt | feedback screen opened with a preset child | Only the entry point is new | none | Yes. A child in no class cannot get feedback (see gaps) |
| V6-ACT-50 | Preview the message | new | composer on top of `assistant.ts` (`assistDraft`, `namesOtherChild`) | Existing template cannot put skills, confidence, effort, next step into sentences; keep its "adds no claim" rule | client `namesOtherChild`; server `coach_private.assert_note_names_no_other_child` | Text yes (`note`, status `draft`); structured choices no |
| V6-ACT-51 | Approve and send | reuse | `voice/service.ts` (`approveVoiceDraft`), `observations/ParentModuleReview.tsx` for typed or quick notes | Idempotent, content-free push, in-app only | `save_observation`, `queue_parent_feedback`, `finish_voice_draft`, function `notify-batch` | Yes |
| V6-ACT-52 | Approve and send all waiting updates | adapt | `voice/service.ts` (`loadPendingDrafts`, `approveVoiceDraft`) | Loop over drafts; stop on unassigned or safety notes | same as ACT-51 | Voice drafts yes. Quick/typed waiting drafts are `observations` with status `draft`; no one list of both exists |

### Database gaps, biggest first
1. No structured feedback facts (skills, confidence, effort, topic, milestone, next step, try at home). Additive: a `feedback_facts` table keyed by observation id. **Since 23 Dec: candidate `202612231900_v6_feedback_facts` (skills seen and a milestone only). Not applied.**
2. No synced skill progress; ticks are device-only and lists do not cover V6 subjects or names.
3. `observations.batch_id` is required and recipients must be enrolled: a student "Not in a class yet" cannot receive feedback (V6-R-25 allows such students).
4. Parent snapshot lacks coach name and subject.
5. Sending (`queue_parent_feedback`) and adding students (`save_student`) are owner only. **Since 23 Dec: candidate `202612231910_v6_staff_coach_sends` (sending only, not `save_student`). Not applied; whether an invited coach may send without the owner is the founder's decision.**
6. No weekly rhythm / streak function.

## W6 Identity, growth and parent

Paths are under `src/`; SQL under `supabase/candidates/` (file names, not proof of what is applied). "reuse" = logic/engine kept, "adapt" = logic kept with changes, "replace" = screen or logic rebuilt, "new" = nothing to start from. Every screen is new UI in the V6 look (LANES rule 3). The hosted database was not queried.

### Screens

| ID | V6 item | Decision | Module(s) | Why | Rule lives in | Database stores what V6 needs? |
|---|---|---|---|---|---|---|
| V6-SCR-32 | Marketing kit | new | entry to `sharing/SharingStudio.tsx`, `creative/AssetStudio.tsx` | No six-format menu exists; the two studios are all-in-one cards | `sharingEntitlements` | Yes (nothing to store) |
| V6-SCR-33 | Digital visiting card | adapt | `creative/assets.ts`, `creative/qr.ts`, `creative/guard.ts` | `renderAsset('card')` renders from the published snapshot; layout must become V6's with the character | `renderAsset`, `safePageUrl` | Partly: public snapshot has no gender/look for the character (gap G1) |
| V6-SCR-34 | QR code | reuse | `creative/qr.ts`, `creative/png.ts` | `pageQr` and `qrPng` already make a safe code for the page link | `pageQr`, `safePageUrl` | Yes: `coach_pages.token` / `slug` |
| V6-SCR-35 | WhatsApp kit | adapt | `creative/assets.ts`, `sharing/actions.ts` | `dp` and `group` assets exist; no WhatsApp link builder (share sheet only, keep that); no member count | `renderAsset('dp'/'group')`, `runShare`, `shareAllowed` | Yes (gap G1 for character) |
| V6-SCR-36 | Programme brochure | adapt | `creative/pdf.ts` | `brochurePdf` exists; edits (headline, intro, closing) are free text and must close (V6-R-44) | `brochurePdf`, `hasFee` | No: per-subject "what your child will gain" lines are not in the library (gap G2) |
| V6-SCR-37 | Marketing poster | adapt | `creative/assets.ts` (poster template), `creative/layout.ts` | `renderAsset('poster')` exists; `layout.ts` is only text wrapping | `renderAsset('poster')` | Yes: library slot `poster.headline` |
| V6-SCR-38 | Create & share | adapt | `sharing/actions.ts`, `sharing/messages.ts`, `sharing/snapshot.ts` | Copy link, share sheet and published-only snapshot exist | `shareSnapshotFrom`, `shareText`, `copyLink`, `runShare` | Yes |
| V6-SCR-39 | Your coaching page | replace screen, adapt services | `coachpage/service.ts`, `coachpage/pageV2.ts`, `coachpage/validate.ts` | `PageEditorV2` is a free-text form, closed by V6-R-44; publish/unpublish RPCs stay | `publish_coach_page`, `unpublish_coach_page`, `ensure_coach_page_draft`, `get_my_coach_page` (latest `202612160910_fb16_s2_a`) | Partly: draft/live, slug, programmes, age, area stored; tagline/about must come from `coach_look.tone_id` + library; outcomes and levels missing (G2). `coach_pages.about` is NOT NULL, 20-600 chars, so the draft must be filled from library text |
| V6-SCR-40 | Growth | replace | `possibilities/GrowthStudio.tsx` (behaviour only) | V6 is a summary plus four doors; the studio is an ideas list | none | Yes (computed) |
| V6-SCR-41 | At a glance | adapt | `insights/glance.ts` | `coachingGlance` gives sessions, hours, batches. V6-R-28 says "one hour each"; `annualHours` uses real class lengths (conflict, V6 wins) | `coachingGlance` | Yes: `batches`, `class_sessions` |
| V6-SCR-42 | Schedule observations | adapt | `insights/schedule.ts`, `insights/pattern.ts` | Rhythm, back-to-back and month variation exist; show only V6's three, in V6 wording (keep overlap/holiday rules in code) | `scheduleObservations` | Yes |
| V6-SCR-43 | Growth simulator | reuse logic, replace UI | `possibilities/simulator.ts` | `simulate` and `currentSetup` cover both sliders; four steppers, fee compare and saved scenarios have no V6 place (parked) | `simulate`, `currentSetup`, `formatINR` | Yes (nothing required; `growth_scenarios` unused) |
| V6-SCR-44 | Expansion opportunities | replace | `possibilities/opportunities.ts` | V6 has three fixed cards; keep the claim lint and safety gate | `copyClaimError`, `trialConcept` | Missing only if the "Saved" tap must persist: `coach_saved_items` (`202612141810`) can hold ids `opp.weekend`, `opp.workshop`, `opp.trial` with state `saved`, so yes |
| V6-SCR-45 | Enquiries | adapt | `visitors/VisitorRequestsCard.tsx`, `visitors/rules.ts` (`messages/inbox.ts` is the wrong module: linked-family chat) | List and seen exist; Reply must be draft-then-coach-approves; "Invite to connect" has no flow | `mark_visitor_request_seen`, `pageRequests` | No (G3, G4) |
| V6-SCR-46 | Menu | replace | `menu/MenuViews.tsx` is not the menu; `ui/MenuList.tsx` + `ui/menuRows.ts` hold the row list | V6 has seven fixed rows | none | Yes |
| V6-SCR-47 | Fees | adapt | `fees/service.ts`, `fees/moneyService.ts`, `fees/model.ts`, `fees/upiLink.ts` | Ledger engine complete; "Confirm paid" = `confirm_upi_claim` when a claim exists, else `record_manual_fee_payment`. `FeeV3.tsx` is look only | `record_manual_fee_payment`, `confirm_upi_claim`, `create_fee_invoice`, `upiLink` | Yes: `fee_invoice_balances`, `fee_payment_claims`, `academy_payment_settings`. A child has no row until an invoice exists for the month |
| V6-SCR-48 | Academy | adapt | `spaces/InviteCoachCard.tsx`, `spaces/links.ts`, `staff/roleService.ts` | Invite by link exists (`create_coach_invite`); members list lacks names, subjects and owner | `create_coach_invite`, `list_staff`, `list_coach_invites`, `staff_role` | No (G5) |
| V6-SCR-49 | Settings | replace screen, reuse parts | `auth/AccountSettings.tsx`, `auth/SignOutButton.tsx`, `support/SupportCasesCard.tsx`, `space/mount/RemindersMount.tsx` | V6 is five rows; password, sign-out-everywhere, data and support stay reachable behind them (05 section 3) | `coach_reminder_prefs_save`, `logout` (`useAuth`) | Yes: `coach_reminder_prefs`; language fixed English |
| V6-SCR-50 | Notifications | new screen, reuse sources | `visitors` (status `new`), drafts waiting for approval (W5's source), `messages/inbox.ts` `loadInbox` | No notifications screen; `today/NeedsYou.tsx` is a Today card list, `messages/inboxToday.tsx` only unread family messages | `list_message_inbox`, `nextAction` | Yes (derived; no notification table needed) |
| V6-SCR-52 | Parent: coach page | adapt | `coachpage/PublicCoachPage.tsx`, `coachpage/pageV2.ts`, `coachpage/serverHead.ts` | Public no-account page and view counting exist; layout is V6's | `public_coach_page_v2`, `get_shared_coach_page`, `record_page_event` | No: look/character and library outcomes/levels not in the payload (G1, G2) |
| V6-SCR-53 | Parent: ask & learn | adapt | `faq/match.ts`, `faq/compose.ts`, `faq/FaqChips.tsx` | Matcher uses only published facts; six V6 chip labels replace `DEFAULT_CHIPS`; `FaqEditor` free answers have no V6 place (parked) | `matchIntent`, `answer`, `fromSharedPage`, `get_shared_coach_faq_by_ref` | Yes for answering. Unanswered questions are not stored (only an intent count); route them to the enquiry form |
| V6-SCR-54 | Parent: express interest | adapt | `visitors/VisitorForm.tsx`, `visitors/rules.ts` | Existing form requires batch, child name, parent first name, age, phone; V6 asks name, child's age, message | `submit_visitor_request_v2` (+ `_by_ref`), `checkEnquiryConsent` | No (G3) |

### Actions

| ID | V6 item | Decision | Module(s) | Why | Rule lives in | Database stores what V6 needs? |
|---|---|---|---|---|---|---|
| V6-ACT-53 | Ask a ready question | reuse | `faq/compose.ts` | `answer(intent)` | `answer` | Yes |
| V6-ACT-54 | Ask in own words | reuse | `faq/match.ts`, `faq/compose.ts` | `ask(question, facts)`; never guesses | `ask`, `matchIntent` | Yes |
| V6-ACT-55 | Send an enquiry | adapt | `visitors/rules.ts` | Same screening and rate limits; fields differ | `submit_visitor_request_v2` | No (G3) |
| V6-ACT-56 | Publish or unpublish the page | reuse | `coachpage/service.ts` | `publishPage`, `unpublishPage` | `publish_coach_page`, `unpublish_coach_page` | Yes |
| V6-ACT-57 | Sign out | reuse | `auth/SignOutButton.tsx` | Already warns about unsent device drafts | `logout` | Yes |

### Database gaps (W6)

- **G1 character on shared items:** `public_coach_page_v2` / `coach_page_snapshots` carry `theme_key` (six old accents) and `pack` only. `coach_look` is owner-only and gender is in the coach profile table of `202612161100`. Publish must snapshot theme, palette, tone, avatar, gender and main subject, and the public read must return them. **Since 23 Dec: candidate `202612232120_v6_parent_page` (look and gender for the parent page). Not applied.**
- **G2 library wording:** slots are `page.headline`, `page.about`, `roadmap.title`, `poster.headline`. No per-subject outcome lines (four), level names with ages, or safety line. `brochure.*` app copy holds drawing's sample outcomes only.
- **G3 enquiry fields:** V6's form has no phone, no child name and no class choice; `visitor_requests` requires `child_name` and `guardian_phone`, and the v2 function requires a batch. Without a contact the coach cannot Reply and parents have no account: **conflict in V6, not listed in 05-DECISIONS**. Recommendation: keep one phone field (V6-R-32 and "Your details go only to the coach" still hold), make batch and child name optional in an additive function. **Since 23 Dec: candidate `202612232120_v6_parent_page` (`submit_page_enquiry`: parent's name, child's age, phone, message). Not applied.**
- **G4 Invite to connect:** no function turns a visitor request into a parent link; `issue_parent_link_invite` needs an existing student and a guardian e-mail. Cheapest: add the child to the roster first (`move_visitor_request_to_trials` exists), then the existing invite.
- **G5 Academy members:** `list_staff` returns e-mail, role and classes for admin/coach only. Needs display name, main subject and the owner row. **Since 23 Dec: candidate `202612232130_v6_academy_members` (names, roles, main subject). Not applied.**

## Features with no place in V6, checked against the running app (05-DECISIONS section 3)

How checked: every bottom tab, menu row and Settings row opened on 23 Dec 2026 in the local web build with the fictional test backend (one academy, one class, one student, owner role, V6 switch off, personalised space on), plus the entry points in `App.tsx` for cards that only show with data or for other roles. Admin, coach, assistant and parent roles were not walked. Nothing was removed. "Remove when" is the V6 screen whose arrival should take away today's entry point. 05-DECISIONS.md is not edited by this lane: the rows marked NEW are for P125 to add.

### A. Listed in section 3: parked

| Feature | Entry point today | Remove when |
|---|---|---|
| Make-up classes | Student profile (`RosterScreen`: `MakeupCard`, `MakeupProposeCard`); parent app `ParentMakeupCard` | SCR-27 (parent card: decide with Parent app) |
| Holidays card | Settings and account → Your holidays; Schedule → Holidays | SCR-49, SCR-21 |
| Workshops and camps | Menu → Workshops; Menu → Packs, terms, camps | SCR-46 |
| Monthly and academy reports | Menu → Reports | SCR-46 |
| Child report cards | Menu → Child cards; student profile | SCR-46, SCR-27 |
| Class photos and portfolio | Student extras (`ui/ChildExtras` `PortfolioCard`) | SCR-27 |
| Check-ins | Today "Kind check-in" card (`CheckinsCard`) | SCR-15 |
| Trial-request board | Menu → Trials; Today "Needs you" trial item | SCR-45, SCR-46 |
| Attendance patterns | Today `CoachSignals` / `CoachAttendanceAlerts` | SCR-15 |
| Spotlight | Today "Spotlight today" (`Spotlight`); locked pin `coach-spotlight.spec.ts` | SCR-15 (needs a contract pull request first) |
| Home-practice cards | Collect Feedback (`FeedbackStudioMount` `HomePracticeCard`) | SCR-28 |
| Provider listing | Menu → Profile ("Provider profile"); locked pins `provider-*.spec.ts` | SCR-46 (needs a contract pull request first) |
| Language picker | No picker found in the Coach screens walked | nothing to remove |

### B. Listed in section 3: kept, must stay reachable

| Feature | Entry point today | Where it must be reachable in V6 |
|---|---|---|
| Sign-in recovery, change password, sign out of all devices | Sign-in; Settings and account → Settings | SCR-02, SCR-49 |
| Download or delete my data, export | Settings → Settings ("Your data", "Full backup") | SCR-49 |
| Support cases, report a problem | Menu → Support and safety; Today `OwnerNoticesCard` | SCR-49 "Support", SCR-50 |
| Parent consent and family connections | Menu → Families; Today "Parent connections" | SCR-27, SCR-50 |
| Safety notes for sport | Class plan and expertise packs | SCR-16, SCR-18 |
| Assistant and owner permissions | Menu → Staff and roles | SCR-48 |
| Conflict and offline handling | Attendance, feedback drafts | SCR-24, SCR-28 |

### C. NEW: built features section 3 does not mention

Recommendation column is this lane's proposal, not a decision.

| Feature | Entry point today | Recommendation | Remove when |
|---|---|---|---|
| "Needs you" list, "children need feedback" | Today; locked pins `coach-needs-you*.spec.ts` | Replace by Today stages and Notifications | SCR-15, SCR-50 (contract pull request first) |
| Metric tiles: fees collected, attendance, children updated | Today (`TodayTiles`) | Park | SCR-15 |
| My Week, venues, "I cannot teach today" | Today, Menu → My Week (`LiveMyWeek`, `UnwellCard`) | Park; Cancel on the class covers one date | SCR-21 |
| Timing clash warning | Today (`TimingClashRow`) | Keep the rule where a class is added or moved | SCR-15 |
| Run one-minute class | Today (`OneMinuteCard`) | Park | SCR-15, SCR-22 |
| Quick start | Menu → Quick start; Today `QuickStartGate` | Park | SCR-05, SCR-06 |
| Follow-ups, wrap-up, setup card, "taking shape" | Today | Park | SCR-15 |
| Confirm coach changes | Today (`ConfirmChangesCard`), Staff and roles | Keep (permissions) | move to SCR-48, SCR-50 |
| Updates list (drafts, published, failed) | Menu → Updates | Keep the failed and waiting states | SCR-29, SCR-50 |
| Family messages, replies, announcements, reactions | Menu → Messages; Today slot; `CoachAnnounce` | Keep replies reachable; Broadcast is on the class | SCR-21, SCR-50 (V6 has no message screen: founder question) |
| My Teaching Path | Menu → My Teaching Path | Park (course roadmap replaces) | SCR-20 |
| Personal style, share assets, parent answers (FAQ), page statistics, reminders | Settings and account | Style → SCR-31; share → SCR-32; FAQ and statistics park; reminders → SCR-49 "Notifications" | SCR-49 |
| Repeating schedule, jump to a date, remind families, "Need a different time?" | Schedule | Remind families → SCR-23; others park | SCR-21 |
| Batches, batch templates, scan student list | Students | Batches live in Classes; photo scan is SCR-26 "Import from a photo" | SCR-21, SCR-25, SCR-26 |
| Fee plan, monthly invoices, reconciliation, record fee | Fees | Keep: without invoices V6 Fees has no rows | SCR-47 (V6 shows no place: founder question) |
| Progress report preview, weekly update suggestions | Collect Feedback | Park | SCR-28 |
| Coach and Parent workspace switch | Settings and account | Keep: one account can be both | SCR-49 |
| All coach journeys, Waitlist and seats, Activity history | Menu (placeholders, "Not built yet") | Drop with the old menu | SCR-46 |

## Old tests that contradict V6

**When they break.** `playwright.config.ts` builds with `EXPO_PUBLIC_COACH_V6=off` (and `PERSONALISED_SPACE=off`), so none of the e2e tests below fail while V6 screens sit behind that switch; V6 is proven by `playwright.v6.config.ts` (`testing/v6/`). Each breaks on the day the switch is removed or V6 becomes the default, not before. Component tests render components directly: they break only when the old component is edited or deleted. Line numbers are on `v6/w0-foundation`; nothing was run for this list.

### A. Look-only tests (retire or rewrite in the lane that ships the V6 row)

| File:line | What it pins | Replaced by |
|---|---|---|
| `e2e/prototype-visuals.spec.ts:62` (VIS-01) | Old final-prototype palette and Bricolage on Coach sign-in | V6-SCR-02 |
| `e2e/prototype-visuals.spec.ts:80` (VIS-02) | Coach pastel stat cards, floating navigation, SVG | V6-SCR-15 |
| `e2e/prototype-visuals.spec.ts:138` (VIS-04) | Old desktop phone frame and `rgb(12,23,34)` paper | V6-SCR-01, V6-SCR-02 (Coach half only) |
| `e2e/coach-v3-menu.spec.ts:15` (MENU-01) | V3 menu row order, "New in v3" group | V6-SCR-46 (seven fixed rows) |
| `e2e/coach-v3-nav.spec.ts:7,17` (NAV-01/02) | Five tabs Today, Schedule, Collect Feedback, Students, Fees | V6-R-01: four tabs Today, Classes, Students, Feedback |
| `e2e/coach-v3-screens.spec.ts:6,12,17` (SCR-01..03) | V3 titles, subtitles and row text | V6-SCR-21, V6-SCR-25 |
| `e2e/coach-v3-topbar-today.spec.ts:27,107,115` | "Coach Plus, academy, role" top bar, next-class hero with Open | V6-R-02, V6-SCR-15 |
| `e2e/ui-parity-{capture,compare,pixel}.spec.ts`, `students-parity-capture.spec.ts` | V3 pictures (run only with `UI_PARITY`) | all V6 screens; superseded by `testing/v6/compare.ts` |
| `e2e/ux-onboarding.spec.ts:14` | W3 three-step wizard and Launchpad look | V6-SCR-03 to V6-SCR-08 |
| `tests/component/coach-palette.test.tsx:71-92`, `useTheme.test.tsx:14` | One pastel Coach palette (`#F2D58A`) | 12 themes and 20 palettes (V6 theme rows) |
| `tests/v4plus/theme.test.ts:8-11` | Six pack accents on one dark base | same (05 section 2) |
| `tests/component/v4plus-today-vis-a.test.tsx:20,26,31` | V4+ teaser, next-class and pill looks | V6-SCR-15 |
| `tests/component/v4plus-today-hero.test.tsx:29-230` (mostly) | V4+ hero, ribbon, "Make it yours" button placement, rotation | V6-SCR-15, V6-STG-03 to 12. Keep :219 (failed read shows nothing) and :243 (no UI from data) as ideas |
| `tests/component/v4plus-vis-b.test.tsx:28-114` | V4+ studio and persona layout | V6-SCR-16, 20, 09 |
| `tests/component/CoachTopBar.test.tsx:8,35,46,53` | Old top bar content and "All coach journeys" button | V6-R-02 |

`tests/component/ParentBottomNav.test.tsx` is the Parent app: not contradicted by V6.

### B. Behaviour that MUST survive (move the assertion to the V6 screen; do not delete)

| File:line | Behaviour protected | What may need updating |
|---|---|---|
| `e2e/auth.spec.ts:4-192` | Validation keeps the form, neutral messages, recovery, tab isolation, no app after load failure | Headings and button names |
| `e2e/easy-signup.spec.ts:29,38,46` | Sign-up with confirmation off and on | Form fields, password of 8 for new accounts |
| `e2e/quick-start.spec.ts:9-46` | No duplicate class on retry, nobody pre-marked, invalid input creates nothing | Entry moves to V6 Classes steps |
| `e2e/onboarding-v2-step3.spec.ts:82,96-126` | Failed save keeps entries; Home gate (`coach_home_ready`); invited coach passes; reduced motion | V6 brings the skip link back, so the gate assertions (:96, :114) must be re-decided by the W2 lane |
| `e2e/coach-v3-menu.spec.ts:49,58,80,90` | Way back from every page, no dead tap, Sign out only in the menu area, toast clears | New row names |
| `e2e/coach-v3-topbar-today.spec.ts:55-104,120,129` | Never 0% or "all clear" on a failed or loading read | Tiles are gone; apply to V6 bell, Notifications, Today |
| `tests/component/CoachTopBar.test.tsx:20,29` | No count or all-clear while loading or failed | V6 red dot |
| `tests/component/v4plus-today-avatar.test.tsx:22` | Gender is never guessed | 05 section 2: gender now sets the starting avatar when the coach states it |
| `testing/v4/e2e/**` (all), `e2e/{voice-feedback,attendance-correction,fees*,parent-*,classes,roster*,class-*}.spec.ts` | Money, attendance, approval-before-send, privacy, offline drafts | Screen names and routes only; assertions on data stay |

### C. Locked pins in `e2e/acceptance/**` (lanes may not edit; each needs a contract pull request the founder asked for)

| File:line | What it pins | Conflicts with |
|---|---|---|
| `coach-needs-you.spec.ts:58-129` (+ :20,:47) | "Needs you" above "Your teaching workspace"; tabs Schedule and Today; "Post update" | V6-SCR-15, V6-R-01 (no such heading on V6 Today) |
| `coach-needs-you-fees-overdue.spec.ts:30,63,141-272` | "Needs you" card with fees item, tab Schedule, heading Fees | V6-SCR-15, V6-SCR-47, V6-SCR-50 |
| `coach-spotlight.spec.ts:11,66-173` (tab Schedule :32) | "Spotlight today" card on Today | V6-SCR-15 (spotlight parked, 05 section 3) |
| `login-signup-password-rules.spec.ts:23,143` | "at least 6 characters" | 05 section 2: at least 8 for a new account |
| `login-signin-verification.spec.ts:28,37,257,301`, `login-recovery.spec.ts:21,165-168,210,282` | 6-character message (sign-in of old accounts must still work), heading "Your teaching profile", "Welcome to Coach Plus", tabs Students/Today | V6-SCR-01 to 03 |
| `login-academy-isolation.spec.ts:15,19,99-203` | Setup headings, academy creation steps, Today tab | V6-SCR-03, V6-SCR-04 (isolation itself must survive) |
| `login-session-stability.spec.ts:114,121`, `login-signout-change-password.spec.ts:212-213,238,245,250` | Tabs "Collect Feedback"/"Schedule"; Menu row "Settings and account" | V6-R-01, V6-SCR-46 (session and sign-out behaviour must survive) |
| `provider-listing-publish.spec.ts:11-22` | Menu heading, "My Class Page" row | V6-SCR-46, V6-SCR-39 |
| `provider-profile-verification.spec.ts:27-156` | Menu row "Profile" (provider verification) | V6-SCR-46 has no such row (provider listing parked) |
