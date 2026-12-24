"""Lane RVA: writes the sentences and names of rtu-everyday.check.ts and rtq-words.check.ts, and the cases of rva_hard.py, as files for rva-everyday.check.ts."""
import json, re, sys
sys.dont_write_bytecode = True
sys.path.insert(0, '/home/user/Parent-plus-/testing/v6/w7')
import rva_hard
H = '/home/user/Parent-plus-/testing/v6/w7/'
D = '/tmp/w7/rva/'
a = open(H + 'rtu-everyday.check.ts', encoding='utf8').read()
s = open(H + 'rtq-words.check.ts', encoding='utf8').read()


def lists(text, start, end):
    part = text[text.index(start):text.index(end)]
    out = {}
    for m in re.finditer(r"(?:'([^'\n]+)'|(\w+)): \[(.*?)\]", part, re.S):
        out[m.group(1) or m.group(2)] = [x.replace("\\'", "'") for x in re.findall(r"'((?:[^'\\]|\\.)*)'", m.group(3))]
    return out


T = lists(a, 'const T:', '/** English |')
C = lists(a, 'const C:', 'const COL')
SAY = lists(s, 'const SAY', 'const lit')
N = {m.group(1): m.group(2).split(',') for m in re.finditer(r"(\w+): '([^']*)'", s[s.index('const NAMES'):s.index('const SAY')])}
classes = {k: [x.split('|') for x in v] for k, v in C.items()}
classes['class 3'] = [list(x) for x in zip(N['English'], N['Hindi'], N['Gujarati'], N['Tamil'])]
say = {k: T[k] + SAY.get(k, []) for k in T}
json.dump({'say': say, 'classes': classes}, open(D + 'everyday.json', 'w', encoding='utf8'), ensure_ascii=False)
json.dump([dict(t=x[3], n=x[1], o=x[2]) for x in rva_hard.C], open(D + 'hard.json', 'w', encoding='utf8'), ensure_ascii=False)
print({k: len(v) for k, v in say.items()}, {k: len(v) for k, v in classes.items()})
