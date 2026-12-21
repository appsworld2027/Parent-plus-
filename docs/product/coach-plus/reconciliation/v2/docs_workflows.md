> Review evidence from one read-only agent, 30 Nov 2026 (baseline v2). A snapshot, not a decision: see [README](README.md) for what was applied. Findings are from reading unless it says executed.

# Docs and workflows audit under baseline v2 (HEAD bcce540, read only)

Authority: BASELINE.json `authorityStatement` + `authorityRules`. Tier 1 = approved prototype and founder-stated decisions. "P" = protected path (human-requested PR). Prototype paths are `docs/product/coach-plus/prototype/src/` ("src:"). Paths are repo-relative.
Executed: check:prototype (54/54, 0 problems), check-coach-baseline (0), check-doc-links (1 broken, archive). No vitest/Playwright (no node_modules). External AI Org repo, Actions runs, branch protection: NOT CHECKED. Dated checkpoints are history and were skipped. docs/archive, docs/archive/records, docs/consolidation, superpowers plans, evidence: history/reference, keep. Many long engineering docs were checked by header and targeted search only; SCENARIOS/TEST_DATA CSVs and workbooks were not audited (rows asserting a superseded behaviour below must change with the code, and stay PASS only for the old build).

Classes: RW rewrite, EL edit lines, HN history notice, KEEP.

## A1. Founder-stated (tier 1) versus not
Tier 1: START_HERE:6-7 quotes (lead line; teaching plan + dated observations, no child deadlines; coach-shared page before directory; no interview/approval blockers; keep prototype in GitHub; rename); AGENTS Part 1; 28 Nov direction (reaches families, next action); D-15 first row only (REQUIREMENTS:451-452, "only the coach can correct"); explicit chat approvals: login contracts incl. D1/D2 (26 Nov), coach-needs-you (21 Nov), needs-you-fees-overdue (per its handoffs), C1.2 and C1.3 incl. D-03 private publish (27 Nov); 30 Nov "yes" to building prototype gaps (approves the build, not the contract choices); Cezar skip.
Not tier 1: all other DECISIONS_LOG rows; D-15 "no time limit" and D-01 (Claude under delegation); START_HERE "Product rules" and build table except lines quoting the founder (START_HERE:29 says so itself); REQUIREMENTS*; all "AI-drafted" ACCEPTANCE files; "blanket/standing approval" DRAFT contracts (approval to proceed, not a statement of their content; this classification is my judgement).

## A2. True conflicts: explicit founder decision vs prototype (record in DECISIONS_LOG, do NOT resolve)
| # | Founder decision | Prototype |
|---|---|---|
|K1|provider-listing-publish/ACCEPTANCE.md:3 approved C1.3; fields include "Sport" (locked e2e/acceptance/provider-listing-publish.spec.ts:14-15,50), private publish|a.admin.js:6 V.listing: ages, venue/mode, capacity, price, trial terms, cancellation policy; no title/description/Sport; "Published (simulated)"|
|K2|coach-needs-you (approved 21 Nov): recorded feedback in 7 days; subtitle "No update for over a week"; "New requests will show here"; opens Feedback screen (AC-02, 05, 09)|4.today.js:2-16 counts Published updates, "Nothing recorded in 7 days", opens list view `stale` (:28); empty "All caught up. Everything loaded and nothing is waiting." (:25)|
|K3|needs-you-fees-overdue (approved): "N fees overdue" + pending; Overdue section|4.today.js queues(): "N children with overdue fees ... across all months", opens fees filter Overdue|
|K4|D-15 only the coach corrects|7.attend.js:12 hides Correct only for Admin and says Coach and Owner-who-teaches may. Ambiguity: "coach" undefined for Owner|
|K5|Part 1 A: privacy not a gate|n2.class.js:41 requires parent-agreement tick to save a safety card; :39 "needs legal review"; n3.grow.js:27 "needs your approval and privacy tests". Treat the notes as mock annotations; whether the consent tick is product behaviour needs recording|
Ambiguity only (not a conflict): "reaches families" vs manual send after holiday/cancel/unwell (6.schedule.js:19,:30 area; n3.grow.js:32). The prototype shows "not been told" plus a send action. The holiday screen itself has no send button; a per-class notice action exists (6.schedule.js A.notice).
K2/K3 predate Coach Plus; BASELINE puts both at tier 1, so recency must not be assumed to settle them. Locked tests stay unchanged.

