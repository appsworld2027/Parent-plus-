# P344 on #931 `v6.6/check` at 3aa162ae1946a7db4507cc09b3e0d67964316836: MERGE when its checks are green

28 Dec 2026. Spot check.

- "What the app already has" and the rulings: 27 file and line references opened, 26 lead to what they say.
- Section 6 against every live SQL file on PostgreSQL 17.12: `class_lessons` is a function; `cancel_parent_feedback` is the owner's alone; `class_run_session` closes 12 hours after the class; the storage rule is `voice_notes_audio_insert`; `class_media_object_id_fkey` holds the file; `session_plans` only for its coach; the export reads eight tables; bucket limits. All true.
- `check:docs`: 0 problems.

| Severity | Finding |
|---|---|
| LOW | 10, V6-GAP-24: `src/v6/classes/model.ts`:39 should be :45, as 05-DECISIONS says |
| LOW | 10 section 6.8 and 05-DECISIONS:688: "the kept class does not show" the notes of a class joined into it. `class_memory` of #930 does show them. DATABASE_CHANGES.md:867 at e783ed57a said the same |
| LOW | 10 section 6.3: `captures` still has `student_id`; #930 has `capture_students`. 6.4: Recordings is read by `my_captures`, not directly |

NOT RUN: the makers' pages of 6.5; anything hosted; the corrections about the prototype's behaviour were read, not tried.
