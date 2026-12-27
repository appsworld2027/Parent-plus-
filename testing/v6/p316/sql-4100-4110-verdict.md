# P316: SQL 202612254100 and 202612254110, 26 Dec 2026

| File | Blob | Verdict |
|---|---|---|
| `202612254100_v6_page_address.sql` | `71f57d480e9701522d2c735d9671593630add9e8` | **PASS** |
| `202612254110_v6_page_class_groups.sql` | `9f5ad75b64ec6eab27719a06895e786d357d7e90` | **NOT PASS** (G1) |

A verdict counts for the blob only. Database: disposable PostgreSQL 16 with 259 other SQL files in live order (`testing/v6/p318/pg.sh`). It cannot show that the hosted functions are the same; the file checks that itself and stops.

## 4110: G1 (S2). A class with a normal name can disappear from the parents' page
`page_timings` still ends in `limit 50`, without an order. Before, all classes with a hidden name were one row per hour. Now each has rows of its own, and they push others out by chance.

Run: 32 classes on 2 days, two of them with a normal name ("Beginners", "Weekend batch"). Without the file: both are there. With it: 50 rows, 25 of 32 classes, and **"Weekend batch" is gone**. 20 classes on 3 days give 17. The coach's own list (`limit 60`) is cut to 30 of 32. The file's own reason, thirty such classes, does not come out right either.

Smallest correction: raise both limits far above any real week (for example 1,000), and order the rows inside before the limit with named classes first, so that a cut is never by chance. Test with 32 classes: every class there, the named ones too. Script: `groups-limit.sql.txt` (its `old.sql` is the `page_timings` block of 202612231997).

The rest of the file is right: only the key `group` differs from the two earlier bodies; no id, no name; rights the same.

## 4100: what I tried
- P318's 52 cases pass, 47 of them fail without the file. Its race with real connections: 69 checks in 4 rounds pass.
- `address-attack.mjs`, 66 of 66: the state before the file, with an address held only in the public copy; an unknown function body (refused, nothing left behind); applied twice; no row of a page and no right changed; an old link beside the new address; closed page like an unknown one in five readers; the same address after publishing again; account deleted, then the same name; fifteen names and subjects; all 99 numbers used; a child of the coach's name joins; rights of `anon`, `authenticated` and `service_role`; way back and forward again.
- A storm of 20 seconds: 24 coaches with two names publish, unpublish, type addresses, get children and delete accounts at once, 960 steps. No deadlock, no raw refusal, no address with two coaches. Slowest step 3.1 s on 4 processors.
- `publish_coach_page` differs from the earlier body only in the address lines.

P318's questions
- (a) The way back leaves the table: right.
- (b) A child written अनन्या and a coach called Ananya: accepted as a known limit. It is the rule for every address today, and vernacular work is parked. It belongs in 08-BACKLOG.
- (c) 2.7 s with 500 children: accepted; nearly all of it was there before.

NOT RUN: anything hosted; the read-back after applying is P314's step.
