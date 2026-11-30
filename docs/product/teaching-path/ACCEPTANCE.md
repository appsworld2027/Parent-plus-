# Feature Contract: Coach Plus slice B — teaching path

> **Baseline v2 (30 Nov 2026):** slice contract. Where it differs from the Coach Plus prototype, the prototype is the target ([decisions log](../coach-plus/DECISIONS_LOG.md)). Its tests prove this slice, not parity.

AI-drafted under founder direction of 29 Nov 2026; not separately approved. Flag-ready: nothing shows until the screen is wired. Built in parts: **B1 rules core (this commit)**, B2 coach screen + device storage, B3 database table with row-level security + parent read of the approved version only (validated on a disposable database first).

## Why
The coach's own method is what parents should see. The coach describes teaching in words; the app drafts 3–4 stages; the coach edits and approves. Drafts never reach parents.

## In / Out
- In: typed description; `PathDrafter` interface with a template stand-in (no AI key, no cost); edit; approve; versions kept; parents see only the latest approved version.
- Out: voice (later), a real AI model (needs founder key and cost acceptance), curriculum library, child deadlines, ranks, compliance claims against any framework.

## Acceptance criteria (B1 rules, tested)
| ID | Given | When | Then |
|---|---|---|---|
| TP-01 | a typed description | coach asks for a draft | 3–4 editable stages, labelled as a template draft; unknown subjects get a generic draft quoting the coach |
| TP-02 | blank description | asks for a draft | refused with a plain message |
| TP-03 | the drafter fails | asks for a draft | one blank stage to write by hand; never an empty screen |
| TP-04 | stages | validated | name required; up to 6 stages; up to 6 activities and signs per stage; 120 characters per line |
| TP-05 | a draft exists | parent view requested | nothing (drafts are invisible) until approved |
| TP-06 | an approved path is edited | coach has not re-approved | parents still see the last approved version; approving again adds version 2; earlier versions kept |
| TP-07 | no draft or an invalid draft | coach approves | refused; nothing changes |
| TP-08 | stages passed in | later mutated by the caller | stored draft and versions are unaffected |
## B2 criteria (built, device storage only)
| ID | Given | When | Then |
|---|---|---|---|
| TP-09 | a saved draft and approved version | app restarts | both come back |
| TP-10 | two batches or academies | each is opened | paths never mix |
| TP-11 | damaged or mismatched stored text | opened | ignored, empty path |
| TP-12 | device storage fails on save | saving | the coach is told; edits stay on screen |
| TP-13 | activity and sign boxes | typed | one item per line |
| TP-14 | a batch detail screen | coach opens it | "Teaching path" card; says parents do not see it yet; Describe → Draft → edit → Approve; reload keeps it |
| TP-15 | the editor | shown | every stage field, template-draft notice, Approve path |
Known limits (B2): on the web preview "device storage" is the browser tab's session storage, so reload keeps the path but closing the tab clears it (the card says so); native uses SecureStore (NOT RUN). Only the latest 20 approved versions are kept (TP-17). Autosave waits 600 ms after typing. These tests are not in the locked `e2e/acceptance/` folder (founder direction of 29 Nov: no blockers).
## B3 criteria (built)
Only approved versions are stored; drafts stay on the device. Migration `supabase/candidates/202611290034_teaching_path.sql` (applied to parentplus-dev 29 Nov, additive; see checkpoint).
| ID | Then |
|---|---|
| TP-20..29 | database rules above (see SCENARIOS.csv): parent reads only the latest approved version of their child's batch, via a function, never the table; other academy, unrelated parent, stranger refused; direct writes refused; invalid stages refused; 20 versions kept |
| TP-30..35 | coach card shares on approve; failure keeps the device copy, tells the coach, offers Share with parents; never duplicated |
| TP-36 | parent app card "How your coach teaches" for that child only; says it is a guide, not a deadline |
Tests: tests/teaching-path-candidate.test.ts (10), tests/teaching-path-sync.test.ts (7), e2e/teaching-path.spec.ts (7), e2e/teaching-path-parent.spec.ts (2). NOT RUN: live signed-in run on the hosted database; real device.

## Agents may decide alone
Wording, stage limits, sample templates. Must ask the founder before choosing a paid AI provider or sending any child data to a model.

## Tests
tests/teaching-path.test.ts (9), tests/teaching-path-store.test.ts (6), tests/component/TeachingPathCard.test.tsx (3), e2e/teaching-path.spec.ts (5). Database, device, real AI: NOT RUN.
