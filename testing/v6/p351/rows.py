"""P351: RESULTS.csv of one round of probes, from their output and from EXPECTED.md. From the repository root: python3 testing/v6/p351/rows.py <a, b ...>"""
import csv, re, collections, sys
ROUND = sys.argv[1]
A, L = 'testing/results/2026-12-28/Q351-v66-acceptance/EXPECTED.md', {'g': 'testing/results/2026-12-28/Q363a-v66-final', 'h': 'testing/results/2026-12-28/Q363b-v66-945', 'i': 'testing/results/2026-12-28/Q363c-v66-last', 'j': 'testing/results/2026-12-28/Q363d-v66-948', 'k': 'testing/results/2026-12-28/Q363e-v66-final-names', 'l': 'testing/results/2026-12-28/Q363f-v66-uncle', 'm': 'testing/results/2026-12-28/Q363h-v66-places', 'n': 'testing/results/2026-12-28/Q363i-v66-voice', 'o': 'testing/results/2026-12-28/Q363j-v66-voice-last', 'a': 'testing/results/2026-12-28/Q351a-v66-early-probes', 'b': 'testing/results/2026-12-28/Q351b-v66-join-1', 'c': 'testing/results/2026-12-28/Q351c-v66-join-2', 'd': 'testing/results/2026-12-28/Q351d-v66-join-3', 'e': 'testing/results/2026-12-28/Q351e-v66-accept-1', 'f': 'testing/results/2026-12-28/Q351f-v66-subjects'}[ROUND]
exp = {m[0]: m[1:] for m in re.findall(r'^\| ([0-9RV][\w-]*) \| ([^|]+) \| ([^|]+) \| ([^|]+) \| (.+) \| (?:M|D|P|M\+P) \|$', open(A).read(), re.M)}
SRC = {'back': ('Way-back files of v6.6/database, disposable database in memory', '607ce1c5'), 'db': ('Database files of v6.6/database, disposable database in memory', '607ce1c5'), 'memory': ('Rules of v6.6/review (src/v6/memory)', '50ee7e09'), 'sorting': ('Rules of v6.6/review and v6.6/ai, no service asked', '50ee7e09'), 'safety': ('Safety words as v6.6/ai and v6.6/review use them', '13e931bb'), 'race': ('Database files of v6.6/database, real PostgreSQL 16', '607ce1c5')}
if ROUND == 'b':  # v6.6/join a15b9f9f3, the first joined state
    SRC = {k: (w, 'a15b9f9f') for k, w in {'db': 'Database files of the joined state, disposable database in memory', 'back': 'Way-back files of the joined state, disposable database in memory', 'memory': 'Rules of the joined state (src/v6/memory)', 'sorting': 'Rules of the joined state, no service asked', 'safety': 'Safety words of the joined state', 'bar': 'The joined app in Chromium, answers from fixtures'}.items()}
if ROUND == 'c':  # v6.6/join aa9857f73
    SRC = {k: (w, 'aa9857f7') for k, w in {'db': 'Database files of the joined state, disposable database in memory', 'back': 'Way-back files of the joined state, disposable database in memory', 'memory': 'Rules of the joined state (src/v6/memory)', 'sorting': 'Rules of the joined state, no service asked', 'safety': 'Safety words of the joined state'}.items()}
if ROUND == 'd':  # v6.6/join 61d443072
    SRC = {k: (w, '61d44307') for k, w in {'memory': 'Rules of the joined state (src/v6/memory)', 'sorting': 'Rules of the joined state, no service asked', 'safety': 'Safety words of the joined state'}.items()}
