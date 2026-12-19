"""Q24 lane B2: build results.csv for owner=Q24 rows and update those rows in the pack in place."""
import csv, json, os, re, shutil, glob
ROOT = '/home/claude/qa-q24'; LANE = ROOT + '/testing/2026-12-06/Q18-B2'; SS = LANE + '/screenshots'
COMMIT = '605aba0f8dd605a63aef99edbc566c8ca751b9f1'; DATE = '2026-12-06'
ENV_H = 'Preview dpl_BwpBJBBmugDgqhLSKsjv2yV4MSQa (parentplus-dev), headless Chrome 390x844/1280x800, real backend'
ENV_V = 'vitest at commit tree of branch (product code = 605aba0f), local PGlite/in-memory'
ids = [x['test_id'] for x in csv.DictReader(open(ROOT + '/testing/2026-12-06/Q18-orchestrator/LANE_ROWS.csv')) if x['owner'] == 'Q24']
idset = set(ids)
# browserless results
passed_files = {}
for f in glob.glob(LANE + '/logs/vitest-*.json'):
    d = json.load(open(f))
    for r in d['testResults']:
        passed_files[os.path.basename(r['name'])] = (r['status'] == 'passed', 'testing/2026-12-06/Q18-B2/logs/' + os.path.basename(f))
TG = {'TG-12', 'TG-13', 'TG-14', 'TG-15'}
P, F, N = 'PASS', 'FAIL', 'NOT RUN'
H = {}  # test_id -> (status, actual, [shots], issue)
def h(tid, st, act, shots, issue=''):
    H[tid] = (st, act, shots, issue)
