# Q43: writes results.csv (pack columns, lane RC rows only) and updates those rows in testing/test-pack/scenarios.csv in place.
import csv, io, os, glob
REPO = os.path.abspath(os.path.join(os.path.dirname(__file__), '../../../..'))
F = 'testing/2026-12-06/Q18-R2-C'
SHA = 'df501d016bc8cc68154e77939e5735f4c1d037e6'
ENV = 'Preview dpl_EWbeB35HCjg37HooM7o2tdiR3T8n (https://parent-plus-varcel-nfm3tdm5d-appsworld2027.vercel.app), backend parentplus-dev, headless Chromium 390x844'
def shots(tid):
    fs = sorted(glob.glob(os.path.join(REPO, F, 'screenshots', tid + '--*.png')))
    return '; '.join(os.path.relpath(f, REPO) for f in fs)
ISO = F + '/isolation.json; ' + F + '/isolation-screens.json'
D = {}
def s(tid, st, act, ev='', issue=''):
    D[tid] = (st, act, ev, issue)
iso_txt = 'Parent B (other family), coach2 (second academy) and signed-out (public key) made 79 direct API attempts against parent A ids (family, child, moments, to-dos, events, messages, feed, reactions, signals, attendance rpc, sends, marks, reacts, inserts, renames, deletes, disconnect): every read returned [] or own rows only; every write was refused (401/403/400) or changed 0 rows; remove-reaction/withdraw-signal returned 204 but A\'s reaction and signal were unchanged (re-read with A\'s token). Screens: '
s('core-parent-identity-X-006','PASS','Sign-up "Email address" probes: \' OR \'1\'=\'1 and "><img src=x onerror=alert(1)>@x.test refused client-side ("Enter a valid email address."); <script>alert(1)</script>@example.test and a 300-character address refused by the server (no account). No dialog, no layout overflow, no query error text. Remark: server refusal says "Check your connection" (QA-DEF-1909 family).', F+'/diag-14.json')
s('core-parent-identity-X-014','PASS','Mira\'s approval shows "Approved" on a second coach device after a fresh sign-in; parent A in a new session sees "Connection request: approved" and the connected coach.', F+'/diag-10-approvals.json')
s('core-parent-identity-X-016','PASS','Approve double-clicked: Approve and Reject buttons disabled during the call (progress state), result "Approved/Connected" once; exactly one active link for Mira (get_parent_coach_connections).', F+'/diag-03-coach.json; '+F+'/ids.json')
s('core-parent-identity-X-018','PASS','Approve with a forced 503: plain message "The connection could not be confirmed. Keep your entries and refresh the saved status before retrying.", guardian checkbox kept, no success claimed; retry approved; one active link for Ravi.', F+'/diag-03-coach.json; '+F+'/ids.json')
s('core-parent-identity-X-031','PASS','Neighbours rerun at df501d01 code: e2e parent-identity, parent-connections, parent-workspace 13/13 expected (local fixture server); vitest parent unit 153/153, component 33/33; live identity journey (invite, claim, approve, reload, second device) PASS.', F+'/vitest/e2e-parent-neighbours.json; '+F+'/vitest/vitest-parent-unit.json; '+F+'/vitest/vitest-parent-component.json')
s('core-parent-identity-X-034','PASS','Parent B disconnected the coach link (Explore → Disconnect → confirm: "Coach disconnected. Your family records are kept."); after reload no attendance, feedback, thread, composer or class signals for Kabir; API with B\'s token: feed [], messages [], signals [], attendance [], send refused 400 "This connection has ended". The coach Profile showed no Disconnect control for the approved Kabir link, so the parent-side revoke was used.', F+'/diag-11c-revoke.json; '+F+'/diag-11d')
s('core-parent-workspace-X-008','PASS', iso_txt+'coach2 Today and Students show no Mira/Ravi/Kabir; coach2 on /parent gets its own empty family setup.', ISO)
s('core-parent-workspace-X-014','PASS','Moment saved while offline: plain "This could not be confirmed. Keep your entries and retry…" message, text and minutes kept, no success claimed; after reconnect, retry saved; exactly 1 stored row.', F+'/diag-08-failures.json')
s('core-parent-workspace-X-019','PASS','Device time zone America/New_York with the device clock at 23:59 and 00:01 IST (6/7 Dec), 23:59 31 Dec and 00:01 1 Jan: header date, week strip and attendance date default all follow Asia/Kolkata (e.g. device 13:31 6 Dec NY shows "Monday, 7 December"). Server clock cannot be moved, so only client-side "today" is covered.', F+'/clock.json')
s('core-parent-workspace-X-029','PASS','Neighbour e2e parent-workspace.spec.ts (with identity/connections) 13/13 expected; vitest parent-database/model/load-partial in 153/153; live workspace journeys (create, failure, double tap, two tabs) PASS.', F+'/vitest/e2e-parent-neighbours.json; '+F+'/vitest/vitest-parent-unit.json')
s('parent-attendance-X-002','PASS','Parent A sees only Mira\'s (present) and, after switching, Ravi\'s (late) sessions; parent B saw only Kabir; API attendance for another family\'s child returns [].', F+'/diag-07-parentA.json; '+ISO)
sign_out = 'Signed out via My family setup → Sign out: sign-in shown; direct /parent address shows sign-in; Back leaves the app (about:blank, no data); reload shows sign-in; sessionStorage and localStorage empty. Public-key-only replay: attendance rpc, feed, mark read, signals, send signal, reactions, react all 401 permission denied. Remark: the old access token still answered 200 until it expires (Supabase JWT lifetime).'
for t in ['parent-attendance-X-003','parent-notification-badge-X-003','parent-quick-signals-X-003','parent-reactions-X-003']: s(t,'PASS',sign_out,F+'/diag-07b-signout.json')
for t in ['parent-attendance-X-004','parent-notification-badge-X-004','parent-quick-signals-X-004','parent-reactions-X-004']: s(t,'PASS',iso_txt+'coach2 Today/Students without academy-1 children; parent A\'s reaction and signal intact after coach2 remove/withdraw attempts.', ISO+'; '+F+'/diag-07-parentA.json')
s('parent-attendance-X-006','PASS','Attendance block identical after reload and on a second device (new context, fresh sign-in): 6 Dec class present, later class not recorded.', F+'/diag-07-parentA.json')
s('parent-messages-V4-S-38','PASS','Coach blocked Mira\'s thread: coach composer gone, "You blocked this conversation"; while blocked coach send and parent send → 400 "This conversation is blocked", 0 rows stored; parent unblock → 400 "Only the side that blocked can unblock", coach2 unblock 403; parent view has no composer and no Unblock. Coach unblocked: composers back on both sides. Coach report (double-click) → one call, "Reference PP-A5C6DC10"; replay with the same request key → same reference, duplicate=true. family_thread_reports unreadable by coach, coach2, parent A (403) and anon (401).', F+'/diag-11-messages-revoke.json; '+F+'/diag-11b.json')
s('parent-notification-badge-X-005','PASS','Parent B (not linked to Mira) never sees Mira\'s update in banner or feed; API feed for B returns only Kabir\'s; a parent-only account on the coach address gets its own empty coach onboarding, a coach on /parent its own empty family setup.', ISO)
s('parent-notification-badge-X-008','BLOCKED','The banner has no date-dependent element; with the emulated device clock the header follows IST, but the server "today" (new updates) cannot be moved to 23:59/00:01 IST or month/year end from the lane.', F+'/clock.json')
s('parent-prd-trace-X-133','PASS','Attendance shows each dated session from the coach\'s record ("2026-12-06 14:19 UTC · Coach recorded: present"); correction history not exercised (no correction made). Times display in UTC (QA-DEF-2103 still open).', F+'/diag-07-parentA.json','QA-DEF-2103')
s('parent-prd-trace-X-152','PASS','Mira\'s and Ravi\'s updates never appear for parent B or coach2 (UI and API); Kabir\'s note appears only to B.', ISO)
s('parent-prd-trace-X-161','NOT RUN','Round 2 lane C has no parent upload surface; class media upload is coach-side and was not exercised (no media object created).')
s('parent-prd-trace-X-208','PASS','No GDPR/DPDP/COPPA/"compliant"/"certified"/"legally" claim on Home, Week, Together or Explore.', F+'/diag-14.json')
s('parent-quick-signals-X-005','PASS','Parent B and coach2 cannot send or withdraw signals for Mira (send 403; withdraw 204 no-op with A\'s signal unchanged); B\'s screen lists only Kabir; coach on /parent sees only its own empty family.', ISO+'; '+F+'/diag-07-parentA.json')
s('parent-quick-signals-X-015','BLOCKED','Today\'s class list comes from the server clock; with the device clock at 00:01 IST 7 Dec the header moved to 7 Dec but the list still showed 6 Dec classes (server still on 6 Dec). Cannot move the server clock to 23:59/00:01 IST or month/year end.', F+'/clock.json')
# P1
s('core-parent-identity-X-005','PASS','Signed up with "  qa-q38-r2c1-parentD@example.test  " (surrounding spaces): account created; signing in with the trimmed address works; stored email is the trimmed, lower-cased address.', F+'/diag-14.json; '+F+'/scripts/14c-peek.mjs')
s('core-parent-identity-X-009','PASS','Child names "  आरव शर्मा  " (saved trimmed), "Zoë O\'Neil-D’Souza", "Q" and a 100-character name saved and shown identically after reload.', F+'/diag-14e.json; '+F+'/diag-14b.json')
s('core-parent-identity-X-017','PASS','Two coach tabs on Tara\'s request: tab 2 approved; stale tab 1 then rejected and was told "This invitation or request is unavailable for this account, expired, or already resolved…"; final state Approved after reload, no silent change.', F+'/diag-10-approvals.json')
s('core-parent-identity-X-019','PASS','Approval reply lost after the server saved (200): app showed "The connection could not be confirmed…" and Approved status; refresh shows Approved, no duplicate link, no second approve needed.', F+'/diag-10-approvals.json')
exp = 'session ended (the app\'s token replaced by an expired one at the network layer, which the server refuses)'
s('core-parent-identity-X-020','FAIL',f'Approve after the {exp}: refused safely and nothing saved (Not connected after reload), but the message is the generic "Parent connection could not load… / could not be confirmed… refresh" with no sign-in prompt.', F+'/diag-10-approvals.json','QA-DEF-3801')
s('core-parent-identity-X-032','BLOCKED','No pre-release fictional account with usable credentials in this lane (round-1 accounts\' password lived only in Q21\'s environment); all Q43 data was created on df501d01.')
s('core-parent-identity-Q7-001','PASS', iso_txt+'parent B\'s Home shows only Kabir; coach A\'s profile pages are only reachable by coach A.', ISO)
s('core-parent-workspace-X-011','PASS','Read-only SQL on parentplus-dev: parent A family has 3 children, 2 to-dos, 2 events, 2 moments, each with A\'s family_id, no duplicates, 0 orphan moments; parent B 1 child. Remove leg limited: the app offers no delete for moments, to-dos or plans.', F+'/db-check-1.json')
s('core-parent-workspace-X-013','PASS','Two tabs of parent A: tab 1 saved a reminder (double tap → 1 row), stale tab 2 saved another; after reload tab 1 shows both, no loss or duplicate. Remark: tab 1 is not told about tab 2\'s change until reload.', F+'/diag-13.json')
s('core-parent-workspace-X-015','PASS','Reminder save whose reply was lost after the server stored it (201): app showed "could not be confirmed… keep your entries"; retry left exactly 1 row (no duplicate).', F+'/diag-08-failures.json')
s('core-parent-workspace-X-016','FAIL',f'Add reminder after the {exp}: nothing stored (0 rows), but the message is the generic "This could not be confirmed… Retry family connection", not a sign-in message.', F+'/diag-13b.json','QA-DEF-3801')
s('core-parent-workspace-X-018','PASS','Loading (spinner with header, no stale data), empty (no family: "Your family, your space" setup; no records: metrics 0 and "Nothing planned yet…"), one item and many items (12 to-dos added, list and "Open to-dos" count shown) are each clear.', F+'/diag-14b.json')
s('core-parent-workspace-X-030','BLOCKED','No pre-release fictional data with usable credentials in this lane.')
s('core-parent-workspace-X-032','NOT RUN','round 2 budget (moment dates at Sunday 23:55 / Monday 00:05 IST need clock emulation on the moment form; not reached).')
s('core-parent-workspace-Q7-001','PASS', iso_txt+'B\'s Home/Week/Together/Explore show no A records.', ISO)
s('parent-attendance-SC-002','PASS','Coach saved Mira present, Ravi late, Kabir absent; parents see "Coach recorded: present" / "late" / "absent" unchanged.', F+'/diag-04-coach.json; '+F+'/diag-07-parentA.json')
s('parent-attendance-SC-004','NOT RUN','Coach attendance at df501d01 offers present/late/absent only; excused and make-up outcomes could not be recorded live.')
s('parent-attendance-SC-006','PASS','Mira\'s attendance response delayed 5 s, switched to Ravi immediately: after the late response the view still shows only Ravi ("late"), Ravi tab selected.', F+'/diag-07-parentA.json')
s('parent-attendance-SC-010','FAIL','Live parents on parentplus-dev see the status the coach saved, but class times are shown in UTC ("14:19 UTC") instead of the academy time (19:49 IST) and past classes read "scheduled".', F+'/diag-07-parentA.json','QA-DEF-2103')
s('parent-attendance-X-019','PASS','Forced 503 on attendance: "Attendance could not be loaded. Retry to check the latest records. Reference: PP-KSC7G5-1"; console had 1 resource line, no token, name, note or email.', F+'/diag-14.json')
s('parent-attendance-X-021','BLOCKED','No pre-release fictional data with usable credentials in this lane.')
s('parent-attendance-X-022','PASS','Malformed dates 2026-02-30, "abc" and empty: "Enter a valid class date as YYYY-MM-DD.", no request sent; a valid date then loads normally (screen stays usable).', F+'/diag-14.json')
s('parent-attendance-X-024','PASS','Refresh attendance double-clicked: 2 reads, one consistent result, no error or crash.', F+'/diag-13.json')
s('parent-attendance-Q7-001','PASS', iso_txt+'B sees only Kabir\'s attendance.', ISO)
s('parent-messages-SC-003','PASS','Blank "   " → "Write a message first." with no call; box stops at 1,000 characters (1001 typed → 1000); a 1,000-character message sent once and stored.', F+'/diag-11-messages-revoke.json')
s('parent-messages-SC-004','PASS','Parent B and coach2 reading A\'s thread → [], sending → 403 "Not available"; anon → 401; B\'s thread shows no Mira content.', F+'/diag-11-messages-revoke.json')
s('parent-messages-SC-011','PASS','Coach profile of Tara Test before a parent connected: "Tara Test\'s family is not connected yet. Messages start after a parent connects and you approve." and no composer.', F+'/diag-10-approvals.json')
s('parent-notification-badge-SC-005','PASS','After Mark as read the "new update" banner is gone in both tabs and after reload.', F+'/diag-13.json')
s('parent-notification-badge-SC-006','BLOCKED','Push to a closed app needs a real device push service; headless Chromium had none ("Turn on notifications" failed before saving a subscription).', F+'/diag-09-auth.json')
s('parent-notification-badge-X-019','BLOCKED','No pre-release fictional data with usable credentials in this lane.')
s('parent-notification-badge-X-024','PASS','Mark as read double-tapped in tab 1 and tapped in tab 2: banner cleared in both, no error, still cleared after reload.', F+'/diag-13.json')
s('parent-notification-badge-Q7-001','PASS', iso_txt+'B\'s banner reflects only Kabir\'s update.', ISO)
for t in ['parent-prd-trace-X-004','parent-prd-trace-X-012','parent-prd-trace-X-023','parent-prd-trace-X-031','parent-prd-trace-X-039','parent-prd-trace-X-050','parent-prd-trace-X-058','parent-prd-trace-X-128','parent-prd-trace-X-136','parent-prd-trace-X-144','parent-prd-trace-X-155','parent-prd-trace-X-190','parent-prd-trace-X-201','parent-prd-trace-X-209','parent-prd-trace-X-228','parent-prd-trace-X-233']:
    s(t,'PASS', iso_txt+'parent B\'s screen for this area shows only its own records; refusals carry no internal detail ("Not available", permission denied).', ISO+'; '+F+'/diag-07b-signout.json')
