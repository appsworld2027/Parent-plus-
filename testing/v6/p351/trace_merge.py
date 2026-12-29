"""P363: joins TRACE.csv by row and column while a merge stands: python3 testing/v6/p351/trace_merge.py. Where both sides changed a field, ours stays and it is printed; for evidence the parts of theirs that are missing come behind."""
import csv, io, subprocess
P = 'docs/product/coach-v6/TRACE.csv'; git = lambda *a: subprocess.check_output(['git', *a]).decode(); show = lambda r: git('show', f'{r}:{P}')
base, mine, text = show(git('merge-base', 'HEAD', 'MERGE_HEAD').split()[0]), show('HEAD'), show('MERGE_HEAD'); R = lambda t: list(csv.reader(io.StringIO(t, newline=''))); th = R(text); B, M = ({r[0]: r for r in R(t)} for t in (base, mine)); out = []
for t in th:
    m = M.get(t[0], t); b = B.get(t[0], m); n = []
    for col, x, y, z in zip(th[0], b, m, t):
        if y == x or y == z: n.append(z)
        elif z == x: n.append(y)
        elif col == 'evidence': n.append(';'.join(dict.fromkeys(y.split(';') + z.split(';'))))
        else: n.append(y); print(t[0], col, '\n  ours  ', y, '\n  theirs', z)
    out.append(n)
missing = [k for k in M if k not in {t[0] for t in th}]; assert not missing, missing
b = io.StringIO(newline=''); csv.writer(b, lineterminator='\r\n' if '\r\n' in text else '\n').writerows(out); open(P, 'w', newline='').write(b.getvalue())
