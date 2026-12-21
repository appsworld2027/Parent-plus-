#!/usr/bin/env python3
"""Q7 scenario completeness: coverage matrix (feature x test type), gap fill, S-01..S-46 trace.

Usage:
  python3 docs/archive/scripts/q7_coverage.py matrix OUT.csv   # from testing/test-pack/scenarios.csv
  python3 docs/archive/scripts/q7_coverage.py fill            # add NOT RUN scenarios + TEST_DATA rows for empty cells
  python3 docs/archive/scripts/q7_coverage.py trace           # add S-xx scenarios where missing, write testing/test-pack/S_TRACE.csv
Classification is keyword-based on test_type (and, for wording/responsive/empty-large/privacy, on scenario text).
"""
import csv, re, sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
PACK = ROOT / 'testing/test-pack/scenarios.csv'
PRODUCT = ROOT / 'docs/product'
NA_OUT = ROOT / 'testing/archive/2026-12-05/Q7-not-applicable.csv'
TYPES = ['functional', 'negative', 'boundary', 'permissions', 'privacy', 'security', 'data integrity', 'resilience',
         'empty/loading/large', 'accessibility', 'responsive', 'performance', 'concurrency', 'integration', 'wording',
         'regression', 'recovery']
TYPE_RULES = {  # matched against test_type (lower case)
    'functional': r'functional|happy|smoke|acceptance|unit|component|e2e|browser|usability|ui state',
    'negative': r'negative|validation',
    'boundary': r'boundary',
    'permissions': r'permission|authori|role',
    'privacy': r'privacy',
    'security': r'security',
    'data integrity': r'data integrity|database|disposable|pglite|rls',
    'resilience': r'reliab|failure|resilien|observab',
    'empty/loading/large': r'empty|loading|large',
    'accessibility': r'accessib',
    'responsive': r'responsive|compatib|device|390',
    'performance': r'perform',
    'concurrency': r'concurren',
    'integration': r'integration',
    'wording': r'wording|locali|visual',
    'regression': r'regression',
    'recovery': r'recover',
}
TEXT_RULES = {  # matched against the scenario's test_type+steps+expected text
    'privacy': r'\bprivacy\b|other famil|another famil|not visible to',
    'empty/loading/large': r'\bempty state\b|\bloading\b|large data|\b(500|1000|200) (children|rows|records)',
    'responsive': r'390|phone width|mobile width|responsive',
    'wording': r'\bwording\b|\bcopy\b|plain language|exact text',
    'recovery': r'\bretry\b|recover',
}
# Presentation-only features: no own data writes.
PRESENTATION = {'coach-plus-restyle', 'coach-v3-screens', 'coach-v3-menu-toast', 'coach-v3-topbar-today-tiles',
                'coach-v3-nav-today'}
NA_REASON = 'Presentation-only feature: it renders existing data and makes no writes of its own, so this risk is covered by the owning data feature'


def read(p):
    with open(p, newline='', encoding='utf-8') as f:
        return list(csv.DictReader(f))


def write(p, cols, rows):
    p.parent.mkdir(parents=True, exist_ok=True)
    with open(p, 'w', newline='', encoding='utf-8') as f:
        w = csv.DictWriter(f, fieldnames=cols, lineterminator='\n')
        w.writeheader()
        w.writerows(rows)


def classify(r):
    tt = r['test_type'].lower()
    text = ' '.join([r['test_type'], r.get('steps', ''), r.get('expected_result', '')]).lower()
    out = {t for t, rx in TYPE_RULES.items() if re.search(rx, tt)}
    out |= {t for t, rx in TEXT_RULES.items() if re.search(rx, text)}
    return out


def not_applicable(feature):
    if feature in PRESENTATION:
        return {t: NA_REASON for t in ('concurrency', 'data integrity', 'security', 'integration')}
    if feature == 'core-shell-diagnostics':
        return {'concurrency': 'Diagnostics panel is read-only per device; no shared record two users can change'}
    return {}


def matrix(out):
    rows = read(PACK)
    feats = {}
    for r in rows:
        f = feats.setdefault(r['feature'], {'area': r['area'], **{t: 0 for t in TYPES}})
        for t in classify(r):
            f[t] += 1
    res, empty, na_cells = [], 0, 0
    for name, f in sorted(feats.items()):
        na = not_applicable(name)
        row = {'feature': name, 'area': f['area']}
        for t in TYPES:
            if f[t]:
                row[t] = f[t]
            elif t in na:
                row[t] = 'N/A'; na_cells += 1
            else:
                row[t] = 0; empty += 1
        res.append(row)
    write(Path(out), ['feature', 'area'] + TYPES, res)
    print(f'features={len(feats)} scenarios={len(rows)} empty_cells={empty} na_cells={na_cells}')
    return feats