# Onboarding
h('core-academy-onboarding-X-001', P, 'New coach signed up (double click = 1 signup call) and landed on "Your academy, your way." workspace form; no console errors, no failed requests.', ['Q24-SU--03-after-create'])
h('core-academy-onboarding-X-002', P, 'Academy created via create_academy (200); Today opened with "Workspace created".', ['Q24-ONB--02-long-name'])
h('core-academy-onboarding-X-003', P, 'Empty academy/name refused: "Enter your name and academy name."; nothing sent.', ['Q24-ONB--01-empty'])
h('core-academy-onboarding-X-004', F, '130-character academy name accepted without a message and silently stored as 100 characters (DB length 100).', ['Q24-ONB--02-long-name'], 'QA-DEF-2402')
h('core-academy-onboarding-X-007', P, 'Empty coach name refused with the same plain message.', ['Q24-ONB--01-empty'])
h('core-academy-onboarding-X-009', F, '"  Meera Test  " saved trimmed (profiles.display_name="Meera Test") but the header shows " · Owner" with no name.', ['Q24-ONB--03-after-create', 'Q24-MENU--01-open'], 'QA-DEF-2403')
h('core-academy-onboarding-X-015', P, 'DB: one academy per coach, timezone Asia/Kolkata, currency default; truncation filed under X-004.', ['Q24-ONB--02-long-name'])
# Quick start
qs = 'quick-start-safety-card-'
h(qs + 'X-001', P, 'Today for a new coach opens with "Start with one class"; no console errors.', ['Q24-QS--01-today-new-coach'])
h(qs + 'X-002', P, 'Pinch pots 17:00, Ria/Aarav/Kiara created; landed on attendance "0/3 marked", nobody pre-marked.', ['Q24-QS--07-after-create'])
h(qs + 'X-003', P, 'Blank and 101-character class names refused: "Enter a class name, up to 100 characters."', ['Q24-QS--02-blank-refused', 'Q24-QS--03-101-chars'])
h(qs + 'X-007', P, 'Start time 25:99 and empty refused: "Enter the start time as hours and minutes, for example 16:30."', ['Q24-QS--06-bad-time'])
h(qs + 'X-010', P, 'Spaces-only names refused "Add at least one child so you can mark attendance."; 13 names refused "Add up to 12 children now; you can add more later."', ['Q24-QS--08-spaces-names-validtime', 'Q24-QS--09-13-names'])
h(qs + 'X-011', P, '12 names accepted (incl. Devanagari आरव, रिया शाह and two "Ria"), 13 refused.', ['Q24-QS--09-13-names', 'Q24-QS--11-two-tabs-tab1'])
h(qs + 'X-012', P, 'Devanagari and spaced names kept exactly on attendance.', ['Q24-QS--11-two-tabs-tab1'])
h(qs + 'X-018', P, 'DB after double tap: 1 batch "Pinch pots", 3 students, 1 class (network: 1 batches POST, 3 save_student_profile, 1 save_class_session).', ['Q24-QS--07-after-create'])
h(qs + 'X-019', P, 'Double click on "Create my class" created exactly one batch, three children, one class.', ['Q24-QS--07-after-create'])
h(qs + 'X-020', F, 'Same coach in two tabs, both tapped Create: 2 batches "Clay Twins", 24 children, 2 classes (DB). Duplicate class name not refused across tabs.', ['Q24-QS--11-two-tabs-tab1', 'Q24-QS--12-two-tabs-tab2'], 'QA-DEF-2401')
h(qs + 'SC-016', F, 'Two sessions running quick start at once created duplicates (2 batches, 24 children).', ['Q24-QS--11-two-tabs-tab1', 'Q24-QS--12-two-tabs-tab2'], 'QA-DEF-2401')
h(qs + 'SC-006-V2', P, 'Hosted real backend (not fixture): first class created, attendance opened 0/3, quick start card gone afterwards.', ['Q24-QS--07-after-create', 'Q24-MENU--02-Quick-start'])
# W4 business (V4 S rows): hosted confirmation where reached
w = 'coach-w4-business-'
h(w + 'SC-018', P, 'Unit file passed now; hosted: double tap gave 1 batch, 3 children, 1 class (S-03).', ['Q24-QS--07-after-create'])
h(w + 'SC-019', F, 'Hosted: two "Ria" lines both created but no warning shown before or after create (S-03 N4).', ['Q24-QS--10-12-names-filled', 'Q24-QS--11-two-tabs-tab1'], 'QA-DEF-2415')
h(w + 'SC-021', P, 'Unit file passed now; hosted: pending coach preview works, share refused "Get verified first, then you can share a page. You can preview now.", direct publish_coach_page 403 42501 (signed out 401); verified coach gets a 64-char link (S-07).', ['Q24-CP--pending-31-after-share', 'Q24-CP--verified-31-after-share'])
h(w + 'SC-022', P, 'Unit file passed now; hosted: flat no., phone (spaces, +91, Devanagari digits), URL, email refused with the contact message; "Ria/Aarav" refused "Do not name children on this page."; Maria/Ariana accepted; clean text saved (S-08).', ['Q24-CP--pending-02-flat', 'Q24-CP--pending-06-child-name', 'Q24-CP--pending-07-maria-ok-wholeword', 'Q24-CP--pending-16-clean'])
h(w + 'SC-001', P, 'DB file passed now; hosted two tabs: one accept 200, other 400 "The last place is taken. Propose another time." (S-09).', ['Q24-TR--30-two-tabs-accept-A', 'Q24-TR--31-two-tabs-accept-B'])
h(w + 'SC-023', P, 'DB file passed now; hosted competing accepts: second refused with the exact copy and stays Proposed.', ['Q24-TR--30-two-tabs-accept-A'])
h(w + 'SC-015', P, 'Unit file passed now; hosted: 44 and 45 days warn, 46 silent, past "ended 3 days ago", invalid date refused, clear works (S-36).', ['Q24-S36--01-44d', 'Q24-S36--02-45d', 'Q24-S36--03-46d', 'Q24-S36--04-past'])
h(w + 'SC-026', P, 'DB file passed now; hosted: same-name Aarav enrol warned "A child with this name already exists. Records are never merged by name.", refused without "Yes, confirmed", then created a second Aarav (DB 2 rows) (S-11).', ['Q24-TR--40-accept-Aarav', 'Q24-TR--43-enrol-Aarav', 'Q24-TR--44-enrol-aarav-confirmed'])
h(w + 'SC-027', P, 'Component file passed now; hosted warning and "Parent confirmed joining? / Yes, confirmed" seen.', ['Q24-TR--41-family-yes-Aarav'])
h(w + 'SC-028', F, 'Component file passes, but on the preview "Waitlist and seats" is "Not built yet" (S-12 browser leg unreachable).', ['Q24-MENU--03-Waitlist-and-seats'], 'QA-DEF-2413')
h(w + 'Q7-011', P, 'Two tabs accepting the last seat: one kept, other told "The last place is taken." (stale list noted in QA-DEF-2412).', ['Q24-TR--30-two-tabs-accept-A', 'Q24-TR--31-two-tabs-accept-B'])
h(w + 'Q7-003', P, 'Signed-out decide_trial_request 401 42501; other academy coach propose_trial_time 403 "Not available"; owner succeeds.', ['Q24-TR--22-propose-ishita'])
# Coach page
cp = 'coach-plus-coach-page-'
h(cp + 'X-001', P, 'My Class Page / Listing opens; no console errors (QA-DEF-902 re-check: My Class Page now opens its own view).', ['Q24-MENU--02-My-Class-Page', 'Q24-MENU--03-Listing'])
for t in ('X-002', 'X-002-V2'):
    h(cp + t, P, 'Saved draft, previewed, shared (64-char /c/ link) after verification, stopped sharing; visitor link then "This page is not available."', ['Q24-CP--pending-16-clean', 'Q24-CP--pending-20-preview', 'Q24-CP--verified-31-after-share', 'Q24-VIS--desk-40-after-stop'])
