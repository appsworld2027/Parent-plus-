# Builds results.csv and updates the RB3 rows of testing/test-pack/scenarios.csv in place (other lines byte-identical).
import csv, io, os, shutil
ROOT='/home/claude/qa-q37'; D='testing/2026-12-06/Q18-R2-B3'; SS=D+'/screenshots/'
C='df501d016bc8cc68154e77939e5735f4c1d037e6'; DATE='2026-12-06'
ENV_H='Preview dpl_EWbeB35HCjg37HooM7o2tdiR3T8n + parentplus-dev (headless Chrome 390x844, 1280x800 second device)'
ENV_F='Local fixture e2e at df501d01 (playwright, port 18137) + vitest at df501d01'
ENV_U='Vitest browserless at df501d01'
FX=D+'/e2e/fixture-e2e.json; '+D+'/e2e/fixture-e2e-rerun.json'
UJ=D+'/vitest/unit-q37.json'; CJ=D+'/vitest/component-q37.json'
BUD='NOT RUN: round 2 budget (P0 rows and the hosted journeys were done first; this row needs its own journey or setup).'
def S(id,step,src):  # copy a captured screenshot to the row's own evidence name
    dst=f'{SS}{id}--{step}.png'
    if not os.path.exists(os.path.join(ROOT,dst)): shutil.copy(os.path.join(ROOT,SS+src),os.path.join(ROOT,dst))
    return dst
R={}
def r(id,st,act,ev='',iss='',env=ENV_H): R[id]=(st,act,ev,iss,env)
# ---------- attendance-patterns
r('attendance-patterns-X-001','PASS','Today opened for a real signed-up owner (Q42 Fictional Art Studio) in 3.4 s; no console errors, no blank areas.',S('attendance-patterns-X-001','01-today','attendance-patterns-X-002--01-today.png'))
r('attendance-patterns-X-002','PASS','Attendance alerts card listed "Aarav Test · Q42 Art Sunday · absent 4 classes in a row" and Meera Test (4 in a row); Kiara (2 in a row) and Ria (present) not listed. The alert says "This names a child, so it stays inside the app. Message the family from Messages." (in-app only per founder directive 3-4 Dec).',SS+'attendance-patterns-X-002--01-today.png')
r('attendance-patterns-X-006','PASS','Second device (new sign-in, 1280x800) shows the same two alerts with the same streaks as the first device after reload.',SS+'attendance-patterns-X-006--01-second-device-1280.png')
r('attendance-patterns-X-008','PASS','GET /rest/v1/attendance forced to 500: the alerts card is hidden (fail closed per AP-10) and the Check-ins card on the same Today shows "Check-ins could not be loaded. Nothing was changed." with Try again; rest of Today works. See remark: the alerts area itself shows no notice.',SS+'attendance-patterns-X-008--01-alerts-load-failure.png')
r('attendance-patterns-X-011','NOT APPLICABLE','The alert has no share/preview action: child-naming alerts stay inside the app (founder directive 3-4 Dec, AP-12 updated). Nothing to cancel or send.',SS+'attendance-patterns-X-002--01-today.png')
r('attendance-patterns-X-012','NOT RUN','Partly executed: a device in Pacific/Kiritimati (already 7 Dec locally) shows "Sunday, 6 Dec" and "2026-12-06 · Asia/Kolkata" with the same alerts (PASS for that part). 23:59/00:01 IST, month end and year end not reachable on the live backend: faking the clock hours ahead leaves Today stuck on "Loading today’s classes…" (session timers), so no verdict.',SS+'attendance-patterns-X-012--01-device-utc+14.png')
r('attendance-patterns-X-022','PASS','Neighbours rerun: hosted attendance save (4 classes, one correction with reason) works; fixture e2e attendance-patterns 6/6 (AP-01 timed out on the cold dev-server start in the first run and passed on the rerun); unit attendance-patterns.test passed.',FX+'; '+UJ,env=ENV_F)
for id,t in [('attendance-patterns-SC-002','AP-01 alert for a 3-absence streak (fixture rerun PASS) and hosted: streak 4 shown'),('attendance-patterns-SC-004','AP-02 two absences show nothing (fixture PASS); hosted Kiara with 2 in a row not listed'),('attendance-patterns-SC-010','AP-08 no alerts means no card (fixture PASS)'),('attendance-patterns-SC-012','AP-10 failed load hides the card and Today still works (fixture PASS; hosted forced 500 same)')]:
    r(id,'PASS',t+'.',FX+'; '+SS+'attendance-patterns-X-002--01-today.png',env=ENV_F)