## A3. AI-drafted items that deviate: target = prototype
| Where (doc:line) | Now | Prototype evidence | Target requirement text |
|---|---|---|---|
|DECISIONS_LOG:4; quick-start-safety-card/ACCEPTANCE QS-01..06, :27; START_HERE:48|one form, time today, max 12, 1 h, opens attendance|n3.grow.js:2-7|Class name, type, free-text day/time, first names (no 12 cap), sample-photo path; then "Pick your next step": path, safety cards, info sheet, Today|
|DECISIONS_LOG:5; QS SC-01..02|card only when a free-text note exists|n2.class.js:38-41|Per-batch list of every child; contact (required), health, pick-up, agreement; "Missing" and "Not provided. This does not mean there are no risks." Keep failed-read warning (SC-03). See K5|
|teaching-path/ACCEPTANCE:9-10, TP-01, TP-04; DECISIONS_LOG:6|typed description; voice out; up to 6 stages|n1.path.js:21-40,42-67|Four questions with record (technical method free) or type, skip; four samples; stage = name, when-window, activities, signs; promise/by-age wording refused; coach-side parent preview. Keep drafter interface, versions, parent-sees-approved|
|class-share AC-03..08, Out; DECISIONS_LOG:13-18 (D-C2..C6)|5 fixed chips; no topics/levels; recap has present count, 500 limit|n2.class.js:7-37|Attendance, topics (path activities + own), up to 3 suggested (skip/add any present child), path sign + Tried/With help/On own + optional note, check, save. Share kit: group recap = class, date, topics, bring item, no names (keep name guard, no count required); then one 1:1 message per noted family. D-C1 and manual-send agree|
|child-card/ACCEPTANCE:3 and CC-01..13|monthly report extension, max 3 notes, typed "Next in class"|n2.class.js:46-52; START_HERE:51 "up to 3"|"Month at a glance" list, ready first; card: attendance, topics while present, observations with level, optional home idea, explicit approve, family-only share, reopen, re-approve if records change; little-to-show under 2 observations; other-child name check. Next line: not in mock, keep optional (omission rule)|
|coach-page/ACCEPTANCE :18-19, CP-07, CP-09; DECISIONS_LOG:7; pilot-polish VT-01..07|activity/about/age/area/price; no batches/seats/QR; new token each publish; visitor gives phone+note|n3.grow.js:8-19|About, area, show-seats switch, per batch ages/fee/first-stage activities/seats, Ask for trial or Join waitlist (child, age 2-17, parent name) feeding the queues, WhatsApp share, QR, off/on. Keep verified gate, no names/address. Same-vs-new link on re-enable: mock ambiguous, record. A contact method for replies is not in mock: keep phone as backend need, record|
|trial-requests TR-01,03,07; BUILD_PLAN:7; START_HERE:53; BACKLOG:36|accept holds nothing; per batch|9.business.js:2-12|Cross-batch queue, add with child, age, parent, batch, slot; duplicate refused; Requested/Proposed/Accepted/Declined/Expired/Cancelled/Enrolled; Accept holds a place and refuses when full; decline reason. This also settles OPEN_ISSUES I-7 and founders/03:47 (no founder decision exists)|
|trial-enrolment options, TE-01,03,05, :Out|proposal text, status unchanged; no capacity, fee, invite|9.business.js:11-14; n3.grow.js:20-26|Proposed = not booked until parent confirms; waitlist screen n/cap, one offer at a time oldest first only when a seat is open; Enrol needs "parent confirmed", creates child+enrolment+first invoice (if fee)+parent invite, warns on same name, never merges|
|repeating-classes options, RC-01|one weekly slot, 1-12 weeks|6.schedule.js:13-17|Several weekdays, "generate up to" date, preview, no duplicates (holiday skip and DST handling keep)|
|holiday-calendar HC-06; pilot-polish:9|two systems; saving only affects planner|6.schedule.js:18-20|One Holidays screen: list affected, "Mark holiday and cancel these", removal does not revive; families told only by explicit notice (A2 note). National-day prompt keeps (omission)|
|makeup-classes options, MK-01..05|free-text time, excused/cancelled only, no capacity|6.schedule.js:33-34|Eligible (coach marks, rule open D-11) > Requested > Proposed future class > Accepted (capacity check) or Expired > Completed; absence unchanged|
|week-fees DECISIONS_LOG:8, options, Out; UN-01..05; BUILD_PLAN fee line|calculator only; unwell picks a date|n3.grow.js:32-38; 9.business.js:50-52|Fee plan versions with effective date (old invoices unchanged); pack/term/camp records, class counting, renewal due. "I cannot teach today": today only, two-tap, no health reason, per-batch manual notice, link to make-ups. Calculator may remain|
|week-fees My Week (DECISIONS_LOG:9) MW-01..06|no own slots/travel gap|n3.grow.js:27-28|Add own slot; clash and <30 min travel warning. Multi-academy change agrees with mock; amend REQUIREMENTS:64 to say so|
|venue-reschedule VR-01..03|2 text fields per batch|n3.grow.js:29|Venue list: slot, rent amount, approval note, end date, "ends within 45 days". History keeps|
|followups FU-01,03, options|manual, outcome "Done", card on Today|9.business.js:29-31|Queue reached from Messages; items linked to record ("Open record"); outcomes Paid, recorded (blocked while balance) / Parent replied / No longer needed. Automatic creation not shown: do not invent|
|parent-messages MS-01,04..07; DECISIONS_LOG Open row|thread only from child profile; no inbox|9.business.js:16-24; 4.today.js:2-16|Inbox with New mark, Today queue; messaging closes when enrolment ends; block/unblock; report opens a support case. "Saved" wording stays (simulated delivery sets experience, not claim)|
|kind-checkins (wired) KC-01..04 vs checkins-reports-settings CK-01..04 (unwired); BACKLOG:44,47; FOUNDER_TEST_SCRIPT:138-140|3+ absences, profile, in-app|n3.grow.js:43-46,:48|Today item at last 2 recorded absences, fixed fact-only text "...No reply needed if you are busy", open chat or Dismiss. The unwired build is closer: wire it, then unskip rows 97-99. 3-absence AP alert is not removed by omission; avoid double cards|
|academy-reports AR-01..04, Out|attendance only|a.admin.js:19-27|Attendance, Enrolment, Collection, Communication, each with definition; export preview, formula-safe|
|account-export-closure; checkins ST-01..04|two builds|a.admin.js:28-30|Preferences (name, time zone, reminders, quiet hours), data export and deletion requests "Received, awaiting verification", nothing deleted. Real file download and cancel may stay|
|support-cases SC-01,03,04,05,06|categories fee/attendance/safety/conduct/other; listed outcomes; refuses PII|a.admin.js:31-37|Safeguarding concern/Parent complaint/Technical/Account; Urgent/Normal; ID, history; close, reopen, escalate, appeal each with reason; urgent: show alert failure + 112; problem report redacts and previews|
|staff-roles :16 ; BUILD_PLAN G7; DECISIONS_LOG Open D-15 row|read-only assistant|a.admin.js:10-18|Mark interim step. Target: invite (Coach/Admin), pending/revoke/expire, assign batches, role change, remove, owner handover, activity log; coach sees assigned batches only. Assistant overwrite of saved marks stays a defect (K4/D-15)|
|restyle ACCEPTANCE RS-5; trace:98|keeps Bricolage, "no layout change"|0.css:3 Inter; b.shell.js:29 nav Today/Schedule/Post/Students/Fees; header bell, journeys, menu|Inter and prototype navigation are targets; RS-5 limited to that slice. Locked AC-09 destination: see K2|
|DECISIONS_LOG:26 rotation row|"count due only after turn"|4.today.js:2-16 simple 7-day|Withdraw recommendation; keep 7-day rule (also K2)|
|COACH-page "Sport" DECISIONS_LOG:12|keeps Sport|a.admin.js:6|Not simply AI: locked founder-approved contract (K1)|
Agree with prototype, keep: DECISIONS_LOG:10-11,19; attendance-correction, excused, cancel-reason, leave-one-batch, restore, login contracts. Omissions, keep (not removals): spotlight, end-of-day, smart defaults, quick signals (tap+save only), reactions, announcements 7-day/reminders, push, monthly report, receipts, fee reminder ladder, attendance alerts, trial/message rate limits, RLS criteria.