UI = ('bar',)
DEF = {('sorting', '07-9'): ('QA-DEF-15031', 'S4'), ('bar', 'R75'): ('QA-DEF-15030', 'S4'), ('sorting', '44-4'): ('QA-DEF-15025', 'S2'), ('safety', '44-4'): ('QA-DEF-15025', 'S2'), ('sorting', '44-7'): ('QA-DEF-15026', 'S3'), ('db', '10-2'): ('QA-DEF-15027', 'S3'), ('sorting', '10-2'): ('QA-DEF-15028', 'S3'), ('memory', '07-8'): ('QA-DEF-15029', 'S4')}
if ROUND == 'e':  # v6.6/join-next 6fac2f9f4, all screens
    REAL = 'The built app in Chromium on real local sign-in, API and database; '
    SRC = {k: (w, '6fac2f9f') for k, w in {'accept': REAL + 'test camera and microphone; the file store is a stand-in', 'voice': REAL + 'speech and AI service are stand-ins', 'walk2': REAL + 'AI switched off', 'walk3': REAL + 'a class that is running', 'kept': REAL + 'what stays of a video', 'bar': 'The built app in Chromium, answers from fixtures', 'db': 'Database files, disposable database in memory', 'back': 'Way-back files, disposable database in memory', 'memory': 'Rules (src/v6/memory)', 'sorting': 'Rules, no service asked', 'safety': 'Safety words'}.items()}
    UI = ('accept', 'voice', 'walk2', 'walk3', 'kept', 'bar')
if ROUND == 'f':  # v6.6/join-next 6aac27212, three more subjects
    SRC = {f'{sub}-{k}': (f'{sub}: the built app in Chromium on real local sign-in, API and database; stand-ins for speech, AI and the file store', '6aac2721') for sub in ('drawing', 'phonetics', 'football') for k in ('accept', 'voice', 'walk2', 'walk3')}
    UI = tuple(SRC)
if ROUND == 'd': DEF[('sorting', '10-2')] = DEF[('memory', '07-8')] = ('QA-DEF-15032', 'S3')
if ROUND in 'ghijkl':  # P363: the finished commit, four subjects and everything else; g: c78f575a8, given up; h: b0fc7a2e0; i: the last one; python3 rows.py <g|h|i> <sha>
    SHA, SUBS = sys.argv[2], ('gymnastics', 'drawing', 'phonetics', 'football')
    SRC = {f'{sub}-{k}': (f'{sub}: the built app in Chromium on real local sign-in, API and database; stand-ins for speech, AI and the file store', SHA) for sub in SUBS for k in ('accept', 'voice', 'walk2', 'walk3')}
    SRC |= {'kept': ('The built app in Chromium on real local sign-in, API and database; what stays of a video', SHA), 'bar': ('The built app in Chromium, answers from fixtures', SHA)}; UI = tuple(SRC)
    SRC |= {'db': ('Database files, disposable database in memory', SHA), 'race': ('Database files, a real PostgreSQL 16', SHA), 'back': ('Way-back files, disposable database in memory', SHA), 'memory': ('Rules (src/v6/memory)', SHA), 'sorting': ('Rules, no service asked', SHA), 'safety': ('Safety words', SHA)}
    if ROUND in 'jkl': SRC['train'] = ('The built app in Chromium on real local sign-in, API and database; what #948 brought', SHA); UI += ('train',)
    if ROUND in 'ijkl': SRC['hosted'] = ('The built app in Chromium on real local sign-in, API and database; the faults of the hosted walk asked again', SHA); UI += ('hosted',)
    DEF = {('safety', '44-4'): ('QA-DEF-15033', 'S2'), ('hosted', '37-2'): ('QA-DEF-15047', 'S3')}
if ROUND == 'm':  # P363: v6.6/development 20822620b, after QA-DEF-15048
    SHA = sys.argv[2]; SRC = {k: ('The built app in Chromium on real local sign-in, API and database; speech, AI, the photo reader and the file store are stand-ins, every request is read', SHA) for k in ('leaves', 'missed')}; UI = tuple(SRC)
    DEF = {('leaves', '77-8'): ('QA-DEF-15048', 'S2'), ('leaves', '79-1'): ('QA-DEF-15048, QA-DEF-15049', 'S2')}