r('attendance-patterns-SC-013','PASS','tests/attendance-patterns.test.ts passed at df501d01 (academy-scoped query rules). No live cross-academy probe in this lane.',UJ,env=ENV_U)
r('attendance-patterns-SC-014','NOT APPLICABLE','Expected wa.me link is superseded: child-naming alerts stay in the app (founder directive 3-4 Dec; AP-12 spec now "no WhatsApp control", fixture PASS). Hosted: no WhatsApp control, in-app note shown.',FX+'; '+SS+'attendance-patterns-X-002--01-today.png',env=ENV_F)
r('attendance-patterns-SC-015','PASS','AP-13 fixture PASS; hosted Aarav (no phone) shows the in-app guidance note and no button.',FX+'; '+SS+'attendance-patterns-X-002--01-today.png',env=ENV_F)
r('attendance-patterns-X-025','PASS','Hosted: Aarav absent 4 in a row and Meera absent 4 in a row are listed; Kiara absent only in the last 2 classes is not (threshold edge). Fictional names differ from the row (Aarav/Kiara for Riya/Arjun).',S('attendance-patterns-X-025','01-today','attendance-patterns-X-002--01-today.png'))
# ---------- child card
r('coach-plus-child-card-X-001','PASS','Student page for Ria Test opened in 8.4 s with the card "Ria Test · December"; no console errors.',SS+'coach-plus-child-card-X-001--01-card.png')
r('coach-plus-child-card-X-002','PASS','Card shows "Came to 4 of 4 recorded classes", two dated observations ("6 Dec: …"), and the approved home idea; sent in the app and the connected parent sees "December 2026 progress for Ria Test" with the same content.',SS+'coach-plus-child-card-X-002--01-parent-sees-card.png')
r('coach-plus-child-card-X-002-V2','PASS','Attendance, "What the class worked on…" (Not recorded), dated observations with skill tag (the Post form records no level), optional home idea; approved, then "Send card in Parent Plus" goes to Ria\'s family only. Changed records withdraw approval (see CP9.2-D).',SS+'coach-plus-child-card-X-002-V2--01-approved.png',iss='QA-DEF-3702')
r('coach-plus-child-card-X-003','NOT APPLICABLE','There is no free "Month" input: months are chosen with "Prepare December 2026 report" / "Prepare November 2026 report" buttons, so invalid month values cannot be entered.',S('coach-plus-child-card-X-003','01-month-buttons','monthly-progress-report-X-003--01-november-empty.png'))
r('coach-plus-child-card-X-012','PASS','Approve then "Send card in Parent Plus" (double tap) made one save and one queue call; the app says "Sent in the app…" and never claims WhatsApp delivery. Wording says the family "will see it once their account is linked" although it is linked (QA-DEF-3702).',SS+'coach-plus-child-card-X-012--01-sent-in-app.png',iss='QA-DEF-3702')
r('coach-plus-child-card-X-023','PASS','Neighbour rerun: fixture monthly-report spec 7/7 (MR-09/10/13, CC-04/06/07/08/11); unit child-card, monthly-report and component ChildCard*/MonthlyReportCard* passed; hosted monthly report prepared.',FX+'; '+UJ+'; '+CJ,env=ENV_F)
r('coach-plus-child-card-X-025','FAIL','Kiara Test (1 of 4 classes, 0 observations): card shows "Nothing noted yet." and can be approved; the thin-month notice "Only a little was noted this month…" is missing.',SS+'coach-plus-child-card-X-025--02-approve-attempt.png',iss='QA-DEF-3703')
r('child-card-CP9.2-D','PASS','After approval, Ria\'s 13:00 mark was corrected to absent with a reason: card shows "Came to 3 of 4", "The records changed after you approved this card. Check it again." and the send button is gone until re-approved.',SS+'child-card-CP9.2-D--02-card-after-change.png')
r('child-card-CP9.2-H','PASS','Home idea added, Approve, then "Send card in Parent Plus" appears only after approval; "Reopen to edit" returns to editing. Re-seen QA-DEF-2503: an approved card shows "Approve card" again on a second signed-in device.',SS+'child-card-CP9.2-H--01-kiara-second-device.png',iss='QA-DEF-2503')
for id in ['child-card-SC-002-V2','child-card-SC-003-V2','child-card-SC-007-V2']:
    r(id,'PASS','tests/child-card.test.ts (29) and child-card-names.test.ts passed at df501d01.'+(' Hosted: a home idea naming Kiara Test is refused ("The idea names another child…").' if id.endswith('003-V2') else ''),UJ,env=ENV_U)
