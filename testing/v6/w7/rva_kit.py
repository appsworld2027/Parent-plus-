"""Lane RVA: helpers (own accounts, starting with rva-). Local services only."""
import rtu_kit as T
from rtu_kit import *
D='/tmp/w7/rva/'
class W(V):
    def __init__(s,email,new=False): super().__init__(re.sub(r'^rt[jfu]-','rva-',email),new)
K.F.U=W; U=W
def save(n): open(D+n,'w').write('\n'.join(OUT)+'\n')
def spell(c,k,was,script,w): return c.rpc('v6_save_child_spelling',target_student=k,was=was,script_in=script,written_in=w)
def staff(O,b,n,admin=False):
    u=W(f'rva-{n}{S}@example.test',True); inv=must(O.rpc('create_coach_invite',target_academy=O.ac,batch_id_in=b)); must(u.rpc('v6_accept_invite',p_token=inv.get('token') or inv.get('invite_token')))
    if admin: sql(f"update academy_staff set role='admin' where user_id='{u.id}'")
    return u
