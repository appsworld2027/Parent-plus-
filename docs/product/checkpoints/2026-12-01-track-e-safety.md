# Checkpoint: Track E, safety indicator on lists (audit P-01, step 5)

Role: Dev. Branch `ai/fix-safety-indicator-p01`, parent `origin/MM/development`, start SHA `b97dbe2dc4308213d4911ae50289f83323c7e07f`, destination `MM/development` (PR to be requested by the controller). Purpose: a coach sees which children have a safety note without opening each; assistants see an indicator only; structured safety card per prototype. K1-K5 not decided.
Used: test-driven-development, verification-before-completion. Cezar not run. Independent review pending.

## Decisions (not separately approved, reversible)
- Assistant sees an indicator only (that a note exists, for children currently in their assigned batches), never the text.
- A failed or malformed flag load shows one alert and no badges; it never reads as "no notes".
- Prototype's amber "card missing" flag deferred.

## Red then green
- Database tests: file missing (ENOENT, 15 skipped), then 15 pass. Mutation: removed the current-enrolment filter, SI-02 failed; restored.
- Rules tests: module missing, then 11 pass. Mutation: dropped the agreement check, SF-06 failed; restored.
- Component tests (`npm run test:component` config): module missing, then 8 pass. Mutation: badge always shown, 4 failed; restored.

## Database change list (candidate `supabase/candidates/202612010061_safety_indicator_and_card.sql`, NOT applied; PGlite only; rollback notes at the end of the file)
1. New table `public.student_safety_cards` (RLS on, grants revoked, owner select policy).
2. New function `public.save_student_safety_card(uuid,text,text,boolean)` (SECURITY DEFINER, owner only).
3. New function `public.student_safety_flags(uuid)` (SECURITY DEFINER; owner all, active assistant only own current batches of non-archived students; ids only).
4. New function `public.get_student_safety_card(uuid)` (SECURITY DEFINER, empty search_path, owner only, revoked from public/anon; null when no card).
Needs 202611280031 and 202611300079 (and 81 in tests). No existing object is altered or dropped.

## App
`src/safety/flags.ts`, `cardRules.ts`, `SafetyIndicator.tsx`, `SafetyCardForm.tsx`, `service.ts` (two RPC wrappers). `src/roster/RosterScreen.tsx`: additive only (hook, badge on student list and batch members, notice, card form on profile).

## Not done / follow-ups
- Assistant screen (`src/staff/AssistantAttendance.tsx`) is outside this track: wire `useSafetyFlags(academy)` and `SafetyBadge` there after the candidate is applied.
- Flags load once per Roster mount; a note saved on the profile shows its badge after reopening the Roster.
- Class roster (Classes screen) does not show badges yet.
- Hosted checks, device and screen-reader checks NOT RUN.

## Review fixes (controller, after merge of MM/development e222af4)
parseFlags(null) is now unknown; assistants no longer see archived students; SafetyCardForm loads the existing card (get_student_safety_card). Founder row renumbered to 105. Each red first (6 database/rules and 2 component tests failed), then green.

## CI fix (PR #86 foundation Playwright)
Cause: the flags notice added a second alert. The notice now shows only when the roster loaded and no action error is showing; the e2e backend fixture answers student_safety_flags with [] and get_student_safety_card with null; card Save is disabled when the existing-card load failed (SI-C11, mutation-checked). SN-09 assertions unchanged. SI-C3 (flags-only failure keeps the loud alert) still passes.
