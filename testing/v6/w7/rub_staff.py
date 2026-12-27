"""Lane RUB: an administrator and an invited coach for the academy of rub_seed.py."""
import json
import rtj_kit as K
from rtj_kit import *
D='/tmp/claude-0/s/088294314898/scratchpad/rub/'; v=json.load(open(D+'main.json'))
class W(U):
    def __init__(s,e,new=False): super().__init__(re.sub(r'^rt[jf]-','rub-',e),new)
O=W(v['owner'])
def staff(n):
    u=W(f'rub-{n}{S}@example.test',True); i=must(O.rpc('create_coach_invite',target_academy=v['ac'],batch_id_in=v['b'])); print(n,u.rpc('v6_accept_invite',p_token=i.get('token') or i.get('invite_token'))[0]); u.rpc('coach_onboarding_set',p_step='launchpad'); return u
c=staff('coa'); a=staff('adm'); sql(f"update academy_staff set role='admin' where user_id='{a.id}'"); v.update(coach=c.email,admin=a.email); json.dump(v,open(D+'main.json','w')); print(sql(f"select role from academy_staff where academy_id='{v['ac']}'"))
