// P303 tester C: the 54 screens of TRACE.csv, how each is reached from Today, and the network each is met with (V6-R-33, V6-R-45, V6-R-47).
import { appendFileSync } from 'node:fs';
import type { BrowserContext, Page } from '@playwright/test';
import { b, make, OUT, shot, sql, tab } from './kit';
export type Net = 'ok' | 'hang' | '500' | 'offline';
/** One switch for every read and write of a page's context. Sign-in itself stays open, so what is seen is the screen, not the sign-in. */
export async function network(c: BrowserContext) { const s = { mode: 'ok' as Net, asked: 0 };
  await c.route(/^https:\/\/127\.0\.0\.1:54322\/(rest|functions|storage)\//, async r => { if (s.mode !== 'ok') s.asked++; if (s.mode === 'hang') return; if (s.mode === '500') return r.fulfill({ status: 500, contentType: 'application/json', headers: { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*' }, body: '{"message":"Fictional failure"}' }); await r.continue().catch(() => undefined); });
  return { set: async (m: Net) => { s.mode = m; await c.setOffline(m === 'offline'); }, asked: () => s.asked, zero: () => { s.asked = 0; } }; }
export type Full = { o: { email: string; id: string; ac: string }; l: { email: string }; e: { email: string }; tok: string; inv: string; tok0: string };
/** o: everything there; l: a class is running; e: nothing yet. */
export const seedStates = (n: string) => make<Full>(n, `
o=coach('${n}o','Meera',('drawing',)); b=batch(o,'Evening Group'); c=batch(o,'Weekend Art'); weekly(o,b,[1,2,3,4,5,6,7],'17:00',45,back=20); weekly(o,c,[6,7],'10:00'); must(http('PATCH','/rest/v1/batches?id=eq.'+b,o.tok,{'show_on_page':True}))
ks=[kid(o,x,[b],age=a) for x,a in (('Rohan Mehta',7),('Zoya Khan',8),('Isha Nair',9))]; P=parent(o,'${n}p',[(ks[0],'Rohan')]); inv=invited(o,'${n}i','Ravi',c)
must(o.rpc('save_coach_page',p_activity='Drawing',p_about='We draw together every week and learn colours.',p_age_group='6-9',p_area='Mylapore, Chennai',p_price_note='')); must(o.rpc('publish_coach_page')); tok=o.rpc('get_my_coach_page')[1]['token']
Anon().rpc('submit_page_enquiry',p_ref=tok,parent_in='Farida',age_in=7,phone_in='+919800012345',message_in='Is there a Saturday class?')
w=must(o.rpc('create_coach_invite',target_academy=o.ac,batch_id_in=c)); tk=w.get('token') or w.get('invite_token')
l=coach('${n}l','Anil',('football',),'M'); d=batch(l,'Evening Group'); one(l,d,'-5 minutes',55); weekly(l,d,[1,2,3,4,5,6,7],'17:00',45); kid(l,'Rohan Mehta',[d])
e=coach('${n}e','Tara',('gymnastics',)); prefs(e); sql(f"update coach_onboarding set step='done' where user_id='{e.id}'") if False else None
out(OUT,o=o,l=l,e=e,tok=tok,inv=tk,tok0='0'*64)`);
type Go = (p: Page) => Promise<unknown>;
const t = (n: string): Go => p => tab(p, n), press = (n: string | RegExp): Go => p => b(p, n).first().click(), say = (n: string): Go => p => p.getByText(n, { exact: true }).first().click();
const growth = press(/^Growth/), menu = press('Menu'), kit = [menu, press(/Marketing kit/)], cls = [t('Classes'), press(/^Open Evening Group/)];
/** [number, name, test id, account, steps; the last one opens the screen]. */
export const INSIDE: [number, string, 'o' | 'l', Go[]][] = [
  [15, 'today', 'o', []], [16, 'plan', 'o', [say('Next class')]], [17, 'prep', 'o', [say('Next class'), press(/Make it your own/)]], [18, 'try', 'o', [press('Try this today')]], [19, 'ideas', 'o', [press('Explore Class Activities')]], [20, 'roadmap', 'o', [press(/Explore →|Open →/)]],
  [21, 'classes', 'o', [t('Classes')]], [22, 'class', 'o', cls], [23, 'cancel', 'o', [async p => { await p.evaluate(() => history.replaceState(null, '', '?v6change')); }, t('Classes')]], [24, 'attendance', 'l', [press(/Mark attendance/)]],
  [25, 'students', 'o', [t('Students')]], [26, 'addstudents', 'o', [t('Students'), press(/Add students/)]], [27, 'student', 'o', [t('Students'), say('Rohan Mehta')]], [28, 'feedback', 'o', [t('Feedback')]],
  [29, 'review', 'o', [t('Feedback'), press('⌨ Type'), async p => { await p.getByLabel('Write feedback').fill('We painted a river.'); }, press('Preview message')]],
  [9, 'personalise', 'o', [press(/Personalize/)]], [31, 'library', 'o', [press(/Personalize/), press(/full library/i)]],
  [32, 'kit', 'o', kit], [33, 'card', 'o', [...kit, press(/Digital card/)]], [34, 'qr', 'o', [...kit, press(/QR code/)]], [35, 'wa', 'o', [...kit, press(/WhatsApp kit/)]], [36, 'brochure', 'o', [...kit, press(/Brochure/)]], [37, 'creative', 'o', [...kit, press(/Poster/)]], [38, 'share', 'o', [...kit, press(/Create & share/)]], [39, 'page', 'o', [menu, press(/Your page|coaching page/i)]],
  [40, 'growth', 'o', [growth]], [41, 'glance', 'o', [growth, press(/at a glance/i)]], [42, 'observe', 'o', [growth, press(/schedule observations/i)]], [43, 'sim', 'o', [growth, press(/growth simulator/i)]], [44, 'opps', 'o', [growth, press(/expansion opportunities/i)]],
  [45, 'inbox', 'o', [menu, press(/Enquiries/)]], [46, 'menu', 'o', [menu]], [47, 'fees', 'o', [menu, press(/Fees/)]], [48, 'academy', 'o', [menu, press(/Academy/)]], [49, 'settings', 'o', [menu, press(/Settings/)]], [50, 'notif', 'o', [press(/Notifications|waiting/i)]],
];
export type Row = { screen: string; name: string; state: string; reached: string; shows: string; controls: number; words: string };
export async function look(p: Page) { return p.evaluate(() => { const v = (e: Element) => { const r = (e as HTMLElement).getBoundingClientRect(); return r.width > 0 && r.height > 0; }, ids = [...document.querySelectorAll('[data-testid^=v6-]')].filter(v).map(e => e.getAttribute('data-testid')!.slice(3));
  const words = document.body.innerText.replace(/\s*\n\s*/g, ' | '); return { ids: [...new Set(ids)], shows: ['loading', 'error', 'empty', 'offline'].filter(x => ids.includes(x)).join('+') || 'content', controls: [...document.querySelectorAll('button,[role=button],a,input,textarea')].filter(v).length, words, title: document.title }; }); }
export const PARTS = ['loading', 'error', 'empty', 'offline', 'toast', 'confetti'];
export async function note(p: Page, n: number, name: string, state: string, picture = true): Promise<Row & { ids: string[] }> { const l = await look(p), r = { screen: `V6-SCR-${String(n).padStart(2, '0')}`, name, state, reached: l.ids.filter(x => !PARTS.includes(x)).join(' '), shows: l.shows, controls: l.controls, words: l.words, ids: l.ids };
  if (picture) await shot(p, `st-${state}-${String(n).padStart(2, '0')}-${name}`); appendFileSync(`${OUT}/states.jsonl`, JSON.stringify(r) + '\n'); return r; }
export { sql };