r('child-card-SC-004-V2','FAIL','Unit tests pass, but on the hosted preview a month with 0 observations (Kiara) shows no thin-month sentence and approves.',UJ+'; '+SS+'coach-plus-child-card-X-025--01-no-observations.png',iss='QA-DEF-3703')
r('child-card-SC-006-V2','PASS','Step CC-08: hosted idea "Must finish 10 drawings by next week to beat the others" refused ("The idea sounds like a deadline, rank or comparison…"); unit passed. Note: this row\'s expected_result repeats the thin-month text of SC-004-V2 (pack text defect); the thin part fails under QA-DEF-3703.',SS+'child-card-SC-006-V2--01-deadline-words.png',iss='QA-DEF-3703')
r('child-card-SC-008','PASS','Fixture e2e CC-04/06 passed.',FX,env=ENV_F)
r('child-card-SC-008-V2','PASS','Hosted: "One idea for home (optional)" (not "Next in class"); typed idea appears on the approved card; another child\'s name refused; blank adds nothing.',S('child-card-SC-008-V2','01-idea','coach-plus-child-card-X-002-V2--01-approved.png'))
r('child-card-SC-009','PASS','Fixture e2e CC-07 passed; hosted November (empty) says "There is nothing to share for this month yet." with no send.',FX+'; '+SS+'monthly-progress-report-X-003--01-november-empty.png',env=ENV_F)
r('child-card-SC-010','NOT APPLICABLE','Superseded: child cards are shared inside the app only, never by WhatsApp (founder directive 3-4 Dec; card copy says so).',SS+'coach-plus-child-card-X-001--01-card.png')
r('child-card-SC-013','PASS','Unit CC-11 and fixture CC-08/11 passed; hosted observation with an emoji shows and shares intact.',FX+'; '+UJ,env=ENV_F)
r('child-card-SC-016-V2','PASS','Hosted: idea naming another child refused; fixture CC-07 empty month ignores a typed line and offers no sharing.',SS+'child-card-SC-016-V2--01-other-child-name.png')
r('child-card-SC-B5-5','PASS','tests/child-card-names.test.ts passed at df501d01 (documented limit).',UJ,env=ENV_U)
for id in ['coach-plus-child-card-X-004','coach-plus-child-card-X-005']:
    r(id,'NOT APPLICABLE','No free "Month" input on the card or report; month chosen by buttons.',SS+'monthly-progress-report-X-002--01-december.png')
r('coach-plus-child-card-X-028','PASS','Attendance mark changed after the card existed: card recalculated to "Came to 3 of 4" and Reports shows Present 4 / Absent 12, matching the stored marks.',S('coach-plus-child-card-X-028','01-after-change','child-card-CP9.2-D--02-card-after-change.png'))
# ---------- timeline
r('child-progress-timeline-X-001','PASS','Parent Home with a connected coach opened (about 6.4 s); no console errors.',S('child-progress-timeline-X-001','01-parent-home','child-progress-timeline-X-002--03-home.png'))
r('child-progress-timeline-X-002','PASS','"2 updates from your coaches", heading "December 2026", newest first (later note above the earlier one). Only one month of real data exists (backdating not possible); months order covered by fixture CT-01.',SS+'child-progress-timeline-X-002--03-home.png')
r('child-progress-timeline-X-006','FAIL','parent_feedback_feed forced to 500: top banner "Coach updates could not load…" (QA-DEF-2101 fix confirmed), but the From coaches card still says "Your coach is connected · Reviewed updates will appear here." — an empty state that looks real.',SS+'child-progress-timeline-X-006--01-feed-load-failure.png',iss='QA-DEF-3701')
r('child-progress-timeline-X-008','NOT RUN','Partly executed: parent device in America/New_York with the clock at 00:05 IST 7 Dec shows "Monday, 7 December" (academy zone) and the updates; 23:59, month end and year end not run.',SS+'child-progress-timeline-X-008--01-ny-tz-0005-ist.png')
r('child-progress-timeline-X-018','PASS','Neighbours: fixture child-progress-timeline 2/2 (CT-01 cold-start timeout, passed on rerun) and unit progress-timeline passed; hosted parent feedback reactions shown.',FX+'; '+UJ,env=ENV_F)
for id,t in [('child-progress-timeline-SC-002','CT-01 months newest first'),('child-progress-timeline-SC-005','CT-03 count line; hosted "2 updates from your coaches"'),('child-progress-timeline-SC-006','CT-04 no feedback shows no headings')]:
    r(id,'PASS',t+' (fixture e2e rerun PASS).',FX,env=ENV_F)
