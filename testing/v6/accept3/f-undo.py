"""P303, second round, 14442 by REST: a later publish undone, then back to the first wording (0), a version that does not exist, and a coach. Local services only; ends on the shipped wording."""
from seed import *
def T(n, ok, saw): print('ok  ' if ok else 'FAIL', n, json.dumps(saw, ensure_ascii=False, default=str)[:260])
A = U(mail('fb2'), True); sql(f"insert into coach_private.provider_admins(user_id) values('{A.id}')"); C = coach('fb2c', 'Meera'); K = 'app|fees.paid'
last = lambda: http('GET', '/rest/v1/library_release?select=version,copy&order=version.desc&limit=1', C.tok)[1][0]
v0 = last(); l = next(x for x in must(A.rpc('library_copy_list')) if x['id'] == K); shipped = l['options'][l['live'] - 1]
must(A.rpc('library_copy_save', p_id=K, p_options=[shipped, 'Paid in full'], p_live=2, p_seen=l['at'])); must(A.rpc('library_copy_publish', p_note='q303')); v1 = last(); T('14442 a later change arrives', v1['copy'][K] == 'Paid in full' and v0['copy'][K] == shipped, [shipped, v1['copy'][K]])
T('14442 a coach cannot undo', C.rpc('library_copy_restore', p_version=0)[0] == 403, last()['version']); T('14442 a version that is not there', A.rpc('library_copy_restore', p_version=777)[0] == 400, 'refused'); T('14442 a negative version', A.rpc('library_copy_restore', p_version=-1)[0] == 400, 'refused')
must(A.rpc('library_copy_restore', p_version=v0['version'])); v2 = last(); T('14442 the later publish is undone', v2['copy'] == v0['copy'], v2['version'])
must(A.rpc('library_copy_restore', p_version=v1['version'])); T('14442 an undo can be undone', last()['copy'][K] == 'Paid in full', last()['version']); must(A.rpc('library_copy_restore', p_version=0)); v3 = last(); T('14442 back to the wording that came with the app', v3['copy'][K] == shipped and len(v3['copy']) == len(v0['copy']), [v3['version'], len(v3['copy'])])
