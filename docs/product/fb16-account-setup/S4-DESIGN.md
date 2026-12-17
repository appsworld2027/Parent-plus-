# FB16 S4 design: coach-owned spaces, academy links, confirmed changes (16 Dec 2026)

Author: S4 build lane (Dev + Database Expert). Status: **DESIGN for independent review; no code yet.** Founder decisions D1, D6, D7, D8 are fixed (ACCEPTANCE.md section 2). Everything marked PROVISIONAL is an AI choice under A5, labelled "not separately approved", reversible. Parent branch for the build: `v4plus/fb16-integration`. This PR branch: `v4plus/fb16-s4-design`, parent `v4plus/fb16-account-setup` (@fcb9afae), purpose docs only.

## 1. Current model (read from `supabase/migrations`, `supabase/candidates`, `src/staff`, `src/auth`)
Plain version: one user, one academy row; a second person gets in only as a "staff" guest of someone else's academy.
- `public.academies(id, owner_id UNIQUE, name, timezone, currency)`: one row per owner. Every coach table (`students`, `batches`, `enrolments`, `class_sessions`, `attendance`, `observations`, `fee_*`, ...) carries `academy_id` and is **owner-only** through `coach_private.owns_academy(academy)`.
- `public.academy_staff(academy_id, user_id, role admin|coach, batch_ids[], revoked_at)` (candidate 202612051510, applied on dev). `staff_role()`/`staff_can()` and a capability matrix (`src/staff/roles.ts` = `coach_private.role_capabilities`). A **Coach** role reads and marks attendance for **assigned batches only** (candidates 0320, 0600, 0610); Admin reads academy-wide (0330); writes stay owner-only. Assistants have a separate invite table (`academy_assistants`, `academy_assistant_invites`, token stored as hash).
- Client: `AuthProvider` loads `academies where owner_id = me`; if none, `my_staff_academy()` returns **one** granted academy (newest). So today a staff coach has no space of their own in the app: the app shows the academy's workspace in a reduced role.
- Public page: `coach_pages(user_id)` with `coach_page_snapshots` / `coach_page_removals` keyed by **`user_id`** (candidate 202612141826; corrected after QA review). Snapshot columns are activity, about, age_group, area, price_note only: **no academy name**. Public reads are `public.public_coach_page_v2(p_ref)` and `get_shared_coach_page`; triggers `recheck_on_roster_change` (students) and `recheck_on_staff_change` (academy_staff) re-validate published text.
- Venue today: `batches.room text <= 100` and provider venue fields; no society/wing/flat split.
- Not built: any link between two academies, any pending/confirmed change, any duplicate detection, any invite with a class.

Gap to the target: the owner-only RLS means any "coach edits the academy's data" path does not exist for writes; the single `academy_staff` row cannot represent "my own business that is also linked to an academy".

## 2. Target model (D1, CP-A7)
- **Space = an `academies` row** (no rename, no new table). Every user already has exactly one via `owner_id UNIQUE`, so "every user owns a space" is mostly a **guarantee plus UI wording** ("teaching business profile"), not a schema break. S4a adds `ensure_my_space()` (creates the row lazily for a user that has none, e.g. an invited coach) and loads **own space first**.
- **Academy = a space whose owner declared an academy** (persona `coach_type`; no new column). Only the label differs.
- **Link** = a row `academy_links` joining an academy space to a coach's own space (+ coach user). The link says "this coach teaches here". Data shared across it needs the confirmations of section 5.
- **Where data lives**: classes the AC teaches *for the academy* live in the **academy space** (owner is the system of record: students, seats, venue). The AC's own space holds the coach's private classes and any class created before the academy joined (D7). The AC sees both through one list, tagged by space.
- `academy_staff` stays as the **access grant** (RLS helpers unchanged, zero change to the high-blast-radius owner-only policies). A link of role coach implies one `academy_staff` row (created on accept); revoking the link revokes it. Admin role stays staff-only for now (no own space needed).