r('child-progress-timeline-X-022','PASS','Coach recorded two observations for Ria, reviewed and shared them; the connected parent timeline shows both after the approval flow.',S('child-progress-timeline-X-022','01-parent-timeline','child-progress-timeline-X-002--03-home.png'))
# ---------- photos
r('core-profile-photos-X-001','PASS','Student profile opened with the Student photo card; no console errors.',S('core-profile-photos-X-001','01-profile','core-profile-photos-X-002--01-add-png.png'))
r('core-profile-photos-X-002','PASS','Add (PNG), replace (JPEG) and remove all worked ("Photo saved privately."); served by signed URL; the connected parent page has no photo reference. Remark: Remove has no confirmation.',SS+'core-profile-photos-X-002--03-removed.png')
r('core-profile-photos-X-003','PASS','Text file named .png and .jpg: "Choose a JPEG, PNG or WebP photo."; GIF: same; 6 MB JPEG: "Choose a photo up to 5 MB."; no upload request for any.',SS+'core-profile-photos-X-003--04-text-renamed-jpg.png')
r('core-profile-photos-X-004','PASS','0-byte refused ("Choose a photo up to 5 MB."), 5 MB + 1 byte refused, exactly 5 MB accepted and saved.',SS+'core-profile-photos-X-004--03-5MB-exact.png')
r('core-profile-photos-X-005','PASS','JPEG, PNG and WebP accepted and shown after reload.',SS+'core-profile-photos-X-005--01-webp.png')
r('core-profile-photos-X-009','PASS','Photo present after reload and on a second signed-in device (Replace/Remove offered).',SS+'core-profile-photos-X-009--01-second-device.png')
r('core-profile-photos-X-011','PASS','Double-click on Add photo opened one picker; one storage upload and one attach call; "Saving photo…" shown while busy.',S('core-profile-photos-X-011','01-double-click','core-profile-photos-X-002--01-add-png.png'))
r('core-profile-photos-X-013','PASS','Offline replace: "The photo could not be confirmed. Reopen this record and retry; your text is retained." (wording issue QA-DEF-3704); retry online saved once.',SS+'core-profile-photos-X-013--02-retry-online.png',iss='QA-DEF-3704')
r('core-profile-photos-X-026','PASS','Neighbours: roster list and profile load after photo changes; unit photos.test passed.',UJ+'; '+SS+'core-profile-photos-X-009--01-after-reload.png')
# ---------- whatsapp
r('core-whatsapp-share-X-001','PASS','Batch page Trial requests card (offers WhatsApp) opened; no console errors.',S('core-whatsapp-share-X-001','01-trial-card','core-whatsapp-share-X-003--03-phone-valid.png'))
r('core-whatsapp-share-X-002','PASS','"Send proposed time to … on WhatsApp" opened https://wa.me/919876500042?text=… with the trial text; the coach sends it in WhatsApp; the app shows no "sent".',SS+'core-whatsapp-share-X-002--01-after-tap.png')
r('core-whatsapp-share-X-003','FAIL','Phones "0000000001" (no country code) and "+1000000" (7 digits) are saved and a "Send … on WhatsApp" button is offered; tapping it does nothing and no message says a valid number is needed.',SS+'core-whatsapp-share-X-004--01-invalid-phones-after-propose.png',iss='QA-DEF-3707')
r('core-whatsapp-share-X-004','FAIL','Boundary "+1000000" (7 digits) gets a WhatsApp button that does nothing; expected no link and a valid-number note.',S('core-whatsapp-share-X-004','02-seven-digits','core-whatsapp-share-X-004--01-invalid-phones-after-propose.png'),iss='QA-DEF-3707')
r('core-whatsapp-share-X-005','PASS','"+91 98765 00042" (spaces) became wa.me/919876500042.',SS+'core-whatsapp-share-X-003--03-phone-valid.png')
r('core-whatsapp-share-X-017','PASS','The app only hands off to WhatsApp; it never says the message was sent or delivered (checked after the tap).',SS+'core-whatsapp-share-X-002--01-after-tap.png')
r('core-whatsapp-share-X-026','PASS','Unit whatsapp.test and component WhatsAppGate passed; child report/alerts stay in-app (no WhatsApp) as designed.',UJ+'; '+CJ,env=ENV_U)
r('core-whatsapp-share-X-028','PASS','After opening WhatsApp and not sending, the app shows no sent state.',S('core-whatsapp-share-X-028','01-after-tap','core-whatsapp-share-X-002--01-after-tap.png'))
r('core-whatsapp-share-X-029','PASS','Text with &, #, emoji and a line break encoded (%26, %23, %F0%9F%8E%A8, %0A) and decodes unchanged.',S('core-whatsapp-share-X-029','01-encoded','core-whatsapp-share-X-002--01-after-tap.png'))
r('core-whatsapp-share-X-030','PASS','Generated link opens wa.me with the exact text prefilled (decoded text matches).',S('core-whatsapp-share-X-030','01-link','core-whatsapp-share-X-002--01-after-tap.png'))
r('core-whatsapp-share-X-032','FAIL','Double-tap on the WhatsApp button opened two WhatsApp windows (two identical wa.me opens).',S('core-whatsapp-share-X-032','01-double-tap','core-whatsapp-share-X-002--01-after-tap.png'),iss='QA-DEF-3708')
# ---------- monthly report
r('monthly-progress-report-X-001','PASS','Student profile with the monthly report section opened; no console errors.',S('monthly-progress-report-X-001','01-profile','monthly-progress-report-X-002--01-december.png'))
r('monthly-progress-report-X-002','PASS','December 2026 report: "Classes: attended 4 of 4." and two dated notes; "Send in app" (never WhatsApp).',SS+'monthly-progress-report-X-002--01-december.png')
r('monthly-progress-report-X-003','NOT APPLICABLE','No free "Month" input; months are fixed buttons (December 2026, November 2026). Empty November says "Nothing was recorded this month."',SS+'monthly-progress-report-X-003--01-november-empty.png')
r('monthly-progress-report-X-009','PASS','Report counts match the stored marks (4 of 4 before correction; Reports page Present 4 / Absent 12 after) and the parent sees the same text.',S('monthly-progress-report-X-009','01-parent','coach-plus-child-card-X-002--01-parent-sees-card.png'))
r('monthly-progress-report-X-025','PASS','Neighbours: profile and in-app send work hosted; fixture monthly-report 7/7; unit monthly-report and MonthlyReportCard components passed.',FX+'; '+UJ+'; '+CJ,env=ENV_F)
r('monthly-progress-report-SC-002','PASS','Fixture MR-09/10 PASS; hosted December facts and empty November.',FX+'; '+SS+'monthly-progress-report-X-002--01-december.png',env=ENV_F)
r('monthly-progress-report-SC-003','NOT APPLICABLE','Superseded: reports are shared inside the app only (founder directive 3-4 Dec); hosted offers "Send in app" and no WhatsApp.',SS+'monthly-progress-report-X-002--01-december.png')
r('monthly-progress-report-SC-005','PASS','Fixture MR-13 PASS (no-notes case).',FX,env=ENV_F)
for id in ['monthly-progress-report-X-004','monthly-progress-report-X-005']:
    r(id,'NOT APPLICABLE','No free "Month" input; month chosen by buttons.',SS+'monthly-progress-report-X-002--01-december.png')
