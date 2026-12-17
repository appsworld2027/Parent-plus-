# Q78 lane report: Red team 1, isolation and privacy

Build under test: MM/development 2182887143fd5542d46e2b007b7467a763a48b17, preview dpl_8fayTJtbtb8mS2tEBYs4an9CEMvJ, backend parentplus-dev. Run date 16 Dec 2026. Fictional data only; no production, no deploy, no product code touched. Run-scoped accounts: qa-q78-ownera, ownerb, parenta, parentb, staffcoach @example.test (founder seed accounts not used). Password read from the pool file inside scripts, never printed or stored.

## What ran (cells ADV-01..08, 18, 22, 23, 45, 47)
Setup (through the real RPCs): two academies (owner A, owner B), batches, 4 children, two parents linked and approved to two different children of academy A, one recorded and one draft observation, two recorded notes handed to the parents, two fee invoices, a coach-role staff grant (batch A only), a verified provider profile for owner A only (SQL write on my own user id) so a public page could be published, class media with parent-approved consent.

Result rows: RESULTS.csv has 91 lines. 20 are `-v0` lines: my own script defects (wrong RPC arguments, vacuous preconditions, or an expectation I got wrong); each is marked NOT RUN with the reason and was redone as a `b`/`c` row. The 71 effective rows: PASS 63, FAIL 3 (ADV-47.7, its rerun, ADV-08.5 = known QA-DEF-5505), BLOCKED 1, NOT RUN 2, NOT APPLICABLE 2.

Per cell:
- ADV-01 (child content outside the app): source scan only. Only `src/outbound/familyWhatsapp.ts` builds wa.me links (fee reminder/receipt, trial reply, visitor reply, invite); one tel: link in visitor card; Share.share only for page link, fee receipt, invite code. Fee reminder, receipt, trial and visitor texts name the child (and fee amount); that is the R-G2/DEBT-18 default, recorded as an observation, not a defect. UI click-through NOT RUN.
- ADV-02/03 (drafts hidden): REST and browser. Parent feed, direct table reads, RPCs, parent write tamper, anon: draft text never returned (positive controls prove the draft and published note exist). Voice transcript draft NOT RUN (no voice data created); real push BLOCKED (device, DEBT-05).
- ADV-04 (family isolation): 13 foreign-id REST reads, fee RPCs, writes into family B, existence oracle, anon on 14 tables, browser as parent A and B: all safe.
- ADV-05, ADV-18 (academy isolation, IDOR): 38 cross-academy table probes, unfiltered reads, 12 RPCs and 12 id-based writes with foreign ids, parent attempting coach writes: all refused, foreign data intact, errors identical for foreign vs random ids (one oracle row returns 200 [] for both).
- ADV-06/07 (public page): published page exposes only activity, about, age group, area, price note and coach name; batch labels are generic ("Class group") even for a batch named after a child; hostile About text (child, guardian, phone, email, address) refused; unpublished token equals a random token; republish issues a new token and the old one stays dead.
- ADV-08 (signed link): link works for 10 s and is dead at 71 s and 300 s; other family, other academy, anon cannot sign or download; copied link works signed-out inside its 60 s life: known QA-DEF-5505 (row ADV-08.5, FAIL, not re-reported as new).
- ADV-22 (persona owner-only): persona, saved items, plans, FAQ, page tables, reminders, events: coach B, anon and a parent get nothing for coach A; cross-writes refused; app RPC refuses prefs.space. coach_persona_touch is not callable through REST (NOT APPLICABLE).
- ADV-23 (analytics): 9 insert payloads (8 hostile: free text, extra columns, foreign user id, forged `at`, 500-char card): all rejected; SQL read-back shows only the control row and the columns id,user_id,event,pack,card,at; free-text page question stored only as "other".
- ADV-45 (export/backup): the export query set replayed over REST: owner A gets only academy A; asking for academy B returns nothing; coach staff cannot read unassigned batches/children or the owner draft, cannot request an export, grant/revoke roles, create invoices, archive, pay or invite. The export card itself is not mounted in this build per source grep (NOT APPLICABLE for the UI).
- ADV-47 (media upload): svg/html/oversized/mismatched/unconsented prepare refused; html/svg content types refused by storage (415); cross-academy, unprepared, traversal, parent and anon writes refused. One FAIL: HTML bytes labelled image/png are accepted, marked ready and handed to the family (draft Q78-D1, S3, reproduced twice).

## Defects
New draft: Q78-D1 (S3). Known, not re-reported: QA-DEF-5505. No S1/S2 found; no cross-family or cross-academy leak was found in any probe.

## Observations for Triage (not defects)
1. Coach-role staff can read the guardian contact rows (name, email, phone) of children in their assigned batch (by design of the 7 Dec staff read fix); unassigned batches are hidden.
2. Fee reminders, receipts, trial and visitor replies put the child's name in a WhatsApp text (R-G2, DEBT-18 default).
3. `AccountDataCard` and `DataRequestsCard` have no importer in `src` at this SHA: export/closure UI may be unreachable; confirm in the live UI.
4. Photo size limit (5 MB) is enforced at finish, not upload: a 6 MB object can sit orphaned in storage (finish refuses it).
5. A coach with a verified provider profile is needed to publish a page; I verified owner A by SQL on my own user (allowed). The "Get verified first" gate itself was not attacked.

## Honest limits
Hosted UI covered only parent sign-in screens for two parents (no coach UI, no V4+ flag-on space, no share-button clicks). V4+ flag was not enabled for any account (cells here are data-tier). Voice drafts, real push, email and WhatsApp not exercised. Verifier (Q83) should re-run FAIL rows ADV-47.7 and ADV-08.5 and a sample of PASS rows with fresh accounts. Evidence JSONs are in `evidence/`; scripts in `scripts/` (state.json holds fictional ids and single-use codes only).