h(cp + 'X-007', P, 'Invalid About values refused: empty, 19 chars, flat no., phone forms, URL, email, child names.', ['Q24-CP--pending-01-empty', 'Q24-CP--pending-08-19chars', 'Q24-CP--pending-10-url', 'Q24-CP--pending-11-email'])
h(cp + 'X-008', P, '19 refused, 20+ ok, 601 typed is capped at 600 by the field (maxLength) and saves 600.', ['Q24-CP--pending-08-19chars', 'Q24-CP--pending-17-601'])
h(cp + 'X-009', P, 'Hindi-free clean text, markup "<b>" kept as literal text in preview (not rendered).', ['Q24-CP--pending-20-preview'])
h(cp + 'X-015', P, '"12 MG Road, Baner, Pune" refused: "Use your area or city only, not a street address."', ['Q24-CP--pending-15-area-street'])
h(cp + 'X-026', P, 'Shared then stopped; reload as visitor shows "This page is not available. Ask the coach for a new link."', ['Q24-CP--verified-40-stopped', 'Q24-VIS--desk-40-after-stop'])
h(cp + 'X-028', P, 'Double click Save draft: no error, single consistent row in DB.', ['Q24-CP--pending-14-clean-save'])
h(cp + 'X-056', P, 'Preview then leave: status stays Off, "Preview only. Nothing is public."', ['Q24-CP--pending-20-preview'])
h(cp + 'CP4.1-N', P, 'Flat number and 10-digit phone in About refused with the contact message.', ['Q24-CP--pending-02-flat', 'Q24-CP--pending-03-phone'])
# Provider profile
pv = 'provider-profile-verification-'
h(pv + 'X-001', P, 'PV-01: form with name, phone, about, sports, years; status "Not submitted".', ['Q24-MENU--03-Profile-and-verification'])
h(pv + 'X-002', P, 'PV-02: empty Save shows five field errors, nothing saved.', ['Q24-PV--01-empty-save'])
h(pv + 'X-004', P, 'PV-04: PNG photo ID and PDF qualification attached; file names shown.', ['Q24-PV--06b-qual'])
h(pv + 'X-005', F, 'PV-05: a text file named .png was accepted as photo ID (register_provider_document 200); no refusal.', ['Q24-PV--05-bad-file'], 'QA-DEF-2405')
h(pv + 'X-006', P, 'PV-06: submit refused "To submit: complete your profile; add your photo ID; add your qualification."', ['Q24-PV--02-empty-submit'])
h(pv + 'X-007', P, 'PV-07: status "Pending review", fields and documents locked; double click = one submit call.', ['Q24-PV--07-submitted'])
h(pv + 'X-013', P, 'Profile opens; no console errors.', ['Q24-MENU--03-Profile-and-verification'])
h(pv + 'X-014', P, 'Saved, attached two documents, submitted: Pending review.', ['Q24-PV--07-submitted'])
h(pv + 'X-015', P, 'Invalid phones "12345" and letters refused "Enter a phone number with 10 digits."', ['Q24-PV--03-bad-phone-years'])
h(pv + 'X-017', F, 'Valid Indian formats "+91 90000 00024" and "90000 00024" refused; only bare 10 digits accepted.', ['Q24-PV--03b-plus91-refused'], 'QA-DEF-2404')
h(pv + 'X-023', P, 'Years "-3" refused "Enter years of experience as a whole number."', ['Q24-PV--03-bad-phone-years'])
h(pv + 'X-027', F, 'Non-image content with .png name accepted as a document.', ['Q24-PV--05-bad-file'], 'QA-DEF-2405')
h(pv + 'X-035', P, 'Double click Save and Submit: one save_provider_profile and one submit_provider_profile call.', ['Q24-PV--07-submitted'])
h(pv + 'CP2.3-N', P, 'Submit without evidence refused and names what is missing.', ['Q24-PV--02-empty-submit'])
# Listing
lp = 'provider-listing-publish-'
h(lp + 'X-001', P, 'LP-01: unverified coach sees "Get verified first" and "Go to Profile".', ['Q24-MENU--03-Listing'])
h(lp + 'X-013', P, 'Listing opens; no console errors.', ['Q24-MENU--03-Listing'])
# Spotlight
h('coach-spotlight-X-001', P, 'Today with a class shows "Spotlight today" (Aarav, Kiara, Ria · No note yet); no console errors.', ['Q24-MENU--02-Quick-start'])
# Trials
tr = 'trial-requests-'
h(tr + 'X-001', P, 'Batch "Pinch pots" opens with Trial requests card; no console errors.', ['Q24-TR--05-batch'])
h(tr + 'X-002', P, 'Logged requests, proposed a time, accepted (seat held 47h 59m), family yes, enrolled.', ['Q24-TR--12-ishita', 'Q24-TR--22-propose-ishita', 'Q24-TR--31-two-tabs-accept-B'])
h(tr + 'X-003', P, 'Blank child name refused "Enter the child\'s name."; nothing saved.', ['Q24-TR--10-blank'])
h(tr + 'X-007', P, 'Phone "123" saved as text (TEST_DATA: roster may save up to 30 chars; WhatsApp link only for valid numbers).', ['Q24-TR--11-badphone'])
h(tr + 'X-019', P, 'Two tabs accepting different requests for the last seat: exactly one wins.', ['Q24-TR--30-two-tabs-accept-A', 'Q24-TR--31-two-tabs-accept-B'])
h(tr + 'SC-009', P, 'Hosted live log, propose, accept and decline-path refusals with a real session on parentplus-dev.', ['Q24-TR--21-propose-aarav', 'Q24-TR--31-two-tabs-accept-B'])
h(tr + 'CP4.2-H', F, 'Visitor form on the shared page has no batch choice, age, parent name or "Join the waitlist" (prototype visitor view); request lands in a separate inbox with only Call/WhatsApp/Seen.', ['Q24-VIS--mob-01-page', 'Q24-TR--01-trials-inbox'], 'QA-DEF-2407')
cw = 'coach-plus-trial-waitlist-'
h(cw + 'X-001', P, 'Page requests open in Trials inbox; no console errors.', ['Q24-TR--01-trials-inbox'])
h(cw + 'X-002', F, 'Requests from the shared page cannot be accepted, declined or waitlisted (only Call, WhatsApp, Mark seen).', ['Q24-TR--01-trials-inbox'], 'QA-DEF-2407')
# Enrolment / guards
te = 'trial-enrolment-'
h(te + 'SC-012', F, 'Whole journey on preview: enrolling the accepted child whose 48h hold is the last seat is refused ("No seat is free in this batch"; UI: "Could not enrol. It may already be enrolled or the batch is archived."). Works only with a spare seat.', ['Q24-TR--42-enrol-blank-Ishita'], 'QA-DEF-2410')
h(te + 'CP5.3-N', P, 'Enrol without "Yes, confirmed" refused "Record the parent’s confirmation first."', ['Q24-TR--43-enrol-Aarav'])
h(te + 'CP5.3-D', P, 'Child named like an enrolled child: warning, then a new separate record (2 Aarav rows).', ['Q24-TR--44-enrol-aarav-confirmed'])
h(te + 'SC-019', P, 'Real logins on parentplus-dev: propose, accept, family yes, enrol done (with the QA-DEF-2410 exception).', ['Q24-TR--44-enrol-aarav-confirmed'])
h('trial-guards-Q7-001', P, 'Signed-out decide 401; other academy coach refused 403; owner allowed.', ['Q24-TR--22-propose-ishita'])
h('trial-guards-SC-019', P, 'Hosted repeat with real logins: guards held (same-name warning, confirmation required, no merge).', ['Q24-TR--44-enrol-aarav-confirmed'])