## A4. Document edits (file:line, class, exact replacement)
**DECISIONS_LOG.md** EL. :1 -> "# Coach Plus decisions log. Rows are tier 2/3 (AI-drafted, reversible) unless the row says 'Founder stated'. They never override the prototype." Add dated section "Superseded by prototype (baseline v2)" listing rows :4-:9, :14-:18, :26 with A3 targets (do not delete rows). Add "Conflicts: founder decision vs prototype (open)" with K1-K5. Why: BASELINE authorityRules 1-2.
**START_HERE.md** EL.
- :14 append " An AI-drafted contract never overrides the prototype; where it narrows a prototype step, it is a slice and the step stays Partly."
- :35 "## Product rules" -> "## Product rules (tier 2 except lines that quote the founder)".
- :36-41 keep.
- :50 "quick observation taps" -> "class topics, then up to 3 children with a path sign and Tried / With help / On own (n2.class.js:7-27)".
- :51 "up to 3 dated observations, what the class works on next" -> "the month's dated observations, topics worked on, one optional home idea, coach approval (n2.class.js:46-52); say so under 2 observations".
- :53 "no automatic seat hold unless built and tested" -> "Accept holds a place and is refused when full (9.business.js:11-12); until built, the app must say no place is held".
- :54 add "fee plan versions and pack/term/camp records (n3.grow.js:36; 9.business.js:50)".
- :66 "privacy/legal review before real data;" -> delete (AGENTS Part 1 A).
- :63 keep (security need). Keep the word "Brainstorming" and authority line verbatim (tests).
**REQUIREMENTS.md** EL (text mostly matches the mock; deviations are in contracts).
- :7 delete "COMPLETE True False" (also REQUIREMENTS_LOGIN:5).
- :11 "every new requirement (marked N, G or P) is a proposal until a founder approves it, and open choices are listed as decisions." -> "N, G and P items are tier 2: build what matches the prototype without waiting; record open choices and conflicts in DECISIONS_LOG."
- :22 "the agent stops and asks." -> "the agent takes the prototype's behaviour, else the recommended option, records it and continues."
- :64 "each screen shows only the chosen one. (Changed...)" -> "each screen shows only the chosen one, except My Week, which shows time and place across academies plus own slots (n3.grow.js:27)."
- :326 "build only after founder approval" -> "Parked: not demonstrated in the prototype (a.admin.js/9.business.js V.matching); needs a payment provider."
- :446-448 "Agents must not guess them... Settle..." -> "Where the prototype shows a behaviour, it applies; otherwise record an AI choice. Founder-stated decisions remain."
- :450-456 add column note: only rows "Founder, in chat" are tier 1.
- 6.2, 9.x, 10.1, 11.x: KEEP.
**REQUIREMENTS_LOGIN.md** KEEP except :8 append "Tier 2 (Claude under delegation); the approved login contracts' D1/D2 are tier 1." No prototype conflict found (3.entry.js messages and 15-character rule agree; 72-byte limit is an omission).
**PROTOTYPE_TRACE.md** EL. :9 "How Built was decided" -> parity with the whole prototype step (FEATURE_RECONCILIATION:6 standard). Re-status rows listed at FEATURE_RECONCILIATION:80 as Partly and update :68 totals in the same edit (check script enforces; audit says 11/39/4). :71 and :73-95 are internally stale (visitor form, repeat, messages, assistant; FEATURE_RECONCILIATION:81-82).
**FEATURE_RECONCILIATION.md** EL: "latest requirement" cells that cite narrower contracts take A3 targets; :56 keep. **AUDIT.md** KEEP (dated); :66 step 7 add checks below. **CI_AND_CONTEXT.md** KEEP, dated; much of its C-table is now applied.
**BUILD_PLAN_PROTOTYPE_GAPS.md** HN + EL :7 "Accepting a trial does not hold a seat" -> superseded. **LAUNCH_PLAN** HN present, but :42 gate "Privacy and legal review... before ANY real data" -> "superseded by Part 1". **LAUNCH_READINESS** HN "29 Nov snapshot; real-data privacy gate superseded". **GAP_TABLE, CEZAR_ASSESSMENT, COACH_NEEDS_ANALYSIS** KEEP.
**All A3 ACCEPTANCE.md files** add under the status line: "Slice contract, tier 2/3. Where it differs from the Coach Plus prototype, the prototype is the target (see DECISIONS_LOG, baseline v2). Tests prove this slice, not parity." EL.
**coach-plus-restyle/ACCEPTANCE:1** "(DRAFT, not built)" -> "(built, option B)". EL.
**coach-needs-you:4, needs-you-fees-overdue:3** append "(historical reference; Coach Plus prototype differs, see DECISIONS_LOG K2/K3; contract and locked tests unchanged until a human-requested contract PR)". HN. :37 "Coach theme (star icon...)" HN.
**AGENTS.md** EL.
- :86 "Do not merge a pull request without explicit approval, except into ..." -> "Merges to main need the platform confirmation (/approve); other merges follow BRANCH_MANAGEMENT.md and the MM branch rule." (Part 1 C)
- :116 "Founders decide ... release approval." keep.
- :124 "founder-approved Feature Contract" -> "Feature Contract (AI-drafted, labelled not separately approved, no wait for Coach Plus; never overrides the prototype)".
- :56 "destination-specific privacy rules" keep. Keep strings "BASELINE.json", "hard gates", "rainstorming", authority line.
**CLAUDE.md** KEEP.
**BACKLOG.md** EL: :4 "for founder approval (...)" -> "and builds without waiting"; :5 add "Ticked = slice built, not prototype parity (PROTOTYPE_TRACE.md)".
**SESSION_STATE.md** EL: add top line "Authority order changed (baseline v2, bcce540)". Older "Current" paragraphs/resume prompts (:6,:18-23) HN.
**OPEN_ISSUES.md** EL: I-7 -> "prototype holds a place; build it"; I-10 pricing/stars: "free for coaches" and no-scores are tier 2 text; prototype shows neither payment nor stars: follow it; I-6 safety card -> prototype defines contact and pick-up; I-12 keep. **TECH_DEBT** DEBT-02 trigger "before any real data" -> "launch readiness"; DEBT-15 stale HN.
**founders/01-product.md:8** "the older prototype shows them, so the prototype is a visual reference only" -> "the older Coach/Tutor mock shows them and is history. The Coach Plus prototype is the top of the authority order with explicit founder decisions." EL (highest-risk wording). :16 "29 of 29" -> "see BACKLOG; ticked is not parity". :13 PRD "Whole product" -> "19 Nov PRD: Parent; history for coach". :22 "Visual references (not specifications)" -> split. 
**docs/archive/founders/02-status.md:7** same count fix + trace totals. **03-decisions.md:9** remove pricing, stars, seat hold, safety contents (A3). **founders/prototypes/README** KEEP. **PRODUCT_DECISIONS, ROADMAP, COACH_FEEDBACK_RESET** have notices; COACH_FEEDBACK_RESET:44 prefix "Historical (16 Nov):". **PARENT_PRD** KEEP (parent).
**PRD.md:19, :594** insert "> Superseded for the coach app by Coach Plus." PROGRESS.md KEEP (notice present). **START-HERE.md:16** "Full product requirements" -> "19 Nov PRD (Parent; history for coach app)" and add Coach Plus START_HERE; :5 "releases need founder approval" keep. **README.md** KEEP (labels fixed); :16 "Current progress" -> SESSION_STATE.
**docs/ai-memory/PRODUCT_BRIEF.md** EL: :3 add authority statement; :5 "overdue fees is in progress" -> "built"; :10 "approved contract" -> "contract (AI-drafted allowed for Coach Plus)"; :8 "never touched" keep. CODE_MAP:3 tab list: label "current code, not target (b.shell.js:29)". LESSONS/TEST_KNOWLEDGE KEEP.
**FOUNDER_TEST_SCRIPT** KEEP; add header "Expected results describe the built slice, not the prototype".
**DEVELOPER_GUIDE** EL :26 path -> founders/prototypes/; :29, :37, :153, :159 prefix "Historical / Parent only; coach: Coach Plus START_HERE". **PROTOTYPE_VISUAL_REFERENCE:8** "Authoritative files" -> "19 Nov files (Parent authoritative; Coach historical)" HN. **SHARED_DEVELOPMENT_WORKFLOW:12** "Coordinate ... with both owners before..." -> delete (Part 1 C). **ANDROID_PREVIEW:19** "Parent Plus Coach Preview" -> "Coach Plus Preview". **engineering/features, ARCHITECTURE, design specs, DB docs** KEEP as as-built (features/README already points to trace). **docs/quality** (FEATURE_COVERAGE, COACH_WORKFLOW_REVIEW) HN "pre Coach Plus"; test-plans, validation KEEP.
**ai-workspace/organization/MASTER_OBJECTIVE, PROGRESS** HN "Historical; Part 1 governs; Cezar not installed". superpowers.md, adoption, README KEEP (adoption:12 rollout text stale). pilots KEEP. FOUNDER_RESPONSE_REFERENCE KEEP.
**docs/DOCUMENTATION_STATUS_MAP** KEEP; optionally add the authority line. governance/DECISIONS.md: add row superseding contract-approval wait (:11 loop row).
**Skills** (.agents = .claude): upstream text KEEP; "stop and ask" (executing-plans:43, subagent-driven:31) overridden by superpowers.md:53. finishing-a-development-branch offers discard/delete: BRANCH_MANAGEMENT s5 overrides; add that sentence to superpowers.md Precedence. session-handover "delete superseded handovers" is compatible only for handover files.
**.codex/agents/cpto.toml:4** "ask only protected approvals" -> "ask only what AGENTS.md Part 1 C allows" EL.

