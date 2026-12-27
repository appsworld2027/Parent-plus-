"""P326: RESULTS.csv of task 1 (Q326a), the results in the defects' rows and the new defects. Safe to run again. From the repository root: python3 testing/v6/p326/rows_a.py"""
import csv, os, re, sys
L = 'testing/results/2026-12-26/Q326a-v65-rest'; E = L + '/evidence/'; A, B = 'd8f24018', 'fb7a118a'
exp = {m[0]: m[1] for m in re.findall(r'^\| ((?:L|F|C-)[\d-]+) \| (.*) \| (?:Machine|Person with a phone) \|$', open('testing/results/2026-12-26/Q321b-v65-section10/EXPECTED.md').read(), re.M)}
FIX, REAL = 'Built app, answers from fixtures', 'Built app on real local services'; OLD = "The register's expected result: the fault does not happen"
P, F, N = 'PASS', 'FAIL', 'NOT RUN'
R = [
('L6-01', REAL + ', api/coach-head itself', '20 of 20: ten subjects, woman and man, each its own picture, 1200 x 630, 73 to 95 KB, one og:image, the coach\'s first name in the title', P, '', ['said-head.txt'], '', A),
('L6-02', REAL + ', api/coach-head itself', 'Unknown subject, closed page by both links, unknown and bad address, database slow (2.5 s), refused, nonsense, down: the present picture, no name of a closed page', P, '', ['said-head.txt'], '', A),
('L6-03', REAL + ', api/coach-head itself', '"Classes in Mylapore.", "Classes for ages 5 – 12 years.", "Classes."', P, '', ['said-head.txt'], '', A),
('L6-04', REAL + ', api/coach-head itself', 'With a page 30 seconds, without one no-store', P, '', ['said-head.txt'], '', A),
('C-23', REAL, 'Title, Back, Help, Skip, inner scrolling and both buttons right at all sizes. At 320 and 360 the words "Scan QR code" are gone from the card. Football and gymnastics: both cards under the button bar on phones 640 high', F, 'QA-DEF-15009, QA-DEF-15010', ['said-ready-fb7a118a.txt', 'said-setup.txt', 'ready-320.png', 'ready-football-360x640.png', 'v65-ready-320.png'], 'S4', B),
('C-24', REAL, 'About, Programme, Batches, FAQ, About in 13 s; after a touch it stays. Back leaves Building out; as the classes are saved by then it leads to Classes', P, '', ['said-ready-fb7a118a.txt'], '', B),
('C-26', FIX, 'No Text size; S, M and L saved give the same sizes; size_id in no request', P, '', ['said-look.txt'], '', A),
('C-29', REAL, '1, 3, 8 and 15 classes at 390 x 812, 390 x 640, 360 x 640: as expected. At 320 x 640 the class just added stands half under the button bar and its Remove is not in sight, from the second class on', F, 'QA-DEF-15011', ['said-weeks.txt', 'said-setup.txt', 'added-320x640.png', 'classes-15.png'], 'S4', A),
('C-30', REAL, '"1 class and 1 weekly session", "3 classes and 9 weekly sessions"; one name at two times is 2 classes and 4 sessions; the database has the same', P, '', ['said-weeks.txt'], '', A),
('L5-04', REAL, 'Four subjects, four tabs: the same words, facts and classes on Your page is ready, Your page and the public page', P, '', ['said-same-words.txt'], '', A),
('L8-01', 'Development build on fixtures', 'Verify, the 56th screen: button in sight at all sizes, four subjects. The delivered app cannot open it (made for development only)', P, '', ['said-bars.txt'], '', A),
('L8-04', FIX, '55 screens, two subjects, 360 x 640, by the Tab key: every control has a name and a ring; title, screen, button bar, menu in this order; nothing under the bar. Remark: on Today the tile Business growth simulator gets the focus while most of it is beyond the right edge', P, '', ['said-keys.txt'], '', A),
('L8-05', FIX, 'At 320 x 568 Welcome and the buttons in cards stay in their place', P, '', ['said-keys.txt'], '', A),
('L10-03', REAL + '; fixtures, four subjects', 'Course picked in the app: "1 student · course confirmed". Control without a course: "choose a course"', P, '', ['said-rest.txt'], '', A),
('L10-08', FIX, 'The words of the help card stand 16 from its edge at 320 and 390, four subjects', P, '', ['said-rest.txt'], '', A),
('L10-12', REAL, 'Feedback, broadcast, cancel and reschedule: each reaches the database and the parents once, in the shown words, also with a lost answer and a double tap', P, '', ['said-acts.txt'], '', A),
]
exp['LOOK'] = 'Share your page looks as the locked V6.5 draws it, four subjects'
R += [('LOOK', FIX, 'No difference measured, four subjects; looked at beside V6.5', P, '', ['said-look.txt', 'share-beside-v65.png'], '', A)]
D = [ # number, who, what, status, why, evidence, severity
('15001', 'Coach', '"Let’s set up your week" and the question for the week', P, '', ['said-retests.txt'], 'S3'),
('15005', 'Coach', 'Library tabs, avatars, Your role, simulator and Your page is ready are right. Share your page: "Scan to open" one letter under the other, WhatsApp, Instagram, Facebook cut; Library at 320 still "Libr…"', F, 'partly: Share your page and the title of Library at 320 are left', ['200-pubshare-390.png', '200-library-320.png', 'said-bars.txt', 'said-bars-ready-fb7a118a.txt'], 'S4'),
('15006', 'Coach', 'At 320 allowed by ruling. At 360 the line under Library is still cut, four subjects', F, 'partly: Library at 360 is left', ['said-bars.txt'], 'S4'),
('15008', 'Coach + Parent', '14 sentences of my own are stopped, 12 harmless ones are not; a course changed in the database is refused with the sentence named', P, '', ['said-danger.txt'], 'S3'),
('15000', 'Coach', 'All three names; with lines that are no names: "2 lines of the photo were left out"', P, '', ['said-rest.txt'], 'S3'),
('3503', 'Owner', '"There is no such date.", "That date is too far ahead."; nothing sent', P, '', ['said-retests.txt'], 'S3'),
('3504', 'Owner', 'Each date gets its own message', P, '', ['said-retests.txt'], 'S4'),
('3701', 'Parent', '"Updates could not be loaded just now. Try again in a moment."', P, '', ['said-retests.txt'], 'S3'),
('3710', 'Parent', '"Alerts could not be turned on on this phone or browser. Updates still appear here"', P, '', ['said-retests.txt'], 'S3'),
('504', 'Coach and parent', 'Parent app right but for the picture letter before "Parent Plus". Today\'s next-class band is read as "Next class, open plan": day and time are not said', F, 'the next-class band on Today is left', ['said-retests.txt'], 'S3'),
('3305', 'Coach', 'Three kinds of bad link: "This link could not be used. Request a new one ...", the coach stays signed in. The retest on a0fb0e28 used the address /callback, the app\'s is /auth/callback', P, '', ['said-rest.txt'], 'S3'),
('13509', 'Parent', 'A parent sees no coach opening; the coach still does (control)', P, '', ['said-retests.txt'], 'S4'),
]
exec(open('testing/v6/p326/suites_a.py').read())
with open(L + '/RESULTS.csv', 'w', newline='') as f:
    w = csv.writer(f, lineterminator='\n'); w.writerow('row_id,plan_ref,persona,phase,surface,expected_before_run,steps,actual,status,reason_if_not_pass,evidence,severity_guess,build_sha'.split(','))
    def put(i, ref, who, phase, sur, ex, act, st, why, ev, sev, sha):
        for e in ev: assert os.path.exists(E + e), e
        w.writerow([f'Q326A-{i}', ref, who, phase, sur, ex, ex.split(':')[0][:160], act, st, why, '; '.join(E + e for e in ev), sev if st == F else '', sha])
    for i, sur, act, st, why, ev, sev, sha in R: put(i, '09-V6.5-CHANGES section 10; ' + i, 'Coach', 'V6.5, rows not run before', sur, exp[i], act, st, why, ev, sev, sha)
    for d, who, act, st, why, ev, sev in D: put(d, 'QA-DEF-' + d, who, 'Retest of repairs', 'Built app 390x812', OLD, act, st, ('QA-DEF-' + d + ': ' + why) if why else '', ev, sev, A)
