"""P326: RESULTS.csv of the retests on c3c275f63 (Q326b) and the results in the defects' rows. Safe to run again. From the repository root."""
import csv, os, re
L = 'testing/results/2026-12-26/Q326b-v65-retests'; E = L + '/evidence/'; SHA = 'c3c275f63'; S = 'said-publish-share.txt'; P, F = 'PASS', 'FAIL'
D = [
('15002', 'Coach', '"Please verify your email address before continuing."; no celebration, page closed', P, '', [S], 'S3'),
('15003', 'Coach', 'WhatsApp, Instagram, Facebook and Copy each say "Publish your page to get a link to share." and lead to Your page; nothing opened, shared or copied', P, '', [S], 'S3'),
('15004', 'Coach', 'At 390 and 320 every tab can be pressed and read to its last word, for the coach and for a guest; Publish, Enquire and Ask can be pressed', P, '', [S, 'your-page-200.png'], 'S3'),
('15005', 'Coach', 'Share your page is right at 390 and 320. Left: the title "Libr…" at 320 (P317 has it)', F, 'the title of Library at 320 is left', ['200-library-320.png', 'said-bars.txt'], 'S4'),
('15006', 'Coach', 'As V6.5 draws it, allowed by ruling', P, '', ['said-bars.txt'], 'S4'),
('15007', 'Coach', 'Server error and page not readable: "We don\'t know yet if your page changed."; page readable: "not changed"', P, '', [S], 'S4'),
('15009', 'Coach', 'Whole at 320 and 360 by 812. At 320 and 360 by 640 the higher cards now reach under the button bar, in every subject: "Scan QR code" and half of "One tap to enquire" are out of sight. Before the repair both cards fitted there for drawing and phonetics', F, 'right at 812 high; at 640 high the words are now under the button bar', [S, 'ready-320x640.png', 'ready-320x812.png'], 'S4'),
]
with open(L + '/RESULTS.csv', 'w', newline='') as f:
    w = csv.writer(f, lineterminator='\n'); w.writerow('row_id,plan_ref,persona,phase,surface,expected_before_run,steps,actual,status,reason_if_not_pass,evidence,severity_guess,build_sha'.split(','))
    for d, who, act, st, why, ev, sev in D:
        for e in ev: assert os.path.exists(E + e), e
        w.writerow([f'Q326B-{d}', 'QA-DEF-' + d, who, 'Retest of repairs', 'Built app; publish and share on real local services', "The register's expected result: the fault does not happen", 'As in the register', act, st, f'QA-DEF-{d}: {why}' if why else '', '; '.join(E + e for e in ev), sev if st == F else '', SHA])
p = 'testing/QA_SESSION_STATE.md'; t = open(p).read()
for d, _, _, st, why, _, _ in D:
    def new(m): old = re.sub(r'; retested on ' + SHA + r' by P326.*$', '', m[2]).strip(); return m[1] + (f'Fixed, retested on {SHA} by P326' + (' (as V6.5 draws it, ruling of P314)' if d == '15006' else '') if st == P else f'{old}; retested on {SHA} by P326: {why}') + m[3]
    t, n = re.subn(r'^(\| QA-DEF-' + d + r' \|.*\| )([^|\n]+)( \|)$', new, t, flags=re.M); assert n == 1, (d, n)
open(p, 'w').write(t); print(len(D), 'rows')