def reason(r):
    tt = r['test_type']; e = r['prior_evidence']
    if 'Browser' in tt or 'Playwright' in tt: return 'Fixture-backend Playwright spec not run in this lane (real-backend journey used instead where listed); time budget.'
    if tt.startswith('Acceptance (locked)'): return 'Locked acceptance spec (e2e/acceptance) not run in this lane; time budget.'
    if 'WhatsApp' in tt: return 'Needs a real phone with WhatsApp; not available in the cloud sandbox.'
    if tt in ('Review', 'Independent review'): return 'Independent review row; out of QA lane scope.'
    if tt.startswith('Localization'): return 'Needs a controlled device clock across midnight/month end; not reachable on the hosted preview in budget.'
    if tt in ('Failure/Recovery', 'Failure/recovery', 'Resilience', 'Reliability', 'Recovery'): return 'Needs network fault injection or a held response on a signed-in write; not executed in budget.'
    if tt == 'Observability': return 'Needs a forced server failure and log access; not executed in budget.'
    if 'Database' in tt or 'Disposable' in tt: return 'No browserless test referenced for this row and no row-specific DB probe executed.'
    if tt in ('Unit', 'Component', 'Unit+Component'): return 'Referenced test not identifiable or not run.'
    return 'Generic probe not executed hands-on within the lane time budget (rows prioritised: V4 S-xx, then P0).'