P_ = 'testing/QA_SESSION_STATE.md'; t = open(P_).read()
for d, _, _, st, why, _, _ in D:
    def new(m, st=st, why=why): old = re.sub(r'; retested on ' + A + ' by P326.*$', '', m[2]).strip(); return m[1] + (f'Fixed, retested on {A} by P326' if st == P else f'{old}; retested on {A} by P326: {why}') + m[3]
    pat = r'^(\| QA-DEF-' + d + r' \|(?:.*\|)? )([^|\n]*(?:Open|Fixed, retested on ' + A + r')[^|\n]*)( \|(?: — \|)?)$'; t, n = re.subn(pat, new, t, flags=re.M); print(d, st, n)
if '## Q326 V6.5 tester' not in t: t = t.rstrip() + '\n\n## Q326 V6.5 tester (session P326, 26 Dec 2026)\nThe rows of section 10 not run before, and retests: `' + L + '`. Numbers from 15009 are given out by P326.\n\n| Defect | Sev | Persona | Plan ref | Summary | Steps | Expected | Actual | Evidence | Commit | Suspected area | Status |\n|---|---|---|---|---|---|---|---|---|---|---|---|\n<!-- P326 -->\n'
def add(d, row):
    global t
    if f'| QA-DEF-{d} |' not in t: t = t.replace('<!-- P326 -->', f'| QA-DEF-{d} | {row} | Open |\n<!-- P326 -->')
add('15009', f'S4 | Coach | V6-SCR-08, CHG-23 | Your page is ready at 320 and 360: the words "Scan QR code" are gone from the card | A phone 320 or 360 wide, 640 or 812 high | The words are whole (ruling of P314) | The card cuts them off: nothing left at 320, the upper third at 360. V6.5 itself does the same at these widths | {E}ready-320.png | {B} | src/v6/week/PageReadyScreen.tsx, HALF: a card of fixed shape that cuts its last line')
add('15010', f'S4 | Coach | V6-SCR-08, CHG-23 | Your page is ready, football and gymnastics on a phone 640 high: both cards are under the button bar | Football, 320 or 360 by 640 | Both cards and both buttons in sight | The draft notice (13411), which V6.5 does not have, pushes the cards down; the coach has to scroll. At 812 high all is in sight | {E}ready-football-360x640.png | {B} | src/v6/week/PageReadyScreen.tsx, DraftNotice between preview and cards')
add('15011', f'S4 | Coach | V6-SCR-05, CHG-29 | Tell us when you teach at 320 by 640: the class just added is half under the button bar | Manual, add two classes, wait until the message is gone | The class just added is in sight | Its name is cut in half and its Remove is not in sight; right at 360 and 390 | {E}added-320x640.png | {A} | src/ui/v6/body.tsx or dock.tsx: the inner list ends below the bar')
open(P_, 'w').write(t); print(len(R) + len(D), 'rows')