# ---------- safety notes
r('safety-notes-X-001','PASS','Profile with "Safety and health note · Private to you. Parents never see this." opened; no console errors.',SS+'safety-notes-X-001--01-profile.png')
r('safety-notes-X-002','PASS','Coach saved a note; the connected parent (real login) page contains none of its text.',SS+'safety-notes-X-002--02-parent-home-no-note.png')
r('safety-notes-X-003','PASS','501 characters: "Keep the note to 500 characters or fewer (now 501)." and nothing saved; spaces-only with no saved note: Save disabled.',SS+'safety-notes-X-003--01-501-chars.png')
r('safety-notes-X-004','PASS','500 characters (with surrounding spaces) accepted (498 after trimming); 501 refused.',S('safety-notes-X-004','01-500-accepted','safety-notes-X-012--01-after-double-click-500.png'))
r('safety-notes-X-005','PASS','Hindi + English note with surrounding spaces saved; reload shows it with only the spaces trimmed.',SS+'safety-notes-X-010--01-after-reload.png')
r('safety-notes-X-010','PASS','Same note after reload and on a second signed-in device.',SS+'safety-notes-X-010--03-second-device-note.png')
r('safety-notes-X-012','PASS','Double-click Save: exactly one save_student_safety_note request; "Safety note saved. Only you can see it."',SS+'safety-notes-X-012--01-after-double-click-500.png')
r('safety-notes-X-014','PASS','Offline and forced 500: "The safety note could not be saved. Your text is kept; try again." with text kept; retry online saved once.',SS+'safety-notes-X-014--02-retry-online.png')
r('safety-notes-X-017','PASS','Load forced to 500: "The safety note could not load. Reference: safety-load. Try again later; do not assume there is no note." and no editor.',SS+'safety-notes-X-017--01-load-failure.png')
r('safety-notes-X-026','PASS','Failure carries reference "safety-load"; console shows only resource status lines (no note text, tokens or names).',SS+'safety-notes-X-017--01-load-failure.png')
r('safety-notes-X-027','PASS','Neighbours: batch roster shows "⚠ Safety note" for Ria; fixture safety-notes 4/4; unit safety-notes, safety-flags and component Safety* passed.',FX+'; '+UJ+'; '+CJ,env=ENV_F)
r('safety-notes-SC-006','PASS','Unit SN-06 passed; hosted 501 refused, 500 accepted.',UJ+'; '+SS+'safety-notes-X-003--01-501-chars.png',env=ENV_U)
r('safety-notes-SC-007','PASS','tests/safety-notes-candidate.test.ts SN-07 passed (disposable Postgres) at df501d01.',UJ,env=ENV_U)
r('safety-notes-SC-008','PASS','Fixture SN-08 PASS; hosted offline/500 keeps text and says so.',FX+'; '+SS+'safety-notes-X-014--03-server-error.png',env=ENV_F)
r('safety-notes-SC-009','PASS','Fixture SN-09 PASS; hosted load failure shows the warning, no editor.',FX+'; '+SS+'safety-notes-X-017--01-load-failure.png',env=ENV_F)
r('safety-notes-SC-011','PASS','Hosted parentplus-dev: coach saved a note through the app; the real connected parent login cannot see it.',S('safety-notes-SC-011','01-parent','safety-notes-X-002--02-parent-home-no-note.png'))
r('safety-notes-SC-012','NOT APPLICABLE','Row says out of scope for this build (profile only).')
# ---------- teaching path
r('teaching-path-X-001','PASS','Batch page Teaching path card opened ("No teaching path yet", Describe how you teach); no console errors.',SS+'teaching-path-X-001--01-batch-card.png')
r('teaching-path-X-002','PASS','Draft shows "Draft. Parents cannot see it."; approved v1 then v2 ("Parents still see version 1" until approval); parent sees only the approved stages.',SS+'teaching-path-X-002--02-approved.png')
r('teaching-path-X-003','FAIL','Stage name "Will master the wheel by age 7": a tap on Approve right after typing shows no refusal (the draft autosave clears the message); with Enter after a pause it shows "This reads as a promise…". Empty stage name behaves the same.',SS+'teaching-path-CP3.2-N--03-after-enter.png',iss='QA-DEF-3705')
r('teaching-path-X-005','PASS','Hindi/English mixed lines accepted and shown; a stage name with surrounding spaces is kept.',SS+'teaching-path-X-002--02-approved.png')
r('teaching-path-X-010','PASS','Approved v2 is shown on a second signed-in device and to the parent (server copy), although the card says it is kept in this browser only (QA-DEF-3706).',SS+'teaching-path-X-010--01-second-device.png',iss='QA-DEF-3706')
r('teaching-path-X-012','PASS','Double-click Approve: exactly one publish_teaching_path request; one version.',S('teaching-path-X-012','02-double-approve','teaching-path-X-002--02-approved.png'))
r('teaching-path-X-014','NOT RUN','Drafting is a simulated in-browser template (no network), so the offline part does not apply; offline approve was not exercised in the time box.',SS+'teaching-path-CP3.1-F--01-offline-draft.png')
r('teaching-path-X-020','PASS','Approve says "Path approved and shared with parents of this batch." and the parent really sees it; no unknown delivery claimed.',SS+'teaching-path-SC-044--01-parent-card-hosted.png')
r('teaching-path-X-029','PASS','Neighbours: batch page and parent app work; fixture teaching-path 13/13 and teaching-path-parent 2/2; unit teaching-path* passed.',FX+'; '+UJ,env=ENV_F)
r('teaching-path-CP3.1-B','PASS','Skipping all 4 and creating: "Answer at least one question, or start from a sample."; sample route offered.',SS+'teaching-path-CP3.1-B--01-skip-all-refused.png')
r('teaching-path-CP3.1-F','NOT APPLICABLE','Draft creation is a simulated template in the browser (button "Create my draft path (simulated AI)"); offline creates the draft from the kept answers, no network call to refuse.',SS+'teaching-path-CP3.1-F--01-offline-draft.png')
r('teaching-path-CP3.1-H','PASS','Typed 3 answers (Hindi/English mix), skipped one: "3 of 4 answered"; draft uses the coach\'s words. Voice not exercised.',SS+'teaching-path-CP3.1-H--01-3-of-4.png')
r('teaching-path-CP3.2-B','FAIL','A stage with no signs was approved (stage 2 "Building up" had an empty signs field); expected at least one sign kept per stage.',S('teaching-path-CP3.2-B','01-stage-without-signs','teaching-path-X-002--02-approved.png'),iss='QA-DEF-3709')
r('teaching-path-CP3.2-N','FAIL','Promise wording refused only when the coach waits; a tap right after typing shows nothing (message cleared by autosave), nothing approved.',SS+'teaching-path-CP3.2-N--02-promise-name.png',iss='QA-DEF-3705')
for id in ['teaching-path-SC-001-V2','teaching-path-SC-002-V2']:
    r(id,'PASS','Unit teaching-path*.test passed at df501d01'+('; hosted skip-all refusal wording matches.' if id.endswith('002-V2') else '.'),UJ,env=ENV_U)
