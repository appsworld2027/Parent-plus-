"""Q41 R2: write results for lane RB2 rows; update only those rows in testing/test-pack/scenarios.csv (others byte-identical)."""
import csv, io, os
ROOT = '/home/claude/qa-q36'; F = ROOT + '/testing/2026-12-06/Q18-R2-B2'
SHA = 'df501d016bc8cc68154e77939e5735f4c1d037e6'; DATE = '2026-12-06'
ENV_H = 'Preview dpl_EWbeB35HCjg37HooM7o2tdiR3T8n (df501d01) + parentplus-dev, headless Chrome 390x844 (1280x800 second device), IST'
ENV_L = 'Local run at df501d01 (fixture backend / vitest) in sandbox'
S = 'testing/2026-12-06/Q18-R2-B2/screenshots/'
V = 'testing/2026-12-06/Q18-R2-B2/vitest/'
PW = V + 'playwright-fixture-specs.json'
R = {}
def h(tid, st, act, ev, issue=''): R[tid] = (st, act, ev, issue, ENV_H)
def l(tid, st, act, ev, issue=''): R[tid] = (st, act, ev, issue, ENV_L)
# onboarding
h('core-academy-onboarding-X-014', 'PASS', 'Academy "Q41 Fictional Clay Studio r3b" and owner role identical after reload (390) and on a second, separately signed-in 1280x800 session; DB shows one academy per account.', S+'core-academy-onboarding-X-014--01-reload.png; '+S+'core-academy-onboarding-X-014--02-second-device-1280.png')
h('core-academy-onboarding-X-016', 'PASS', 'Double click on Create my workspace sent exactly one create_academy (200); one academy in DB; toast "Workspace created".', S+'core-academy-onboarding-X-016--01-after-double-tap.png')
h('core-academy-onboarding-X-018', 'PASS', 'Forced 500 on create_academy and offline: "Your academy could not be saved. Your entries are still here; try again. Reference: PP-IG90FF-1/-2"; name and academy kept; retry online created one academy.', S+'core-academy-onboarding-X-018--01-server-error.png; '+S+'core-academy-onboarding-X-018--02-offline.png; '+S+'core-academy-onboarding-X-016--01-after-double-tap.png')
# quick start
h('quick-start-safety-card-X-017', 'PASS', 'Quick start "Q41 Pinch pots" 21:30, 5 names: lands on Class attendance 0/5 marked; after save a second signed-in 1280 session shows the same class (5 children, Completed) and Today counts; DB 1 batch, 5 students, 1 class.', S+'quick-start-safety-card-X-017--00-landed-on-attendance.png; '+S+'quick-start-safety-card-X-017--01-second-device-schedule.png')
h('quick-start-safety-card-X-021', 'PASS', 'Forced 500 on the batch write: "The class could not be created. Nothing is lost; tap again to continue."; answers kept; double tap retry created exactly 1 batch, 5 students, 1 class (DB check, academy r2d).', S+'quick-start-safety-card-X-021--01-forced-error.png; '+S+'quick-start-safety-card-X-021--02-after-retry.png')
for t in ['quick-start-safety-card-SC-006','quick-start-safety-card-SC-019']: l(t, 'PASS', 'e2e/quick-start.spec.ts QS-01/04/06 and QS-05 (leave and return) passed now at df501d01 (fixture backend).', PW)
l('quick-start-safety-card-SC-007', 'PASS', 'e2e/quick-start.spec.ts QS-02 passed now (fixture backend).', PW)
l('quick-start-safety-card-SC-008', 'PASS', 'e2e/quick-start.spec.ts QS-03 passed now (fixture backend).', PW)
l('quick-start-safety-card-SC-009', 'PASS', 'e2e/quick-start.spec.ts QS-05 failed step then retry passed now (fixture backend); hosted equivalent also PASS (quick-start-safety-card-X-021).', PW)
l('quick-start-safety-card-SC-011', 'PASS', 'e2e/class-safety.spec.ts SC-01 timed out once in the combined run (30 s, slow dev server) and passed on an immediate rerun alone; recorded as flaky-timeout, not a product failure.', PW+'; '+V+'playwright-class-safety-SC01-rerun.json')
l('quick-start-safety-card-SC-012', 'PASS', 'e2e/class-safety.spec.ts SC-02 passed now (fixture backend).', PW)
l('quick-start-safety-card-SC-013', 'PASS', 'e2e/class-safety.spec.ts SC-03 passed now (fixture backend).', PW)
l('quick-start-safety-card-X-036', 'PASS', 'Neighbour specs rerun now: quick-start, class-safety (SC-01 after rerun), coach-spotlight acceptance 14/14, trial-requests 6/6; vitest quick-start, class-safety, spotlight files 281/281, component QuickStartGate/Spotlight/ClassCloseKit 55/55.', PW+'; '+V+'vitest-unit-db.json; '+V+'vitest-component.json')
# class share kit
h('coach-plus-class-share-X-001', 'PASS', 'After saving attendance (4 present, Dev absent) "One-minute class close" opens with topics, 3 children to notice, draft and preview; no console error.', S+'coach-plus-class-share-X-001--01-kit-open.png')
h('coach-plus-class-share-X-002', 'PASS', 'Draft update -> "Draft ready. Edit it, then preview. Nothing is shared yet."; Preview shows the text and "Class updates stay inside the app. They are not sent to WhatsApp."; no write request during draft/preview.', S+'coach-plus-class-share-X-002--01-draft.png; '+S+'coach-plus-class-share-X-002--02-preview.png')
h('coach-plus-class-share-X-003', 'FAIL', 'Announcement TEST_DATA invalid values: empty and spaces-only keep Preview disabled but show no message; an unfilled template "Bring {item} on {day}." is accepted (Preview enabled). Extra: child name refused with a plain message; 501 chars "Use up to 500 characters."; a phone number is accepted.', S+'coach-plus-class-share-X-003--1-empty.png; '+S+'coach-plus-class-share-X-003--1-template.png; '+S+'coach-plus-class-share-X-003--0-child-name.png', 'QA-DEF-3602')
h('coach-plus-class-share-X-010', 'PASS', 'Double tap on Save notes (retry) sent exactly 2 save_observation calls for 2 children; "Saved 2 private notes. Only you can see them."; DB 2 observations.', S+'coach-plus-class-share-X-010--01-after-double-tap-retry.png')
h('coach-plus-class-share-X-012', 'PASS', 'Forced 500 on save_observation: "Saved 0. 2 could not be saved; your taps are kept. Tap Save notes to retry. Reference: PP-H6WNCN-1"; taps kept; retry saved once each (no duplicate).', S+'coach-plus-class-share-X-012--01-forced-failure.png; '+S+'coach-plus-class-share-X-010--01-after-double-tap-retry.png')
h('coach-plus-class-share-X-015', 'PASS', 'Observations read forced to 503: "Notice today" shows "Could not pick children to notice. Reopen the class to retry." (after ~15-20 s of "Loading…"); never an empty "no one" state.', S+'coach-plus-class-share-X-015--01-notes-load-fails-20s.png')
h('coach-plus-class-share-X-018', 'PASS', 'Preview, then editing the text closes the preview (cancel); preview again works; nothing sent at any point (no write request; kit has no send action, copy says not sent to WhatsApp).', S+'coach-plus-class-share-X-018--01-edit-cancels-preview.png; '+S+'coach-plus-class-share-X-018--02-preview-again.png')
l('coach-plus-class-share-X-029', 'PASS', 'Neighbours rerun now: e2e/acceptance/coach-spotlight.spec.ts 14/14, vitest class-share/spotlight/ClassCloseKit (unit 281/281, component 55/55); hosted Spotlight checked after notes (coach-spotlight-X-002).', PW+'; '+V+'vitest-unit-db.json; '+V+'vitest-component.json')
# spotlight
h('coach-spotlight-X-002', 'PASS', 'Today "Spotlight today" shows at most 3: before notes Aarav, Esha, Kiara (never noted, by name; absent Dev excluded); after notes for Aarav and Esha: Kiara, Ria (no note) then Aarav "Last note today"; row opens "Write a note for Aarav".', S+'coach-spotlight-X-002--02-today-after-notes.png; '+S+'coach-spotlight-X-002--03-after-two-notes.png')
h('coach-spotlight-X-006', 'PASS', 'Same Spotlight rows after reload, on a second signed-in 1280 session and after a fresh sign-in.', S+'coach-spotlight-X-006--01-second-device-1280.png; '+S+'coach-spotlight-X-006--02-fresh-sign-in.png')
h('coach-spotlight-X-008', 'PASS', 'Observations read forced to 503: "Spotlight could not load. Reference: PP-9KI98U-2"; rest of Today works; recovers when the network is back. (For the first ~5 s the card is simply absent; remark logged.)', S+'coach-spotlight-X-008--01-notes-load-fails.png')
l('coach-spotlight-X-020', 'PASS', 'Neighbour specs rerun now: e2e/acceptance/coach-spotlight.spec.ts 14/14; vitest spotlight + Spotlight component passed.', PW+'; '+V+'vitest-component.json')
for i in range(1, 15):
    l(f'M2-18-SC-{i:03d}', 'PASS', f'Locked spec e2e/acceptance/coach-spotlight.spec.ts SP-{i:02d} passed now at df501d01 (run only, file not modified).', PW)
