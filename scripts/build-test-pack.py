#!/usr/bin/env python3
"""Builds the Coach Plus test pack: adds missing scenarios to each docs/product/<slug>/SCENARIOS.csv,
writes docs/product/<slug>/TEST_DATA.csv (50 fictional records per feature test pass), and writes testing/test-pack/.
Re-runnable: existing scenario and test-data rows are immutable; new cases are appended with unused IDs.
New rows are always NOT RUN. Usage (repo root): python3 scripts/build-test-pack.py"""
import csv, os, re, glob, collections
import openpyxl
from openpyxl.styles import Font, PatternFill, Alignment
from openpyxl.worksheet.datavalidation import DataValidation

COLS = ['test_id','feature_hierarchy','test_type','preconditions','steps','input','expected_result','actual_result','evidence','status','issue_id','environment','commit_sha','date']
DCOLS = ['data_id','feature','category','field','input_value','how_to_build_value','expected_handling','persona','setup']

# ---------------------------------------------------------------- input rules (mirror src/ validators)
def R(ch, n): return (ch*n, f'repeat "{ch}" {n} times')
def ok(cat, v, why='Accepted', how=''): return (cat, v, how, 'ACCEPT: '+why)
def no(cat, v, why='Rejected with a plain message; nothing saved', how=''): return (cat, v, how, 'REJECT: '+why)
def nl(cat, v, why): return (cat, v, '', 'REJECT (WhatsApp link only; the roster may still save text up to 30 characters): '+why)
def inert(v, cat='Security probe'): return (cat, v, '', 'SAFE: stored/shown as plain text if the field allows it, otherwise rejected; never executed, never changes a query or layout')
PROBES = ['<script>alert(1)</script>', "Robert'); DROP TABLE students;--", '<img src=x onerror=alert(1)>', '=1+1']
UNI = ['आरव शर्मा', "Zoë O'Neil-D’Souza", 'அனன்யா', 'محمد']

def text_cases(maxlen, label, required=True, probes=True, minlen=1):
    c = [ok('Valid', f'Test {label}'), ok('Boundary', *[R('a',minlen)[0]], how=R('a',minlen)[1]),
         ok('Boundary', R('a',maxlen)[0] if maxlen<=300 else '', how=R('a',maxlen)[1]),
         no('Boundary', R('a',maxlen+1)[0] if maxlen<=300 else '', how=R('a',maxlen+1)[1])]
    c.append(no('Invalid', '', 'Rejected: required') if required else ok('Boundary','', 'blank is allowed'))
    if required: c.append(no('Invalid', '     ', 'Rejected: spaces only count as blank', how='5 spaces'))
    if minlen>1: c.append(no('Boundary', 'a'*(minlen-1), how=R('a',minlen-1)[1]))
    c += [ok('Unicode', u, 'stored and displayed exactly') for u in UNI[:2] if minlen<=len(u)<=maxlen]
    if probes: c += [inert(p) for p in PROBES if len(p)<=maxlen]
    return c

FIELDS = {
 'email': [ok('Valid','coach01@example.test'), ok('Valid','  coach02@example.test  ','trimmed'), ok('Boundary','a@b.co'),
   no('Invalid','', 'Enter a valid email address.'), no('Invalid','coach01','Enter a valid email address.'), no('Invalid','coach01@','Enter a valid email address.'),
   no('Invalid','coach 01@example.test','Enter a valid email address.'), no('Invalid','@example.test','Enter a valid email address.'), inert("' OR '1'='1")],
 'password': [ok('Valid','river lamp orange chair'), ok('Boundary','abcdefghijklmno','15 characters, letters only'), no('Boundary','abcdefghijklmn','14 characters: at least 15 required'),
   ok('Boundary','a'*72,'72 bytes',how=R('a',72)[1]), no('Boundary','a'*73,'over 72 bytes: too long, nothing cut',how=R('a',73)[1]),
   ok('Unicode','é'*36,'36 characters = 72 bytes',how=R('é',36)[1]), no('Unicode','é'*37,'74 bytes: too long',how=R('é',37)[1]), no('Invalid','','Enter your password.'),
   no('Invalid','river lamp orange chair|different confirm','The passwords do not match.',how='text before | is password, after | is confirmation')],
 'signin_password': [ok('Valid','<the test account password>'), no('Invalid','','Enter your password.'), no('Invalid','wrong password for this account','Same generic failure as an unknown email'), inert("' OR '1'='1")],
 'person_name': text_cases(100,'Child'), 'batch_name': text_cases(100,'Clay Batch'), 'academy_name': text_cases(100,'Studio'),
 'age': [ok('Valid','5'), ok('Valid','','blank is allowed'), ok('Boundary','0'), ok('Boundary','120'), no('Boundary','121'), no('Invalid','-1'), no('Invalid','4.5'), no('Invalid','five'), no('Invalid','1000')],
 'guardian_phone': [ok('Valid','+910000000001','WhatsApp link can be built'), ok('Boundary','+10000000','8 digits after +'), ok('Boundary','+100000000000000','15 digits after +'),
   nl('Boundary','+1000000','7 digits: no WhatsApp link; say a valid number is needed'), nl('Boundary','+1000000000000000','16 digits: no WhatsApp link'), nl('Invalid','0000000001','no + country code: no WhatsApp link'), nl('Invalid','+91abcde','no WhatsApp link'), nl('Invalid','','no WhatsApp link; note explains how to add a number')],
 'rupees': [ok('Valid','2500'), ok('Valid','1999.50'), ok('Boundary','0','accepted as a batch fee'), ok('Boundary','999999999'), no('Boundary','1000000000.00','over limit'), no('Invalid','-1'), no('Invalid','12.345'), no('Invalid','1,500'), no('Invalid','₹500'), no('Invalid','abc'), no('Invalid','')],
 'payment': [ok('Valid','500','when balance is 1000'), ok('Boundary','1000','equals balance 1000'), ok('Boundary','0.01'), no('Boundary','1000.01','more than balance 1000'), no('Boundary','0'), no('Invalid','-100'), no('Invalid','10.999'), no('Invalid',''), inert('1;DELETE')],
 'date': [ok('Valid','2026-11-29'), ok('Boundary','2000-01-01'), ok('Boundary','2100-12-31'), ok('Boundary','2028-02-29','leap day'), no('Boundary','1999-12-31'), no('Boundary','2101-01-01'), no('Invalid','2027-02-29'), no('Invalid','29-11-2026'), no('Invalid','2026-13-01'), no('Invalid','')],
 'month': [ok('Valid','2026-11'), ok('Boundary','2026-12'), ok('Boundary','2027-01'), no('Invalid','2026-13'), no('Invalid','2026-00'), no('Invalid','11-2026'), no('Invalid','')],
 'time': [ok('Valid','16:30'), ok('Boundary','00:00'), ok('Boundary','23:59'), no('Boundary','24:00'), no('Invalid','16:60'), no('Invalid','4.30pm'), no('Invalid','')],
 'quick_time': [ok('Valid','16:30'), ok('Boundary','22:59'), no('Boundary','23:00','Start the class before 23:00'), no('Invalid','25:00'), no('Invalid','1630'), no('Invalid','')],
 'room': text_cases(100,'Room', required=False),
 'obs_note': text_cases(10000,'observation: joined two clay coils', required=True),
 'safety_note': text_cases(500,'safety note: peanut allergy (fictional)', required=False),
 'announcement': text_cases(500,'announcement: bring an apron'),
 'listing_title': text_cases(80,'Clay classes', minlen=3), 'listing_description': text_cases(1000,'description: small clay batches for young children', minlen=20),
 'listing_sport': text_cases(60,'Pottery'), 'listing_age': text_cases(60,'3 to 7 years'), 'listing_location': text_cases(120,'Sample Society Hall'), 'listing_price': text_cases(120,'Sample price per month'),
 'provider_phone': [ok('Valid','0000000001'), no('Boundary','000000001','9 digits'), no('Boundary','00000000001','11 digits'), no('Invalid','+910000000001'), no('Invalid','00000 00001'), no('Invalid','abcdefghij'), no('Invalid','')],
 'bio': [ok('Valid','I teach clay to small groups of children.'), ok('Boundary','a'*20,how=R('a',20)[1]), no('Boundary','a'*19,how=R('a',19)[1]), no('Invalid',''), inert(PROBES[0])],
 'experience': [ok('Valid','5'), ok('Boundary','0'), ok('Boundary','60'), no('Boundary','61'), no('Invalid','-1'), no('Invalid','2.5'), no('Invalid','ten'), no('Invalid','')],
 'document': [ok('Valid','id.pdf | application/pdf | 200 KB'), ok('Valid','id.jpg | image/jpeg | 1 MB'), ok('Boundary','cert.png | image/png | 5242880 bytes'), no('Boundary','cert.png | image/png | 5242881 bytes','larger than 5 MB'), no('Boundary','empty.pdf | application/pdf | 0 bytes','file is empty'), no('Invalid','doc.docx | Word | 100 KB','Use a JPG, PNG or PDF file'), no('Security probe','script.pdf containing HTML, declared application/pdf','must never execute or be publicly reachable')],
 'photo': [ok('Valid','photo.jpg 300 KB'), ok('Valid','photo.webp 300 KB'), ok('Boundary','photo.png exactly 5 MB'), no('Boundary','photo.png 5 MB + 1 byte','Choose a photo up to 5 MB.'), no('Boundary','0-byte photo'), no('Invalid','photo.gif'), no('Security probe','text file renamed to photo.jpg','Choose a JPEG, PNG or WebP photo.')],
 'video': [ok('Valid','clip.mp4 5 MB (blank/synthetic video)'), ok('Valid','clip.webm 5 MB'), ok('Boundary','clip.mp4 exactly 25 MB'), no('Boundary','clip.mp4 25 MB + 1 byte','Choose a video up to 25 MB.'), no('Boundary','0-byte clip'), no('Invalid','clip.avi'), no('Security probe','text file renamed to clip.mp4')],
 'quick_children': [ok('Valid','Test Child A\nTest Child B'), ok('Boundary','\n'.join(f'Child {i}' for i in range(1,13)),'12 children'), no('Boundary','\n'.join(f'Child {i}' for i in range(1,14)),'Add up to 12 children'), no('Invalid','','Add at least one child'), no('Boundary','a'*101,'name over 100 characters',how=R('a',101)[1]), ok('Unicode','\n'.join(UNI),'names kept exactly')],
 'stage_line': text_cases(120,'stage name'),
 'listing_about': text_cases(600,'about: weekend clay classes for young children', minlen=20),
 'plan_rupees': [ok('Valid','1500'), ok('Valid','1999.50'), ok('Boundary','0.01','smallest amount'), ok('Boundary','1000000','10 lakh, the plan limit'), no('Boundary','1000000.01','over 10 lakh: Enter an amount above 0 and up to 10,00,000 rupees'), no('Boundary','0'), no('Invalid','-5'), no('Invalid','abc'), no('Invalid','1e3'), no('Invalid','12.345'), no('Invalid',''), inert('=1+1')],
 'sibling_percent': [ok('Valid','10'), ok('Boundary','0','no discount'), ok('Boundary','50','largest discount'), no('Boundary','51'), no('Invalid','-1'), no('Invalid','10.5','whole numbers only'), no('Invalid','ten'), no('Invalid','')],
 'class_count': [ok('Valid','8'), ok('Boundary','1'), no('Boundary','0','a per-class plan needs at least 1 class'), ok('Boundary','62'), no('Boundary','63'), no('Invalid','-1'), no('Invalid','2.5'), no('Invalid','eight'), no('Invalid','')],
 'term_months': [ok('Valid','3'), ok('Boundary','1'), ok('Boundary','24'), no('Boundary','0'), no('Boundary','25'), no('Invalid','1.5'), no('Invalid','three'), no('Invalid','')],
 'unwell_note': text_cases(200,'back on Monday', required=False),
 'reason': text_cases(300,'reason: coach unwell (fictional)', minlen=3), 'instructor': text_cases(100,'Coach Meera (fictional)', required=False),
}