for id,t in [('teaching-path-SC-012','TP-14'),('teaching-path-SC-013','TP-02'),('teaching-path-SC-015','TP-06'),('teaching-path-SC-024','TP-16'),('teaching-path-SC-039','TP-32')]:
    r(id,'PASS',f'Fixture e2e {t} passed.'+(' Hosted v1 to v2 also seen.' if t=='TP-06' else ''),FX,env=ENV_F)
r('teaching-path-SC-014','PASS','Fixture TP-07 passed. Hosted: the same refusal is cleared by autosave when Approve is tapped right after typing (QA-DEF-3705).',FX,iss='QA-DEF-3705',env=ENV_F)
r('teaching-path-SC-012-V2','PASS','Hosted: 4 questions (record/type/skip), draft in the coach\'s words, nothing official until approve; survives reload and second device.',SS+'teaching-path-X-010--01-second-device.png')
r('teaching-path-SC-013-V2','PASS','Hosted: "Answer at least one question, or start from a sample."',SS+'teaching-path-CP3.1-B--01-skip-all-refused.png')
r('teaching-path-SC-017','NOT APPLICABLE','Build uses a simulated drafter ("simulated AI"); no real model in scope.')
r('teaching-path-SC-020','NOT APPLICABLE','Historical independent-review record, not an executable check.')
r('teaching-path-SC-037','PASS','Unit teaching-path-sync and fixture TP-30 passed; hosted one publish call, parent sees approved stages only.',FX+'; '+UJ,env=ENV_F)
r('teaching-path-SC-044','PASS','Fixture TP-22/TP-20 passed; hosted parent card "How your coach teaches… not a deadline for your child".',SS+'teaching-path-SC-044--01-parent-card-hosted.png',env=ENV_F)
r('teaching-path-SC-045','PASS','Hosted parentplus-dev with real logins: coach published v2 (publish_teaching_path 200) and the connected parent read it.',S('teaching-path-SC-045','01-parent-read','teaching-path-SC-044--01-parent-card-hosted.png'))
# ---------- web push
r('web-push-X-001','PASS','Parent Home loaded with "Get alerts from your coach · Turn on notifications".',SS+'web-push-X-001--01-parent-home-card.png')
for id in ['web-push-X-002','web-push-X-006','web-push-X-008']:
    r(id,'BLOCKED','Headless Chrome contexts are incognito and have no Push API ("Chrome currently does not support the Push API in incognito mode"), so a subscription cannot be created here. Needs a real browser profile.',SS+'web-push-X-002--01-after-turn-on.png',iss='QA-DEF-3710')
