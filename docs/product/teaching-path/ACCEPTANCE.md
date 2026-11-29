# Feature Contract: Coach Plus slice B — teaching path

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
## B2/B3 criteria (NOT built yet): coach screen reachable from a batch; device draft survives restart; parent sees approved path only; other academy and unrelated parent refused at the database.

## Agents may decide alone
Wording, stage limits, sample templates. Must ask the founder before choosing a paid AI provider or sending any child data to a model.

## Tests
tests/teaching-path.test.ts (9). Browser, database, device: NOT RUN (not built).