## 3. Data model and RLS (all additive; candidates `supabase/candidates/2026121610xx_*.sql`, rollback header, disposable DB, never applied by this lane)
| Table / function | Columns (main) | Access (RLS, fail-closed) |
|---|---|---|
| `academy_links` | id, academy_id, coach_user_id, coach_space_id, status `invited|active|ended`, confirmed_by_owner_at, show_academy_on_page bool default false (D6), created_at, ended_at; unique active (academy_id, coach_user_id) | read: owner of academy or the coach user. No client writes; only SECURITY DEFINER functions. Other academies read nothing. |
| `academy_invites` | id, academy_id, token_hash, invited_email nullable, batch_id nullable (with or without class), proposed_profile jsonb (B1, used privately until confirmed), expires_at (14 days), accepted_by, status | `proposed_profile` is nulled at once on decline, revoke and accept; **on expiry the purge is lazy** (done at the owner's next `list_coach_invites`); an expired invite can no longer be previewed or accepted, so the profile is unreadable meanwhile (DPDP: necessary data only). An invite made **for an email** works only for the account with that email; one made without an email is a bearer link (S4-D17, PROVISIONAL, QA #601). | read/write owner only via functions; token never stored raw (same pattern as assistant invites). |
| `pending_changes` | id, academy_id, entity `batch|student|venue|seats|identity`, entity_id, proposer_id, patch jsonb (column allowlist per entity), base_hash, status `pending|approved|rejected|superseded|withdrawn`, created_at, decided_by, decided_at | read: owner and the proposer. Decide: owner only; **proposer can never decide their own change** (checked in the function and by a CHECK-style guard). |
| `class_claims` (D7) | id, coach_space_id, batch_id (in coach space), **academy_id** (not a name), status `open|claimed|merged|dismissed`, claimed_at | The tagging act is the coach's explicit `claim_class(batch, academy_id)`, allowed only while the coach has an `active` link (or an accepted invite) to that academy. **Never name matching.** Academy owner reads only name, schedule, venue, seats of claims for their own academy. A same-named but unlinked owner sees 0 (test). |
| `batch_venue_private` | batch_id, academy_id, flat text | owner (+ the coach who owns that batch) only. Separate table because RLS filters rows, not columns (lesson of staff_coach_read review); public/parent functions never join it. |
| `batches` (additive columns) | venue_society, venue_wing (HT venue, CP-B4); `merged_into` uuid null (duplicate merge pointer) | unchanged policies. |
| `page_turnoff_requests` | id, link_id, requested_at, status `open|accepted|declined`, decided_at | read: owner + coach. State at time `at` = `turnoff_state(...)`: open and `at >= requested_at + 24 h` counts as lapsed. |
Functions (all `SECURITY DEFINER`, `search_path=''`, execute revoked from public/anon, granted to authenticated): `ensure_my_space`, `my_spaces`, `invite_coach`, `accept_invite`, `propose_change`, `decide_change`, `settle_pending(academy)`, `duplicate_hints(academy)`, `merge_batches`, `claim_class`, `possible_claims(academy)`, `set_show_academy`, `request_turnoff`, `settle_turnoff`.

### 3.1 24-hour auto-approval, evaluated lazily (no scheduled tasks; directive 13 Dec)
Two layers (QA items 1, 3, 5):
1. **Read-time truth, pure and read-only.** `coach_private.change_status(status, created_at, at timestamptz)` and `coach_private.turnoff_state(status, requested_at, at)` are IMMUTABLE functions; they take the time as a **parameter** (no GUC, no clock setting anywhere in production code). Every reader that must honour the 24 h rule (public page, parent reads, coach overlay, owner list) calls them with `now()`. So the rule holds at 24 h even if nobody has written anything.
2. **Settlement writes the result into the base**. `coach_private.settle_pending(academy, at timestamptz)` (not granted to any client role) applies due, allowlisted patches (idempotent; `base_hash` mismatch becomes `superseded`; one `pg_try_advisory_xact_lock(hashtext(academy))` per academy, and if the lock is busy the call returns, since another caller is settling; no `SKIP LOCKED`). Public wrappers call it with `now()` and are **VOLATILE** `public.settle_my_changes(academy)` functions that the client calls as a **POST RPC** (never GET); inside, the call is wrapped in an exception block so a settle failure never fails the read (fail-soft for reads, fail-closed for writes). Tests call the `coach_private` helpers with explicit timestamps at 23:59 and 24:01; an optional test-only shim lives in the test file, not in the candidate.
Parent reads of seats and venue read the base, which only changes at settlement; a change approved by time but not yet settled reaches parents at the next settlement (any owner/coach read or write, or the public wrapper below), at most the delay of the next page load by anyone in that academy; the parent read function also runs `settle_pending(academy, now())` through its own VOLATILE wrapper (parents call it POST). Recorded as S4-D12.
### 3.2 Coach's own-use overlay (D8)
Reads for the proposing coach return `base ⊕ own pending patches` (a function, not a view, to keep RLS). The owner sees base plus a "pending" card. Rejection removes the overlay and sends the coach a notice with the next action.

**Standing rule for every S4 SECURITY DEFINER function that reads or writes (QA #590, C9):** it first checks `coach_private.caller_email_verified()` (candidate 202611270022; raises `Not available`, 42501, on a write; returns no rows on a read) and refuses anonymous accounts, because definer functions skip the restrictive `verified_email_only` policy that protects `create_academy`. Where a tester project has email confirmation off, accounts are created already confirmed, so the check passes there and stays consistent with `create_academy`. Every S4b to S4e candidate adds a test for an unconfirmed user.

## 4. Behaviour by requirement
- **D6 / B3 / B5 academy name on an AC's page**: shown only when `academy_links.status='active'` **and** `show_academy_on_page=true` (set by the owner). Default off. **How the name gets onto the page (QA item 2):** it is **not stored in the snapshot**. `public_coach_page_v2` (and `get_shared_coach_page`, `get_my_coach_page` for the owner preview) gain one key `academy` from `coach_private.page_academy(owner uuid, at timestamptz)`, evaluated at **read time**, returning the name only if the link is active, the flag is on and no turn-off is lapsed or accepted. Withdrawal (flag off, link ended, turn-off lapsed or accepted) therefore takes effect on the next read with **no republish**; the existing triggers need no change. S4e re-creates those three functions additively (one added key each, copied bodies) in coordination with the L5 owner; the snapshot tables stay unchanged. Without Coach Plus academy or without consent the AC publishes like an HT, no academy name.
- **A5 #4 AC class set-up**: academy on Coach Plus → creating a class in the academy space is a `propose_change` (entity batch, create) that applies for the AC at once and auto-approves in 24 h; AC never blocked. Academy not on Coach Plus → class stays in the AC's own space (D7).
- **A5 #5 duplicates**: `duplicate_hints` scores pairs in one academy and between a coach-space class and academy classes: same normalized name (lowercase, punctuation and stop-words stripped) +2, weekday and start within 15 min +2, same normalized venue (society+wing) +1, same teacher +1; show at score >= 3 as "likely the same class". **Never auto-merge.** Merge is a explicit owner action `merge_batches(keep, drop)` that sets `drop.merged_into = keep`, moves sessions and enrolments, archives (never deletes) `drop`, and notifies both parties in-app.
- **A5 #6 invite with or without a class**: `invite_coach` with `batch_id` null or set; accept creates the link, the `academy_staff` grant (assigned batch if any) and shows the AO-proposed profile to the coach to confirm (B1).
- **D7 late join**: the coach explicitly claims a class for an academy they are **linked to** (`claim_class`, by academy id). The owner then sees "possibly yours" (name, schedule, venue, seats only), and confirms, merges (duplicate flow) or dismisses.
- **D8 AC edits to academy data** (students, seats, venue): `propose_change`; at once for the coach, owner confirms, auto-approved at 24 h (3.1). Entity allowlist: batch (name, seats, venue society/wing), student (name, age), enrolment add/remove. **Guardian phone** is identity-like: a coach's edit applies for their own use but is **excluded from 24 h auto-approval** (owner must confirm; S4-D13). Fees, safety notes, other academies: not proposable.
- **B1 identity confirmation**: identity set up by another person (AO for a coach) is stored in `invite.proposed_profile`, used **privately** by the proposer's views, never in the coach's public page, notices or messages, until the owner of that identity confirms at accept or later (`pending_changes` entity identity with no 24 h auto-approval: identity is never auto-approved). 
- **B4 HT venue**: society and wing/building public; flat in `batch_venue_private`, never in snapshot, parent or public functions (test asserts a flat string cannot reach any public/parent read).
- **B4 students**: no student name reaches a public page without recorded parent consent; the L5 validator and roster re-check stay; S4e adds a regression test per public function.
- **B5 spotlight**: an AC's share/page lists only classes whose teacher is the AC; academy never advertised without `show_academy_on_page`. HT and AO pages highlight coach and academy as today.
- **B6 turn-off**: AC calls `request_turnoff`; the owner has 24 h to respond (accept = page off, or decline). If `settle_turnoff` finds it open after 24 h: the **AC's details are removed** from the academy page (`show_academy_on_page=false`, AC card hidden), the page stays on. State is read through `turnoff_state(..., now())` (3.1 layer 1), so the lapse is exact at 24 h on public reads.

## 5. Privacy and RLS risks (C9; each gets a failing-then-passing test)
1. Another academy or a stranger reads links, invites, changes or claims (fail closed; tests per table).
2. A coach approves or edits their own pending change (guard in `decide_change`; owner-only).
3. A coach reads another coach's batches or the academy's private data through the link (link grants nothing by itself; `academy_staff` batch scope unchanged).
4. Auto-approval applies a stale patch over the owner's newer edit (`base_hash` check; supersede).
5. Auto-approval of identity or consent data (never: identity is excluded; consent never proposable).
6. Flat number or student name leaks to a public/parent read (separate private table; regression test on every public function incl. snapshot builder).
7. Invite token replay (hash, expiry, single use, constant-time compare, existing pattern).
8. "Possibly yours" exposes a coach's private classes before agreement (only classes tagged to that academy, only after an active link, only four fields).
9. Lazy settlement abuse: the client wrapper has no time input; idempotent; one advisory lock per academy; cannot be forced early (time is `now()` from the wrapper; helpers take time as a parameter, no GUC).
11. Public reads hold the 24 h rule only if they call the pure time filters (item 1 in 3.1); a test per public function at 23:59 and 24:01.
12. Same-name academy surfacing a coach's private classes (claims are by explicit act and academy id; test: unlinked same-name owner sees 0).
10. Residual: a change nobody reads stays "pending" in storage past 24 h; every consumer evaluates status by time, so none sees it as pending. Recorded, accepted.

## 6. Migration of existing staff coaches (additive, nothing destroyed)
Existing `academy_staff` rows keep working untouched. S4a/S4b candidate: (1) `academy_links` backfill for each active coach row with `status='active'`, `confirmed_by_owner_at = granted_at` (the owner already granted them, so no new confirmation), `coach_space_id` null until the coach has a space; (2) `ensure_my_space()` runs at the coach's next sign-in and fills `coach_space_id`; (3) no row is deleted or edited in `academy_staff`; (4) rollback = drop new objects. Hosted dev has 0 staff rows today (read-back 5 Dec), so the backfill is validated on disposable data only.

## 7. Options and decisions (PROVISIONAL under A5; one line each also in ACCEPTANCE.md section 6)
| ID | Open choice | Options (recommended first) |
|---|---|---|
| S4-D1 | Space storage | **A: space = existing `academies` row, label only** · B: new `spaces` table with FK from academies (more migration, no benefit) |
| S4-D2 | Where academy-taught class data lives | **A: academy space is system of record, coach sees overlay** · B: copy into coach space and sync (two sources of truth) |
| S4-D3 | 24 h approval mechanism | **A: lazy settle on read/write, `settle_pending` + status function** · B: scheduled job (forbidden 13 Dec) · C: client-side timer (unsafe) |
| S4-D4 | Duplicates | **A: score hints, owner merges, drop archived with pointer** · B: auto-merge (rejected: never) · C: block creation (blocks the AC) |
| S4-D5 | Academy-name on AC page | **A: link active AND owner flag `show_academy_on_page`, default off** · B: show when link active |
| S4-D6 | Turn-off timeout | **A: 24 h, same clock as approvals, then AC details removed, page stays** · B: 7 days |
| S4-D7 | Identity set up by someone else | **A: private to proposer until owner confirms; never auto-approved** · B: 24 h auto like other changes |
| S4-D8 | Flat number storage | **A: separate owner-only table** · B: column on batches (RLS exposes columns to parents; rejected) |
| S4-D9 | Possibly-yours visibility | **A: only after active link, only tagged classes, four fields** · B: owner searches all coach spaces (rejected: privacy) |
| S4-D11 | Time source | **A: time is a parameter of pure `coach_private` helpers; no GUC in production; tests call helpers with explicit timestamps** · B: settable setting (rejected: bypass risk) |
| S4-D12 | Public and parent reads at 24 h | **A: pure time filter at read plus fail-soft POST settle wrapper** · B: rely on prior writes (rejected: late withdrawal) |
| S4-D13 | Guardian phone edits | **A: applies for the coach at once, excluded from auto-approval** · B: auto-approve like seats |
| S4-D14 | Academy name on page | **A: added at read time from the link, not stored in the snapshot** · B: store in snapshot and republish on change |
| S4-D15 | Invite data and candidate numbers | **A: 14-day expiry, proposed_profile purged on decline/expiry; candidates 202612161010+ (S2 uses 0910-0912; confirmed by P210)** · B: keep until accepted |
| S4-D16 | A coach's NEW class | **A: applies at once, archived if the owner rejects, stays after 24 h** (never blocks the AC, A5 #4) · B: wait as overlay (a class that does not exist cannot hold sessions) |
| S4-D10 | Admin role | **A: unchanged, staff-only, no own space** · B: admin also links (later) |

## 8. Cut into sub-slices (one PR each into `v4plus/fb16-integration`; C1 artifacts per slice: ACCEPTANCE rows, SCENARIOS.csv, founder test row, workbook)
| Slice | Scope | Candidate (apply order) | Owns (files) | Depends |
|---|---|---|---|---|
| S4a Spaces | `ensure_my_space`, `my_spaces`, own-space-first load, "teaching business profile" label, migration plan for staff coaches | `202612161010_fb16_spaces.sql` | new `src/spaces/*`, `AuthProvider` academy load, tests `tests/fb16-s4a*.test.ts` | S1 merged |
| S4b Links + invites | `academy_links`, backfill, `academy_invites` (with/without class), accept + B1 private proposed profile | `…1020_fb16_links_invites.sql` | `src/spaces/links*`, `src/staff/inviteLink.ts` (extend), invite UI | S4a |
| S4c Confirmed changes + 24 h | `pending_changes`, propose/decide/settle, overlay reads, notices, identity confirmation | `…1030_fb16_pending_changes.sql` | `src/spaces/changes*`, notice surface hook | S4b |
| S4d Duplicates + late join | `duplicate_hints`, `merge_batches`, `class_claims`, possibly-yours UI | `…1040_fb16_duplicates_claims.sql` | `src/spaces/duplicates*`, claims UI | S4c |
| S4e Page spotlight + turn-off + venue | `show_academy_on_page`, spotlight filter in page builder, `page_turnoff_requests`, venue society/wing and private flat, public-read regression tests | `…1050_fb16_page_venue.sql` | `src/coachpage` filter only (L5 files: coordinate), `src/provider/venue*`, snapshot builder tests | S4b (parallel with c/d) |
Order: a → b → c → (d ∥ e). Suggest lanes after approval: one lane per slice from S4c; S4a and S4b by this lane. Hosted apply by P210 under the strict policy after each merge; each candidate's header lists rollback and the DATABASE_CHANGES row is written by the apply session.

Founder directive 16 Dec: no founder-gated step blocks testers; the regular owner-confirms and 24 h auto-approval workflow steps stay (they never wait for the founder).

## 9. Locked specs and tests that may pin old staff-coach behaviour (for P210's contract PR)
`grep -ril "staff\|assistant"` over `e2e/acceptance` finds **no** hit, so S4 should not need a locked-spec change. NOT RUN: the full flag-off Playwright (`e2e/acceptance/**`) against S4 code; each slice reports it. Known S1 carry-overs unchanged (login-*, provider-listing-publish).
