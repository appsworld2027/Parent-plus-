# Independent proof: may the six V6.6 files go on the database that main uses? 28 Dec 2026
**Verdict: APPLY** (files 1000, 1010, 1020, 1030, 1040, 1050 only), under the conditions at the end. Local PostgreSQL 17.11 only; nothing hosted was contacted, so that the hosted database equals the files of the repository is NOT verified here.

Database branch `6e97f31b628a3aaee5e59fbe137c7916a38a794e` (still the head at the end), main `8713d74674a616e62d2a9f210222004722da3271`. Blobs:

    6c9379cb612fc789e5185e1dd18b449fae64b864 202612281000_v66_agreements.sql
    b9b1197550b6ad07de0bc13d1d58f73ef5b92b5f 202612281010_v66_class_notes_tables.sql
    bb93c1c3e8c50897817efd07397fc6cd758ac17a 202612281020_v66_class_notes_writes.sql
    9475b177d738f8666ba3d7bea0320252dd2cdf3d 202612281030_v66_class_notes_reads.sql
    739beb89674c11563b00470ecb2e7b60cbe36f5e 202612281040_v66_ai_uses.sql
    dfd25751703a9003e49a377940e3a64c561c89e1 202612281050_v66_moment_pictures.sql

Never included: 1060, 1900, 202612050041, 202612231910, 202612251400, 202612251700. The database is built by `testing/v6/p342/pg.sh` (273 live files, V66=no), then the six files with `psql -1 -v ON_ERROR_STOP=1`.

## 1. F02 older database tests: PASS, with a limit
`h/f02.sh vitest.config.mts without`, then `h/f02.sh testing/v6/p342v/vitest.with-v66.mts with` in the main worktree; comparison per test by `h/cmp.py`. main's own tests; the stand-in reads the SQL from the database branch.

    files 253 253, only on one side: none      tests 3262 3262, only on one side: 0
    without: 3261 passed 1 failed   with: 3262 passed 0 failed   different status: 1
      names-question-db.test.ts "random sentences ... half 1": without = timed out at 60 s (this machine was loaded), with = passed
    Run alone, both ways, with ParentClassMediaServer and persona-db: 38 passed / 38 passed, different status 0

