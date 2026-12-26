"""P326: section 10 on the final commit fc9aa201: RESULTS.csv of all 83 rows, and the defect table. Safe to run again. From the repository root: rows_c.py <PASS|FAIL> "<what L9-01 showed>" ["reason"]"""
import csv, os, re, sys
L = 'testing/results/2026-12-26/Q326c-v65-final'; E = L + '/evidence/'; SHA = 'fc9aa201a'; LAST = '3e3057af8'  # rows about look, bars and the main button were repeated on the last commit; L9-01 too
AGAIN = {'L4-01', 'F2-10', 'L8-01', 'L8-02', 'L8-03', 'L8-04', 'L8-05', 'L8-06', 'C-23', 'C-26', 'C-29', 'L9-01', 'L10-14', 'L10-15'}
REAL = 'Real local services, V6, 390 wide'; FIX = 'Built app, answers from fixtures'; DB = 'Real sign-in and REST services, a connection for each coach'
P, F, N, A = 'PASS', 'FAIL', 'NOT RUN', 'NOT APPLICABLE'
PUB, SH, BAR, ADR, KEEP, SET, HEAD, SAF = 'said-publish.txt', 'said-share-preview.txt', 'said-bars.txt', 'address.txt', 'said-keep.txt', 'said-setup.txt', 'head.txt', 'said-safari.txt'
R = {
'L1-01': (P, REAL, 'Four subjects: published, celebrated, shared, opened signed out, enquiry sent; the coach reads it in Enquiries', '', [PUB, 'published.png', 'guest.png']),
'L2-01': (P, REAL, 'ananya-drawing and the like. 18 codes on both screens, in the QR file and in the story read as that address, four subjects', '', ['codes-read.txt', PUB]),
'L2-02': (P, REAL + '; ' + DB, '"This page is closed at the moment"; no public answer and no head holds anything of the coach', '', [ADR, HEAD, 'guest.png']),
'L2-03': (P, REAL + '; ' + DB, 'Same address, open again', '', [ADR, PUB]),
'L2-04': (P, DB, 'Ten times, then name and subject changed: one address', '', [ADR]),
'L2-05': (P, DB, 'The long link works, the next publish gives a readable address', '', [ADR]),
'L2-06': (P, DB, 'This version: closed at once, then coach-drawing-.... The founder has decided that an address made from the coach\'s own name stays open; that comes as a change of its own, and this row changes with it', '', [ADR]),
'L3-01': (P, DB, '20 rounds, 40 published, 40 addresses, no error', '', [ADR]), 'L3-02': (P, DB, 'Ten addresses', '', [ADR]),
'L3-03': (P, DB, 'Hindi and Tamil name: coach-(subject)-....', '', [ADR]),
'L3-04': (P, DB, 'The same spelling is kept out. Known limit by ruling: another spelling or script (Mira for Meera)', '', [ADR]),
'L3-05': (P, DB, '13 unusual names: safe address, never refused', '', [ADR]),
'L3-06': (P, DB, 'Another address. The account was taken out by SQL: the app has no "delete my account"', '', [ADR]), 'L3-07': (P, DB, 'All refused', '', [ADR]),
'L4-01': (P, REAL, 'As expected, four subjects; no menu, no Back; the look has no measured difference from V6.5', '', ['published.png', PUB, 'said-look.txt']),
'L4-02': (P, REAL, 'Moves on after 4.2 s; after the tap no second time; Back leads to Your page', '', [PUB]),
'L4-03': (P, REAL, 'Still there after 7 s, two pictures the same; the title is a level 1 heading inside an alert. A real screen reader: L8-07', '', [PUB]),
'L4-04': (P, REAL, 'Second publish celebrates, a correction does not', '', [PUB]), 'F1-01': (P, REAL, 'One request', '', [PUB]),
'F1-02': (P, REAL, 'A phone number, an e-mail or a link is refused at Save, by its field. A child\'s name is taken out before publishing: nothing of it reaches guests. When the server names a detail (its refusal given by the test): no celebration, Correct it opens it, then Publish works', '', ['said-refused.txt', PUB, 'your-page.png']),
'F1-03': (P, REAL, 'Celebration, then "These could not be shown, so they were changed or left out: about your classes."', '', [PUB]),
'F1-04': (P, REAL, 'No celebration; "Please verify your email address before continuing."', '', [PUB]),
'F1-05': (P, REAL, 'No celebration; "We don\'t know yet if your page changed. Check it here once you are back online." (the app\'s words, ruling of P314)', '', [PUB]),
'F1-06': (P, REAL, 'Read again, live, celebration', '', [PUB]), 'F1-07': (P, REAL, '"Your page was not changed. Try again."', '', [PUB]), 'F1-08': (P, REAL, '"We don\'t know yet if your page changed."', '', [PUB]),
'F1-09': (P, REAL, 'Page readable: "not changed"; not readable: "We don\'t know yet"', '', [PUB]), 'F1-10': (P, REAL, 'Classes stays, no celebration after 10 s', '', [PUB]),
'F1-11': (P, REAL, 'Closed for guests, the draft bar, "Your page is off. Its link opens again when you publish."; same address', '', [PUB, 'your-page.png']),
'F1-12': (P, REAL, 'The bar says draft, the page is closed', '', [PUB]),
'F1-13': (P, DB, 'Nothing a coach or an administrator can call changes the owner\'s page; their own shows no class of the academy', '', [ADR]),
'F2-01': (P, REAL, 'wa.me/?text= with one sentence and the address, no number; four subjects. Also under Safari\'s rule', '', [SH, SAF]),
'F2-02': (P, REAL, 'Share sheet; without one the link is copied and it says so. Also under Safari\'s rule', '', [SH, SAF]),
'F2-03': (P, REAL, '1080 x 1920, character, Join (subject) classes, the code reads; four subjects. The sheet opens in the tap, as Safari wants, also when tapped at once', '', ['story.png', 'codes-read.txt', SH, SAF]),
'F2-04': (P, REAL, 'Saved, link copied, the message', '', [SH, SAF]), 'F2-05': (P, REAL, 'u = the address only, the sentence is copied in the tap; four subjects', '', [SH, SAF]), 'F2-06': (P, REAL, 'Share sheet, then copy', '', [SH, SAF]),
'F2-07': (P, REAL + '; ' + FIX, '"Link copied"; refused: "Could not copy. Open your page and copy the address." Safari\'s rule: copied in the tap on Share your page and on Create & share, with six kinds of phone', '', [SH, SAF]),
'F2-08': (P, REAL, 'All ways and Back as expected', '', [PUB, SH]), 'F2-09': (P, REAL, 'No message', '', [SH]),
'F2-10': (P, REAL, 'Own name, subject, character and link; read as Share on WhatsApp, Instagram, Facebook; no measured difference from V6.5, four subjects', '', ['share-your-page.png', 'said-look.txt', SH]),
'F2-11': (P, REAL, 'All four say "Publish your page to get a link to share." and lead to Your page. WhatsApp and Facebook do not open; the link or the picture has by then already been copied or handed over, because Safari allows that only in the tap', '', [SH, SAF, 'said-closed.txt']),
'L5-01': (P, REAL, 'Neither function called, counts the same; "This is a preview. Nothing was sent."', '', [SH]),
'L5-02': (P, REAL, 'Nothing of the coach in picture, words or tree; the signed-in browser counts as a visit, the long link too', '', [PUB, SH, 'guest.png']),
'L5-03': (A, REAL, 'Ask and Enquire keep their titles and the menu', 'P314: no way from the coach\'s app to a separate Parent view is wanted; Your page is that view', [SH]),
'L5-04': (P, REAL, 'The same words, tabs, facts and classes on the three pages, four subjects, four tabs', '', [SET]),
'L6-01': (P, 'api/coach-head on real local services', '20 of 20 pictures right (ten subjects, woman and man), 1200 x 630, under 100 KB', '', [HEAD]),
'L6-02': (P, 'api/coach-head on real local services', 'The plain picture, no name of a closed page; at most 2.5 s. Seen once under heavy load for a live page too, as meant', '', [HEAD]),
'L6-03': (P, 'api/coach-head on real local services', 'No area, no age, neither: whole sentences', '', [HEAD]), 'L6-04': (P, 'api/coach-head on real local services', 'no-store without a page, 30 s with one', '', [HEAD]),
'L7-01': (P, DB + '; story picture by eye', 'No child, number or e-mail in the address, any public answer, sentence, preview, story or head', '', [ADR, HEAD, SH, 'story.png']),
'L7-02': (P, REAL + '; ' + FIX, 'No "admissions open". A page the app knows to be off gives no picture, as with poster and card. Closed on another phone: the picture may already have gone out in the tap; the coach reads only "Publish your page to get a link to share." (ruling of P314)', '', ['story.png', 'said-closed.txt']),
'L7-03': (P, DB, 'Class group instead of the name; each counts as its own class', '', [ADR]),
'L8-01': (P, FIX, '56 screens, four subjects, 320, 360, 390, 430 by 640 and 812: none out of sight or covered (Verify in the development build, on fc9aa201a only)', '', [BAR]),
'L8-02': (F, FIX, 'Main button in sight and pressable everywhere, titles whole. At 320 and 390 the word Paste lies on the end of the hint "Name, code, or link" (Name your academy)', 'QA-DEF-15012', [BAR, 'said-large.txt', 'text-200.png']),
'L8-03': (P, FIX, 'Screens with fields, four subjects, window 300 lower: bar and field in sight', '', [BAR]),
'L8-04': (P, FIX, '55 screens, two subjects, 360 x 640, by the Tab key: every control has a name; title, screen, button bar, menu in this order; nothing under the bar. Remark as before: on Today the tile Business growth simulator gets the focus while most of it is beyond the right edge', '', ['said-keys.txt']),
'L8-05': (P, FIX, 'Welcome and the buttons in cards stay in their place', '', ['said-keys.txt', BAR]),
'L8-06': (P, FIX, 'One height, one line each, never under 15 and 10.5. Library at 320 and 360, Your page is ready, Make it yours and Roadmap (phonetics) at 320 end in "…", as V6.5 (ruling of P314)', '', [BAR]),
'C-20': (P, REAL, 'As expected; Correct what parents read stands below the page', '', ['your-page.png', PUB]), 'C-21': (P, REAL, 'As expected, four subjects', '', ['guest.png', PUB]),
'C-23': (P, REAL, 'Four subjects at 320 x 640, 360 x 640, 320 x 812, 360 x 812, 390 x 812, 430 x 932: title bar, both cards, "Scan QR code" and both buttons in sight. Remark: at 320 x 568, not asked for, the cards end under the buttons', '', [SET, 'page-ready.png']),
'C-24': (P, REAL, 'About, Programme, Batches, FAQ, About in 13 s; after a touch it stays 12 s; Back skips Building', '', [SET]),
'C-25': (P, REAL, '"1 batch", "2 batches", "3 batches", "Weekly"; days and time, no age', '', [SET, PUB, 'guest.png']),
'C-26': (P, FIX, 'No Text size; S, M and L saved give the same sizes; size_id is not asked for', '', [KEEP, 'prepare-and-size.png']),
'C-29': (P, REAL, '1, 3, 8 and 15 classes, and one by one at 320, 360 and 390 x 640: the class just added, its Remove and the button in sight; the list scrolls inside', '', [SET, 'classes-added.png']),
'C-30': (P, REAL, '1 class and 1 weekly session; 3 classes and 9 weekly sessions; the database holds the same. In the first run three answers got lost in the test machine\'s own proxy: the app said so, and Try again completed the week without a double (tried again on purpose)', '', [SET, 'said-save.txt', 'classes-added.png']),
'L9-01': (sys.argv[1], 'The repository at this commit', sys.argv[2], sys.argv[3] if len(sys.argv) > 3 else '', ['check.txt', 'test-v6.txt', 'check-3e3057af8.txt', 'test-v6-3e3057af8.txt']),
'L10-03': (P, FIX + '; ' + REAL, 'With a course: "course confirmed", four subjects; the choice is offered only before one is picked', '', ['said-rest.txt']),
'L10-07': (P, REAL, 'No drawn address bar for a guest', '', ['guest.png']), 'L10-08': (P, FIX, 'The words of the help card keep their distance at 320 and 390, four subjects, by eye and measured', '', ['said-rest.txt', 'prepare-and-size.png']),
'L10-09': (P, REAL, 'Only "4 – 5 PM" and "4 PM"', '', [KEEP]), 'L10-11': (P, REAL, 'A Tue and Sat coach: no other day but in the week strip of Classes', '', [KEEP]),
'L10-12': (P, REAL, 'Feedback, broadcast, cancel and reschedule reach database and parents once, in the shown words, also with a lost answer and a double tap', '', ['said-acts.txt']),
'L10-14': (P, FIX, '8 to 1 on Page published', '', [KEEP, 'prepare-and-size.png']), 'L10-15': (P, FIX, 'Whole at 320 and at twice the size', '', [KEEP, 'prepare-and-size.png']),
}
SEV = {'L8-02': 'S4', 'L9-01': 'S3'}
rows = re.findall(r'^\| ((?:L|F|C-)[\d-]+) \| (.*) \| (Machine|Person with a phone) \|$', open('testing/results/2026-12-26/Q321b-v65-section10/EXPECTED.md').read(), re.M); count = {}
with open(L + '/RESULTS.csv', 'w', newline='') as f:
    w = csv.writer(f, lineterminator='\n'); w.writerow('row_id,plan_ref,persona,phase,surface,expected_before_run,steps,actual,status,reason_if_not_pass,evidence,severity_guess,build_sha'.split(','))
    for i, exp, who in rows:
        st, sur, act, why, ev = R[i] if who == 'Machine' else (N, 'A real phone', '-', 'Only a person with a real phone can do this', [])
        for e in ev: assert os.path.exists(E + e), e
        assert 'VERIFY' not in act, i
        count[st] = count.get(st, 0) + 1
        if i in AGAIN and i != 'L9-01': act += '. Run on fc9aa201a and repeated on 3e3057af8: the same'; ev = ev + ['repeat-3e3057af8.txt']
        w.writerow([f'Q326C-{i}', '09-V6.5-CHANGES section 10; ' + i, 'Parent' if i in ('C-21', 'L5-02') else 'Coach', 'V6.5 acceptance, final run', sur, exp, exp.split(':')[0][:160], act, st, why, '; '.join(E + e for e in ev), SEV.get(i, '') if st == F else '', LAST if i in AGAIN else SHA])
