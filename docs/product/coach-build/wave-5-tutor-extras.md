# Wave 5: tutor extras (skills, portfolio, home practice, workshops, kit fees, reports)

Goal: the features that make home tutors prefer this over WhatsApp.
Entry: waves 1 and 3 merged (voice for input, UPI for fees). Design principle: each extra must be fillable by voice or one tap; no new typing burden.

## W5-T1 Subject skill checklists (C13.1)
Files: `src/teachingpath/*`, `src/learning/*` (fixed skill tags today). Add subject templates (phonics, art, craft) as data, not code: `src/teachingpath/templates.ts` (new) listing skills per level; tutor ticks skills per child in one tap; voice draft can suggest ticks (suggestion only, tutor confirms).
Test first: `tests/teaching-path.test.ts` additions: tick history kept; parent sees ticks in progress view; unknown skill ignored.

## W5-T2 Child portfolio and reading clips (C13.2)
Files: `src/photos/*`, `src/class-media/*`. Portfolio = a child's approved media over time, parent-visible; short clips (max 30 seconds) for reading; same consent and private bucket rules.
Test first: `tests/class-media.test.ts` additions: portfolio lists only consented, approved items; clip over 30 s rejected; signed URLs expire.

## W5-T3 Home practice suggestions (C13.3)
Files: `src/observations/postForm.ts`. Today: manual "try at home" line. Add three suggestions generated from the approved note's skills (rule-based from template data, no AI call); tutor picks or edits.
Test first: `tests/post-form.test.ts`: suggestions only from the note's ticked skills; none when no skills.

## W5-T4 Workshops and camps (C14.1)
Files: (new) `src/workshops/*`, candidate `…workshops.sql` (next free number): table `workshops` (title, date range, capacity, fee, kit fee), `workshop_enrolments` (child, status). Tutor creates one in under a minute; families can be invited in app; attendance reuses existing class session model where possible (a workshop session is a class instance of a one-off batch: confirm this before building a new model).
Test first: PGlite tests: capacity respected; a child can be in a workshop and a regular batch; cancellation notifies enrolled families in-app.

## W5-T5 Material kit fees (C14.2)
Files: `src/fees/*`. A kit fee is an extra invoice line on a workshop or batch, one-off.
Test first: `tests/fees-v3.test.ts`: kit line appears once; part payment applies across lines; UPI link amount equals the total due.

## W5-T6 Reports (C11.1)
Files: `src/reports/*`. Monthly report v2 includes skill ticks, portfolio picks and attendance; academy report (`AcademyReportCard.tsx`) reads for the single tutor; export remains.
Test first: `tests/monthly-report.test.ts`, `reports-export.test.ts` additions.

## Wave 5 acceptance
Each extra usable with at most two taps or one voice note; consent rules respected; `npm run check` and e2e green; reviewer signs off.