NOT RUN: `testing/v4/launch/S-45-launch.test.ts` (main's normal suite leaves it out).
Limit: no older test got the six whole files. 243 of 254 databases got the changed old objects only (columns, checks, triggers, the four functions), because the tests build a part of the schema; 11 have no class_media. The functions the stand-in makes are the text of 1050 (`h/swap.mjs`: 4 of 4, white space aside). Section 3 ran on the whole files.

## 2. F04 catalogue: PASS
`h/cat.sql` before and after (`out/before.txt` 5,722 lines, `out/after.txt`, `out/cat.diff`). 1,096 existing relations, functions, policies, buckets, publications, schemas, roles, default rights and jobs: none gone, **no right, policy, RLS flag, bucket, publication or job changed**. Every change to what existed:

| Object | Change | For main |
|---|---|---|
| coach_media_consent_events | column allow_ai_notes default false; a check; trigger v66_agreement_changed after insert | harmless: old inserts keep working; the trigger touches only messages of rows in moment_shares |
| view coach_media_consents | one column at the end | main names its columns |
| class_media | no_child, moment default false; checks on state, state/object and subject_ids looser; a new check only for the new columns; an index; a trigger on delete only when moment | old rows pass and are treated as before |
| class_media_path_allowed, finish_class_media, queue_parent_feedback, parent_can_read_handoff | one condition more, true only for no_child / moment / removed; same owner, rights, search_path | same answers for old rows |
| parent_feedback_handoffs | trigger after update, acts only on moment_shares | harmless |
| academies, students, class_sessions, observations, class_media, auth.users | foreign key triggers of the new tables (cascade or set null) | never block a delete or a move of a class |

All new SECURITY DEFINER functions: `search_path=''`, execute for anon: none. Remark, not a fault: `ai_uses_id_seq` (1040, table ai_uses) gets the default rights for anon, as the seven other public sequences have; the API has no way to it.

## 3. F01 main's journeys on local services: PASS for what was run
GoTrue v2.180.0, PostgREST v13.0.7, main's web build, PostgreSQL 17.11. The six files were applied to that running database, with main's rows already in it.
main uses directly: tables coach_media_consents, class_media, parent_feedback_handoffs; functions queue_parent_feedback, finish_class_media, prepare_class_media, record_coach_media_consent, parent_media_permission, get_parent_media_permissions, cancel_parent_feedback, disconnect_parent_link, archive_student. No embedded select of main crosses a new foreign key.
* `h/journey.py` through REST, 81 answers: sign-up, academy, students, parents, invited coach, class start/end/move/cancel, attendance, feedback, messages, announcement, agreements, photo and video, taking back, page publish, disconnect, archive, export. Before against after: the same but for an event counter and the numbered page address, which also differ between two runs before.
* Browser (`h/ui2.sh`, rtk-journey): sign-up, course, attendance, invitation, parent joins, feedback sent, parent reads it, agreement screen saved (all three yes), page published. Before and after: passed, same words on every screen.
* Browser acceptance probes (smoke, b-teach, a-page, a-invited). Three fail before AND after with the same check results: a-invited "invited", a-page "R30", b-teach "away longer" (cause not examined further). "found the app" failed before only because my copy of the test did not know main's newer buttons yet; corrected, it passed before too. Four SEARCH checks failed only in the second run: the first run had left an academy of the same name. With that removed they pass with the six files in; with it left they fail again. Not the files.
* NOT RUN: photo upload in the browser, voice, AI, push: the local stack has no Storage and no Edge Functions. For photos the storage row was put in by SQL and the upload rule asked directly.

## 4. Review of the newest changes: PASS, one LOW finding
`h/item4.mjs`, output `out/item4.txt`: every check passed.
* delete_class_review and delete_capture (1020, the new first line of each): owner, admin, invited coach without an own academy, other coach, a new owner, a coach who left one academy and works in another: save, delete, delete again and delete-before-save all work. Parent, coach who left, attendance assistant (can never save such a row), signed in but not joined, unverified, visitor: one refusal for a real, an invented and an empty number, nothing written.
* **LOW, `supabase/candidates/202612281020_v66_class_notes_writes.sql` lines 158-168 and 253-262:** whoever is staff ANYWHERE (also of a self-made empty academy) still learns whether a number exists: someone else's number gives 42501, an invented one gives `{"id":..}`. Such a person can also block a number they know before its coach has saved it. Numbers are random UUIDs made on the phone, nothing else is told, and main does not call these functions: not a reason to wait. "One answer for every number" is true only for people who are staff nowhere.
* By design: a coach removed from their only academy cannot read or delete own recordings any more (before this change neither for a row that exists).
* class_memory (1030 lines 32-35, tick rows): one row for ticks alone; no second row with a waiting note, a My teaching line or a review; the owner sees the coach's ticks and never the My teaching line; two coaches give two rows; pages correct; other coach and admin see nothing; parent, other owner, coach who left, assistant and visitor are refused; a class or child of another academy answers as an invented one.
* The lane's own tests: 176 of 176. `race.mts` on 17.11: all 16 pass.

## 5. Twice, and with a reader: PASS
Second application: exit 0 six times, catalogue identical. Way back (both .down files): catalogue identical to before. `bash h/hold.sh`:

    == A. reader on every table, nothing applied yet
    202612281000_v66_agreements exit 3 578 ms ERROR:  55P03: canceling statement due to lock timeout
    202612281010_v66_class_notes_tables exit 3 71 ms ERROR:  P0001: 202612281010: apply 202612281000 first; nothing applied
    202612281020_v66_class_notes_writes exit 3 95 ms ERROR:  P0001: 202612281020: apply 202612281010 first; nothing applied
    202612281030_v66_class_notes_reads exit 3 95 ms ERROR:  P0001: 202612281030: apply 202612281020 first; nothing applied
    202612281040_v66_ai_uses exit 3 60 ms ERROR:  P0001: 202612281040: apply 202612281020 and the names files first; nothing applied
    202612281050_v66_moment_pictures exit 3 60 ms ERROR:  P0001: 202612281050: apply the files before it first; nothing applied
    nothing changed at all
    == B. 1000 applied without a reader, then the reader
    202612281000_v66_agreements exit 0 60 ms 
    202612281000_v66_agreements exit 3 561 ms ERROR:  55P03: canceling statement due to lock timeout
    202612281010_v66_class_notes_tables exit 0 137 ms 
    202612281020_v66_class_notes_writes exit 0 44 ms 
    202612281030_v66_class_notes_reads exit 0 29 ms 
    202612281040_v66_ai_uses exit 0 38 ms 
    202612281050_v66_moment_pictures exit 3 541 ms ERROR:  55P03: canceling statement due to lock timeout
    class_media columns new: 0
    == C. reader gone, 1050 again
    202612281050_v66_moment_pictures exit 0 90 ms 
    catalogue same as after a clean run
    == D. all six a second time while a reader holds
    202612281000_v66_agreements exit 3 552 ms ERROR:  55P03: canceling statement due to lock timeout
    202612281010_v66_class_notes_tables exit 0 79 ms 
    202612281020_v66_class_notes_writes exit 0 72 ms 
    202612281030_v66_class_notes_reads exit 0 29 ms 
    202612281040_v66_ai_uses exit 0 44 ms 
    202612281050_v66_moment_pictures exit 3 583 ms ERROR:  55P03: canceling statement due to lock timeout
    same
    == E. app keeps working while 1050 waits for the reader
    main's read during the wait: 51 ms
    202612281050_v66_moment_pictures exit 3 568 ms ERROR:  55P03: canceling statement due to lock timeout
    == F. not in one transaction (psql without -1)
    0

A plain read of main sent while 1050 waited took 51 ms here; it can wait up to the half second. A writer on class_sessions makes 1010 give way the same way (55P03, nothing left).

## Conditions
1. This order, **each file as ONE transaction**. The files have no begin/commit: line by line, the half-second limit and the table locks of 1050 end after their own statement.
2. 55P03 means nothing was done: run the same file again before the next one. Files after a missing one stop by themselves.
3. "is not the text / not the one this file was written for" (1000, 1050) means the hosted database differs: stop, do not work around it.
4. Afterwards read back read-only: class_media has exactly the four checks of 1050. It drops the old ones by name, so an old one with another name would stay; that would hinder V6.6 only, not main.

Logs: `out/`; scripts: `h/`; my changes to test copies (ports, newer button names): `h/mainwt-test-copies.patch`. Local servers, containers and databases I started are stopped; the worktrees `dbwt` and `mainwt` are still here.

# Addendum: 202612281070_v66_child_left_early (origin/v6.6/database-2 at 9da4dab74): APPLY
SQL blob `e57151e9e5bc790be79241efe7655f3b03721689`; rollback blob `26a931561f016cadb227d1654775adf922e72b86`. PostgreSQL 17.11, six files first (catalogue equal to the tested state), local only.
1. Guard: each of the three functions altered in turn: exit 3, catalogue unchanged. Applied: only v66_joined added (search_path empty, no execute for anyone but the owner) and the text of v66_put_lines and save_capture changed; signature, owner, rights, search_path equal. Twice: identical. Rollback: catalogue identical to the live state (md5 c1492362, 984588af), also twice. Whole way back of V6.6 with 1070 in: as before V6.6.
2. `h/early.mjs`, `out/early-old.txt` against `out/early-new.txt`. Newly kept, words only: last day put back, away, archived, left 600 days ago. Still refused: joined later, other class, other academy, invented; every photo and video, also with a yes on record; sharing; assistant, coach who left, other coach, other owner, parent. A line moved from a photo loses its link; from audio it takes the recording along. Readers: only the writing coach and the owner; nobody else gained a row.
3. No object of main in the difference. The lane's v66 tests: 207 of 207.
4. V6CoachRemoved: 6 fail here on v6.6/join-next and on main, Node 22 and 24. With 60 ms waits instead of 12 microtask turns: 8 of 8. The screens arrive by import() (src/auth/AuthGate.tsx 50-51, src/start/parts.ts 23). CI run 52256008270, fast-tests: 0 failed.