print(len(rows), 'rows', count, 'left over:', set(R) - {r[0] for r in rows})
P_ = 'testing/QA_SESSION_STATE.md'; t = open(P_).read()
def add(d, row):
    global t
    if f'| QA-DEF-{d} |' not in t: assert '<!-- P326 -->' in t; t = t.replace('<!-- P326 -->', f'| QA-DEF-{d} | {row} | Open |\n<!-- P326 -->')
add('15012', f'S4 | Coach | V6-SCR-04 | Name your academy at 200 percent text: Paste lies on the hint "Name, code, or link" | Text twice as big, 320 or 390 wide, field empty | No text on other text | The last letters of the hint are under Paste; what is typed is whole, because Paste goes away | {E}text-200.png | {SHA} | the field keeps 60 for a button that is 81 wide')
add('15013', f'S4 | Coach | V6-SCR-33 to 37 | Card, QR code, WhatsApp kit, brochure and poster: under Safari\'s rule the share sheet is asked for after the tap | Share on each screen, sheet allowed only in the tap itself | The phone\'s share sheet | Refused; the file is saved instead and it says "Saved to your downloads". Nothing is lost. Whether a real iPhone refuses it, only a phone can say. Not a row of V6.5 | {E}{SAF} | {SHA} | src/v6/identity/parts.tsx: only the story is made ahead')
add('15014', f'S4 | Coach | V6-SCR-33 to 37 | A page closed on another phone: card, QR code and poster are still handed over without a word | Page live, open the screen, Unpublish on another phone, Share | Told that the page is off, as on Share your page | The file goes to the share sheet and nothing is said; its code leads to "This page is closed at the moment". Not a row of V6.5 | {E}said-closed.txt | {SHA} | the reading of 15003 is not used by these screens')
for d in ('15005', '15009', '15010', '15011'):
    m = re.search(rf'^\| QA-DEF-{d} \|.*$', t, re.M); assert m, d
    if '**gone**' not in m[0]: t = t.replace(m[0], re.sub(r' \|$', '; **gone** on fc9aa201a and 3e3057af8 by P326 |', m[0]))
open(P_, 'w').write(t)
