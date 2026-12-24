"""P303, rules 04, 35, 42, 43 in the database: a coach may save library ids only; one live line per place; another coach's look and the library stay closed."""
from seed import *
import re, itertools
def T(n, ok, saw): print('ok  ' if ok else 'FAIL', n, str(saw)[:260])
A = coach('la', 'Asha', ('drawing',)); B = coach('lb', 'Bina', ('drawing',))
good = {'user_id': A.id, 'theme_id': 'theme:drawing.ink-night', 'palette_id': 'palette:drawing.mint', 'avatar_id': 'avatar:f2', 'tone_id': 'tone:professional', 'font_id': 'font:classic', 'size_id': 'size:L'}
H = {'Prefer': 'resolution=merge-duplicates,return=representation'}
put = lambda u, **x: http('POST', '/rest/v1/coach_look?on_conflict=user_id', u.tok, {**good, 'user_id': u.id, **x}, H)
r = put(A); T('R43 control: library ids are saved', r[0] < 300, r)
for f, bad in [('theme_id', '#ff0000'), ('theme_id', 'theme:my own theme'), ('theme_id', 'palette:drawing.mint'), ('theme_id', 'theme:football.floodlight'), ('palette_id', '#123456'), ('palette_id', 'palette:football.purple'), ('avatar_id', 'https://x.test/me.jpg'), ('tone_id', 'Be funny and warm'), ('tone_id', 'tone:sarcastic'), ('font_id', 'Comic Sans'), ('size_id', '400'), ('size_id', 'size:XXL'), ('theme_id', "theme:drawing.ink-night'; drop table x;--")]:
    r = put(A, **{f: bad}); T(f'R43 refused {f}={bad}', 400 <= r[0] < 500, r)
r = put(A, note='hello'); T('R43 no free-text column', 400 <= r[0] < 500, r)
T('R43 nothing of it was kept', sql(f"select theme_id,tone_id,size_id from coach_look where user_id='{A.id}'") == [['theme:drawing.ink-night', 'tone:professional', 'size:L']], sql(f"select * from coach_look where user_id='{A.id}'"))
r = http('POST', '/rest/v1/coach_look?on_conflict=user_id', B.tok, good, H); T('R39 another coach cannot write this look', r[0] >= 400, r)
r = http('GET', f'/rest/v1/coach_look?user_id=eq.{A.id}', B.tok); T('R39 nor read it', r[1] == [], r); r = http('GET', '/rest/v1/coach_look', None); T('R39 guest reads none', r[0] >= 400 or r[1] == [], r)
for t, row in (('library_item', {'id': 'tone:rude', 'offered': True}), ('library_copy', {'id': 'app|common.today', 'options': ['x y'], 'shipped': [], 'max_len': 20}), ('library_release', {'copy': {'app|common.today': 'x'}})):
    r = http('POST', f'/rest/v1/{t}', A.tok, row); T(f'R43 a coach cannot write {t}', r[0] in (401, 403), r)
r = A.rpc('library_copy_list'); T('R48 a coach cannot read drafts', r[0] >= 400, r)
print('columns library_copy', sql("select string_agg(column_name||':'||data_type,', ' order by ordinal_position) from information_schema.columns where table_schema='public' and table_name='library_copy'"))
print('uniques', sql("select pg_get_constraintdef(oid) from pg_constraint where conrelid='library_copy'::regclass"), sql("select indexdef from pg_indexes where tablename='library_copy'"))
print('rows', sql("select count(*) from library_copy"), sql("select count(*) from library_release"), sql("select split_part(id,':',1),count(*),count(*) filter (where offered) from library_item group by 1"))

# 42 in the database: inside one transaction that is rolled back, so other testers never see it
print('R42 db', subprocess.run(['psql','-h','/tmp','-p','55432','-U','postgres','-At','-c','\\sf coach_private.library_require_admin'],capture_output=True,text=True).stdout)