# ---------------------------------------------------------------- feature catalogue
def F(slug,name,area,actor,status,entry,action,outcome,fields=(),write=False,shares=False,timed=False,db='',neigh='',edges=()):
    return dict(slug=slug,name=name,area=area,actor=actor,status=status,entry=entry,action=action,outcome=outcome,fields=list(fields),write=write,shares=shares,timed=timed,db=db,neigh=neigh,edges=list(edges))
def E(t,steps,exp,pr='P1'): return (t,steps,exp,pr)
B='Built (verify)'; PL='Planned or partly built: if the screen is not in the tested build, mark BLOCKED, not FAIL'
FEATURES = [
 # core areas without their own feature contract
 F('core-academy-onboarding','Academy onboarding and workspace','Coach core','Coach',B,'Sign in with a verified coach account that has no academy','create the academy','Today opens with the academy name; timezone Asia/Kolkata and INR',[('Academy name','academy_name'),('Coach name','person_name')],write=True,db='academies; row-level security',neigh='login-academy-isolation, foundation.spec.ts, workspace-entry.spec.ts'),
 F('core-roster','Roster: batches, students, guardians','Coach core','Coach',B,'Open the roster','add or edit a batch or student','The record is saved and listed',[('Batch name','batch_name'),('Monthly fee (rupees)','rupees'),('Student name','person_name'),('Age','age'),('Guardian email','email'),('Guardian phone','guardian_phone')],write=True,db='batches, students, enrolments, guardians',neigh='roster.spec.ts, fees, attendance, parent links',
   edges=[E('Validation','Create a second batch with the same name (also different letter case and extra spaces)','Refused with the duplicate-batch message; no second batch'),E('Validation','Enter guardian phone or email without a guardian name','Refused: guardian name needed'),E('Functional','Archive a batch, then try to edit it','Archived batch is read only'),E('Boundary','Enrol one student in 50 batches, then try 51','50 accepted, 51 refused'),E('Regression','Archive a student who has attendance, notes and invoices','History stays; student leaves active lists, Needs you and Spotlight','P0')]),
 F('core-classes-attendance','Class schedule and attendance','Coach core','Coach',B,'Open Classes','create a class and save attendance','Class and marks are saved',[('Class date','date'),('Start time','time'),('Location','room')],write=True,timed=True,db='class_sessions, attendance (revisioned save)',neigh='classes.spec.ts, schedule changes, smart defaults, signals, alerts',
   edges=[E('Validation','Set end time equal to or before start time','Refused: class end must be after its start'),E('Functional','Open a new class','Nobody is pre-marked','P0'),E('Concurrency','Open the same class on two devices; save different marks on both','Second save is detected as a conflict or asks to reload; no silent overwrite','P0'),E('Failure/Recovery','Mark attendance, go offline, reload, come back online','Unsent draft is kept and clearly shown as not saved; one save only','P0'),E('Database/Integration','Enrol a child after the class date, then open the old class','Child is not listed (enrolment must cover the class date)')]),
 F('core-feedback-observations','Observations and parent feedback review','Coach core','Coach',B,'Open Feedback for parents','save a draft, then record and share reviewed feedback','Draft stays private; only reviewed, shared text reaches the linked parent',[('Observation note','obs_note')],write=True,shares=True,db='observations, recipients, versions, reviewed parent handoff',neigh='feedback.spec.ts, observations.spec.ts, parent-feedback.spec.ts, Needs you, Spotlight',
   edges=[E('Validation','Record with a blank note, with no student, and an individual note with two students','Each refused with its own message'),E('Authorization/Security','As linked parent, look for a draft or unreviewed note by screen and direct API','Not visible at all','P0'),E('Privacy','Write a class-wide note naming several children and review what each parent can see','No other child\'s private detail reaches a parent','P0'),E('Database/Integration','Edit a recorded note several times','Each revision is kept; parent sees only the reviewed version')]),
 F('core-whatsapp-share','WhatsApp share by link','Coach core','Coach',B,'Open a message that offers WhatsApp','tap the WhatsApp action','WhatsApp opens with the number and text filled in; the coach sends it',[('Guardian phone','guardian_phone'),('Message','obs_note')],shares=True,neigh='fee reminders, receipts, alerts, monthly report',
   edges=[E('Functional','Tap the action and do not press send in WhatsApp','The app never says the message was sent','P0'),E('Validation','Message containing &, #, ?, line breaks and emoji','Text arrives unchanged (correctly encoded)')]),
 F('core-class-media','Class photos and video with consent','Coach core','Coach',B,'Open class media on feedback','attach a photo or video and choose who is shown','Media is stored privately and shared only with consent for every child shown',[('Photo','photo'),('Video','video')],write=True,shares=True,db='private storage and consent records',neigh='media consent screens, parent feedback',
   edges=[E('Authorization/Security','Share media showing two children when only one family has consent','Not shared','P0'),E('Authorization/Security','Copy a media URL; open it signed out and after it expires','Access refused','P0'),E('Privacy','Withdraw consent after sharing','Parent loses access on next load','P0')]),
 F('core-profile-photos','Student and observation photos','Coach core','Coach',B,'Open a student profile','add, replace or remove a photo','The photo shows only inside the academy',[('Photo','photo')],write=True,db='private photo storage',neigh='roster, profile'),
 F('core-fees','Invoices, payments, reversal and void','Coach core','Coach',B,'Open Fees','create an invoice, record a manual payment, reverse or void','Balances and statuses are correct; history is kept',[('Billing month','month'),('Due date','date'),('Amount','rupees'),('Payment amount','payment')],write=True,timed=True,db='invoices, payments, reversals',neigh='fees.spec.ts, receipts, reminders, overdue in Needs you',
   edges=[E('Functional','Check statuses: unpaid, partly paid, paid, overdue, overdue partly paid, voided','Each shows the matching status','P0'),E('Concurrency','Double tap Record payment; also retry after a lost response','Exactly one payment','P0'),E('Database/Integration','Reverse a payment, then void the invoice','Original rows stay with reason and time; balance recalculates','P0'),E('Validation','Create a second invoice for the same child, batch and month','Refused or clearly handled; no silent duplicate'),E('Functional','Record a test-mode receipt','Never counts as paid')]),
 F('core-roster-scan','Roster scan from a photo','Coach core','Coach',B,'Open roster scan with a photo of a fictional typed list','scan, review rows and import selected students','Only reviewed and selected rows are created',[('Register photo','photo'),('Student name','person_name'),('Age','age')],write=True,db='scan-roster function, monthly limit, students',neigh='roster-scan.spec.ts, roster',
   edges=[E('Boundary','Photo with 50 names, then 51','50 handled; over 50 refused with a message'),E('Validation','Photo with Hindi names, numbering and a header row','Numbering and headers dropped; names kept'),E('Failure/Recovery','Scan service unavailable or monthly limit reached','Plain message; manual entry still works','P0'),E('Authorization/Security','Call the scan function signed out','Refused','P0'),E('Validation','Import a name that already exists','Asks to choose the existing student, correct or skip')]),
 F('core-parent-identity','Parent sign-up, verified connection and approval','Parent core','Parent and coach',B,'Create a parent account and request a connection to a fictional child','coach approves or rejects','Only an approved, verified parent sees that child',[('Parent email','email'),('Child name','person_name')],write=True,db='invitations, parent links, SECURITY DEFINER functions',neigh='parent-identity.spec.ts, parent-connections.spec.ts',
   edges=[E('Authorization/Security','Use an expired, reused or altered invitation','Refused; nothing revealed','P0'),E('Authorization/Security','Revoke a parent link, then reload the parent app','All access to that child ends','P0'),E('Authorization/Security','Unverified parent email tries to connect','Refused','P0')]),
 F('core-parent-workspace','Parent home, children and family moments','Parent core','Parent',B,'Open the Parent app','view a child, add a moment or to-do','Only the family\'s own data shows and saves',[('Moment note','announcement')],write=True,timed=True,db='family tables',neigh='parent-workspace.spec.ts',
   edges=[E('Functional','Switch between two children quickly','No data from one child shows under the other','P0'),E('Localization/Time','Add moments on Sunday 23:55 and Monday 00:05 IST','Weekly totals follow the correct week')]),
 F('core-shell-diagnostics','App shell, navigation, workspace switch, diagnostics','Platform','Coach and parent',B,'Open the web app','move between screens, switch workspace, export diagnostics','Navigation works; the app is named Coach Plus; diagnostics carry no personal data',[],neigh='foundation.spec.ts, workspace-entry.spec.ts',
   edges=[E('Functional','Search every coach screen, title and export for "Parent Plus Coach"','Not found; coach app says Coach Plus; parent app stays Parent Plus','P0'),E('Privacy','Export diagnostics after using student, fee and feedback screens','No names, contacts, notes, tokens or keys','P0'),E('Failure/Recovery','Force a screen error','Error screen with recovery; no raw stack or service error')]),
 # contract features
 F('login-signup-password-rules','Sign-up and password rules','Login','New coach',B,'Open the sign-up screen','create an account','A neutral check-your-email message',[('Email','email'),('Password','password')],write=True,db='auth service',neigh='auth.spec.ts and e2e/acceptance/login-*'),
 F('login-signin-verification','Sign-in and email verification','Login','Coach',B,'Open the sign-in screen','sign in','Workspace or academy setup opens',[('Email','email'),('Password','signin_password')],write=True,timed=False,db='auth service',neigh='auth.spec.ts and e2e/acceptance/login-*'),
 F('login-recovery','Password recovery','Login','Coach',B,'Open Forgot password','request a link and set a new password','Neutral message; new password works',[('Email','email'),('New password','password')],write=True,db='auth service',neigh='sign-in, session stability'),
 F('login-session-stability','Session stability','Login','Coach',B,'Sign in','keep using the app across token renewal and session end','No lost input; ended session shows a clear message',[],timed=True,neigh='drafts for attendance and feedback'),
 F('login-signout-change-password','Sign out and change password','Login','Coach',B,'Open Settings','sign out or change password','No private data remains after sign-out',[('New password','password')],write=True,neigh='sign-in, drafts'),
 F('login-academy-isolation','Academy setup and isolation','Login','Coach',B,'Sign in as two different coaches','read and change data','Each coach sees only their own academy',[('Academy name','academy_name')],write=True,db='row-level security',neigh='all coach screens'),
 F('provider-profile-verification','Coach profile and verification','Provider','Coach and admin',B,'Open Profile','save, attach documents and submit','Status moves Not submitted → Pending → Verified or Rejected',[('Phone','provider_phone'),('Bio','bio'),('Years of experience','experience'),('Document','document')],write=True,db='provider verification tables and private documents',neigh='provider-revoke.spec.ts, listing'),
 F('provider-listing-publish','Coach listing (private publish)','Provider','Verified coach',B,'Open Listing','save and publish a listing','Published listing is visible only to owner and admin',[('Title','listing_title'),('Description','listing_description'),('Activity','listing_sport'),('Age group','listing_age'),('Location','listing_location'),('Price note','listing_price')],write=True,db='provider listing functions',neigh='verification status'),
 F('coach-needs-you','Needs you: children needing feedback','Coach Today','Coach',B,'Open Today','read and tap the Needs you card','Counts enrolled, active children with no recorded feedback in 7 days',[],timed=True,db='students, enrolments, observations',neigh='Today cards, feedback'),
 F('needs-you-fees-overdue','Needs you: overdue fees','Coach Today','Coach',B,'Open Today','read and tap the overdue item','Correct count of students and total pending',[],timed=True,db='invoices',neigh='fees screen, coach-needs-you'),
 F('coach-spotlight','Spotlight: who to observe','Coach Today','Coach',B,'Open Today with classes today','tap a suggested child','Up to 3 children, longest without a recorded note first',[],timed=True,db='observations',neigh='feedback screen, Today'),
 F('attendance-patterns','Absence alerts','Coach Today','Coach',B,'Open Today','read an absence alert and message the parent','Alert at 3 or more absences in a row',[],shares=True,timed=True,db='attendance',neigh='attendance save, WhatsApp'),
 F('end-of-day-queue','End-of-day queue','Coach Today','Coach',B,'Open Today after classes','open unfinished items','Unsaved attendance and feedback drafts are listed',[],timed=True,db='sessions, drafts',neigh='attendance, feedback'),
 F('signal-attendance','Apply parent signals to attendance','Classes','Coach',B,'Open attendance for a class with parent signals','apply signals, then save','Marks are suggested; nothing saves until the coach saves',[],write=True,timed=True,db='parent_signals, attendance',neigh='quick signals, smart defaults'),
 F('smart-attendance-defaults','Usual-attendance fill','Classes','Coach',B,'Open an unmarked class','tap Fill usual attendance','Only qualifying children marked present as an unsent draft',[],timed=True,db='attendance history',neigh='attendance save'),
 F('schedule-changes','Cancel, restore and holiday','Classes','Coach',B,'Open the schedule','restore a class or mark a holiday','Right classes change; families are told',[],write=True,shares=True,timed=True,db='class_sessions, announcements',neigh='classes, announcements, push'),
 F('holiday-calendar','National holiday prompt','Classes','Coach',B,'Open a fixed national holiday date','read the prompt','Prompt shows on fixed-date national holidays only',[('Date','date')],timed=True,neigh='schedule-changes'),
 F('class-reminders','Class reminder to families','Classes','Coach',B,'Open an upcoming class','send a reminder','Families of that batch are told',[],write=True,shares=True,timed=True,db='announcements',neigh='announcements, push'),
 F('class-announcements','Batch announcements','Communication','Coach and parent',B,'Open Today announce','post a message to one batch','Only linked families of that batch see it',[('Message','announcement')],write=True,shares=True,timed=True,db='post_batch_announcement',neigh='parent banner, push, schedule changes'),
 F('parent-quick-signals','Parent quick signals','Communication','Parent and coach',B,'Open a child card on a class day','send, change or undo a signal','Coach sees only the latest signal',[],write=True,timed=True,db='parent_signals',neigh='signal-attendance, Today'),
 F('parent-reactions','Parent reactions','Communication','Parent and coach',B,'Open reviewed feedback as the linked parent','tap a reaction','Coach sees counts only',[],write=True,db='feedback_reactions',neigh='parent feedback'),
 F('parent-notification-badge','Parent new-update banner','Communication','Parent',B,'Open the child page','read and mark updates read','Counts updates from the last 7 days not yet read',[],timed=True,neigh='announcements, feedback'),
 F('web-push','Browser notifications','Communication','Parent',B,'Open Parent app in a supported browser','turn on alerts','Linked parent receives batch notices',[],write=True,shares=True,db='push_subscriptions; notify-batch function',neigh='announcements, schedule changes',
   edges=[E('Authorization/Security','Save a subscription whose endpoint is http, an internal address or a non-push host','Refused (server must not be made to call arbitrary addresses)','P0')]),
 F('parent-attendance','Parent attendance view','Parent','Parent',B+' (feature flag, non-production)','Open the child attendance view with the flag on','read attendance','Only the linked child\'s attendance',[],timed=True,db='parent attendance read',neigh='attendance, parent workspace'),
 F('child-progress-timeline','Parent progress timeline','Parent','Parent',B,'Open the child timeline','scroll updates','Reviewed updates grouped by month, newest first',[],timed=True,neigh='parent feedback'),
 F('fee-receipts','Fee receipts','Fees','Coach',B,'Open a recorded payment','view and share a receipt','Receipt matches the payment',[],shares=True,timed=True,db='payments',neigh='fees'),
 F('fee-reminders','Fee reminder ladder','Fees','Coach',B,'Open an overdue invoice','send a WhatsApp reminder','Tone follows days overdue; never threatening',[('Guardian phone','guardian_phone')],shares=True,timed=True,db='invoices',neigh='fees, WhatsApp'),
 F('monthly-progress-report','Monthly progress report','Reports','Coach',B,'Open a student profile','prepare a month and share','Attendance counts and up to 3 individual notes',[('Month','month')],shares=True,timed=True,db='attendance, observations',neigh='profile, WhatsApp'),
 F('safety-notes','Private safety and health note','Safety','Coach',B,'Open a student profile','save or clear the note','Only that coach sees it',[('Safety note','safety_note')],write=True,db='student_safety_notes',neigh='roster, class safety card'),
 F('quick-start-safety-card','Quick start and class safety card','Coach Plus','New coach',B,'Open Today as a new coach with no data','create the first class; open attendance','Class, children and today\'s class created; safety card shown',[('Class name','batch_name'),('Start time','quick_time'),('Children, one per line','quick_children')],write=True,timed=True,db='batches, students, enrolments, class_sessions, student_safety_notes',neigh='roster, classes, safety notes, Today'),
 F('teaching-path','Teaching path (rules built; screen may not be)','Coach Plus','Coach',PL,'Open the teaching path for a class','draft, edit and approve','Draft is private; approved versions are kept',[('Stage line','stage_line')],write=True,shares=True,db='not yet defined',neigh='batches, parent app',
   edges=[E('Privacy','Search drafts for child deadlines, ranks, scores or diagnoses','None are generated or suggested','P0')]),
 F('coach-plus-class-share','One-minute class close and share kit','Coach Plus','Coach',PL,'Finish a class','record quick observations, preview and share a class update','Coach previews; nothing sends by itself',[('Update text','announcement')],write=True,shares=True,timed=True,neigh='Spotlight, attendance, announcements',
   edges=[E('Usability','Time attendance, observation taps and update preview for 10 children','Target about 60 seconds; record the actual time'),E('Privacy','Review the group update text','No individual child detail','P0')]),
 F('child-card','Monthly child card','Coach Plus','Coach',PL,'Open a child','preview and share the card','Attendance, up to 3 dated observations, what the class works on next',[('Month','month')],shares=True,timed=True,neigh='monthly report',
   edges=[E('Functional','Child with no observations','Says there is too little to report; invents nothing','P0'),E('Privacy','Check card for scores, ranks, comparisons or other children','None','P0')]),
 F('coach-plus-coach-page','Parent info sheet and coach-shared page','Coach Plus','Coach, then parent with the link',B,'Listing tab, then Open coach page for parents','save a draft, share by link, preview, stop sharing','Off by default; only a Verified coach can share; link shows only activity, about, age group, area, price note and coach name',[('Activity','listing_sport'),('About your classes','listing_about'),('Age group','listing_age'),('Area or city','listing_location'),('Price note','listing_price')],write=True,shares=True,db='coach_pages',neigh='provider verification, private listing (C1.3), roster names',
   edges=[E('Privacy','Inspect the public page source, network data and the public read response','Only coach name, activity, about, age group, area, price note: no children, parent data, documents, phone, email, user id or exact home address','P0'),
          E('Authorization/Security','Unshare, or revoke verification, then open the old link','Page is no longer shown; the same plain "not available" message as an unknown link','P0'),
          E('Authorization/Security','Coach whose profile is pending, rejected or not submitted taps Share page by link','Refused with "Get verified first" and a link to Profile; nothing public','P0'),
          E('Privacy','Type each roster child first name, full name, a two-letter name and a name in another letter case into every field','Every field refuses it with "Do not name children on this page"; nothing saved','P0'),
          E('Privacy','Add a child to the roster after sharing, using a word already on the page; reopen the screen','A warning says the shared page now names a child; coach can edit or stop sharing','P0'),
          E('Privacy','Type street, flat, house, plot, apartments, society, avenue, villa, tower, pincode and "near my home" into Area','Each is refused: use area or city only','P0'),
          E('Privacy','Put a phone number, an email or a street address into About, Activity and Price note','Each is refused: no address, phone number or email on this page','P0'),
          E('Authorization/Security','Guess or edit a link token (short, long, one character changed, another coach token)','Same plain "not available"; no hint whether a page exists','P0'),
          E('Functional','Share, stop sharing, share again','Old link dead; new link different; saved text kept','P0'),
          E('Functional','Open Preview, then leave without sharing','Nothing public; no publish request made','P0'),
          E('Failure/Recovery','Roster read fails while saving or sharing','Nothing saved or shared; message says names could not be checked (never assumes none)','P0'),
          E('Regression','Open the private C1.3 listing after using the coach page','Listing behaves exactly as before; still private; label still Sport (known, contract change needed)','P1'),
          E('Authorization/Security','Parent-only account opens the Listing and coach page screens','Refused or empty; no coach data','P0'),
          E('Compatibility','Open a shared link on a real phone browser and on desktop','Page reads clearly at 320 to 1440 px; no sign-in asked','P1')]),
 F('coach-plus-trial-waitlist','Trial request and waitlist','Coach Plus','Coach and parent',PL,'Open a request from a shared page','accept, decline or waitlist','Coach decides; the family is told',[('Parent name','person_name'),('Parent phone','guardian_phone')],write=True,shares=True,timed=True,neigh='roster capacity',
   edges=[E('Security','Submit 100 requests quickly','Rate limited or safely handled','P0'),E('Concurrency','Two families take the last seat','No double booking; no automatic seat hold unless specified')]),
 F('trial-requests','Trial requests and waitlist (coach logs; built slice of coach-plus-trial-waitlist)','Coach Plus','Coach',B,'Open a batch','log a trial request, then accept, waitlist or decline','Coach decides; no seat is held and nobody is enrolled automatically',[('Child name','person_name'),('Guardian phone','guardian_phone'),('Note','announcement')],write=True,shares=True,timed=True,neigh='roster, WhatsApp share',
   edges=[E('Security','As a parent or another academy coach, read or decide a request','Refused; nothing visible','P0'),E('Functional','Accept a request','No student or enrolment is created; no seat held','P0'),E('Concurrency','Decide the same request on two devices','Second decision refused as already decided')]),
 F('coach-plus-week-fees-unwell','Flexible fees, coach unwell, My Week','Coach Plus','Coach',B,'Fees tab fee plan helper; Today unwell and My week','propose a fee, send an unwell notice, view the week','Fee helper saves nothing; unwell notice reviewed then sent to affected families with a next step; My Week tagged by academy',[('Plan amount','plan_rupees'),('Classes this month','class_count'),('Months in the term','term_months'),('Sibling discount percent','sibling_percent'),('Unwell note','unwell_note'),('Unwell date','date')],write=True,shares=True,timed=True,db='class_sessions, batches',neigh='classes, announcements, fees, academies',
   edges=[E('Authorization/Security','Coach in two academies opens My Week and each academy','No record from one academy appears inside or is shared with the other','P0'),
          E('Functional','Per class plan with 9 classes of which 2 cancelled; term plan 1000 over 3 months; second child at 10 percent','Amounts follow the contract (cancelled excluded; term parts add up exactly; discount from second child only)','P0'),
          E('Data integrity','Use the fee plan helper, then check invoices and batch fees','Nothing was created or changed','P0'),
          E('Functional','Unwell: review, then cancel','Review sends nothing; confirm cancels each listed class and sends one notice per batch','P0'),
          E('Functional','Unwell on a day with a class that already has saved attendance and a class that already started','Those classes are not offered or cancelled','P0'),
          E('Failure/Recovery','Unwell: make one family notice fail, then Review again, then retry','Failure listed, the retry list survives, Retry sends it; success never claimed for the failed one','P0'),
          E('Failure/Recovery','Unwell: make a class cancel fail halfway','Families of already-cancelled classes are told; the rest are not cancelled; message says exactly that','P0'),
          E('Data integrity','Unwell: review, then edit the date or note','The preview clears; Confirm cannot act on a stale plan','P0'),
          E('Privacy','Read every unwell notice for a child with safety notes and private observations','Only batch name, date, time and the coach short note; nothing about any child','P0'),
          E('Functional','Unwell notice reaches parents (app notice and push)','Parent sees the notice with a next step: make-up date promised and a reply route','P0'),
          E('Functional','My Week with two classes at overlapping times in two academies; back-to-back; one cancelled','Overlap flagged, back-to-back not, cancelled shown as cancelled','P0'),
          E('Functional','Cancel classes with Unwell, then look at My week without reloading','The cancelled classes show as cancelled','P1'),
          E('Failure/Recovery','My Week: make one academy fail to load, or return more than 500 classes','That academy is named with Retry; the rest still show; never an empty or silently cut week','P0'),
          E('Localization/Time','My Week and unwell for a class at 23:30 and 00:30 academy time, device in another time zone','Class falls on the academy date, not the device date','P0'),
          E('Authorization/Security','Parent-only account and a coach of another academy open My Week, unwell and the fee helper','No data from this academy','P0')]),
 F('excused-attendance','Excused attendance status','Coach Plus','Coach',B,'Open a class roster','mark a child excused and save','Excused is saved, shown to the parent as excused, and not counted as absent',[],write=True,shares=True,db='attendance.status',neigh='parent attendance, monthly report, absence alerts, smart defaults'),
 F('attendance-correction','Attendance correction with reason and history','Coach Plus','Coach',B,'Open a saved class','change a saved mark with a reason, then view history','Change is saved as a new version with the reason; history lists every version',[('Reason','reason')],write=True,db='attendance_history, class_sessions.attendance_revision',neigh='attendance save, reports, parent attendance',
   edges=[E('Concurrency','Two devices correct the same class at the same moment','One succeeds; the other is told the class changed; no mark is lost','P0'),E('Authorization/Security','As another academy owner, read or write this class history','Refused; nothing visible','P0')]),
 F('restore-archived','Restore archived batch and student','Coach Plus','Coach',B,'Open archived students or all saved batches','restore an archived student or batch','Back in the active list with history kept; parent connection count stated',[],write=True,db='students.archived_at, batches.archived_at',neigh='parent links, fees, classes',
   edges=[E('Validation','Restore a batch whose name is now used by an active batch','Refused with the same-name message','P0'),E('Validation','Archive a batch that has an upcoming scheduled class','Refused with the upcoming-classes message','P0')]),
 F('leave-one-batch','Leave one batch with an end date','Coach Plus','Coach',B,'Open a student profile in two batches','end one batch with a last class date','Only that batch ends; earlier attendance is kept',[('Last class date','date')],write=True,db='enrolments.ends_on',neigh='fees, attendance, classes',
   edges=[E('Validation','Choose an end date before a class the child already has a mark for','Refused with a plain reason; nothing changes','P0'),E('Functional','Undo a future end date, then try to undo a past one','Future undo works; past undo refused','P1')]),
 F('class-instructor','Instructor on batch and class','Coach Plus','Coach',B,'Open the batch form and the class form','set a batch instructor and a class override','Class shows its own instructor, else the batch instructor',[('Instructor','instructor')],write=True,db='batches.instructor, class_sessions.instructor',neigh='Today, classes, batches'),
 F('cancel-reason','Cancel class with reason and affected families','Coach Plus','Coach',B,'Open the class list for a future date','cancel a class with a reason','Class cancelled with the reason; families told; restore clears the reason',[('Reason','reason')],write=True,shares=True,db='class_sessions.cancel_reason',neigh='schedule notices, announcements, attendance',
   edges=[E('Functional','Cancel through Edit class status or the holiday button','KNOWN GAP: no reason is asked; record as a defect-in-waiting, not a pass','P1'),E('Privacy','Read the family notice','Only the batch, date and the reason; no child names','P0')]),
]