if ROUND in 'no':  # P363: #950, v6.6/voice-tab; n: ee9aa63e8, the repair of 15048 and 15049; o: bf08537e5, the repair of 15054
    SHA = sys.argv[2]; SRC = {k: ('The built app in Chromium on real local sign-in, API and database; speech, AI, the photo reader and the file store are stand-ins, every request is read', SHA) for k in ('leaves', 'missed', 'voice')}; UI = tuple(SRC); SRC['voicewords'] = ('Rules on the phone (spoken.ts), not the screen', SHA)
    DEF = {('voice', 'V6'): ('QA-DEF-15054', 'S3'), ('voicewords', 'V8'): ('QA-DEF-15054', 'S3')}
SHOTS = {'accept': ('a1-last-time', 'video-check', 'b1-share', 'b1-rehans-parent', 'b1-shared', 'c1-rehan', 'c1-history', 'c1-teaching'), 'voice': ('v1-check', 'v1-saved', 'v1-plan', 'v6-class', 'v6-road'), 'walk2': ('w2-ready', 'w2-saved', 'w2-rehan'), 'walk3': ('w4-home',), 'kept': ('k1-saved',), 'bar': ('bar-320', 'bar-320-large')} if ROUND == 'e' else {f'{x}-accept': (f'{x}-video-check', f'{x}-b1-rehans-parent', f'{x}-c1-history') for x in ('drawing', 'phonetics', 'football')} | {f'{x}-voice': (f'{x}-v1-check', f'{x}-v6-class') for x in ('drawing', 'phonetics', 'football')} | {f'{x}-walk2': (f'{x}-w2-saved',) for x in ('drawing', 'phonetics', 'football')} | {f'{x}-walk3': (f'{x}-w4-home',) for x in ('drawing', 'phonetics', 'football')} if ROUND == 'f' else {}
EXT, MORE, PRE = 'png', [], {'h': 'Q363B', 'i': 'Q363C', 'j': 'Q363D', 'k': 'Q363E', 'l': 'Q363F', 'm': 'Q363H', 'n': 'Q363I', 'o': 'Q363J'}.get(ROUND, 'Q363')
if ROUND in 'ghijkl':
    EXT, PIC = 'jpg', {'accept': ('video-check', 'b1-rehans-parent', 'c1-history'), 'voice': ('v1-check', 'v6-class'), 'walk2': ('w2-saved',), 'walk3': ('w4-home',)}
    SHOTS = {f'{x}-{k}': tuple(f'{x}-{n}' for n in v) for x in SUBS for k, v in PIC.items()} | {'kept': ('k1-saved',), 'bar': ('bar-320', 'bar-320-large', 'bar-430-large'), 'train': ('t2-saved', 't3-ended'), 'hosted': ('h1-request', 'h2-offline', 'h6-recording', 'h7-waits')}
    PHONE = 'Needs a person with a real phone'
    MORE = [('1', '12.1', 'Coach', 'A real phone', 'Talk after class, prepare, check, save; the lines stand on the class, the child, My teaching and the next plan', PHONE + ', its microphone and the real speech service'),
            ('5', '12.5', 'Coach', 'Safari and an Android phone', 'No download, full screen, casting or long-press menu for a video or photo', PHONE + '; WebKit is not on this machine. In Chromium it passed'),
            ('9', '12.9', 'Parent', 'The real file store', 'After taking back, the file is deleted by the job and its address answers nothing', 'Hosted only (SQL 202612281060 and the function picture-cleanup): a step of P314'),
            ('10', '12.10', 'Coach', 'The real AI and speech service, through the app', 'The same as with the stand-in', 'Testers do not call an AI service; P343 measures it'),
            ('15', '12.15', 'Build', 'npm run check and test:v6, whole', 'All pass', 'Run on GitHub for #945 on the finished commit, not by the tester; typecheck, check:v6, check:docs, check:library and check:scenarios pass here'),
            ('14', '12.14', 'Coach', 'TalkBack and VoiceOver', 'The recording state is read aloud', PHONE)]