pack = list(csv.DictReader(open(ROOT + '/testing/test-pack/scenarios.csv')))
cols = list(pack[0].keys())
out = []
for r in pack:
    if r['test_id'] not in idset: continue
    tid = r['test_id']; o = dict(r)
    o.update(environment='', commit_sha=COMMIT, date=DATE, issue_id='', tester_evidence='', actual_result='')
    if tid in H:
        st, act, shots, issue = H[tid]; ev = []
        for i, s in enumerate(shots):
            src = f'{SS}/{s}.png'
            if not os.path.exists(src): raise SystemExit('missing ' + src)
            dst = f'{SS}/{tid}--{i+1:02d}-{s.split("--")[1]}.png'
            if not os.path.exists(dst): shutil.copyfile(src, dst)
            ev.append('testing/2026-12-06/Q18-B2/screenshots/' + os.path.basename(dst))
        o.update(tester_status=st, actual_result=act, tester_evidence='; '.join(ev), issue_id=issue, environment=ENV_H)
    else:
        files = set(re.findall(r'[\w\-.]+\.test\.tsx?', r['prior_evidence']))
        if r['feature'] == 'trial-guards' and r['prior_evidence'].strip() in TG: files = {'trial-guards-candidate.test.ts'}
        specs = re.findall(r'[\w\-.]+\.spec\.ts', r['prior_evidence'])
        browser = any(k in r['test_type'] for k in ('Browser', 'Playwright', 'Acceptance (locked)', 'Hosted', 'Preview'))
        if files and not browser and all(f in passed_files and passed_files[f][0] for f in files):
            o.update(tester_status=P, actual_result='Browserless file(s) ' + ', '.join(sorted(files)) + ' executed now: all tests passed' + (' (spec part ' + ', '.join(specs) + ' not run)' if specs else '') + '.',
                     tester_evidence='; '.join(sorted({passed_files[f][1] for f in files})), environment=ENV_V)
        else:
            o.update(tester_status=N, actual_result='NOT RUN: ' + reason(r), environment=ENV_H)
    out.append(o)
assert len(out) == len(ids) == 493, len(out)
with open(LANE + '/results.csv', 'w', newline='') as f:
    wr = csv.DictWriter(f, fieldnames=cols); wr.writeheader(); wr.writerows(out)
import collections; print(collections.Counter(o['tester_status'] for o in out))
