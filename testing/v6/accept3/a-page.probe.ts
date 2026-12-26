// P303 A: rule 30 (a draft until published, gone when taken off) and rule 44 (library words plus facts, earlier free text never shown). Screens and REST as a guest.
import { readFileSync } from 'node:fs';
import { test } from '@playwright/test';
import { b, check, home, into, kit, make, menu, phone, shot, sql, words, OUT } from './a-kit';
import { publishPage } from '../w7/real';
const RPC = [['public_coach_page_v2', 'p_ref'], ['v6_page_extra', 'p_ref'], ['get_shared_coach_faq_by_ref', 'p_ref'], ['get_page_batches_by_ref', 'p_ref'], ['get_shared_coach_page', 'p_token'], ['get_shared_coach_faq', 'p_token'], ['get_shared_page_batches', 'p_token']];
const guest = (refs: string[]) => make<Record<string, string>>('g', `g=Anon(); w={}\nfor r in ${JSON.stringify(refs)}:\n  for f,k in ${JSON.stringify(RPC)}:\n    x=g.rpc(f,**{k:r}); w[f+' '+r[:12]]=json.dumps(x,ensure_ascii=False)\nfor t in ('coach_pages','coach_look','batches','class_sessions','academies'):\n  w['table '+t]=json.dumps(g.get(t,'select=*&limit=2'))\nout(OUT,**w)`);
const empty = (w: Record<string, string>) => Object.entries(w).filter(([, v]) => !/^\[(200|204), (null|\[\]|""|\{\})\]$/.test(v) && !/^\[(401|403|404), /.test(v));
test('R30 draft, live, taken off', async ({ browser }) => {
  const s = make('a30', "o=coach('a30','Leela Nair',('phonetics',),'F'); b=batch(o,'Beginners'); weekly(o,b,[2,4],at='15:00'); kid(o,'Zubin Test',[b]); out(OUT,o=o)");
  const p = await phone(browser), g = await phone(browser); await into(p, s.o.email); await menu(p, 'Your page'); check('R30 starts as a draft', /YOUR PAGE \| Draft \| Publish/i.test(await words(p)), (await words(p)).slice(0, 380)); await shot(p, 'R30-draft');
  const col = sql("select string_agg(column_name,',') from information_schema.columns where table_name='coach_pages'"); check('columns', true, col); const row = () => sql(`select status,coalesce(token,''),coalesce(slug,'') from coach_pages where user_id='${s.o.id}'`)[0]?.split('\t') ?? ['none', '', ''];
  const before = row(); check('R30 guest gets nothing before', empty(guest([before[1] || s.o.id, before[2] || 'coach-leela', s.o.id, s.o.ac])).length === 0, [before, empty(guest([before[1] || s.o.id, before[2] || 'coach-leela', s.o.id, s.o.ac]))]);
  await publishPage(p); await p.getByText(/^Live · /).waitFor(); await p.waitForTimeout(500); await shot(p, 'R30-live'); const live = row(), at = [live[2], live[1]].filter(Boolean);
  const open = async (r: string) => { await g.goto('/c/' + r); await g.waitForTimeout(2200); return words(g); };
  for (const r of at) { const w = await open(r); check(`R30 live ${r.slice(0, 14)}`, /Leela|Enquire/i.test(w) && /Tue/.test(w), w.slice(0, 420)); } await shot(g, 'R30-guest-live'); const raw = guest(at); check('R30 REST live', empty(raw).length > 0 && !/Zubin|91980|@example/.test(JSON.stringify(raw)), empty(raw).map(x => x.join(' ').slice(0, 260)));
  await home(p); await menu(p, 'Your page'); await b(p, 'Unpublish').click(); await p.getByText('Draft', { exact: true }).waitFor(); await p.waitForTimeout(500);
  for (const r of at) { const w = await open(r); check(`R30 off ${r.slice(0, 14)}`, !/Leela|Tue|Enquire/i.test(w), w); } await shot(g, 'R30-guest-off'); check('R30 REST off', empty(guest(at)).length === 0, empty(guest(at)));
  await publishPage(p); await p.getByText(/^Live · /).waitFor(); await p.waitForTimeout(400); const anew = row(); check('R30 new link, old token dead', anew[1] !== live[1] && empty(guest([live[1]])).length === 0, [live[1].slice(0, 8), anew[1].slice(0, 8), anew[2]]);
});
test('R44 earlier free text', async ({ browser }) => {
  const FREE = ['Drawing and xylophone', 'Patient lessons with xylophone colours', 'Taught twenty years xylophone', 'Diploma xylophone', 'My way xylophone', 'Summer xylophone'];
  const s = make<Record<string, { email: string; id: string }> & { said: unknown }>('a44', `o=coach('a44','Rohan Sen',('drawing',),'M'); b=batch(o,'Beginners',150000); weekly(o,b,[1,3],at='15:00')
o.rpc('ensure_coach_page_draft',p_activity='Drawing',p_about='${FREE[1]}',p_age_group='6 to 10',p_area='Indiranagar',p_price_note='₹1,500 a month')
r=[o.rpc('save_coach_page_v2',p={'activity':'${FREE[0]}','about':'${FREE[1]}','age_group':'6 to 10','area':'Indiranagar','price_note':'₹1,500 a month','experience':'${FREE[2]}','qualifications':'${FREE[3]}','philosophy':'${FREE[4]}','teaching_modes':['home'],'programmes':[],'contact_channels':[]})]
out(OUT,o=o,said=r)`);
  check('R44 stored', true, [s.said, sql(`select * from coach_pages where user_id='${s.o.id}'`)[0]]);
  const p = await phone(browser), g = await phone(browser); await into(p, s.o.email); const free = /xylophone/i;
  await menu(p, 'Your page'); let w = await words(p); check('R44 page', !free.test(w) && /6 to 10/.test(w) && /Indiranagar/.test(w), w.slice(0, 400)); await shot(p, 'R44-page');
  await publishPage(p); await p.getByText(/^Live · /).waitFor(); await p.waitForTimeout(500); check('R44 after publish', true, (await words(p)).slice(0, 600));
  const row = sql(`select coalesce(token,''),coalesce(slug,'') from coach_pages where user_id='${s.o.id}'`)[0].split('\t'); await g.goto('/c/' + (row[1] || row[0])); await g.waitForTimeout(2200); w = await words(g); check('R44 guest', !free.test(w) && /6 to 10/.test(w), w.slice(0, 700)); await g.screenshot({ path: `${OUT}/shots/R44-guest.png` });
  for (const q of ['How much experience do you have?', 'What are your qualifications?', 'How do you teach?', 'Do you have any summer programme?']) { await b(g, /Ask a question/).click(); await g.getByLabel('Your question').fill(q); await b(g, 'Ask').click(); await g.waitForTimeout(400); const said = await words(g); check('R44 asked: ' + q, !free.test(said), said.slice(150, 560)); await g.screenshot({ path: `${OUT}/shots/R44-ask-${q.length}.png` }); await g.goBack(); await g.waitForTimeout(500); }
  const raw = JSON.stringify(guest([row[1], row[0]].filter(Boolean))); check('R44 raw answer to a guest', !free.test(raw), raw.match(/.{120}xylophone.{60}/i)?.[0] ?? 'none of it');
  await kit(p, /Poster/); w = await words(p); check('R44 poster', !free.test(w), w); await shot(p, 'R44-poster'); await kit(p, /Brochure/); w = await words(p); check('R44 brochure', !free.test(w) && /6 to 10/.test(w), w); await shot(p, 'R44-brochure');
  const d = p.waitForEvent('download', { timeout: 15000 }).catch(() => null); await b(p, 'Share').first().click(); await p.waitForTimeout(1500); check('R44 share says', true, await words(p)); const f = await d; if (!f) return; await f.saveAs(`${OUT}/R44-brochure.pdf`); check('R44 file', true, [f.suggestedFilename(), readFileSync(`${OUT}/R44-brochure.pdf`).length]);
});