TEMPLATES = {
    'functional': ('Functional', 'Open {title} and complete its main action once with the sample record', 'The action completes, the result shows on screen and stays after reload'),
    'negative': ('Negative', 'In {title}, submit with a required value missing, then with an invalid value (letters in a number field, a past date where a future one is needed)', 'Each attempt is refused with a plain message next to the field; nothing is saved'),
    'boundary': ('Boundary', 'In {title}, enter values at and just past each limit (empty, 1 character, maximum length, maximum+1; 0 and the largest allowed count)', 'Values at the limit are accepted; values past it are refused with a message; no crash or silent truncation'),
    'permissions': ('Permissions', 'Open {title} as a role without rights (assistant coach, parent, signed-out visitor) and try the main action directly by URL', 'Access is refused and nothing is shown or changed; the allowed role still succeeds'),
    'privacy': ('Privacy', 'As Coach of academy A open {title}; then as a parent of family B open the matching parent view', 'Only records of the signed-in academy or family appear; no other family\'s child name, phone or note is visible'),
    'security': ('Security', 'In {title}, enter <script>alert(1)</script>, a 5,000-character string and a SQL quote \' OR 1=1 -- in each text field; replay the request with another academy id', 'Text is stored and shown as plain text, nothing runs; oversized input refused; cross-academy request refused by the server'),
    'data integrity': ('Data integrity', 'In {title}, save a record, edit it, reload on a second device', 'Exactly one record exists with the latest values; counts and totals match the list; no orphan or duplicate rows'),
    'resilience': ('Resilience', 'In {title}, turn the network off (or make the backend return an error) during save, then turn it back on', 'A clear error shows with a retry; no half-saved record; no blank screen'),
    'empty/loading/large': ('Empty/loading/large', 'Open {title} with no records, on a slow connection, and with a large fictional set (200 children or 500 records)', 'Empty state explains what to do next; loading indicator shows and controls are disabled while busy; the large list scrolls and stays usable'),
    'accessibility': ('Accessibility', 'Use {title} with a screen reader and keyboard only, at 200% text size', 'Every control has a name and role, focus order follows the screen, text is not clipped, contrast meets WCAG AA'),
    'responsive': ('Responsive', 'Open {title} at 390x844 (phone) and 1280x800 (desktop)', 'No horizontal scroll, no overlapping or cut-off controls; main action reachable at both sizes'),
    'performance': ('Performance', 'Open {title} with the large fictional data set and time the first useful screen and the main action', 'Screen usable within 3 seconds; the action confirms within 2 seconds on the test environment'),
    'concurrency': ('Concurrency', 'Open {title} on two devices as the same coach (or coach and assistant) and change the same record at the same time; double tap the save button', 'One consistent result is kept and the other device is told or refreshed; a double tap saves once'),
    'integration': ('Integration', 'Complete the main action in {title}, then open the connected screens (Today, the parent app and any message or notification it feeds)', 'The change appears in every connected screen once and families affected by it are told, per the prototype'),
    'wording': ('Wording', 'Read every label, message, empty state and error in {title}', 'Plain, kind wording matching prototype v4 copy; no jargon, no internal ids, no blame or promise language'),
    'regression': ('Regression', 'After the latest change, repeat the main {title} journey and its previously fixed defects', 'Behaviour is unchanged from the last accepted run; earlier fixed defects stay fixed'),
    'recovery': ('Recovery', 'In {title}, close the app mid-way (or sign out and back in), then return', 'Unsaved input is kept or the user is told it was not saved; saved data is intact; the user can finish the action'),
}


def title_of(rows, feature):
    h = rows[0]['feature_hierarchy'] if rows else ''
    return h.split('>')[-1].strip() or feature


def append(path, cols, new):
    rows = read(path)
    write(path, cols, rows + new)