# ---------------------------------------------------------------- scenario generation
def contract_rows(slug):
    p=f'docs/product/{slug}/ACCEPTANCE.md'
    if not os.path.exists(p): return []
    out=[]
    for line in open(p,encoding='utf-8'):
        cells=[c.strip() for c in line.strip().strip('|').split('|')]
        if line.startswith('|') and len(cells)>=4 and re.fullmatch(r'[A-Z]{1,4}-?\d+[a-z]?',cells[0]): out.append(cells[:4])
    return out

def scenarios(f):
    out=[]; who=f['actor']; base=f"Test environment only; fictional data from TEST_DATA. Signed in as {who}. Start: {f['entry']}."
    def add(t,steps,exp,pr='P1',basis='General quality bar',inp='—',pre=base):
        out.append(dict(type=t,pre=f'[{pr}] [Basis: {basis}] '+(f"[{f['status']}] " if f['status']!=B else '')+pre,steps=steps,input=inp,exp=exp,pr=pr,basis=basis))
    n=f['name']; a=f['action']
    add('Smoke',f"{f['entry']}; confirm the screen opens",'Screen loads with no error, blank page or console error','P0')
    add('Functional',f"{f['entry']}; {a}",f['outcome'],'P0','Spec or code rule')
    for label,kind in f['fields']:
        cases=FIELDS[kind]; good=[c for c in cases if c[3].startswith('ACCEPT')]; bad=[c for c in cases if c[3].startswith('REJECT')]
        edge=[c for c in cases if c[0]=='Boundary']
        add('Validation',f'{n}: enter each invalid "{label}" value from TEST_DATA, then try to {a}','Each is handled exactly as its TEST_DATA expected_handling says. A rejection shows a plain message, keeps typed values, and saves or sends nothing','P0','Code rule',f'{len(bad)} invalid values (kind {kind})')
        if edge: add('Boundary',f'{n}: test every boundary value for "{label}"','Each value is accepted or rejected exactly as its TEST_DATA expected_handling says','P1','Code rule',f'{len(edge)} boundary values')
        if good: add('Functional',f'{n}: use each valid "{label}" value, including surrounding spaces and non-English text where listed','Accepted; reload shows the same value (only surrounding spaces may be trimmed)','P1','Code rule',f'{len(good)} valid values')
        if kind not in ('photo','video','document','date','time','month','quick_time'):
            add('Security',f'{n}: put the security probe strings in "{label}" and view the result on every screen and share that shows it','No script runs, no layout break, no query error, no extra data; text is inert or rejected','P0','General quality bar','Security probe rows')
    # authorization
    if f['area']=='Login':
        add('Authorization/Security',f'Compare {n} responses, messages and timing for a known and an unknown email','No screen or response reveals whether an account exists','P0')
        add('Authorization/Security',f'On a local or disposable backend only, repeat {n} requests rapidly','Rate limited with a plain retry message; no lockout of other users','P0')
        add('Authorization/Security',f'Inspect URL, browser storage, console and network logs during {n}; reuse an old, used or altered link or token where one exists','No password in URLs or logs; old or altered tokens are refused; redirects stay inside the app','P0')
    elif f['slug']!='core-shell-diagnostics':
        add('Authorization/Security',f'Sign out, then open the {n} address directly, use Back, and repeat its requests with only the public key','Sign-in is required; no private data returned or changed','P0')
        add('Authorization/Security',f'Sign in as a coach of a second academy and try to read and change the first academy\'s {n} records by screen and direct API (swap record IDs)','Refused; nothing revealed or changed','P0')
        add('Authorization/Security',f'Sign in as a parent not linked to the child (and a parent-only account on coach addresses) and try {n}','Refused; nothing revealed or changed','P0')
    if f['db']:
        add('Database/Integration',f'{a}; reload, sign out and in, and open on a second device','Saved state is identical everywhere' if f['write'] else 'Values shown match the stored source records everywhere','P0','General quality bar')
        add('Database/Integration',f"With a test database, inspect rows behind {n} ({f['db']}) after create, edit and remove",'Rows belong to the right academy or family; no orphan or duplicate rows; history that must be kept is kept','P1')
    if f['write']:
        add('Concurrency',f'Double tap or press Enter repeatedly while trying to {a}','Exactly one result; the button shows progress','P0')
        add('Concurrency',f'Do conflicting changes from two tabs or devices in {n}','No silent loss or duplicate; the user is told what happened','P1')
        add('Failure/Recovery',f'Go offline or force a server error while trying to {a}; then reconnect and retry','Plain retry message, input kept, success never claimed early, retry creates no duplicate','P0')
        add('Failure/Recovery',f'Lose the response after the server saved, then retry {n}','One record only; screen shows the stored truth','P1')
        add('Database/Integration',f'End the session while {n} is open, then try to {a}','Refused safely with a sign-in message; no partial record','P1')
    add('Failure/Recovery',f'Make the data load for {n} fail or time out','A clear error or retry; never an empty or "all done" state that looks like real data','P0')
    add('UI state',f'Check {n} while loading, with no data, with one item and with many items','Each state is clear, with correct singular and plural wording and a next step','P1')
    if f['shares']:
        add('Privacy',f'Inspect every message, notice, link and export produced by {n}','Only the intended family receives it; no other child\'s details, private notes, safety notes, internal IDs or tokens','P0')
        add('Functional',f'Preview, cancel, then repeat and confirm sharing in {n}','Nothing is sent on cancel; the app never claims delivery it cannot know','P0')
    if f['timed']:
        add('Localization/Time',f'Test {n} at 23:59 and 00:01 Asia/Kolkata, across month end and year end, with the device set to another time zone','Dates and "today" follow the academy time zone','P0','Code rule')
        add('Localization/Time',f'Open {n} before midnight and leave it open past midnight','No stale "today" action is applied to the wrong date','P2')
    add('Performance',f'Use {n} with 500 students, 20 batches and 12 months of fictional history on a throttled connection','Counts stay correct (nothing silently cut at 500 or 1000 rows); screen stays usable; record load time','P2')
    add('Accessibility',f'Complete "{a}" with keyboard only','Logical focus order, visible focus, dialogs trap and return focus','P1')
    add('Accessibility',f'Use {n} with a screen reader and an automated axe scan','Controls and errors have names and are announced; no serious or critical violation','P1')
    add('Accessibility',f'Check {n} at 200% text size and in contrast checks','No clipped or overlapping content; text meets 4.5:1','P2')
    add('Compatibility',f'Use {n} at 320, 390, 768 and 1440 px wide, portrait and landscape','No horizontal scroll or hidden action','P1')
    add('Compatibility',f'Run "{a}" in Chrome, Safari/WebKit, Firefox, and on a real Android and iPhone browser','Same behaviour; if a browser or device is unavailable mark BLOCKED','P2')
    add('Usability',f'A first-time user tries to {a} without help','Can finish; record hesitations, taps and time','P2')
    add('Observability',f'Trigger a failure in {n} and inspect logs, console and diagnostics','A reference helps trace it; no passwords, tokens, names, notes or contacts are logged','P1')
    add('Regression',f"After changes to {n}, rerun neighbours: {f['neigh'] or 'Today, navigation, sign-in'}",'No previously passing behaviour breaks; run the matching automated specs and record results','P0','General quality bar')
    add('Regression',f'Repeat the main flow with data created before the latest release or migration','Old records still load and behave correctly','P1')
    for t,steps,exp,pr in f['edges']: add(t,steps,exp,pr,'Spec or code rule' if f['status']==B else 'Planned spec')
    return out

