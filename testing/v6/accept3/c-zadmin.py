"""P303 tester C, V6-R-48 by REST: only a founder admin may read, change, publish or undo wording; two admins never overwrite each other. Run it straight before c-zadmin.probe.ts; it publishes nothing."""
from seed import *
BAD = []
def check(i, ok, saw):
    print('ok  ' if ok else 'FAIL', i, json.dumps(saw, ensure_ascii=False, default=str)[:300]); ok or BAD.append(i)
CALLS = [('library_copy_list', {}), ('library_copy_history', {}), ('library_copy_publish', dict(p_note='x')), ('library_copy_restore', dict(p_version=1)), ('library_copy_save', dict(p_id='app|fees.paid', p_options=['Zz'], p_live=1, p_seen=None)), ('library_copy_sync', dict(rows=[{'id': 'app|zz.zz', 'options': ['Zz'], 'vars': [], 'max': 20}]))]
o = coach('rcoach', 'Meera'); b = batch(o, 'Evening Group'); k = kid(o, 'Zoya Khan', [b]); inv = invited(o, 'rinv', 'Ravi', b); adm = invited(o, 'radm', 'Asha', b, True); P = parent(o, 'rpar', [(k, 'Zoya')]); n = sql('select count(*) from library_release'), sql('select count(*) from library_copy')
for w, u in (('coach', o), ('academy administrator', adm), ('invited coach', inv), ('parent', P), ('guest', Anon())):
    r = {f: u.rpc(f, **a)[0] for f, a in CALLS}; check(f'R48 {w}: every wording function refused', all(s in (401, 403) for s in r.values()), r)
    t = [http('POST', '/rest/v1/library_release', u.tok, {'version': 999, 'copy': {'app|fees.paid': 'Zz'}})[0], http('PATCH', '/rest/v1/library_copy?id=eq.app|fees.paid', u.tok, {'live': 1})[0], u.get('library_copy')[0], http('DELETE', '/rest/v1/library_release?version=gt.0', u.tok)[0]]; check(f'R48 {w}: the tables refused', all(s in (401, 403) for s in t), t)
    check(f'R48 {w}: is not told to be an admin', u.rpc('library_admin_check')[1] is not True, u.rpc('library_admin_check'))
check('R48 nothing changed', n == (sql('select count(*) from library_release'), sql('select count(*) from library_copy')), n)
f = [U(mail('fa'), True), U(mail('fb'), True)]
for x in f: sql(f"insert into coach_private.provider_admins(user_id) values('{x.id}')")
check('R48 control: an admin is let in', f[0].rpc('library_admin_check')[1] is True and f[0].rpc('library_copy_list')[0] == 200, 'in')
rows = f[0].rpc('library_copy_list')[1]
if rows:
    l = next(x for x in rows if x['id'] == 'app|fees.paid'); a = dict(p_id=l['id'], p_options=l['options'], p_live=l['live']); r1 = f[0].rpc('library_copy_save', **a, p_seen=l['at']); r2 = f[1].rpc('library_copy_save', **a, p_seen=l['at']); check('R48 the second admin with an old copy is told, not obeyed', r1[0] == 200 and r2[0] >= 400 and 'Someone else' in json.dumps(r2[1]), [r1, r2])
for t in ('', ' x', 'a' * 401, '{nobody} x'):
    if rows: r = f[0].rpc('library_copy_save', p_id=l['id'], p_options=[t], p_live=1, p_seen=r1[1]['at']); check(f'R48 bad words refused: {t[:8]!r}', r[0] >= 400, r)
print('FAILED', BAD)
