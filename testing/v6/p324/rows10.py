"""P324: section 10 on 23a9788c7: RESULTS.csv for all 83 rows of EXPECTED.md, and the new defects in testing/QA_SESSION_STATE.md. Safe to run again. From the repository root."""
import csv, os, re
L = 'testing/results/2026-12-26/Q321b-v65-section10'; E = L + '/evidence/'; SHA = '23a9788c7'
REAL = 'Real local services, V6, 390 wide'; FIX = 'Built app, answers from fixtures'; DB = 'Real sign-in and REST services, a connection for each coach'
P, F, N, B = 'PASS', 'FAIL', 'NOT RUN', 'BLOCKED'
PUB, JR, SH, BAR, ADR, KEEP = 'said-publish.txt', 'said-journey.txt', 'said-share-preview.txt', 'said-bars.txt', 'address.txt', 'said-keep.txt'
HEAD = 'The head of the public page is being repaired (P314)'; P319 = 'The last set-up screens are being repaired by P319 (P314)'; LATER = 'Not reached before this session handed over'
R = {
'L1-01': (P, REAL, 'Four subjects: publish, celebrated, shared, opened signed out, enquiry sent; the coach reads it in Enquiries', '', [JR, 'published.png', 'enquiry.png']),
'L2-01': (P, REAL, 'ananya-drawing and the like. The code on both screens and in the QR and story files reads as that address, four subjects', '', ['codes-read.txt', JR]),
'L2-02': (P, REAL + '; ' + DB, '"This page is not open"; the public functions answer nothing of the coach. The head was looked at in the browser only', '', [ADR, PUB]),
'L2-03': (P, REAL + '; ' + DB, 'Same address, open again', '', [ADR, PUB]),
'L2-04': (P, DB, 'Ten times, then name and subject changed: one address', '', [ADR]),
'L2-05': (P, DB, 'The long link works, the next publish gives a readable address', '', [ADR]),
'L2-06': (P, DB, 'Closed at once; then coach-drawing-....', '', [ADR]),
'L3-01': (P, DB, '20 rounds, 40 published, 40 addresses, no error', '', [ADR]),
'L3-02': (P, DB, 'Ten addresses', '', [ADR]),
'L3-03': (P, DB, 'Hindi and Tamil name: coach-(subject)-....', '', [ADR]),
'L3-04': (P, DB, 'The same spelling is kept out. Known limit by P314\'s ruling: Meera with a child Mira or its Hindi form gets meera-drawing', '', [ADR]),
'L3-05': (P, DB, '13 unusual names: safe address, never refused', '', [ADR]),
'L3-06': (P, DB, 'Another address. The account was taken out by SQL: the app has no "delete my account"', '', [ADR]),
'L3-07': (P, DB, 'All refused', '', [ADR]),
'L4-01': (P, REAL, 'As expected, four subjects', '', ['published.png', JR]),
'L4-02': (P, REAL, 'Moves on after 4.2 s; after the tap no second time; Back leads to Your page', '', [JR, PUB]),
'L4-03': (P, REAL, 'Still there after 7 s, two pictures the same; the title is a level 1 heading inside an alert. A real screen reader: L8-07', '', [PUB]),
'L4-04': (P, REAL, 'Second publish celebrates, a correction does not', '', [PUB]),
'F1-01': (P, REAL, 'One request', '', [PUB]),
'F1-02': (P, REAL, 'A phone number or an e-mail is refused at Save, by its field. When the server names a detail: no celebration, "Not published. Please check: area.", Correct it opens it, then Publish works. The server\'s refusal was given by the test: the app takes a child\'s name out itself first', '', [SH, PUB, 'refused-detail.png']),
'F1-03': (P, REAL, 'Celebration, then "These could not be shown, so they were changed or left out: about your classes."', '', [PUB]),
'F1-04': (F, REAL, 'No celebration, but "Your page was not changed. Try again."', 'QA-DEF-15002', [PUB, 'email-not-confirmed.png']),
'F1-05': (F, REAL, 'No celebration; "We don\'t know yet if your page changed. Check it here once you are back online."', 'The row asks for "not changed, try again"; 09 section 4.1 allows "cannot tell: says so". No defect number; P314 rules', [PUB]),
'F1-06': (P, REAL, 'Read again, live, celebration', '', [PUB]),
'F1-07': (P, REAL, '"Your page was not changed. Try again."', '', [PUB]),
'F1-08': (P, REAL, '"We don\'t know yet if your page changed."', '', [PUB, 'not-known.png']),
'F1-09': (F, REAL, 'Page readable: right. Page not readable after the 500: still says "Your page was not changed"', 'QA-DEF-15007', [PUB, '500-not-read.png']),
'F1-10': (P, REAL, 'Classes stays, no celebration after 10 s', '', [PUB]),
'F1-11': (F, REAL, 'Closed, bar and address right; but "The old link no longer works", and the closed page says "Ask the coach for a new link"', 'Known, the sentence is being repaired (P314); the closed page says the same thing', [PUB, 'unpublished.png']),
'F1-12': (P, REAL, 'The bar says draft, the page is closed', '', [PUB]),
'F1-13': (P, DB, 'After the ruling: nothing a coach or an administrator can call changes the owner\'s page; their own shows no class of the academy', '', [ADR]),
'F2-01': (P, REAL, 'wa.me/?text= with one sentence and the address, no number; four subjects', '', [SH]),
'F2-02': (P, REAL, 'Share sheet; without one the link is copied and it says so', '', [SH]),
'F2-03': (P, REAL, '1080 x 1920, character, Join (subject) classes, the code reads; four subjects', '', ['story.png', 'codes-read.txt', SH]),
'F2-04': (P, REAL, 'Saved, link copied, the message', '', [SH]),
'F2-05': (P, REAL, 'u = the address only, the sentence is copied; four subjects', '', [SH]),
'F2-06': (P, REAL, 'Share sheet, then copy', '', [SH]),
'F2-07': (P, REAL, '"Link copied"; refused: "Could not copy. Open your page and copy the address."', '', [SH]),
'F2-08': (P, REAL, 'All ways and Back as expected. Seen: after the file of the QR screen is shared, Create & share opens', '', [JR, SH]),
'F2-09': (P, REAL, 'No message', '', [SH]),
'F2-10': (P, REAL, 'Own name, subject, character and link; read as Share on WhatsApp, Instagram, Facebook. The look against V6.5 is being repaired and was not judged', '', ['share-your-page.png', SH]),
'F2-11': (F, REAL, 'WhatsApp, Instagram, Facebook and Copy page link all give the closed address, with their usual message', 'QA-DEF-15003', [SH, 'closed-elsewhere.png']),
'L5-01': (P, REAL, 'Neither function called, counts the same; "This is a preview. Nothing was sent."', '', [SH, 'preview-send.png']),
'L5-02': (P, REAL, 'Nothing of the coach in picture, words or tree; the signed-in browser counts as a visit, the long link too. Coach page and enquiry; the ask screen by its words only', '', [JR, SH, 'guest.png']),
'L5-03': (B, REAL, 'Ask and Enquire keep their titles and the menu. "Parent view" is written (OwnPreview, route par_open) but no button of the app leads to it', 'No way to reach it: is that wanted now that Your page is the parent\'s view? P314 rules', [SH]),
'L5-04': (N, REAL, 'Your page and the public page show the same words, tabs, facts and class for one coach; Your page is ready not compared', P319, [JR]),
'L6-01': (N, '-', '-', HEAD, []), 'L6-02': (N, '-', '-', HEAD, []), 'L6-03': (N, '-', '-', HEAD, []), 'L6-04': (N, '-', '-', HEAD, []),
'L7-01': (P, DB + '; story picture by eye', 'No child, number or e-mail in the address, any public answer, sentence, preview or story. The head: with line 6', '', [ADR, SH, 'story.png']),
'L7-02': (F, REAL, 'No "admissions open". But a page closed on another phone still gives a story picture', 'QA-DEF-15003', [SH, 'story.png']),
'L7-03': (P, DB, 'Class group instead of the name; each counts as its own class', '', [ADR]),
'L8-01': (P, FIX, '55 screens, four subjects, 320, 360, 390, 430 by 640 and 812: none out of sight or covered. Verify (56) was not reached; it is kept out of the live path', '', [BAR]),
'L8-02': (F, FIX, 'Main button in sight everywhere. But the page on Your page has no room left, tabs and names lie over each other, words leave the edge', 'QA-DEF-15004, QA-DEF-15005', [BAR, '200-your-page.png', '200-library.png', '200-role.png', '200-simulator.png']),
'L8-03': (P, FIX, 'Ten screens with fields, four subjects, window 300 lower, first and last field: bar and field in sight once the browser has brought the field up, as phones do', '', [BAR]),
'L8-04': (N, FIX, 'No control without a name on 55 screens; the order of the keys and the focus under the bar not tried', LATER, [BAR]),
'L8-05': (N, '-', '-', LATER, []),
'L8-06': (F, FIX, 'One height on all screens, one line each, never under 15 and 10.5. Subtitles still too long are cut: Library at 320 and 360, Roadmap (phonetics) and Make it yours at 320', 'QA-DEF-15006', [BAR]),
'C-20': (P, REAL, 'As expected; Correct what parents read stands below the page', '', ['your-page-live.png', PUB]),
'C-21': (P, REAL, 'As expected, four subjects', '', ['guest.png', JR]),
'C-23': (N, '-', '-', P319, []), 'C-24': (N, '-', '-', P319, []),
'C-25': (P, REAL, '"1 batch", "Weekly"; Tue, Sat, 4 PM, no age. Several batches: by the public answer only', '', ['guest-batches.png', JR]),
'C-26': (N, FIX, 'Seen, not judged: Text size is still in Make it yours. S, M and L saved give the same sizes and size_id is not asked for', P319, [KEEP, 'make-it-yours.png']),
'C-29': (N, '-', '-', P319, []), 'C-30': (N, '-', '-', P319, []),
'L9-01': (N, '-', '-', 'Waits for the last commit', []),
'L10-03': (N, '-', '-', LATER, []), 'L10-08': (N, '-', '-', LATER, []), 'L10-12': (N, '-', '-', LATER, []),
'L10-07': (P, REAL, 'No drawn address bar for a guest', '', ['guest.png']),
'L10-09': (P, REAL, 'Only "4 – 5 PM" and "4 PM" on eight screens; the card not opened', '', [KEEP]),
'L10-11': (P, REAL, 'A Tue and Sat coach: no other day on nine screens but in the week strip', '', [KEEP]),
'L10-14': (P, FIX, '8 to 1 on Page published', '', [KEEP]),
'L10-15': (P, FIX, 'Whole at 320 and at twice the size', '', [KEEP, 'long-message.png']),
}
SEV = {'F1-04': 'S3', 'F1-09': 'S4', 'F2-11': 'S3', 'L7-02': 'S3', 'L8-02': 'S3', 'L8-06': 'S4', 'F1-11': 'S3', 'F1-05': ''}
rows = re.findall(r'^\| ((?:L|F|C-)[\d-]+) \| (.*) \| (Machine|Person with a phone) \|$', open(L + '/EXPECTED.md').read(), re.M); count = {}
with open(L + '/RESULTS.csv', 'w', newline='') as f:
    w = csv.writer(f, lineterminator='\n'); w.writerow('row_id,plan_ref,persona,phase,surface,expected_before_run,steps,actual,status,reason_if_not_pass,evidence,severity_guess,build_sha'.split(','))
    for i, exp, who in rows:
        st, sur, act, why, ev = R[i] if who == 'Machine' else (N, 'A real phone', '-', 'Only a person with a real phone can do this', [])
        for e in ev: assert os.path.exists(E + e), e
        count[st] = count.get(st, 0) + 1
        w.writerow([f'Q321B-{i}', '09-V6.5-CHANGES section 10; ' + i, 'Parent' if i in ('C-21', 'L5-02') else 'Coach', 'V6.5 acceptance, first run', sur, exp, exp.split(':')[0][:160], act, st, why, '; '.join(E + e for e in ev), SEV.get(i, '') if st == F else '', SHA])