if ROUND == 'm': EXT, SHOTS = 'jpg', {'leaves': ('l8-voice', 'l12-names', 'l4-webm'), 'missed': ('m7-home', 'm9-class', 'm6-next')}
if ROUND in 'no': EXT, SHOTS = 'jpg', {'leaves': ('l8-voice', 'l12-names'), 'missed': ('m7-home',), 'voice': ('v1-heard', 'v1-sent', 'v4-harm')}
MARK = {'a': 'E', 'e': 'ACC'}.get(ROUND, ROUND.upper())
out = [[f'{PRE}-L{n}-open', f'10-V6.6-CHANGES {ref}', who, 'V6.6, acceptance, finished commit', where, want, 'Not run', 'Not run', 'NOT RUN', why, '', '', SHA] for n, ref, who, where, want, why in MORE]
for src, (where, sha) in SRC.items():
    got = collections.OrderedDict()
    for line in open(f'{L}/evidence/{src}.txt'):
        m = re.match(r'(PASS|FAIL)  (\S+)( \([^)]*\))?  (.*)$', line.rstrip())
        if m: got.setdefault(m[2].rstrip(','), []).append((m[1], (m[3] or '') + ' ' + m[4]))
    for row, checks in got.items():
        if row not in exp: print('no such row', src, row); continue
        ref, persona, steps, expected = exp[row]; bad = [c for s, c in checks if s == 'FAIL']; d = DEF.get((src, row))
        assert not bad or d, (src, row, bad)
        out.append([f'{PRE}-{row}-{src}' if ROUND in 'ghijklmno' else f'Q351{MARK}-{row}-{src}', f'10-V6.6-CHANGES {ref.strip()}; row {row}', persona.strip(), 'V6.6, before the screens' if ROUND == 'a' else {'b': 'V6.6, first joined state', 'c': 'V6.6, second joined state', 'd': 'V6.6, third joined state', 'e': 'V6.6, acceptance, all screens', 'f': 'V6.6, acceptance, other subjects', 'g': 'V6.6, acceptance, finished commit', 'h': 'V6.6, acceptance, head of #945', 'i': 'V6.6, acceptance, last commit before main', 'j': 'V6.6, acceptance, the last train #948', 'k': 'V6.6, acceptance, the last commit of #948', 'l': 'V6.6, acceptance, #948 with ai-2 ef43e1ff7', 'm': 'V6.6, every place, and the rows nobody had run', 'n': 'V6.6, the Voice tab without the server (#950)', 'o': 'V6.6, the Voice tab without the server (#950)'}[ROUND], where + ('' if src in UI else '; not the screen'), expected.strip(), ('In the browser: ' if src in UI else 'Asked the rules or the database directly for: ') + steps.strip(), f'{len(checks) - len(bad)} of {len(checks)} checks as expected' + ('. Not: ' + ' / '.join(re.sub(r'\s+', ' ', b).strip()[:160] for b in bad[:6]) if bad else ''), 'FAIL' if bad else 'PASS', d[0] if bad else '', f'{L}/evidence/{src}.txt' + (''.join(f'; {L}/evidence/{x}.{EXT}' for x in SHOTS.get(src, ('bar-320', 'bar-320-large', 'bar-430-Feedback', 'record-pressed'))) if src in UI else ''), d[1] if bad else '', sha])
