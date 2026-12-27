# P331: C5, asked by texts of my own (not P328's): python3 -I other-answers.py <port> <old db> <new db> [seed] [how many]. Fictional names only.
import sys, json, random, subprocess
port, old, new = sys.argv[1:4]; seed = int(sys.argv[4]) if len(sys.argv) > 4 else 1; many = int(sys.argv[5]) if len(sys.argv) > 5 else 6000
R = random.Random(seed); print('seed', seed)
NUM = 'zero oh one two three four five six seven eight nine shunya ek teen char paanch chhe saat aath nau zeero won tu too fore fiv siks sevn sevan ate nein nain double triple'.split()
RISK = ['near the mall','behind Om temple','opp. gym','close to metro','mandir ke paas','12/4','12 / 405','# 4','a-12','b-1234','3rd cross','12, main','sector no. 4','flat #3b','lane 5','swim lane 5','bowling lane no 2','wing c','blk d','12 the long road','560001','560 001','560-034','Rose Road','Main Road','rose road','Lake View Heights',
 'number 1','no.1','5-stars','4.8 rated','rated no','★★','⭐','toppers','most loved','ranked','guaranteed','20% off','90 % success','free demo','diwali offer','offers till','limited seats','enrol now','enrolment now','hurry','in-demand','30+ happy kids','30 students','up to 30 students','1–30 students','30 students per batch','30 students each','best in Pune','do your best in class','award winning','famous dance academy','trained over 30','only 3 spots','slots left','best yoga teacher','top class','favorite','first choice','certified',
 'a@b','insta','the gram','on signal','signal id','discord-','discord','snap x9','ab_c','www.x','http:','wa.me','x.in','a b c d','dot com','riya at mail dot com','riya (at) mail [dot] com','{at}','98765 43210','+91-98765-43210','98765','43210','9876543210','987 654 3210','500 600 700 800','s98765','o9876543l0','1o1','50s','2024 2025 2026','ninety','weight','one two three four five six','nine eight nine eight nine eight',
 'Kabir','kabir’s','K.a.b.i.r','k-a-b-i-r','Kabirs','Riya','रिया','रियाने','Teen','Tu','Mimi','A+B','x$','O\'Brien','Zoë','Zoe','Kаbir','Sai Ram','Sairam','Ann Lee']
ODD = ['\u200b','\u00a0','\u3000','\u2028','\u0301','\u202e','\ufe0f','\t','\n','\r\n','\x0b','\x01','\x02','\x03','\x1f','\x7f','\u0085','۹۸۷۶۵','９８７６５','９８７６５４３２１０','ｉｎｓｔａ','①','½','ﬁ','ǆ','İ','ı','ſ','K','ß','ẞ','Å','𝐊𝐚𝐛𝐢𝐫','🙂','👨‍👩‍👧','\ud7a3','\u1160','مرحبا','王','é','e\u0301']
PLAIN = 'we draw and paint a house at home every week with children who like colour please bring water it is fun attic dotted sixty often phone someone tone bone'.split()
def word():
    x = R.random(); return R.choice(RISK) if x < .42 else R.choice(NUM) if x < .6 else R.choice(ODD) if x < .7 else R.choice(PLAIN)
def flip(s):
    if ' ' in s and R.random() < .3: s = ''.join(R.choice(['\t', '\n', '  ', '\u00a0', '\r\n', ' ', ' ']) if c == ' ' else c for c in s)   # the white space inside a phrase too: without it one of my planted faults stayed unseen
    x = R.random()
    if x < .1: return s.upper()
    if x < .15: return s.title()
    if x < .22 and len(s) > 2: i = R.randrange(len(s)); return s[:i] + s[i+1:]
    if x < .28 and len(s) > 1: i = R.randrange(len(s)); return s[:i] + R.choice(ODD + [' ', '-', '.', '0', 'o', 'l']) + s[i:]
    return s