s('parent-prd-trace-X-163','PASS', iso_txt+'storage list of class-media, coach-photos and voice-notes as anon, parent B and coach2 → [] (no objects revealed).', ISO+'; '+F+'/diag-15.json')
s('parent-prd-trace-X-005','PASS','Sign-up with a forced 503 at Create account: "This request could not finish… Reference: PP-GQ08WT-1", email and password kept; retry created the account and opened family setup.', F+'/diag-09-auth.json')
s('parent-prd-trace-X-007','PASS','Password of 14 characters refused ("at least 15 characters"), mismatch refused, malformed email refused, no request sent; valid 15+ character sign-ups accepted (parentC, parentD).', F+'/diag-14.json')
s('parent-prd-trace-X-010','FAIL','Forgot password? shows "Let’s get you back in. We will email you a link…" (QA-DEF-2207 copy fixed), but Send recovery email for an existing fictional account returns "This request could not finish. Check your connection and try again. Reference: PP-2BENXL-1"; no change-number or support escalation path offered.', F+'/diag-14.json','QA-DEF-3804')
s('parent-prd-trace-X-013','PASS','Sign-in with a forced 503: "This request could not finish… Reference: PP-GJFNKT-1", email and password kept; retry signed in.', F+'/diag-09-auth.json')
s('parent-prd-trace-X-020','PASS','Parent A signed in in fresh contexts again: same family (eae62250 "Q43 parentA family"), exactly one family row.', F+'/diag-14.json')
s('parent-prd-trace-X-021','PASS','Two linked children: switching Mira → Ravi shows Ravi\'s classes (late) and no Mira feedback; back to Mira shows her feedback and attendance.', F+'/diag-07-parentA.json')
s('parent-prd-trace-X-024','NOT RUN','Coach space ↔ Parent space switch makes no family request to interrupt (parent records stay in memory), so the forced failure never hit; separately a load failure on sign-in shows a safe "Load your family records" state (QA-DEF-2101 fixed).', F+'/diag-09-auth.json; '+F+'/diag-16.json')
s('parent-prd-trace-X-026','NOT APPLICABLE','Role and workspace switching has no input fields to bound.')
fail2109 = lambda what, extra='': f'{what} with a forced failure at the last step: entries kept, plain message "This could not be confirmed. Keep your entries and retry…", retry succeeded with exactly one record{extra}; but the message carries no support reference.'
s('parent-prd-trace-X-032','FAIL',fail2109('Reminder (action list)'),F+'/diag-08-failures.json','QA-DEF-2109')
s('parent-prd-trace-X-034','NOT APPLICABLE','The action area has no input of its own (to-dos are bounded under P2.2/P2.3).')
s('parent-prd-trace-X-040','FAIL',fail2109('Add child'),F+'/diag-08-failures.json','QA-DEF-2109')
s('parent-prd-trace-X-042','PASS','Child name: blank refused ("Enter a child name, up to 100 characters."), 1 and 100 characters saved, 101st character cannot be typed.', F+'/diag-14b.json')
s('parent-prd-trace-X-051','FAIL',fail2109('Family plan'),F+'/diag-08-failures.json','QA-DEF-2109')
s('parent-prd-trace-X-059','FAIL',fail2109('Calendar plan (Week → Add, network aborted)'),F+'/diag-08-failures.json','QA-DEF-2109')
s('parent-prd-trace-X-061','FAIL','Plan date 2026-02-30 and time 25:00 refused with "Enter dates as YYYY-MM-DD and times as HH:MM."; 23:00–23:59 on 31 Dec saved; but start = end (10:00–10:00) gets the generic "could not be confirmed… Retry family connection" error with no field message (same as end-before-start).', F+'/diag-14e.json','QA-DEF-2104')
s('parent-prd-trace-X-129','FAIL',fail2109('Together → "We did this — save time"'),F+'/diag-08-failures.json','QA-DEF-2109')
s('parent-prd-trace-X-131','PASS','Together minutes 0, 1 and 1440 saved; 1441 and -1 refused "Enter a memory and minutes between 0 and 1,440."; Week totals add up (1441 = 0+1+1440).', F+'/diag-14e.json')
s('parent-prd-trace-X-137','PASS','Refresh attendance with a forced 503: "Attendance could not be loaded. Retry to check the latest records. Reference: PP-CR5IOW-1"; retry loaded the records.', F+'/diag-08-failures-X-137,X-156,X-191,X-210,X-229,R-011,S-011.json')
s('parent-prd-trace-X-139','PASS','Attendance date field: 2026-02-30, "abc" and empty refused before any request; valid dates load.', F+'/diag-14.json')
s('parent-prd-trace-X-156','FAIL','Reaction with a forced 503: "Your reaction could not be sent. Please try again."; retry stored one reaction; no support reference.', F+'/diag-08-failures-X-137,X-156,X-191,X-210,X-229,R-011,S-011.json','QA-DEF-2109')
s('parent-prd-trace-X-158','NOT APPLICABLE','Development-history sharing has no parent input to bound (reactions are fixed choices).')
for t in ['parent-prd-trace-X-160','parent-prd-trace-X-162','parent-prd-trace-X-164','parent-prd-trace-X-166']:
    s(t,'NOT RUN','round 2 budget: no class media was uploaded in this lane (the parent app has no upload; coach media capture not exercised). Storage list probes returned [] (see X-163).')