# class page
h('coach-plus-coach-page-X-030', 'PASS', 'Offline Save draft: after the 15 s fetch budget "We could not check the names on your roster, so nothing was saved. Try again."; entries kept; online retry (unverified coach) refused 403 with "Your page was not saved. Your entries are still here; try again."; no success claimed, no row created.', S+'coach-plus-coach-page-X-030--01-offline-save.png; '+S+'coach-plus-coach-page-X-030--02-online-retry.png')
h('coach-plus-coach-page-X-057', 'PASS', 'Roster read forced to 503 while saving: "We could not check the names on your roster, so nothing was saved. Try again."; no write request.', S+'coach-plus-coach-page-X-057--01-roster-read-fails.png')
# trials
h('trial-requests-X-018', 'PASS', 'Double click on Save trial request (retry) sent exactly one log_trial_request; one row "Ishita Test · New request". Accept/waitlist/decline double tap not exercised.', S+'trial-requests-X-018--01-after-double-tap-retry.png')
h('trial-requests-X-020', 'PASS', 'Forced 500 on log_trial_request: "Could not save the request. Try again."; form kept (Ishita Test); retry saved once ("Trial request saved. Nothing is held for this child yet.").', S+'trial-requests-X-020--01-forced-failure.png; '+S+'trial-requests-X-020--02-after-retry.png')
h('trial-requests-X-021', 'FAIL', 'Response lost after the server saved (server 200, browser saw a network failure): UI "Could not save the request. Try again." with the form kept; tapping Save again creates a second identical request: two "Rohan Test · New request" rows (DB: 2 rows status requested).', S+'trial-requests-X-021--01-response-lost.png; '+S+'trial-requests-X-021--02-duplicate-after-retry.png', 'QA-DEF-3601')
h('trial-requests-X-023', 'PASS', 'trial_requests read forced to 503: "Trial requests could not be loaded. Nothing was changed." with Try again; no empty "No trial requests yet" state.', S+'trial-requests-X-023--01-load-fails.png')
l('trial-requests-SC-001', 'PASS', 'e2e/trial-requests.spec.ts TR-01 passed now (fixture backend).', PW)
l('trial-requests-SC-002', 'PASS', 'e2e/trial-requests.spec.ts TR-02 passed now (fixture backend).', PW)
l('trial-requests-SC-003', 'PASS', 'e2e/trial-requests.spec.ts TR-03 passed now (fixture backend).', PW)
l('trial-requests-SC-004', 'PASS', 'e2e/trial-requests.spec.ts TR-04 passed now (fixture backend).', PW)
l('trial-requests-SC-005', 'PASS', 'e2e/trial-requests.spec.ts TR-05 passed now (fixture backend).', PW)
l('trial-requests-SC-006', 'PASS', 'e2e/trial-requests.spec.ts TR-06 passed now (fixture backend).', PW)
l('trial-enrolment-SC-011', 'PASS', 'Existing trial journey regression: e2e/trial-requests.spec.ts TR-01..TR-06 all passed now (fixture backend).', PW)
l('trial-guards-SC-027', 'PASS', 'e2e/trial-requests.spec.ts TR-03 passed now; hosted batch card also shows no Accept on a new request ("Propose a time before accepting.").', PW+'; '+S+'trial-requests-X-018--01-after-double-tap-retry.png')
# partial / not run with specific reasons
PART = {
 'coach-plus-class-share-X-019': 'NOT RUN: partial only. Device time zone Pacific/Kiritimati (already Mon 7 Dec there): kit and dates follow Asia/Kolkata (2026-12-06) - that leg passed (screenshots/coach-plus-class-share-X-019--01-device-utc14-kit.png); 23:59/00:01 IST and month/year end need a controlled clock, not run (round 2 budget).',
 'coach-spotlight-X-010': 'NOT RUN: partial only. Device UTC+14 (7 Dec): Today shows "Sunday, 6 Dec" and Spotlight for the 6 Dec class - passed (screenshots/coach-spotlight-X-010--01-device-utc14.png); 23:59/00:01 and month/year end need a controlled clock (round 2 budget).',
 'quick-start-safety-card-X-026': 'NOT RUN: partial only. Device UTC+14: Today\'s classes "2026-12-06 · Asia/Kolkata" - passed (screenshots/quick-start-safety-card-X-026--01-device-utc14-today.png); midnight and month/year end need a controlled clock (round 2 budget).',
 'coach-spotlight-V4-S-18': 'NOT RUN: partial only. Hosted: 3 suggestions, absent child excluded, 4th not shown, group text naming a child refused, "Saved 2 private notes" (screenshots/coach-plus-class-share-X-001--01-kit-open.png, coach-plus-class-share-X-003--0-child-name.png). The S-18 order (Kiara never, Ria, Aarav; excused Farid) needs back-dated notes, not set up (round 2 budget).',
 'coach-plus-coach-page-X-033': 'NOT RUN: inconclusive. Forced 503 on the page read left "Loading your coach page…" for 12 s with no error in one run (s4 log); on a rerun the route did not intercept the load. Not concluded within round 2 budget.',
 'trial-requests-X-041': 'NOT RUN: two-tab decide attempt was set up, but Accept is absent until a time is proposed, so the two-device accept race was not reached (round 2 budget). One tab\'s Decline saved.',
 'core-academy-onboarding-X-021': 'NOT RUN: the load-failure probe ran in a signed-out tab (sessions are per tab), so it did not test the signed-in load; not repeated (round 2 budget).',
}
rows_ids = [x['test_id'] for x in csv.DictReader(open(ROOT + '/testing/2026-12-06/Q18-orchestrator/R2_LANE_ROWS.csv')) if x['r2_lane'] == 'RB2']
mine = set(rows_ids)
src = open(ROOT + '/testing/test-pack/scenarios.csv', newline='').read()
lines = src.splitlines(keepends=True)
header = next(csv.reader([lines[0]]))
ix = {k: i for i, k in enumerate(header)}
out = [lines[0]]; res_rows = []
# rows may span lines; parse with csv reader over full text but keep raw for others
rdr = csv.reader(io.StringIO(src, newline=''))
next(rdr)
raw_records = []
buf = ''
# rebuild raw record boundaries
pos = len(lines[0]); text = src
import re
reader_pos = []
def records(text):
    i = 0; n = len(text); start = 0; q = False
    while i < n:
        c = text[i]
        if c == '"': q = not q
        elif c == '\n' and not q:
            yield text[start:i+1]; start = i+1
        i += 1
    if start < n: yield text[start:]