# ---------------------------------------------------------------- test data
NAMES='Aarav Anaya Vivaan Diya Ishaan Myra Kabir Sara Reyansh Anika Advik Kiara Arjun Navya Vihaan Tara Aadhya Rudra Meher Zoya Ria Neil Ayaan Inaya Dev'.split()
def D(y,m,d): import datetime; return datetime.date(y,m,d)
def rule_rows(slug):
    import datetime as dt
    T=D(2026,11,29); out=[]
    def r(field,val,exp,cat='Rule scenario'): out.append((cat,field,val,'',exp))
    if slug=='fee-reminders' or slug=='needs-you-fees-overdue':
        for days in [-5,-1,0,1,2,6,7,8,9,14,20,21,22,23,30,45,60,90,180,365]:
            due=T-dt.timedelta(days=days)
            if slug=='fee-reminders': exp='No reminder button' if days<=0 else f'Reminder level {1 if days<=7 else 2 if days<=21 else 3}'
            else: exp='Not counted as overdue' if days<=0 else 'Counted as overdue'
            r('invoice due date (balance 1500, today 2026-11-29)',str(due),exp)
        for v in ['voided, 10 days past due, balance 500','paid, 10 days past due, balance 0']: r('invoice state',v,'No reminder / not counted')
    if slug=='attendance-patterns':
        for h in ['AAA','AAAA','AAAAAAA','AAP','APA','PAAA','LAAA','AALA','AA-A','-AAA','AA','A','PPPPP','LLL','AAAP','AACAA','','P','AAL','ALAA']:
            marked=h.replace('C',''); s=len(marked)-len(marked.lstrip('A'))
            r('marks newest first (A absent, P present, L late, - unmarked, C cancelled)',h or '(no classes)',f'Alert, streak {s}' if s>=3 else 'No alert')
    if slug=='smart-attendance-defaults':
        for h in ['PPPPP','PPPAA','PPAAA','LLLAA','APPPP','PAPAP','PPP','PP','LPL','-PPPP','PAAPP','AAAAA','','PPAPAPPP','AAPPPPPP','P','LAPLL','PPLAA','PAPPA','AAPPP']:
            rec=h[:5]; q=bool(rec) and rec[0] in 'PL' and sum(c in 'PL' for c in rec)>=3
            r('last classes newest first (P, A, L, - no mark)',h or '(no history)','Suggested present (coach must still save)' if q else 'Not suggested')
    if slug=='coach-needs-you':
        for hrs in [0,1,24,72,120,144,160,167,169,170,192,240,720]: r('latest recorded feedback age',f'{hrs} hours','Child NOT listed' if hrs<168 else 'Child listed as needing feedback')
        for v in ['only a draft from today','no feedback ever']: r('feedback state',v,'Child listed')
        for v in ['archived child','enrolment ended yesterday','enrolment starts tomorrow']: r('enrolment state',v,'Child not counted')
    if slug=='coach-spotlight':
        for d in [None,0,1,2,3,5,7,10,14,30,60,90,365]: r('days since last recorded note (rank against others in today\'s classes)','never' if d is None else str(d),'Never-noted first, then oldest note; ties by name; at most 3 shown')
        for v in ['class cancelled today','archived child','child in two of today\'s classes','only a draft note','all children noted today']: r('candidate state',v,{'class cancelled today':'Child not a candidate','archived child':'Not a candidate','child in two of today\'s classes':'Listed once','only a draft note':'Counts as no note','all children noted today':'No rows; all-noted state'}[v])
    if slug=='parent-notification-badge':
        for d in [0,1,2,3,4,5,6,8,9,30]: r('update age in days (never marked read)',str(d),'Counted' if d<7 else 'Not counted')
        for v in ['update older than last Mark as read','update newer than last Mark as read','same instant written with Z and +00:00']: r('read state',v,'Counted only if strictly newer by actual instant')
    if slug=='parent-reactions':
        for v in ['thanks','helpful','will_try']: r('reaction kind',v,'Accepted; coach count increases')
        for v in ['love','','<script>','THANKS']: r('reaction kind (direct API)',v,'Refused; counts unchanged','Invalid')
    if slug=='parent-quick-signals':
        for v in ['running_late','missing_today','dropped_off']: r('signal kind',v,'Saved; coach sees it')
        for v in ['arrived','','DROP']: r('signal kind (direct API)',v,'Refused','Invalid')
    return out