# Part B. Workflows and config

## Findings
1. mirror.yml:5-7 is the only push workflow for MM/development (checks.yml:5-6 main only; comment assumes an open PR). BRANCH_MANAGEMENT s3.6 needs post-merge checks on the parent: none run.
2. checks.yml:7 paths-ignore '**/*.md' skips main pushes that change only docs, which can break the baseline.
3. Correction to "baseline not in CI": tests/coach-plus-baseline.test.ts BL-01 runs the script inside vitest, so it runs in browserless-report (PR, main) and the Stop hook. It does not run on MM pushes, and its job is not required. check:prototype never runs and always exits 0 (check-prototype-trace.mjs last line). test:services:guards manual only.
4. manifest.json:64-66 requires only foundation (no tsc/unit).
5. test-report.mjs:78 passes with zero tests.
6. qa-lab.yml:29-33 continue-on-error; PR green regardless. Audit reports DB-16 failing (not re-run). :9 paths omit package*.json, scripts/**, playwright.config.ts. package.json:57 `qa:lab` uses ';' so a DB failure is masked. qa/lab/README names missing `qa:report`; persona-journeys compares screens to old PRD IDs (:3,:29,:46).
7. ai-agents.yml:57-61 loop-advance and :69-77 loop-command not gated by UNATTENDED_AGENTS; loop-command has no actor filter here (external may). Prompts live in the external repo: whether they point to old PRD is NOT CHECKED. In-repo agent inputs: manifest has no coach source-of-truth pointer; BACKLOG:4; PRODUCT_BRIEF:10.
8. manifest/adapter: protectedActions "legal-privacy" contradicts Part 1 A; ai-org-adapter.yml:11 needs >=5; :12 `|| true` no-op. manifest:44-49 entrypoints do not exist here (README says external workflows; label them). product.name "Parent Plus" is the product, keep.
9. e2e/prototype-visuals.spec.ts:16 coach reference is still founders/prototypes/ParentPlus_Coach_Tutor_App.html (colours now Coach Plus; geometry old), inside required foundation.
10. e2e/acceptance: Sport label and old Today strings (K1-K3). Leave.
11. android-preview: runs scripts/github-build-status.cjs which writes branch build-status (unregistered under BRANCH_MANAGEMENT s6); artifact "ParentPlus-Coach-Preview" (workflow :74,:76; build-android-preview.py:68) old name; :9,:14 dead text.
12. mirror.yml:49-58 propagates branch/tag deletions (except main) to GitLab and force-updates. BRANCH_MANAGEMENT s5: authorised deletions only; the mirror cannot tell, so GitLab loses the backup copy.
13. .claude/settings.json: "git push origin *" is allowed and `--delete` is not denied. Stop hook (npm run check vs origin/main) is aligned. SessionStart aligned. No CODEOWNERS file exists although AGENTS/manifest refer to protecting it.
14. contract-lock, protected-paths, ai-agents use @main reusable workflows (mutable; contents not checked). local-service-tests aligned. check-doc-links.mjs:1 claims backtick checks it does not do. build-test-pack.py:104 old name is a negative assertion, keep.

## Locking tests (checked with grep over tests/, e2e/, scripts/, qa/)
No test reads any workflow, manifest or package.json workflow text. Constraints: tests/superpowers-setup.test.ts (settings.json: SessionStart matcher, Stop quality-gate, allow >10, deny >3; CLAUDE.md phrases; "rainstorming" in AGENTS and START_HERE; "hard gates" in AGENTS; .claude skills byte-equal .agents). tests/coach-plus-baseline.test.ts (authority line verbatim in 5 authorityDocs; "BASELINE.json" in agent entry points; history notice in first 12 lines of historyForCoach; trace totals; precedence[0]; copies only listed files, so a script change must not read new files without updating copy()). adapter workflow reads manifest.

## Minimal diffs (none weaken a check; not applied)
D1 checks.yml (P)
```diff
-  # MM/development is validated through its open integration PR; avoid duplicate push + PR suites.
+  # Integrated parents are verified after merge (BRANCH_MANAGEMENT.md s3.6).
   push:
-    branches: [main]
-    paths-ignore: ['**/*.md', 'docs/images/**']
+    branches: [main, MM/development]
```
and in browserless-report after setup-node:
```diff
+      - run: node scripts/check-coach-baseline.mjs
+      - run: node scripts/check-prototype-trace.mjs --strict
       - run: npm ci --no-audit --no-fund
+      - run: npm run test:services:guards
```
(guards not run here: confirm they pass first.) check:prototype needs bash only. Risks: each MM push runs about 3 jobs (timeouts 8+15+15 min); while an MM->main PR is open, push and PR both run (different concurrency groups). cancel-in-progress may cancel the post-merge run of an earlier merge SHA when a second lands: set `cancel-in-progress: ${{ github.event_name == 'pull_request' }}` to keep evidence (more minutes). Removing paths-ignore adds docs-only runs. No secrets (contents: read). Repo is public; minute cost depends on plan (not checked).
D2 scripts/check-prototype-trace.mjs (not protected)
```diff
-process.exit(0);
+process.exit(process.argv.includes('--strict') && problems.length ? 1 : 0);
```
D3 scripts/test-report.mjs
```diff
-const ok = sum('failed') === 0;
+const ok = sum('failed') === 0 && suites.every(s => s.total > 0);
```
Do not fail on all skips: expected skips/fails exist.
D4 .ai-org/manifest.json (P): `"requiredChecks": ["foundation", "browserless-report", "workspace-concurrency"]`. Verify loop and branch protection accept these names. Risk: loop blocks if a job is missing on old branches. Optional keys (ignored unless the loop reads them): `"coachSourceOfTruth": "docs/product/coach-plus/BASELINE.json"`.
D5 manifest + adapter, one PR (P): remove "legal-privacy"; replace `m.protectedActions.length<5` with `!['production','destructive','paid','credentials'].every(a=>m.protectedActions.includes(a))` (names each gate; the only removal is the founder-superseded one). Replace line 12 with `node --test ai-workspace/pilots/parentplus-ai-pilot/feedback.test.mjs` (stronger; needs setup-node and a first pass check; not run).
D6 qa-lab.yml (P): paths add `'package.json','package-lock.json','scripts/**','playwright.config.ts'`. After DB-16 is green, append `- if: github.event_name == 'pull_request'` / `run: test "$(cat qa-results/failed.txt)" = 0` (keeps both labs, artifacts and nightly issue). Applying now turns PRs red. Risk: minutes; fork PRs have read-only token (issue step is schedule-only).
D7 package.json:57: `"qa:lab": "npm run qa:lab:db; a=$?; npm run qa:lab:ui; b=$?; exit $((a || b))"` (POSIX shell only). Add `"check:baseline": "node scripts/check-coach-baseline.mjs"`.
D8 ai-agents.yml (P): loop-advance `if: vars.UNATTENDED_AGENTS == 'on' && (github.event_name == 'schedule' || (github.event_name == 'workflow_dispatch' && inputs.mode == 'advance'))`; prefix loop-command with `github.event.comment.user.login == 'appsworld2027' &&` (matches manifest founders; anyone can comment on a public repo). Risk: with agents off, manual advance and auto-advance stop; founder /approve still works.
D9 .claude/settings.json deny add: `"Bash(git push * --delete*)"`, `"Bash(git push --delete*)"`, `"Bash(git push * -d *)"`, `"Bash(git push origin :*)"` (verify the last pattern's syntax: ':*' has special meaning in permission rules; omit if unsure). Defence in depth only.
D10 prototype-visuals.spec.ts (not locked): move coach geometry assertions to a Coach Plus reference (docs/product/coach-plus/prototype/coach-plus-prototype.html, selectors .btn/.card/input) in the same PR as the UI change. Do not delete first; Parent VIS-03 unchanged. Today the app would fail an immediate swap.
D11 mirror.yml (P, optional): drop the deletions block so GitLab never deletes; risk: stale refs accumulate. Needs founder view because it changes backup behaviour.
D12 android names (cosmetic): artifact "CoachPlus-Preview" in workflow :74,:76 and build-android-preview.py:68 together (path must match); keep package id. build-status branch: register it or upload status as artifact.