def fill():
    pack = read(PACK)
    have = {}
    for r in pack:
        have.setdefault(r['feature'], set()).update(classify(r))
    na_rows, added = [], 0
    for sp in sorted(PRODUCT.glob('*/SCENARIOS.csv')):
        feature = sp.parent.name
        src = read(sp)
        cols = list(src[0].keys()) if src else None
        if not cols:
            continue
        ids = {r['test_id'] for r in src}
        if any(i.startswith(f'{feature}-Q7-') for i in ids):
            continue
        na = not_applicable(feature)
        for t, why in na.items():
            na_rows.append({'feature': feature, 'test_type': t, 'reason': why})
        title, new = title_of(src, feature), []
        missing = [t for t in TYPES if t not in have.get(feature, set()) and t not in na]
        for n, t in enumerate(missing, 1):
            label, steps, exp = TEMPLATES[t]
            r = {c: '' for c in cols}
            r.update(test_id=f'{feature}-Q7-{n:03d}', feature_hierarchy=src[0]['feature_hierarchy'], test_type=label,
                     preconditions=f'[P1] [Basis: General quality bar] Test environment only; fictional data from TEST_DATA ({feature}-D-Q7). Added by Q7 coverage gap fill 5 Dec 2026; check prototype v4 and ACCEPTANCE.md before filing a defect.',
                     steps=steps.format(title=title), input=f'See TEST_DATA {feature}-D-Q7', expected_result=exp, status='NOT RUN')
            new.append(r)
        if new:
            append(sp, cols, new)
            dp = sp.parent / 'TEST_DATA.csv'
            drows = read(dp)
            dcols = list(drows[0].keys())
            d = {c: '' for c in dcols}
            d.update(data_id=f'{feature}-D-Q7', feature=feature, category='Q7 gap fill', field='Sample record',
                     input_value='Fictional Coach Meera; academy Fictional Clay Studio; child Fictional Anaya (age 9); parent parent-q7@example.test',
                     how_to_build_value='Large set: 200 fictional children named Fictional Child 001..200; long text: repeat "a" 5,000 times',
                     expected_handling='Per the Q7 scenario expected result', persona='Coach', setup='Test environment only; created by the run and removed after')
            write(dp, dcols, drows + [d])
            added += len(new)
    if na_rows:
        write(NA_OUT, ['feature', 'test_type', 'reason'], na_rows)
    print(f'added={added} na={len(na_rows)}')


S_FEATURE = {'S-01': 'login-signup-password-rules', 'S-02': 'login-signin-verification', 'S-15': 'repeating-classes',
             'S-17': 'core-classes-attendance', 'S-18': 'coach-spotlight', 'S-19': 'coach-w1-voice-feedback',
             'S-20': 'coach-w1-voice-feedback', 'S-21': 'coach-w1-voice-feedback', 'S-22': 'coach-w1-voice-feedback',
             'S-23': 'coach-w1-voice-feedback', 'S-24': 'coach-w1-voice-feedback', 'S-25': 'coach-w1-voice-feedback',
             'S-26': 'core-class-media', 'S-33': 'cancel-reason', 'S-34': 'schedule-changes', 'S-35': 'makeup-classes',
             'S-37': 'kind-checkins', 'S-38': 'parent-messages', 'S-39': 'class-announcements', 'S-43': 'support-cases',
             'S-44': 'safety-notes', 'S-45': 'account-export-closure', 'S-46': 'login-signout-change-password',
             'S-03': 'quick-start-safety-card'}


def gwt(md):
    g = {k: ' '.join(re.findall(rf'\*\*{k}\*\*\s*(.+)', md)) for k in ('Given', 'When', 'Then')}
    return g


def trace():
    reg = [r for r in read(ROOT / 'testing/v4/REGISTER.csv') if r['id'].startswith('S-')]
    pack = read(PACK)
    out = []
    for s in reg:
        sid = s['id']
        hits = [r['test_id'] for r in pack if re.search(rf'\b{sid}\b', ' '.join(r.values()))]
        tid = None
        if not hits:
            feature = S_FEATURE[sid]
            sp = PRODUCT / feature / 'SCENARIOS.csv'
            src = read(sp)
            tid = f'{feature}-V4-{sid}'
            if tid not in {r['test_id'] for r in src}:
                md = (ROOT / s['spec_file']).read_text(encoding='utf-8')
                g = gwt(md)
                r = {c: '' for c in src[0].keys()}
                r.update(test_id=tid, feature_hierarchy=src[0]['feature_hierarchy'], test_type='Functional',
                         preconditions=f'[P0] [Basis: Spec] V4 scenario {sid} ({s["title"]}); spec {s["spec_file"]}; prototype docs/product/coach-plus-pm-pack/prototype/coach-plus-prototype-v4.html. Test environment only; fictional data. Given {g["Given"]}',
                         steps=g['When'] or s['title'], input=f'Fixtures in {s["spec_file"]}', expected_result=g['Then'] or s['title'], status='NOT RUN')
                write(sp, list(src[0].keys()), src + [r])
            hits = [tid]
        out.append({'s_id': sid, 'title': s['title'], 'spec_file': s['spec_file'], 'pack_test_ids': ';'.join(hits),
                    'count': len(hits), 'added_by_q7': 'yes' if tid else 'no'})
    write(ROOT / 'testing/test-pack/S_TRACE.csv', ['s_id', 'title', 'spec_file', 'pack_test_ids', 'count', 'added_by_q7'], out)
    print(f"traced={sum(1 for o in out if o['count'])}/{len(out)} added={sum(1 for o in out if o['added_by_q7']=='yes')}")


if __name__ == '__main__':
    cmd = sys.argv[1]
    if cmd == 'matrix':
        matrix(sys.argv[2])
    elif cmd == 'fill':
        fill()
    elif cmd == 'trace':
        trace()