s('parent-prd-trace-X-191','NOT APPLICABLE','"Mark as read" makes no server call at df501d01 (no request to fail); banner clears locally.', F+'/diag-08-failures-X-137,X-156,X-191,X-210,X-229,R-011,S-011.json')
s('parent-prd-trace-X-193','NOT APPLICABLE','The notification centre has no input to bound.')
s('parent-prd-trace-X-195','PASS','Every read/write of A\'s thread by parent B, coach2 and anon refused ([] / 403 / 401); while blocked even participants cannot send.', F+'/diag-11-messages-revoke.json')
s('parent-prd-trace-X-199','PASS','After the link ended parent B has no thread or composer; send → 400 "This connection has ended", messages read [].', F+'/diag-11c-revoke.json')
s('parent-prd-trace-X-210','FAIL',fail2109('Save my media choices',' (second device later showed the saved choice)'),F+'/diag-08-failures-X-210.json','QA-DEF-2109')
s('parent-prd-trace-X-212','NOT APPLICABLE','Consent choices are toggles with no value range to bound.')
s('parent-prd-trace-X-229','FAIL','Report conversation with a forced 503: "Could not send the report. Your text is kept. Try again."; retry → "Reference PP-8864C09E"; the failure message itself has no reference.', F+'/diag-08-failures-X-229,R-011,S-011.json','QA-DEF-2109')
s('parent-prd-trace-X-234','BLOCKED','"Turn on notifications" cannot complete in headless Chromium (no push service): a generic error appears before any save call, so the last step cannot be interrupted.', F+'/diag-09-auth.json')
s('parent-prd-trace-Q7-001','PASS','Media choices saved and then edited (photos on) are shown identically on a second device; one permission row per link.', F+'/diag-15.json; '+F+'/diag-08-failures-X-210.json')
s('parent-prd-trace-Q7-003','PASS','Save family record double-tapped → 1 row; two tabs saving different reminders → both kept, no duplicate.', F+'/diag-13.json')
s('parent-prd-trace-Q7-005','PASS','P1.1 journey repeated (sign-up, family, child, sign-in); previously fixed defects stay fixed: Enter in Password signs in (QA-DEF-2206), recovery copy (2207), feed load failure shows "Load your family records" instead of the create-family form (2101).', F+'/diag-16.json')
s('parent-quick-signals-SC-002','PASS','Parent B\'s child with no class today (link ended): "No class today" and no signal buttons.', F+'/diag-15.json')
s('parent-quick-signals-SC-013','BLOCKED','Next-day reset depends on the server clock (academy midnight); cannot be moved from the lane.')
s('parent-quick-signals-X-007','PASS','Read-only SQL: one parent_signals row for Mira on the later class after send, replace (Dropped off/Missing today) and two tabs; withdraw by others changed nothing; Undo removes it.', F+'/db-check-1.json; '+F+'/diag-13b.json')
s('parent-quick-signals-X-009','PASS','Two tabs: tab 1 Running late, then tab 2 Missing today; stored and shown after reload = Missing today (one row). Remark: stale tab 1 is not told until reload.', F+'/diag-13.json')
s('parent-quick-signals-X-011','PASS','Signal whose reply was lost after the server saved (204): generic retry message; retry shows "Dropped off · sent to coach at 21:08", one row.', F+'/diag-08-failures-X-229,R-011,S-011.json')
s('parent-quick-signals-X-012','FAIL',f'Signal after the {exp}: not stored, but the message is the generic "This could not be confirmed… Retry family connection", no sign-in message.', F+'/diag-13b.json','QA-DEF-3801')
s('parent-quick-signals-X-014','PASS','Zero classes ("No class today", no buttons) and two classes (two cards with buttons) are clear; a one-class day was not produced (same card layout).', F+'/diag-15.json')
s('parent-quick-signals-X-026','BLOCKED','No pre-release fictional data with usable credentials in this lane.')
s('parent-quick-signals-Q7-001','PASS', iso_txt+'B\'s signal cards list only Kabir\'s classes.', ISO)
s('parent-reactions-SC-014','FAIL','With feedback_reactions reads failing (forced 503) while A had a saved reaction ("will_try"), the card shows plain Thank you / Helpful / We will try this with no warning — looks like no reaction was given.', F+'/diag-13b.json','QA-DEF-3802')
s('parent-reactions-X-007','PASS','Read-only SQL: one feedback_reactions row for the handoff (academy ca08dcde) after create and changes; "Undo reaction" removes it ([] then re-created by later taps).', F+'/db-check-1.json; '+F+'/diag-13.json')
s('parent-reactions-X-009','NOT RUN','Two-tab result inconclusive: tab 2\'s tap showed no confirmation and the stored value stayed tab 1\'s, then changed on a later tap; needs a cleaner rerun (diag-13b.json).', F+'/diag-13b.json')
s('parent-reactions-X-011','PASS','Reaction whose reply was lost after the server saved (204): "Your reaction could not be sent. Please try again."; retry → one row.', F+'/diag-08-failures-X-229,R-011,S-011.json')
s('parent-reactions-X-012','FAIL',f'Reaction after the {exp}: reaction unchanged, but the message is "Your reaction could not be sent…" plus the generic retry text, no sign-in message.', F+'/diag-13b.json','QA-DEF-3801')
s('parent-reactions-X-024','BLOCKED','No pre-release fictional data with usable credentials in this lane.')
s('parent-reactions-Q7-001','PASS', iso_txt+'B\'s feed shows only Kabir\'s feedback and reactions.', ISO)
# P2 rollover
s('core-parent-workspace-X-020','PASS','App open across midnight (device clock 23:59:30 → 00:02 IST): header and week roll to Monday 7 December; no action was applied to a wrong date.', F+'/clock.json')
s('parent-attendance-X-011','PASS','Across midnight with the app open the attendance date field kept 2026-12-06 until the next tab change (then 2026-12-07); the field names the date it loads, so nothing is applied to the wrong date. Remark: refresh "today" on roll-over.', F+'/clock.json')
s('parent-notification-badge-X-009','PASS','Across midnight the banner keeps working; it has no date-bound action; header rolled to 7 December.', F+'/clock.json')
s('parent-quick-signals-X-016','BLOCKED','Signal day boundary is decided by the server clock; the emulated device clock cannot move it.', F+'/clock.json')