def test_data(f):
    rows=[]
    pools=[[(c[0],label,c[1],c[2],c[3]) for c in FIELDS[k]] for label,k in f['fields']]
    # take one case per field in turn so every field is covered before the cap
    i=0
    while any(i<len(p) for p in pools):
        rows += [p[i] for p in pools if i<len(p)]; i+=1
    rows = rule_rows(f['slug']) + rows
    ctx=['child in one active batch','child in two batches','child enrolled today','enrolment ends today','archived child','child with no history','two children with the same first name','child with a very long full name','child whose parent is not linked','child with a linked, approved parent']
    k=0
    while len(rows)<50:
        nm=NAMES[k%len(NAMES)]; c=ctx[(k+k//10)%len(ctx)]
        extra=[f'Test {nm} {k+1:02d}',f'{UNI[k%4]} {k+1}'][1 if k%9==8 else 0]
        rows.append(('Record variant','seed record',f'{extra}; age {3+k%5}; {c}','',f'Set up as described; {f["name"]} shows or excludes it according to its rules, never under another child, family or academy')); k+=1
    out=[]
    for n,(cat,field,val,how,exp) in enumerate(rows,1):
        out.append(dict(data_id=f"{f['slug']}-D-{n:02d}",feature=f['slug'],category=cat,field=field,input_value=val,how_to_build_value=how,expected_handling=exp,
            persona=f['actor'],setup=f"Academy 'TEST Studio {1+n%2}'; coach coach{1+n%2:02d}@example.test; parent parent{1+n%10:02d}@example.test; child 'Test {NAMES[n%len(NAMES)]}'"))
    return out

# ---------------------------------------------------------------- write per-feature files
# Existing rows are authoritative, even if NOT RUN. Never infer ownership from an ID.
# Reconciled feature folders are included without inventing new product requirements.
EXISTING_FEATURES = {
    'trial-enrolment': 'Trial enrolment',
    'venue-reschedule-history': 'Venue and reschedule history',
    'repeating-classes': 'Repeating classes',
    'makeup-classes': 'Make-up classes',
    'kind-checkins': 'Kind check-ins',
    'parent-messages': 'Parent messages',
    'followups': 'Follow-ups',
    'academy-reports': 'Academy reports',
    'support-cases': 'Support cases',
    'account-export-closure': 'Account export and closure',
    'staff-roles': 'Staff and roles',
}
for slug, name in EXISTING_FEATURES.items():
    FEATURES.append(F(slug,name,'Coach Plus','Coach',PL,'Open the feature','complete the documented flow',
                      'Matches the current prototype and feature contract'))

def readcsv(p, cols, id_key):
    if not os.path.exists(p):
        return []
    with open(p, encoding='utf-8', newline='') as fh:
        reader = csv.DictReader(fh)
        if set(reader.fieldnames or []) != set(cols):
            raise ValueError(f'{p}: unexpected CSV schema')
        rows = list(reader)
    ids = set()
    for row in rows:
        if None in row or any(v is None for v in row.values()) or not row[id_key] or row[id_key] in ids:
            raise ValueError(f'{p}: malformed row or duplicate/empty {id_key}')
        ids.add(row[id_key])
    return rows

def merge_rows(existing, candidates, id_key, prefix, width, identity):
    # Stable identity excludes execution evidence and IDs. Existing payloads always win.
    # If a generated ID collides with an edited row, allocate a new ID rather than replace it.
    result = list(existing)
    ids = {r[id_key] for r in result}
    seen = {tuple(r[k] for k in identity) for r in result}
    n = max((int(i[len(prefix):]) for i in ids
             if i.startswith(prefix) and i[len(prefix):].isdigit()), default=0)
    for candidate in candidates:
        key = tuple(candidate[k] for k in identity)
        if key in seen:
            continue
        n += 1
        row = dict(candidate, **{id_key: f'{prefix}{n:0{width}d}'})
        ids.add(row[id_key])
        seen.add(key)
        result.append(row)
    return result

def writecsv(p,cols,rows):
    with open(p,'w',newline='',encoding='utf-8') as fh:
        w=csv.DictWriter(fh,fieldnames=cols,lineterminator='\n'); w.writeheader(); w.writerows(rows)

def plan_features():
    slugs = {f['slug'] for f in FEATURES}
    missing = sorted(os.path.basename(os.path.dirname(p)) for p in glob.glob('docs/product/*/SCENARIOS.csv')
                     if os.path.basename(os.path.dirname(p)) not in slugs)
    if missing:
        raise ValueError(f'Features with scenarios but not in catalogue: {missing}')
    if len(slugs) != len(FEATURES):
        raise ValueError('Duplicate feature slug')
    plans = []
    all_ids, all_data_ids = set(), set()
    for f in FEATURES:
        slug = f['slug']
        d = f'docs/product/{slug}'
        p = f'{d}/SCENARIOS.csv'
        existing = readcsv(p,COLS,'test_id')
        old_data = readcsv(f'{d}/TEST_DATA.csv',DCOLS,'data_id')
        new = []
        for cid,g,w,t in contract_rows(slug):
            # A documented criterion already represented in a scenario need not be duplicated.
            if not any(re.search(r'(?<![\w-])'+re.escape(cid)+r'(?![\w-])',
                                 ' '.join(r[k] for k in ('steps','expected_result','preconditions'))) for r in existing):
                new.append(dict(type='Acceptance',pre=f'[P0] [Basis: Spec {cid}] Given {g}',steps=f'{cid}: {w}',input='—',exp=t))
        if slug not in EXISTING_FEATURES:
            new += scenarios(f)
        elif not existing and not new:
            raise ValueError(f'{slug}: no existing scenarios or parseable acceptance criteria')
        hier=f"Master QA>{f['area']}>{f['name']}"
        added=[dict(test_id='',feature_hierarchy=hier,test_type=s['type'],preconditions=s['pre'],
                    steps=s['steps'],input=s['input'],expected_result=s['exp'],actual_result='',evidence='',
                    status='NOT RUN',issue_id='',environment='',commit_sha='',date='') for s in new]
        rows = merge_rows(existing,added,'test_id',f'{slug}-X-',3,('test_type','preconditions','steps','input','expected_result'))
        td = merge_rows(old_data,test_data(f),'data_id',f'{slug}-D-',2,
                        ('category','field','input_value','how_to_build_value','expected_handling','persona','setup'))
        for group, key, seen in ((rows,'test_id',all_ids),(td,'data_id',all_data_ids)):
            for row in group:
                if row[key] in seen:
                    raise ValueError(f'Duplicate cross-feature {key}: {row[key]}')
                seen.add(row[key])
        plans.append((f,d,existing,rows,td))
    return plans

MC=['test_id','area','feature','test_type','priority','source','expected_basis','preconditions','steps','input','expected_result','prior_recorded_status','prior_evidence','tester_status','actual_result','tester_evidence','issue_id','environment','commit_sha','date']

def build():
    # Validate every input before any feature or master file is written.
    plans = plan_features()
    with open('testing/test-pack/README.md',encoding='utf-8') as fh:
        readme = fh.read()
    with open('testing/qa-scenarios.csv',encoding='utf-8') as fh:
        leg = list(csv.DictReader(fh))
    if not leg:
        raise ValueError('Missing earlier QA audit rows')
    previous = readcsv('testing/test-pack/scenarios.csv',MC,'test_id')
    planned_ids = {r['test_id'] for _,_,_,rows,_ in plans for r in rows}
    execution_cols = ('tester_status','actual_result','tester_evidence','issue_id','environment','commit_sha','date')
    previous = {r['test_id']:r for r in previous}
    orphaned = set(previous)-planned_ids
    if orphaned:
        raise ValueError(f'Master contains IDs missing from feature sources: {sorted(orphaned)}')
    master=[]; alld=[]
    for f,d,existing,rows,td in plans:
        os.makedirs(d,exist_ok=True)
        writecsv(f'{d}/SCENARIOS.csv',COLS,rows)
        writecsv(f'{d}/TEST_DATA.csv',DCOLS,td)
        alld += td
        for index,r in enumerate(rows):
            pr = re.search(r'\[(P[0-3])\]',r['preconditions'])
            basis = re.search(r'\[Basis: ([^\]]+)\]',r['preconditions'])
            master.append(dict(r,feature=f['slug'],area=f['area'],
                               source='Existing scenario' if index<len(existing) else 'Added by generator',
                               pr=pr[1] if pr else '',basis=basis[1] if basis else 'Existing'))
        f['_n']=(len(existing),len(rows)-len(existing))
        f['_data_n']=len(td)
    # ---------------------------------------------------------------- master workbook
    os.makedirs('testing/test-pack',exist_ok=True)
    mrows=[dict(test_id=r['test_id'],area=r['area'],feature=r['feature'],test_type=r['test_type'],priority=r['pr'],source=r['source'],expected_basis=r['basis'],preconditions=r['preconditions'],steps=r['steps'],input=r['input'],expected_result=r['expected_result'],
       prior_recorded_status=r['status'],prior_evidence=r['evidence'],tester_status='NOT RUN',actual_result='',tester_evidence='',issue_id='',environment='',commit_sha='',date='') for r in master]
    for row in mrows:
        prior = previous.get(row['test_id'])
        if prior:
            for key in execution_cols:
                row[key] = prior[key]
    writecsv('testing/test-pack/scenarios.csv',MC,mrows); writecsv('testing/test-pack/test_data.csv',DCOLS,alld)
    FONT='Arial'
    def sheet(ws,cols,rows,widths):
        ws.append(cols)
        for r in rows:
            ws.append([r[c] for c in cols])
            for c in ws[ws.max_row]:
                if isinstance(c.value,str): c.data_type='s'   # never let test strings become formulas
                c.font=Font(name=FONT,size=10); c.alignment=Alignment(wrap_text=True,vertical='top')
        for c in ws[1]: c.font=Font(name=FONT,bold=True,color='FFFFFF'); c.fill=PatternFill('solid',fgColor='1F3864'); c.alignment=Alignment(wrap_text=True)
        for i,cname in enumerate(cols,1): ws.column_dimensions[openpyxl.utils.get_column_letter(i)].width=widths.get(cname,14)
        ws.freeze_panes='B2'; ws.auto_filter.ref=ws.dimensions
    wb=openpyxl.Workbook(); rd=wb.active; rd.title='Read_Me'
    for line in readme.splitlines():
        rd.append([line]); c=rd.cell(rd.max_row,1); c.data_type='s'; c.font=Font(name=FONT,bold=line.startswith('#')); c.alignment=Alignment(wrap_text=True,vertical='top')
    rd.column_dimensions['A'].width=120
    sm=wb.create_sheet('Summary'); sc=wb.create_sheet('Scenarios')
    sheet(sc,MC,mrows,{'test_id':30,'feature':26,'test_type':20,'preconditions':44,'steps':56,'expected_result':52,'prior_evidence':24,'actual_result':30,'tester_evidence':24})
    N=len(mrows)+1; col={c:openpyxl.utils.get_column_letter(i) for i,c in enumerate(MC,1)}
    dv=DataValidation(type='list',formula1='"PASS,FAIL,BLOCKED,NOT RUN,NOT APPLICABLE"'); sc.add_data_validation(dv); dv.add(f"{col['tester_status']}2:{col['tester_status']}{N}")
    rng=lambda c:f"Scenarios!${col[c]}$2:${col[c]}${N}"
    ST=['PASS','FAIL','BLOCKED','NOT RUN','NOT APPLICABLE']
    def table(title,key,keys):
        sm.append([title,'Total']+ST)
        for c in sm[sm.max_row]: c.font=Font(name=FONT,bold=True)
        for k in keys:
            n=sm.max_row+1
            sm.append([k,f'=COUNTIF({rng(key)},$A{n})']+[f'=COUNTIFS({rng(key)},$A{n},{rng("tester_status")},"{s}")' for s in ST])
        sm.append([])
    sm.append(['Live results from the Scenarios sheet (tester_status column)']); sm.append(['All scenarios',f'=COUNTA({rng("test_id")})']); sm.append([])
    types=sorted({r['test_type'] for r in mrows}); feats=[f['slug'] for f in FEATURES]
    table('By feature','feature',feats); table('By test type','test_type',types)
    sm.column_dimensions['A'].width=36
    for L in 'BCDEFG': sm.column_dimensions[L].width=15
    sheet(wb.create_sheet('Test_Data'),DCOLS,alld,{'data_id':32,'feature':28,'field':30,'input_value':50,'how_to_build_value':28,'expected_handling':60,'setup':60})
    cat=[dict(feature=f['slug'],name=f['name'],area=f['area'],build_status=f['status'],existing=f['_n'][0],added=f['_n'][1],total=sum(f['_n']),test_data_records=f['_data_n']) for f in FEATURES]
    sheet(wb.create_sheet('Features'),list(cat[0]),cat,{'feature':32,'name':46,'build_status':50})
    GUIDE={'Smoke':'Does it open at all','Acceptance':'Spec criteria','Functional':'Intended behaviour','Validation':'Bad input refused','Boundary':'Edges of limits','Regression':'Old behaviour still works','Database/Integration':'Stored data and parts working together','Authorization/Security':'Who may see or change what','Security':'Hostile input and abuse','Privacy':'Data goes only where intended','Failure/Recovery':'Errors, offline, retry','Concurrency':'Repeated or simultaneous actions','UI state':'Loading, empty, many','Localization/Time':'Time zone and date edges','Performance':'Scale and speed','Accessibility':'Keyboard, screen reader, contrast, text size','Compatibility':'Browsers, devices, widths','Usability':'Human or exploratory judgement','Observability':'Useful, safe logs'}
    sheet(wb.create_sheet('Test_Type_Guide'),['test_type','meaning','scenarios'],[dict(test_type=t,meaning=GUIDE.get(t,'Label used by existing scenarios'),scenarios=sum(r['test_type']==t for r in mrows)) for t in types],{'test_type':34,'meaning':60})
    sheet(wb.create_sheet('Earlier_QA_Audit'),list(leg[0]),leg,{'scenario':60,'expected':50,'evidence':36,'product_area':30,'discipline_type':30,'notes':30})
    wb.save('testing/test-pack/Coach_Plus_Test_Pack.xlsx')
    print('features',len(FEATURES),'scenarios',len(mrows),'existing',sum(f['_n'][0] for f in FEATURES),'added',sum(f['_n'][1] for f in FEATURES),'data',len(alld),'legacy',len(leg))


if __name__ == '__main__':
    build()