if ROUND in 'ijkl':
    P = 'V6.6, acceptance, last commit before main' if ROUND == 'i' else 'V6.6, acceptance, the last train #948' if ROUND == 'j' else 'V6.6, acceptance, the last commit of #948'
    out += [[f'{PRE}-page-password', '10-V6.6-CHANGES 12.15; 15034, 15035, 15041', 'Coach', P, 'Rules of the tests, whole specs; not the screen', 'testing/v6/page.spec.ts and password.spec.ts pass whole', 'npx playwright test -c playwright.v6.config.ts', '60 of 60 tests', 'PASS', '', f'{L}/evidence/page-password.txt', '', SHA]] + [
        [f'{PRE}-P361-{n}', f'10-V6.6-CHANGES 12.{ref}', 'Coach, parent', P, where, want, f'The probes of P361 run again by P363: {f}', got, 'PASS', '', '; '.join(f'{L}/evidence/{e}' for e in ev), '', SHA] for n, ref, where, want, f, got, ev in (
            ('rights', '8', 'Disposable local database', 'Owner, admin, other coach and parent read nothing of My teaching and Recordings', 'bc, retest', '2 of 2 tests, no broken check', ('p361/b-rights.txt', 'p361/b-retest.txt')),
            ('pictures', '9', 'Disposable local database', 'Only the right parent; taken back, it stops', 'pictures', 'As in P361’s own round: the known spelling (15162), words taken over from a video (ruled, 15161)', ('p361/ce-pictures.txt',)),
            ('ai', '10', 'Edge Function code with a stand-in service', 'Hidden names, dropped answers, nothing sent without the coach', 'said, d-ai, d-ai2, d-ai3', '17 of 17 tests; the known limits 15150 to 15157', ('p361/d-ai.txt', 'p361/d-ai-retest3.txt')),
            ('app', '3, 4, 5', 'The built app in Chromium, answers from fixtures', 'No sound, picture or word of a video leaves or stays; no controls', 'record, review, pages, cache, unfinished, child', '13 of 14 tests; the one is the limit P361 stated: a name broken by a point (Z.oya)', ('p361/app-record.txt', 'p361/Q361-A07--saved-the-video-is-gone.jpg', 'p361/Q361-A13--video-no-controls.jpg')),
            ('tabs', '4', 'The app in Chromium, sign-in shared over tabs', 'A sign-out reaches the other tab', 'tabs', '3 of 3 tests', ('p361/app-tabs.txt', 'p361/Q361-A12--other-tab-after-sign-out.jpg')))]
if ROUND == 'h':
    P = 'V6.6, acceptance, head of #945'
    out += [['Q363B-password', '10-V6.6-CHANGES 12.15; testing/v6/password.spec.ts:68', 'Coach', P, 'The app in Chromium, answers from fixtures', 'The page of the link and its save stay with the link', 'Open the reset link, type, somebody else signs in to this browser, come back to the tab', 'The tab opens again as the other person; the page is gone, 6 of 6 times', 'FAIL', 'QA-DEF-15034', f'{L}/evidence/password.txt', 'S3', SHA],
            ['Q363B-names', '10-V6.6-CHANGES 12.7; V6-SHT-34', 'Coach', P, 'Rules through the class review; not the screen', 'A child called Diya is asked about only where the word is unclear', 'P360, review-names: five sentences', '5 of 5 checks as expected', 'PASS', '', f'{L}/evidence/review-names.txt', '', SHA]]
if ROUND in 'no': out.append([f'{PRE}-D9-review-offline', '10-V6.6-CHANGES 4.7; QA-DEF-15112', 'Coach', 'V6.6, the Voice tab without the server (#950)', 'The built app in Chromium, answers from fixtures', 'A silent phone store: the older unfinished review is not lost and is offered again', 'P360, review-offline, D9: the store answers late or not for 16 seconds', '9 of 9 checks as expected', 'PASS', '', f'{L}/evidence/review-offline-D9.txt', '', SHA])
with open(f'{L}/RESULTS.csv', 'w', newline='') as f:
    w = csv.writer(f); w.writerow('row_id plan_ref persona phase surface expected_before_run steps actual status reason_if_not_pass evidence severity_guess build_sha'.split()); w.writerows(out)
print(len(out), collections.Counter(r[8] for r in out)); print([r[0] for r in out if r[8] == 'FAIL'])