lane = [r['test_id'] for r in csv.DictReader(open(os.path.join(REPO,'testing/2026-12-06/Q18-orchestrator/R2_LANE_ROWS.csv'))) if r['r2_lane']=='RC']
missing = [t for t in lane if t not in D]; extra = [t for t in D if t not in lane]
assert not missing and not extra, (missing, extra)
# write pack rows in place
P = os.path.join(REPO,'testing/test-pack/scenarios.csv')
raw = open(P, newline='', encoding='utf-8').read()
lines = raw.splitlines(keepends=True)
hdr = next(csv.reader([lines[0]])); idx = {h:i for i,h in enumerate(hdr)}
out_rows = []; changed = 0
# parse records respecting multi-line quoted fields
buf = io.StringIO(raw); rdr = csv.reader(buf); recs = list(rdr)
# rebuild text per record by re-reading raw spans
import re
spans = []; pos = 0; text = raw
reader_pos = []
f = io.StringIO(raw); r2 = csv.reader(f)
starts = []
while True:
    st = f.tell()
    try: rec = next(r2)
    except StopIteration: break
    starts.append((st, f.tell(), rec))
new = []
for st, en, rec in starts:
    seg = raw[st:en]
    if rec and rec[0] in D:
        st_, act, ev, iss = D[rec[0]]
        rec = list(rec)
        shot = shots(rec[0])
        evid = '; '.join(x for x in [shot, ev] if x)
        rec[idx['tester_status']] = st_; rec[idx['actual_result']] = act + ('' if st_=='PASS' else '')
        rec[idx['tester_evidence']] = evid; rec[idx['issue_id']] = iss; rec[idx['environment']] = ENV
        rec[idx['commit_sha']] = SHA; rec[idx['date']] = '2026-12-06'
        o = io.StringIO(); csv.writer(o, lineterminator=seg[len(seg.rstrip('\r\n')):] or '\n').writerow(rec); seg = o.getvalue(); changed += 1
        out_rows.append(rec)
    new.append(seg)
open(P,'w',newline='',encoding='utf-8').write(''.join(new))
with open(os.path.join(REPO,F,'results.csv'),'w',newline='',encoding='utf-8') as fh:
    w = csv.writer(fh); w.writerow(hdr); [w.writerow(r) for r in out_rows]
from collections import Counter
print(changed, Counter(v[0] for v in D.values()))