recs = list(records(src))
out = [recs[0]]
counts = {}
for raw in recs[1:]:
    row = next(csv.reader(io.StringIO(raw, newline='')))
    tid = row[ix['test_id']]
    if tid not in mine: out.append(raw); continue
    if tid in R:
        st, act, ev, issue, env = R[tid]
    else:
        st = 'NOT RUN'; prev = row[ix['actual_result']].replace('NOT RUN: ', '')
        act = PART.get(tid, 'NOT RUN: round 2 budget (P0 then P1 order; not reached). Round 1 reason: ' + prev)
        ev = ''; issue = row[ix['issue_id']]; env = ENV_H
        if tid in PART:
            import re as _r; m = _r.findall(r'screenshots/[\w.-]+\.png', act); ev = '; '.join('testing/2026-12-06/Q18-R2-B2/' + x for x in m)
    row[ix['tester_status']] = st; row[ix['actual_result']] = act; row[ix['tester_evidence']] = ev; row[ix['issue_id']] = issue
    row[ix['environment']] = env; row[ix['commit_sha']] = SHA; row[ix['date']] = DATE
    counts[st] = counts.get(st, 0) + 1
    s = io.StringIO(); csv.writer(s, lineterminator=raw[len(raw.rstrip('\r\n')):] or '\n').writerow(row); out.append(s.getvalue()); res_rows.append(row)
open(ROOT + '/testing/test-pack/scenarios.csv', 'w', newline='').write(''.join(out))
with open(F + '/results.csv', 'w', newline='') as f:
    w = csv.writer(f); w.writerow(header); [w.writerow(r) for r in res_rows]
print(counts, len(res_rows), 'missing', [t for t in R if t not in mine])
