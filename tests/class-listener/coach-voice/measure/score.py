# python score.py fix <tune.npy> <rule.json>      sets the thresholds on the voices of "tune" only
# python score.py show <file.npy> <rule.json>     counts with thresholds that are already fixed
import json, sys
import numpy as np

LENGTHS = ['3 to 5 s', '5 to 10 s', 'over 10 s']
OTHERS_AS_COACH, COACH_AS_OTHER = 0.02, 0.05        # aims on "tune"; the pass line (5% on unseen voices) is wider on purpose

def trials(rows):
    """One line for every stretch against every coach: coach, whose, same person, same sex, kind, length, language, scene, score."""
    t = []
    for c in rows:
        s = c['sample'].mean(0); s /= np.linalg.norm(s)
        for o in rows:
            if o['kind'] != c['kind']: continue
            for (l, g, sc), x in zip(o['what'], o['prints'] @ s): t.append((c['kind'] + c['who'], o is c, o['sex'] == c['sex'], c['kind'], l, g, sc, float(x)))
    return np.array(t, dtype=[('coach', 'U20'), ('own', bool), ('sex', bool), ('kind', 'U10'), ('length', 'U10'), ('lang', 'U3'), ('scene', 'U12'), ('score', float)])

def fix(t):
    """The stricter of real and computer voices, so that neither carries the other."""
    rule = {}
    for l in LENGTHS:
        a = t[t['length'] == l]; kinds = [a[a['kind'] == k] for k in ('real', 'computer')]
        coach = max(np.quantile(k['score'][~k['own']], 1 - OTHERS_AS_COACH) for k in kinds); other = min(np.quantile(k['score'][k['own']], COACH_AS_OTHER) for k in kinds)
        rule[l] = {'coach': round(float(coach), 3), 'other': round(float(min(other, coach)), 3)}
    return rule

def line(name, a, rule):
    c = np.array([rule[l]['coach'] for l in a['length']]); o = np.array([rule[l]['other'] for l in a['length']]); m = np.where(a['score'] >= c, 1, np.where(a['score'] < o, -1, 0)); own = a['own']
    p = lambda x, v: f'{100 * np.mean(x == v):5.1f}' if len(x) else '    -'
    print(f'| {name} | {own.sum()} | {p(m[own], 1)} | {p(m[own], 0)} | {p(m[own], -1)} | {(~own).sum()} | {p(m[~own], 1)} | {p(m[~own], 0)} | {p(m[~own], -1)} |'); return m

if __name__ == '__main__':
    what, f, r = sys.argv[1:4]; t = trials(np.load(f, allow_pickle=True))
    if what == 'fix': json.dump(fix(t), open(r, 'w'), indent=1)
    rule = json.load(open(r)); print(json.dumps(rule)); print('| | coach stretches | marked coach % | unsure % | other % | others stretches | marked coach % | unsure % | other % |\n|---|---|---|---|---|---|---|---|---|')
    m = line('All', t, rule)
    for col in ('length', 'kind', 'scene', 'lang'):
        for v in sorted(set(t[col]), key=str): line(v, t[t[col] == v], rule)
    line('others of the same sex only', t[t['own'] | t['sex']], rule)
    worst = [np.mean(m[(t['coach'] == c) & ~t['own']] == 1) for c in sorted(set(t['coach']))]
    print(f'Coaches with more than 5% of the others marked as them: {sum(w > .05 for w in worst)} of {len(worst)}, the worst {100 * max(worst):.0f}%')
    # With and without the marks: of what is shown as the coach's, how much is somebody else's, when 6 of 10 stretches are the coach's?
    own, oth = np.mean(m[t['own']] == 1), np.mean(m[~t['own']] == 1); print(f"Shown as the coach's but somebody else's: without marks 40%, with marks {100 * .4 * oth / (.4 * oth + .6 * own):.1f}%")
    d = np.sort(t['score'][t['own']]), np.sort(t['score'][~t['own']]); x = np.linspace(-.2, 1, 1201); e = np.abs(np.searchsorted(d[0], x) / len(d[0]) - 1 + np.searchsorted(d[1], x) / len(d[1])); i = e.argmin(); print(f'Equal error {100 * np.searchsorted(d[0], x[i]) / len(d[0]):.1f}% (50% is chance)')