P_ = 'testing/QA_SESSION_STATE.md'; t = open(P_).read()
def add(d, row):
    global t
    if f'| {d} |' not in t: t = t.replace('<!-- P324 -->', f'| {d} | {row} | Open |\n<!-- P324 -->')
add('QA-DEF-15002', f'S3 | Coach | V6-SCR-39 | E-mail not confirmed: Publish says "Try again" and not what to do | Coach whose e-mail is not confirmed. Publish my page | The message says to confirm the e-mail (09, 4.1) | "Your page was not changed. Try again."; trying again never helps. Matters once confirmation is switched on (DEBT-21) | {E}email-not-confirmed.png | {SHA} | src/v6/identity/actions.ts, publish(): 42501 is treated like any failure')
add('QA-DEF-15003', f'S3 | Coach | V6-SCR-56 | Share your page gives out a closed address without a word | Page live, Share your page open. Unpublish on another phone. Press WhatsApp, Instagram, Facebook, Copy page link | Told that the page is off | All four go on; a story picture is made too; parents reach "This page is not open" | {E}{SH} | {SHA} | src/v6/identity/PageShare.tsx, live(): uses what was read when the screen opened')
add('QA-DEF-15004', f'S3 | Coach | V6-SCR-39 | Your page at 200 percent text shows nothing of the page | Text twice as big, 390 by 812 | The page can be read | Only the address bar and the enquiry card are left; tabs and words have no room | {E}200-your-page.png | {SHA} | src/v6/parent/Screens.tsx, FILLS: minHeight 420 does not grow with the text')
add('QA-DEF-15005', f'S4 | Coach | V6-R-73 | 200 percent text: words over words or off the edge on seven screens | Text twice as big, 320 wide | No text cut or on other text | Library tabs and Make it yours avatars overlap; Your role (Ask the owner to change it) and Growth simulator (the amount) leave the right edge; Share your page cuts WhatsApp, Instagram, Facebook (390 too); titles read "Libr..." and "Ma..." beside Profile and Skip | {E}200-library.png | {SHA} | the shared tabs, title bar and share tiles')
add('QA-DEF-15006', f'S4 | Coach | V6-R-72, CHG-28 | A subtitle still too long at 10.5 is cut | Library at 320 and 360; Roadmap (phonetics) and Make it yours at 320 | One line, readable | "Drawing · same set every ..." | {E}{BAR} | {SHA} | shared title bar beside Profile and Skip')
add('QA-DEF-15007', f'S4 | Coach | V6-SCR-39 | A server error and an unreadable page: "not changed" is said without knowing | Publish answered by 500, the page cannot be read either | "We don\'t know yet" | "Your page was not changed. Try again." | {E}500-not-read.png | {SHA} | src/v6/identity/actions.ts: only a missing answer is looked at again')
open(P_, 'w').write(t); print(len(rows), 'rows', count, 'not in the plan:', set(R) - {r[0] for r in rows})
