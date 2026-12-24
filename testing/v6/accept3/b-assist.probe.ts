// P303-B: kind 11, an assistant with a class given by the owner (rows through the API only); what opens, and the register.
import { test } from '@playwright/test';
import { check, make, phone, shot, signIn, sql, words } from './b-kit';
type P = { email: string; id: string; ac: string };
test('assistant', async ({ browser }) => {
  const s = make<Record<string, P> & { r: unknown }>('b-as', "o=coach('b-ao','Rekha Shah',('dance',)); b=batch(o,'Sunrise'); c=batch(o,'Moonlight'); one(o,b,'-10 min'); one(o,c,'3 hours'); [kid(o,n,[b]) for n in ('Asha Test','Vir Test')]; kid(o,'Moon Test',[c]); a=U(mail('b-aa'),True); a.ac=o.ac; inv=must(o.rpc('create_assistant_invite',target_academy=o.ac,batch_ids=[b])); inv=inv[0] if isinstance(inv,list) else inv; tok=inv if isinstance(inv,str) else inv.get('invite_token') or inv.get('token'); r=a.rpc('redeem_assistant_invite',invite_token=tok); acc=a.rpc('assistant_my_access'); out(OUT,o=o,a=a,r=[inv,r,acc])");
  check('PER11 rows', true, s.r); const p = await phone(browser); await signIn(p, s.a.email); await p.waitForTimeout(7000); const w = await words(p); await shot(p, 'per11'); check('PER11 opens on the given class', /Sunrise/.test(w) && !/Moonlight|Moon Test/.test(w), w.slice(0, 600));
  // One fact changed: the owner takes the access away.
  make('b-asr', `from priv_api import U\no=U('${s.o.email}'); a=must(o.rpc('list_assistants',target_academy='${s.o.ac}')); must(o.rpc('revoke_assistant',target_assistant=a[0]['id'])); out(OUT,a=a)`); await p.reload(); await p.waitForTimeout(6000); const w2 = await words(p); await shot(p, 'per11-b'); check('PER11 access taken away', !/Sunrise/.test(w2), w2.slice(0, 400));
});