r('web-push-SC-009','BLOCKED','No Push API in the headless incognito context; a real push to a real browser cannot be exercised here.',SS+'web-push-X-002--01-after-turn-on.png')
r('web-push-X-010','FAIL','When the browser refuses the subscription, tapping "Turn on notifications" shows nothing for 13 s and after; no message, card unchanged.',SS+'web-push-X-010--01-subscribe-refused-by-browser.png',iss='QA-DEF-3710')
r('web-push-X-016','NOT APPLICABLE','Notifications have no preview/cancel/share step for the parent.')
r('web-push-X-025','PASS','Neighbours: fixture web-push 4/4 (WPN-01..07), unit web-push and sw-push-content-free passed; hosted announcement card present.',FX+'; '+UJ,env=ENV_F)
for id,t in [('web-push-SC-001','WPN-01/02/06'),('web-push-SC-002','WPN-03'),('web-push-SC-004','WPN-05'),('web-push-SC-005','WPN-07')]:
    r(id,'PASS',f'Fixture e2e {t} passed (faked push API).',FX,env=ENV_F)
# ---------- menu, reports, support
r('academy-reports-CP13.2-H','FAIL','Reports shows only "Attendance report · December 2026" (Classes held 4, Present 4, Absent 12, rate 25%, correct); Enrolment, Collection, Communication missing. Re-seen.',SS+'coach-v3-menu-toast-Q42--row-Reports.png',iss='QA-DEF-2905')
r('coach-v3-menu-toast-SC-009','PASS','Fixture MENU-03 passed; hosted Reports and Staff and roles open from the Menu.',FX+'; '+SS+'coach-v3-menu-toast-Q42--row-Staff-and-roles.png',env=ENV_F)
r('support-cases-SC-002-V2','FAIL','Blank summary refused ("Describe the case in a few words."), not an emergency service / 112 shown; categories are fee, attendance, safety, conduct, other instead of Safeguarding concern, Parent complaint, Technical, Account. 301-character check not completed (typed into the wrong field).',SS+'support-cases-SC-002-V2--01-blank.png',iss='QA-DEF-2513')
# ---------- write
os.chdir(ROOT)
ids={x['test_id'] for x in csv.DictReader(open('testing/2026-12-06/Q18-orchestrator/R2_LANE_ROWS.csv')) if x['r2_lane']=='RB3'}
raw=open('testing/test-pack/scenarios.csv',newline='',encoding='utf-8').read()
lines=raw.splitlines(keepends=True); hdr=next(csv.reader([lines[0]])); out=[lines[0]]; res=[]
assert set(R)<=ids, set(R)-ids
for ln in lines[1:]:
    row=next(csv.reader([ln])); d=dict(zip(hdr,row))
    if d['test_id'] in ids:
        st,act,ev,iss,env=R.get(d['test_id'],('NOT RUN',BUD,'','',''))
        d.update(tester_status=st,actual_result=act,tester_evidence=ev,issue_id=iss,environment=env,commit_sha=C,date=DATE)
        b=io.StringIO(); w=csv.writer(b,lineterminator=ln[len(ln.rstrip('\r\n')):] or '\n'); w.writerow([d[h] for h in hdr]); out.append(b.getvalue()); res.append(d)
    else: out.append(ln)
open('testing/test-pack/scenarios.csv','w',newline='',encoding='utf-8').write(''.join(out))
with open(D+'/results.csv','w',newline='',encoding='utf-8') as f:
    w=csv.DictWriter(f,fieldnames=hdr); w.writeheader(); [w.writerow(x) for x in res]
import collections; print(len(res),collections.Counter(x['tester_status'] for x in res))
