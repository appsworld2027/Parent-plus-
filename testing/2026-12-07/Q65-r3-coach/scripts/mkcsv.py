import csv,sys
D=sys.argv[1]
ENV="parentplus-dev via Vercel Preview dpl_GFJJHCq7ad3btnCydTcZkkJ8eZmB (MM dbb83830), Chrome headless 390x844"
SHA="dbb83830"; DATE="2026-12-08"
S="testing/2026-12-07/Q65-r3-coach/screenshots/"
rows=[
["FIX-404","QA-PC-005","PASS",
 "Feedback shows one 'Save' (no 'Save draft to workspace' / 'Save feedback' pair). After Save the page says 'Observation recorded in your workspace. No parent message was sent.' and 'Review and share to Parent' appears. A note typed and left via the Today tab, and another left via Go back, each became a workspace draft ('Q65 Clay A · draft' in Workspace history, DB status=draft). Typing a note then signing out (via Settings; the sign-out sheet asks 'Remove unsent device drafts and sign out?') added no recorded or shared row (only the draft created when leaving Post; see remark). Parent (parent1, connected to Ria) saw nothing before Review and share; after I reviewed and shared the recorded note the parent saw only that note, none of the 4 drafts. Read-only SQL: 1 recorded + 4 draft rows for my academy, all authored by the owner.",
 "Second Save button absent; drafts never in parent feed; share still needs the review checkbox + 'Share approved feedback to Parent'; recorded text unchanged",
 S+"FIX-404--01-after-save.png; "+S+"FIX-404--02-leave-today-history.png; "+S+"FIX-404--03-leave-back-history.png; "+S+"FIX-404--05a-signout-warning.png; "+S+"FIX-404--01-parent-home-p1-before-share.png; "+S+"FIX-404--06-review-open.png; "+S+"FIX-404--01-parent-home-p1-after-share.png",""],
["FIX-405","QA-DEF-4101","PASS",
 "With every GET refresh of students/enrolments/batches/pauses delayed 3 s (page.route delay), each action showed its confirmation within 0.47 to 0.67 s: pause, resume, set leave date, undo leave date, archive student, restore student, archive batch, restore batch. Double-tap (dblclick) on each confirm sent exactly one write request (rpc pause_enrolment, resume_enrolment, end_enrolment x2, archive_student, restore_student, archive_batch, restore_batch). During the 3 s refresh the action buttons are disabled, then enabled again (see remark). No hang, Students stayed usable.",
 "Pause/resume round trip leaves the student Active; archive/restore returns student to active list with history kept; batch restore returns Q65 Clay B to the active list","See screenshots FIX-405--d3-*.png and FIX-405--b3-*.png","" ],
["FIX-406","QA-DEF-2201","PASS",
 "Fresh sign-in of the owner with the first academies request held 60 s (page.route, then aborted): the workspace opened after 10 s (second try started 6.8 s after the first, academies call 1 at +3.4 s, call 2 at +10.2 s) instead of 'Let's reconnect'. With the first two requests stalled the app showed 'Let's reconnect. Your workspace could not be loaded. Check your connection and retry. Reference: PP-R5GEQR-1' after 24 s with Retry and Sign out. Control (no stall) not needed; real sign-ins elsewhere in this run opened normally.",
 "Normal sign-in, sign-out and Retry still work","See screenshots FIX-406--stall1-result.png and FIX-406--stall2-result.png","" ],
["FIX-407","QA-DEF-502; QA-DEF-2205","PASS",
 "(1) Void response delayed 20 s (page.route): the void completed (invoice shows 'Invoice voided', voided_at set) instead of failing at 15 s. (2) Void delayed 35 s: at 30 s the screen showed 'The save could not be confirmed. Retry the pending fee save; it uses the same request to prevent duplicates. Reference: PP-0J7KWO-1'; after removing the delay, 'Retry pending fee save' showed 'Invoice voided'; read-only SQL shows each of the 2 voided invoices has one voided_at and reason (no duplicate void). (3) Fee plan > Payment details with all Supabase REST calls aborted (connectionreset): 'Could not reach the server. Nothing was saved. Try again.' (not 'Check the details'); after unrouting the same Save gave 'Saved. Families see this name and UPI id when they pay.'",
 "Fee plan save, create invoices, record payment unaffected (setup used them); void keeps reason in history","See screenshots FIX-407--void-d20.png, state--void-d20-late.png, FIX-407--void-m35.png, FIX-407--void-retry-result.png, FIX-407--upi-abort.png, FIX-407--upi-after-recovery.png","" ],
]
PEND=sys.argv[2:]  # not used
import json,os
extra=json.load(open(os.path.join(D,'scripts','rows_extra.json')))
rows+=extra['rows']
hdr=["item_id","defects","status","actual_result","regressions_checked","tester_evidence","issue_id","environment","commit_sha","date"]
with open(os.path.join(D,'FIX_RESULTS.csv'),'w',newline='') as f:
    w=csv.writer(f); w.writerow(hdr)
    for r in rows: w.writerow(r[:6]+[r[6] if len(r)>6 else ""]+[ENV,SHA,DATE])
dh=["defect_id","verdict","runs","actual_result","tester_evidence","date"]
with open(os.path.join(D,'DEF_RETEST.csv'),'w',newline='') as f:
    w=csv.writer(f); w.writerow(dh)
    for r in extra['defs']: w.writerow(list(r)+[DATE])