def text(n): return ''.join(flip(word()) + R.choice([' ']*7 + ['', '', '. ', ', ', '\n', '  ', '-', '/']) for _ in range(n))
NAMES = [None, [], ['Kabir'], ['Kabir', 'Riya Das', 'रिया', 'Teen Rao', 'Tu', 'Mimi (Mimi)', 'A+B', 'x$', "O'Brien", 'Zoë', 'Sai Ram', 'Ann Lee'], ['Name%d Family%d' % (i, i) for i in range(500)] + ['Kabir']]
qs = []
for i in range(many): qs.append(dict(t=text(R.choice([1, 1, 2, 2, 3, 4, 6, 9, 14])), r=R.choices(NAMES, [2, 4, 5, 8, .15])[0]))
for i in range(12): qs.append(dict(t=text(400), r=R.choice(NAMES[:4])))       # far longer than any field
for i in range(6): qs.append(dict(t=R.choice(['a ', '1 ', 'near ', 'x' , '. ', 'do ', '9']) * 3000, r=['Kabir']))
qs += [dict(t=t, r=['Kabir']) for t in (None, '', ' ', '\n', '\u200b', 'a', '1')]
for i in range(many // 8): qs.append(dict(v={R.choice('abcdefgh') + str(j): R.choice([text(R.choice([1, 1, 2, 3])), '98765', '43210', None, '', 'Kabir']) for j in range(R.randrange(8))}, r=R.choices(NAMES[:4])[0]))
Q = """select case when q ? 'v' then jsonb_build_array(coach_private.page_field_errors(q->'v', k), coach_private.faq_field_errors(q->'v', k), coach_private.clean_texts(array(select value from jsonb_each_text(q->'v') order by key), k))
 else jsonb_build_array(coach_private.public_text_error(q->>'t', k), coach_private.normalise_public_text(lower(coach_private.fold_text(q->>'t'))), coach_private.name_key(q->>'t'), coach_private.name_tidy(q->>'t'), to_jsonb(coach_private.name_words(q->>'t')), to_jsonb(coach_private.name_words(q->>'t', true)), coach_private.text_names_child(q->>'t', n, null)) end"""
order = list(range(len(qs)))
def ask(db, o):
    rows = '\n'.join(json.dumps(qs[i]).encode().hex() for i in o)
    s = "set jit=off;\ncreate temp table t(i serial, h text);\ncopy t(h) from stdin;\n%s\n\\.\nselect encode(convert_to((%s)::text,'UTF8'),'hex') from (select i, x q, case when jsonb_typeof(x->'r')='array' then array(select jsonb_array_elements_text(x->'r')) end n, case when jsonb_typeof(x->'r')='array' then coach_private.roster_tokens(array(select jsonb_array_elements_text(x->'r'))) end k from (select i, convert_from(decode(h,'hex'),'UTF8')::jsonb x from t) a) b order by i;\n" % (rows, Q)
    return subprocess.Popen(['psql','-X','-qAt','-v','ON_ERROR_STOP=1','-h','/tmp','-p',port,'-U','postgres','-d',db], stdin=subprocess.PIPE, stdout=subprocess.PIPE, stderr=subprocess.PIPE, text=True), s
import threading
turned = order[:]; R.shuffle(turned); got = {}
def go(name, db, o):
    p, s = ask(db, o); out, err = p.communicate(s)
    if p.returncode: sys.exit(print(name, err[:600]))
    a = out.rstrip('\n').split('\n'); assert len(a) == len(o), (len(a), len(o)); got[name] = {i: bytes.fromhex(x).decode() for i, x in zip(o, a)}
ts = [threading.Thread(target=go, args=x) for x in (('old', old, order), ('new', new, order), ('turned', new, turned))]   # the third: another order, another connection
[t.start() for t in ts]; [t.join() for t in ts]
kinds = {}
for i in order:
    if 't' in qs[i]: k = json.loads(got['old'][i])[0]; k = k['kind'] if k else 'clean'; kinds[k] = kinds.get(k, 0) + 1
wrong = [i for i in order if got['old'][i] != got['new'][i]]; other = [i for i in order if got['new'][i] != got['turned'][i]]
print(len(qs), 'questions', kinds, '| different', len(wrong), '| in another order', len(other))
for i in wrong[:3]: print(json.dumps(qs[i], ensure_ascii=False)[:300], '\n  old', got['old'][i][:300], '\n  new', got['new'][i][:300])
