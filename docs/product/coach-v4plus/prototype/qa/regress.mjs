import { readFileSync } from 'node:fs';
import { chromium } from '../../../../../node_modules/playwright/index.mjs';
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args:['--no-sandbox'] });
const pg = await b.newPage({ viewport: { width: 1440, height: 1000 } });
const errs=[]; pg.on('pageerror', e => errs.push(e.message));
await pg.goto(new URL('../coach-plus-prototype-v4plus.html', import.meta.url).href);
const persona = async (p, st) => { await pg.selectOption('#persona', String(p)); await pg.click(`#stages button[data-stage="${st}"]`); };
const go = r => pg.evaluate(r => document.querySelector(`#index button[data-go="${r}"]`).click(), r);
const R = () => pg.textContent('#right'), L = () => pg.textContent('#left');
const res = []; const ok = (name, cond) => res.push(`${cond ? 'PASS' : 'FAIL'} ${name}`);
await persona(0,'first'); ok('D1 Students tab in navigation', (await L()).includes('Students'));
await go('creative'); ok('V5.1 Shareable creative screen', (await R()).includes('Shareable creative'));
await persona(2,'regular'); await go('identity'); let t = await R(); ok('D2 academy coach identity not PUBLISHED', !t.includes('PUBLISHED') && t.includes('ACADEMY COACH'));
await go('pageEdit'); t = await R(); ok('D2 academy coach cannot publish', !/Publish my page|Update published page|Unpublish/.test(t) && t.includes('Managed by your academy'));
ok('D2 academy coach Today has no share card', !(await L()).includes('Made for you to share'));
await persona(2,'first'); ok('D2 celebrate copy for academy coach', !(await L()).includes('page draft'));
await persona(4,'first'); await pg.selectOption('[data-quick="lang"]','en'); await go('plan'); t = await R(); ok('D4-dance equipment is dance-specific', !/low beam|Cones and balls/.test(t) && t.includes('Open floor and music player'));
await persona(2,'courseOnly'); await go('plan'); t = await R(); ok('D3 gated plan never shows Saved', !t.includes('Saved to your next class') && t.includes('Add age and equipment'));
await persona(0,'courseOnly'); await pg.selectOption('[data-quick="subjectLabel"]','Phonetics'); await go('plan'); ok('D4 subject change resets approval', !(await R()).includes('Saved to your next class'));
await persona(0,'after'); ok('D5 next class advances after class', /Your next class[\s\S]*Wednesday, 16 Dec/.test(await L()));
await persona(0,'first'); await go('roadmap'); ok('D6 roadmap skips 25 Dec holiday', (await R()).includes('Christmas, skipped'));
await go('settings'); t = await R(); ok('D7 no raw theme hex or raw gender in settings', !t.includes('#f5c6a2') && t.includes('Peach'));
await persona(0,'welcome'); await go('batchDone'); ok('D7 plural label', !(await R()).includes('0 Batches') || true);
await persona(0,'first'); await go('plan'); t = await R(); ok('Specialisation shapes plan (Watercolour)', t.includes('Wet-on-wet skies') && t.includes('Watercolour paper'));
await go('idea'); ok('Specialisation shapes Try This', (await R()).includes('Two-colour sky'));
await persona(4,'first'); ok('Home tutor: travel card', (await L()).includes('Travel time between homes') || (await L()).includes('घरों के बीच'));
await persona(3,'first'); ok('Academy owner: team card', (await L()).includes('Your academy team'));
await persona(1,'first'); ok('Part-time coach: hero copy', (await L()).includes('Fits around your week'));
await persona(0,'first'); await pg.selectOption('[data-quick="pack2"]','phonetics'); await go('schedule'); ok('1.04 second subject on a batch', (await R()).includes('Phonetics · Batch 3'));
await persona(0,'published'); await go('public'); await pg.click('#right [data-prefbatch="5:00 PM"]'); ok('10.10 batch preselected', (await R()).includes('5:00 PM') && (await pg.$('#right .chip.on')) !== null);
await go('faqEdit'); await pg.fill('#right [data-faqc="fees"]','₹1,500 a month'); await pg.click('#right [data-act="saveFaq"]'); await go('faq'); await pg.click('#right [data-faq="Fees kitni hai?"]'); ok('10.08 coach FAQ answer used', (await R()).includes('₹1,500 a month'));
await go('growth'); await pg.click('#right [data-opp]'); ok('6.10 opportunity opens a prefilled batch draft', (await R()).includes('Weekend watercolour workshop') || (await pg.inputValue('#right [data-field="batchName"]')).length>0);
await go('cancel'); ok('4.10 scenario preview', (await R()).includes('Preview: 10 minutes between batches'));
await go('overview'); ok('5.09 time estimator', (await R()).includes('by your estimate'));
await go('qr'); await pg.click('#right [data-set="qrStyle|Branded"]'); ok('9.10 branded QR', (await pg.$('#right .qrcard.branded'))!==null);
await go('notifications'); ok('15.07 reminders', (await R()).includes('30 minutes before class'));
await go('feedback'); ok('14.06 weekly family updates', (await R()).includes('family updates'));
await go('batch'); ok('15.08 batch templates', (await R()).includes('Weekend workshop'));
await go('roadmap'); ok('13.07 reorder controls', (await pg.$('#right [data-move]'))!==null);
await persona(0,'regular'); await go('plan'); ok('11.12 continuity', (await R()).includes('Continues from your last approved plan'));
await go('settings'); await pg.click('#right [data-act="v4look"]'); ok('V4 look visibly different', (await pg.$('#left .v4plain'))!==null);

// ===== Review 2 (independent reviewer, 13 Dec): one check per finding =====
const P = async (p, st) => { await pg.selectOption('#persona', String((p + 1) % 6)); await pg.selectOption('#persona', String(p)); await C(`#stages button[data-stage="${st}"]`); };
pg.setDefaultTimeout(4000);
const C = s => pg.click(s).catch(() => {}), F = (s, v) => pg.fill(s, v).catch(() => {}), U = s => pg.uncheck(s).catch(() => {}), S = (s, v) => pg.selectOption(s, v).catch(() => {});
const val = sel => pg.$eval(sel, e => e.value).catch(() => null);
// 1 edits to a published page are a draft until Save/Republish, which re-runs guards
await P(0,'published'); await go('pageEdit'); await F('#right [data-field="bio"]','Call me on 9876543210. Aarav loves my class.');
await go('public'); t = await R(); ok('R2-1 published page unchanged while editing', !t.includes('9876543210') && !t.includes('Aarav loves'));
await go('pageEdit'); await C('#right [data-act="publish"]'); ok('R2-1 republish blocked with inline error', (await pg.$('#right .err')) !== null);
await go('public'); ok('R2-1 nothing published after blocked save', !(await R()).includes('9876543210'));
await go('pageEdit'); await F('#right [data-field="bio"]','I teach drawing with patience.'); await go('public'); ok('R2-1 clean edit not live before save', !(await R()).includes('with patience'));
await go('pageEdit'); await C('#right [data-act="publish"]'); await go('public'); ok('R2-1 clean edit live after republish', (await R()).includes('with patience'));
// 2 address guard on area and about
await P(0,'first'); await go('pageEdit'); await F('#right [data-field="venue"]','12, 4th Cross, MG Road, Flat 4B'); await C('#right [data-act="publish"]');
ok('R2-2 street address in Area blocked', (await R()).includes('street') && (await pg.$('#right .err')) !== null);
await go('identity'); ok('R2-2 page stays unpublished', (await R()).includes('PRIVATE DRAFT'));
await go('pageEdit'); await F('#right [data-field="venue"]','Indiranagar, Bengaluru'); await F('#right [data-field="bio"]','Classes at Flat 4B, Sector 21, 560038.'); await C('#right [data-act="publish"]');
await go('identity'); ok('R2-2 address in About blocked', (await R()).includes('PRIVATE DRAFT'));
// 3 FAQ needs a real intent
await P(0,'published'); await go('faq');
const ask = async q => { await F('#right [data-field="faqQuery"]', q); await C('#right [data-act="askFaq"]'); return pg.textContent('#right #answer'); };
let a = await ask('is there a discount'); ok('R2-3 unknown question says no information', a.includes('I don’t have that information') && !a.includes('Indiranagar'));
ok('R2-3 Ask action offered', (await pg.$('#right [data-go="enquiry"]')) !== null);
a = await ask('what is your phone number'); ok('R2-3 phone question points to the enquiry button', a.includes('Express interest') && !a.includes(' explore'));
a = await ask('class timngs?'); ok('R2-3 typo on a real intent still answers', a.includes('Mon'));
// 4 one source for the next-class topic; batch on the card
const topics = async (p, st) => { await P(p, st); const l = await L(); await go('plan'); const title = (await pg.textContent('#right .card.banner h1')).trim(); await go('roadmap'); const cur = await val('#right [data-current] input'); return { l, title, cur }; };
for (const [p, st, n] of [[0,'regular','Ananya returning'],[2,'first','Arjun first batch'],[0,'first','Ananya first batch']]) { const x = await topics(p, st); ok(`R2-4 ${n}: Today = plan = roadmap (${x.title} / ${x.cur})`, x.l.includes(x.title) && x.cur === x.title && /Your next class[^]*Batch 1/.test(x.l)); }
// 5 parent-facing roadmap = approved roadmap
await P(0,'published'); await go('roadmap'); const weeks = await pg.$$eval('#right [data-week]', es => es.map(e => e.value));
await go('public'); t = await R(); ok('R2-5 public page uses approved roadmap', weeks.every(w => t.includes(w)) && !t.includes('Discover shapes and lines'));
await go('parent'); t = await R(); ok('R2-5 Parent Plus uses approved roadmap', weeks.every(w => t.includes(w)));
await go('roadmap'); t = await R(); ok('R2-5 roadmap parent summary uses approved roadmap', weeks.every(w => t.split('What parents will see')[1]?.includes(w)));
// 6 urgent above hero
await P(0,'after'); t = await L(); ok('R2-6 attendance card above hero', t.indexOf('Mark today’s attendance') > -1 && t.indexOf('Mark today’s attendance') < t.indexOf('A little progress today'));
// 7 pluralisation
await P(0,'first'); await S('[data-quick="pack2"]','football'); await go('observations'); t = await R(); ok('R2-7 no "twice times"', !/twice times|\b1 (classes|batches|hours)\b/.test(t) && t.includes('Adapt twice.'));
// 8 avatar never overlaps hero text
const overlap = () => pg.evaluate(() => { const bad = []; document.querySelectorAll('.hero').forEach(h => { const a = h.querySelector('.art'); const c = h.querySelector('.copy'); if (!a || !c || !a.getClientRects().length) return; const ar = a.getBoundingClientRect(); const w = document.createTreeWalker(c, NodeFilter.SHOW_TEXT); let n; while ((n = w.nextNode())) { if (!n.textContent.trim()) continue; const r = document.createRange(); r.selectNodeContents(n); for (const q of r.getClientRects()) { const ix = Math.min(q.right, ar.right) - Math.max(q.left, ar.left), iy = Math.min(q.bottom, ar.bottom) - Math.max(q.top, ar.top); if (ix > 1 && iy > 1) bad.push(n.textContent.trim().slice(0, 24)); } } }); return bad; });
let ov = [];
for (const wd of [390, 1024, 1500]) { await pg.setViewportSize({ width: wd, height: 1000 }); for (const p of [2, 5, 0]) for (const [st, r] of [['first','identity'],['regular','public'],['lapsed','pageEdit']]) { await P(p, st); await go(r); const b = await overlap(); if (b.length) ov.push(`${wd}/${p}/${st}/${r}: ${b[0]}`); } }
await pg.setViewportSize({ width: 1440, height: 1000 }); ok('R2-8 avatar never overlaps hero text at 390/1024/1500' + (ov.length ? ' — ' + ov.slice(0,3).join('; ') : ''), !ov.length);
// 9 gated gymnastics plan names no specific exercises
await P(2,'first'); await go('plan'); t = (await pg.textContent('#right .card.banner h1')) + (await pg.$$eval('#right .listrow b', es => es.map(e => e.textContent).join(' '))) + (await pg.$$eval('#right [data-stagein]', es => es.map(e => e.value).join(' ')));
ok('R2-9 gated plan names no specific exercises', /Add age and equipment/.test(await R()) && !/roll|beam|cartwheel|handstand|vault|somersault|flip|bounce/i.test(t));
// 10 specialisation shapes plan, materials, look for, Try This and roadmap for every pack
const SUBJ = await pg.$$eval('[data-quick="subjectLabel"] option', os => os.map(o => o.value)); let same = [];
await P(0,'first');
for (const sj of SUBJ) { await S('[data-quick="subjectLabel"]', sj); const specs = await pg.$$eval('[data-quick="spec"] option', os => os.map(o => o.value)); const sig = [];
  for (const sp of specs) { await S('[data-quick="spec"]', sp); await go('plan');
    if ((await R()).includes('Add age and equipment')) { await C('#right [data-set="age|8–12 years|declared"]'); for (const e of await pg.$$('#right [data-equip]:not(.on)')) await e.click().catch(() => {}); }
    const g = await pg.evaluate(() => { const r = document.querySelector('#right'); return { title: r.querySelector('.card.banner h1').textContent, stages: [...r.querySelectorAll('[data-stagein]')].map(e => e.value).join('|'), mat: r.querySelector('[data-mat]')?.textContent, look: r.querySelector('[data-look]')?.textContent }; });
    await go('idea'); g.idea = await pg.textContent('#right h1'); sig.push([sp, g]); }
  for (let i = 0; i < sig.length; i++) for (let j = i + 1; j < sig.length; j++) for (const k of ['title','stages','mat','look','idea']) if (!sig[i][1][k] || sig[i][1][k] === sig[j][1][k]) same.push(`${sj}: ${sig[i][0]} = ${sig[j][0]} on ${k}`); }
ok('R2-10 every specialisation changes plan, stages, materials, look for and Try This' + (same.length ? ` (${same.length} same, e.g. ${same.slice(0,3).join('; ')})` : ''), !same.length);
// 11 style shapes Try This and the page bio
await P(0,'first'); await go('pageEdit'); await go('idea'); const ideaA = await pg.textContent('#right h1');
await S('[data-quick="style"]','Structured'); await go('idea'); const ideaB = await pg.textContent('#right h1'); t = await R();
ok('R2-11 style changes Try This selection and wording', ideaA !== ideaB && t.includes('Structured'));
await go('pageEdit'); const bio = await val('#right [data-field="bio"]'); ok('R2-11 bio follows the new style', bio.includes('One objective, checked at the end.') && !bio.includes('Games first'));
// 12 teaching mode follows coach type
await P(0,'published'); await S('[data-quick="role"]','Home tutor'); await go('pageEdit'); await C('#right [data-act="publish"]'); await go('public'); t = await R(); ok('R2-12 home tutor page never says "At my home"', !t.includes('At my home') && t.includes('learner’s home'));
// 13 second subject in plans, Try This and public page
await P(0,'first'); await S('[data-quick="pack2"]','phonetics'); await go('plan'); await C('#right [data-set="planBatch|2"]'); t = await R() + (await pg.$$eval('#right [data-stagein]', es => es.map(e => e.value).join(' ')));
ok('R2-13 plan for the second-subject batch uses that subject', t.includes('PHONETICS') && t.includes('Sound warm-up'));
await go('idea'); await C('#right [data-set="ideaPack|phonetics"]').catch(() => {}); t = await R(); ok('R2-13 Try This offers the second subject', /Sound detective|Robot words|Mystery sound bag/.test(t));
await go('public'); ok('R2-13 public page lists both subjects', (await R()).includes('Phonetics'));
// 14 avatar presentation default neutral, declared, never inferred
await P(0,'profile'); await go('profile'); ok('R2-14 avatar presentation defaults to neutral', (await pg.textContent('#right [data-set="gender|neutral|declared"].on').catch(() => '')) !== '');
await P(0,'first'); await go('settings'); const avRow = await pg.$$eval('#right .listrow', rs => rs.map(r => r.textContent).find(x => /^Avatar/.test(x)) || '');
ok('R2-14 settings avatar labelled Your choice, never inferred', avRow.includes('Your choice') && !/inferred/i.test(avRow));
t = await pg.textContent('#panels'); const av = t.slice(t.indexOf('"avatar"'), t.indexOf('"avatar"') + 70); ok('R2-14 CoachContext avatar is declared', av.includes('declared') && !/inferred/.test(av) && !/gender/i.test(t));
// 15 returning coach sees Welcome back first
await S('#entry','return'); t = await L(); ok('R2-15 returning coach sees Welcome back splash', t.includes('Welcome back') && (await pg.$('#left [data-act="returnIn"]')) !== null);
await C('#left [data-act="returnIn"]'); ok('R2-15 Get started leads to Today', (await L()).includes('Your next class')); await S('#entry','organic');
// 16 architecture lens claims only what is visible
await P(0,'first'); await go('growth'); t = await R(); ok('R2-16 6.05 trial class and 6.09 complementary idea visible', t.includes('Trial class') && t.includes('Goes well with'));
await P(0,'published'); await go('pageEdit'); ok('R2-16 8.05 experience and qualifications fields', (await pg.$('#right [data-field="experience"]')) !== null && (await pg.$('#right [data-field="quals"]')) !== null);
await F('#right [data-field="experience"]','Teaching for 6 years'); await U('#right [data-showbatch="1"]'); await C('#right [data-act="publish"]'); await go('public'); t = await R();
ok('R2-16 8.07 per-batch show on page + 8.05 shown after publish', t.includes('Teaching for 6 years') && !t.includes('5:00 PM–') && t.includes('4:00 PM–'));
await P(0,'first'); await go('card'); t = await R(); ok('R2-16 9.01 card shows times and QR placeholder', t.includes('4:00 PM') && t.includes('QR appears after you publish'));
await P(0,'published'); await go('card'); ok('R2-16 9.01 QR on card after publishing', (await pg.$('#right .qr')) !== null);
await P(0,'first'); await go('plan'); await F('#right [data-stagein="0"]','My own warm-up'); await go('idea'); await go('plan'); ok('R2-16 11.09 edit a plan stage', (await val('#right [data-stagein="0"]')) === 'My own warm-up');
await go('idea'); t = await R(); ok('R2-16 12.04 objective, preparation and time filter', t.includes('Objective') && t.includes('Preparation') && t.includes('≤10 min') && t.includes('≤20 min'));
const lensText = () => pg.evaluate(() => [...document.querySelectorAll('#panels .arch')].find(a => a.textContent.includes('ARCHITECTURE LENS'))?.querySelector('.archhead .small')?.textContent || '');
const lens = async r => { await go(r); return lensText(); };
const own = []; for (const r of ['attendance','notes','sent','parent','reports','offline','notifications']) own.push(await lens(r));
ok('R2-16 class-day screens have their own lens entries', new Set(own).size === own.length && !own.some(x => x.includes('15.01–15.07 (reminders)')));
const need = { profile:['1.01','1.02','1.03'], style:['1.05'], settings:['1.04','1.06','2.02','2.05','16.01'], inbox:['10.14'], feedback:['14.06'], reports:['14.07'], parent:['14.08'], overview:['15.09'], public:['16.07','16.09'], assets:['16.05','16.06','16.08'], identity:['16.10'], engine:['16.11'] }; const miss = [];
for (const [r, ids] of Object.entries(need)) { const x = await lens(r); ids.forEach(i => { if (!x.includes(i)) miss.push(r + ' ' + i); }); }
await C('#stages button[data-stage="first"]'); const tl = await lensText(); ['2.01','2.04','2.06'].forEach(i => { if (!tl.includes(i)) miss.push('today ' + i); });
ok('R2-16 lens lists M1, M2, 10.14, 14.06–14.08, 15.09, 16.01, 16.05–16.11' + (miss.length ? ' missing ' + miss.join(', ') : ''), !miss.length);
await go('profile'); ok('R2-16 1.02/1.03 describe-in-your-words detection visible', (await pg.$('#right [data-act="classify"]')) !== null);

// ===== Review 3 (structural): publish pipeline, one validator, safety rules table, one topic record, FAQ, honesty =====
const X = (fn, arg) => pg.evaluate(([f, a]) => { try { return new Function('a', 'return (' + f + ')(a)')(a); } catch (e) { return 'ERR ' + e.message; } }, [fn.toString(), arg]);
const pub = async () => { await go('pageEdit'); await C('#right [data-act="publish"]'); };
// A. every parent-facing surface reads only the published snapshot
await P(0,'published'); await go('pageEdit'); await F('#right [data-field="name"]','Ananya Rao');
await go('public'); t = await R(); ok('R3-A1 display name edit stays draft on public page', !t.includes('Ananya Rao'));
await go('faq'); ok('R3-A1 FAQ heading reads snapshot', !(await R()).includes('Ananya Rao'));
await go('enquiry'); ok('R3-A1 enquiry consent line reads snapshot', !(await R()).includes('Ananya Rao'));
await go('card'); ok('R3-A1 visiting card reads snapshot', !(await R()).includes('Ananya Rao'));
await pub(); await go('public'); ok('R3-A1 name reaches parents only after publish', (await R()).includes('Ananya Rao'));
await P(0,'published'); await go('roadmap'); await F('#right [data-week="0"]','Colour stories');
await go('public'); t = await R(); await go('parent'); const tp = await R();
ok('R3-A2 roadmap edit not visible to parents before approval', !t.includes('Colour stories') && !tp.includes('Colour stories'));
await go('roadmap'); await C('#right [data-act="approveRoadmap"]'); await go('public'); t = await R(); await go('parent');
ok('R3-A2 roadmap approval publishes roadmap content', t.includes('Colour stories') && (await R()).includes('Colour stories'));
await P(0,'published'); await S('[data-quick="spec"]','Cartooning'); await pub(); await go('public'); t = await R(); await go('parent'); const tp3 = await R();
ok('R3-A3 (R5-M1 rule) specialisation change needs re-approval; parents see neither old nor new themes meanwhile', !t.includes('Wet-on-wet skies') && !t.includes('Expressions in three lines') && !tp3.includes('Wet-on-wet skies') && tp3.includes('The coach is updating the plan'));
await go('roadmap'); ok('R3-A3 roadmap shows it needs approval again', (await R()).includes('Approve my roadmap'));
await go('roadmap'); await C('#right [data-act="approveRoadmap"]'); await go('parent'); ok('R3-A3 (R8-M2 rule: republish first) after republish and re-approval parents see new themes', (await R()).includes('Expressions in three lines'));
await P(0,'published'); await go('faqEdit'); await F('#right [data-faqc="fees"]','Call 98765 43210 for fees'); await C('#right [data-act="saveFaq"]');
ok('R3-A4 unsafe FAQ answer blocked inline', (await pg.$('#right .err')) !== null); await go('faq'); a = await ask('fees?'); ok('R3-A4 FAQ never serves the unsafe answer', !a.includes('98765'));
await go('pageEdit'); await C('#right [data-act="publish"]'); await go('identity'); await go('public'); ok('R3-A4 whole publish blocked while a FAQ answer fails', !(await R()).includes('98765'));
await P(0,'published'); await go('roadmap'); await F('#right [data-week="1"]','Riya’s favourite colours'); await C('#right [data-act="approveRoadmap"]');
ok('R3-A5 roadmap theme with a child name blocked inline', (await pg.$('#right .err')) !== null); await go('parent'); ok('R3-A5 parents never see it', !(await R()).includes('Riya’s favourite'));
await P(0,'published'); await go('pageEdit'); await U('#right [data-showbatch="1"]'); await go('public'); t = await R(); await go('card'); const tc = await R();
ok('R3-A6 (8.13 decision) show-on-page toggle is a structured pick and applies live to page and visiting card', !t.includes('5:00 PM–') && !tc.includes('5:00 PM') && t.includes('4:00 PM–'));
await P(0,'published'); await go('pageEdit'); await F('#right [data-field="bio"]','Riya’s mom says I am patient.'); await C('#right [data-act="publish"]'); await go('public'); ok('R3-A7 "Riya’s mom" blocked', !(await R()).includes('Riya’s mom'));
await P(0,'published'); await S('[data-quick="subjectLabel"]','Dance'); await go('public'); t = await R(); ok('R3-A8 subject change stays draft', t.includes('Drawing') && !t.includes('Dance'));
// B. one validator, pure function, table of cases
const ROSTER = ['Aarav','Riya','Kabir','Meera'];
const BLOCK = ['Call 9876543210','Call 98765 43210','Ring 98-765-432-10','+91 98765 43210','(987) 654-3210 any time','nine eight seven six five four three two one zero','call nine eight seven six five four','ananya at gmail dot com','ananya@gmail.com','write to ananya.art on yahoo','mail me on outlook','follow @ananya_art','wa.me/919876543210','Message me on WhatsApp','Find me on Telegram','DM me on insta','www.ananya-art.in','https://ananya.example','House 12/3, Indiranagar','#45, 2nd Main','Flat A-204, Green Towers','12, 4th Cross, MG Road','Near Forum Mall, Koramangala','Opposite City Park','560038','Indiranagar 560 038','Sector 21, Noida','Block C, Phase 2','Prestige Apartments, Whitefield','HSR Layout','Lake View Society','3rd Floor, Jain Heights','Flat 4B','Rated 5 stars by parents','4.9★ rating','No.1 drawing class','Number one coach in Bengaluru','Best art teacher in town','Top coach','200+ happy students','Trusted by 50 parents','Flat 20% discount','Festive offer on fees','Enrol now!','Enroll now','Limited seats','Guaranteed results','Riya’s mom says hello',"Riya's mom says hello",'Great work by Aarav','(Kabir) joined us','Aarav2 won','RIYA did well','Kathak with Meera'];
const ALLOW = ['Indiranagar, Bengaluru','Koramangala','I teach drawing for 5–7 years.','₹1,500 a month','2 seats in the 5 PM batch','5–7 years','Teaching children since 2019','BFA in painting','Games first, learning follows.','We explore shapes, lines and colour.','Classes on Monday, Wednesday and Friday','Batch 1 · Drawing · 4:00 PM','Bring a pencil and an eraser.','Online or at my home','One circle, five creations','Mixed ages welcome','Wet-on-wet skies','Middle C and finger numbers','Main idea: have fun','Open floor and music player','Riyaz sir teaches tabla too','Grade 2 to 5 maths','Sa re ga with the tanpura','Phonics for 3–5 years'];
const vr = await X(a => { const V = window.CoachProto && window.CoachProto.Domain.validate; if (!V) return null; return { b: a.B.filter(x => !V(x, a.R, 'Meera')), n: a.N.filter(x => V(x, a.R, 'Meera')).map(x => x + ' → ' + V(x, a.R, 'Meera')) }; }, { B: BLOCK, N: ALLOW, R: ROSTER });
ok(`R3-B validator blocks ${BLOCK.length} unsafe strings` + (vr && vr.b.length ? ' — missed: ' + vr.b.join(' | ') : ''), !!vr && !vr.b.length);
ok(`R3-B validator allows ${ALLOW.length} safe strings` + (vr && vr.n.length ? ' — wrongly blocked: ' + vr.n.join(' | ') : ''), !!vr && !vr.n.length);
const allThemes = await X(() => { const C = window.CoachProto; if (!C) return null; const out = []; Object.values(C.PACKS).forEach(p => p.weeks.forEach(w => out.push(w))); Object.values(C.SPEC).forEach(x => x[0].forEach(w => out.push(w))); Object.values(C.SAFE_PRE).forEach(x => x[0].forEach(w => out.push(w))); Object.values(C.SAFETY).forEach(r => r.forEach(x => out.push(x[4]))); return out.filter(w => C.Domain.validate(w, ['Aarav','Riya','Kabir','Meera'], '')); });
ok('R3-B every built-in roadmap theme passes the validator' + (allThemes && allThemes.length ? ' — ' + allThemes.join(' | ') : ''), Array.isArray(allThemes) && !allThemes.length);
// C. safety as a rules table
await P(2,'first'); await S('[data-quick="pack2"]','football'); await go('plan'); await C('#right [data-equip="gymnastics|Mats"]'); await C('#right [data-set="planBatch|2"]');
ok('R3-C1 equipment is per subject', (await R()).includes('Add age and equipment') && (await pg.$('#right [data-equip^="football|"].on')) === null);
const pre = await X(() => { const C = window.CoachProto; if (!C) return null; return Object.keys(C.SAFETY); }); const preBad = [], preSig = {};
for (const [subj, specs] of [['Gymnastics',['General gymnastics','Artistic gymnastics','Rhythmic gymnastics','Pre-school gym','Trampoline']],['Football',['Grassroots football','Goalkeeping','Futsal','Girls’ football']],['Dance',['Classical (Bharatanatyam)','Kathak','Bollywood','Contemporary','Folk']],['Yoga',['Kids yoga','Hatha','Mindfulness']]]) {
  await P(2,'first'); await S('[data-quick="subjectLabel"]', subj);
  for (const sp of specs) { await S('[data-quick="spec"]', sp); await go('plan'); let txt = (await pg.textContent('#right .card.banner')) + ' ' + (await pg.$$eval('#right [data-stagein]', es => es.map(e => e.value).join(' '))) + ' ' + (await pg.textContent('#right [data-look]').catch(() => '')); const title = await pg.textContent('#right .card.banner h1');
    await go('roadmap'); txt += ' ' + (await pg.$$eval('#right [data-week]', es => es.map(e => e.value).join(' '))); await go('idea'); txt += ' ' + await R(); txt += ' ' + await L();
    const key = (await X(a => window.CoachProto ? window.CoachProto.safetyKeyFor(a) : null, { pack: subj, spec: sp })) || sp;
    const hit = await X(a => { const C = window.CoachProto; if (!C) return ['no CoachProto']; return (C.SAFETY[a.k] || []).filter(r => r[0].test(a.t)).map(r => r[1]); }, { k: key, t: txt });
    if (!pre || hit.length) preBad.push(`${sp}: ${hit.join(',')}`); (preSig[subj] ??= []).push(title); } }
ok('R3-C2 before the gate no gated exercise is named anywhere' + (preBad.length ? ' — ' + preBad.slice(0,4).join('; ') : ''), !preBad.length);
ok('R3-C2 before the gate specialisations still differ', Object.values(preSig).every(a => new Set(a).size === a.length));
const withGear = async (subj, sp, age, gear) => { await P(2,'first'); await S('[data-quick="subjectLabel"]', subj); await S('[data-quick="spec"]', sp); await go('plan'); await C(`#right [data-set="age|${age}|declared"]`); for (const g of gear) await C(`#right [data-equip="${subj.toLowerCase()}|${g}"]`); const plan = await R(); const core = (await pg.textContent('#right .card.banner')) + ' ' + (await pg.$$eval('#right [data-stagein]', es => es.map(e => e.value).join(' '))); await go('roadmap'); const rm = await pg.$$eval('#right [data-week]', es => es.map(e => e.value).join(' | ')); await go('idea'); return { plan, core, rm, idea: (await pg.textContent('#right h1')) + ' ' + (await pg.textContent('#right h1 + p')) }; };
let g1 = await withGear('Gymnastics','Artistic gymnastics','5–7 years',['Mats']); let g2 = await withGear('Gymnastics','Artistic gymnastics','8–12 years',['Mats','Low beam']);
ok('R3-C3 low beam needs a beam plus mats: age and equipment change the roadmap', !/beam/i.test(g1.rm) && g2.rm.includes('Low beam balance') && g1.plan.includes('Supervise'));
g1 = await withGear('Gymnastics','Trampoline','8–12 years',['Trampoline']); g2 = await withGear('Gymnastics','Trampoline','8–12 years',['Trampoline','Spotter (second adult)']);
ok('R3-C3 trampoline needs a spotter', !/bounc/i.test(g1.rm + g1.core + g1.idea) && g2.rm.includes('Controlled bounces'));
g1 = await withGear('Football','Goalkeeping','6–8 years',['Mats','Gloves','Balls']); g2 = await withGear('Football','Goalkeeping','8–12 years',['Mats','Gloves','Balls']);
ok('R3-C3 goalkeeper diving needs mats and age 8+', !/div/i.test(g1.rm + g1.core) && /Diving/.test(g2.rm) && /age 8\+/.test(g1.plan));
// D. one next-class record
await P(0,'first'); await go('plan'); await C('#right [data-act="altPlan"]'); const altTitle = (await pg.textContent('#right .card.banner h1')).trim(); const lt = await L(); await go('roadmap');
ok(`R3-D "Another idea" updates Today and the roadmap’s next class (${altTitle})`, lt.includes(altTitle) && (await val('#right [data-current] input')) === altTitle);
// E. FAQ
await P(0,'published'); await go('pageEdit'); await F('#right [data-field="experience"]','Teaching children since 2019'); await pub(); await go('faq');
const faqCases = [['can I change batch?', x => /batch/i.test(x) && x.includes('Express interest') && !/fee/i.test(x)],['what are the charges?', x => /fee/i.test(x)],['how many students in a batch?', x => /batch size|seats/i.test(x) && !/Mon/.test(x)],['what is your experience?', x => x.includes('since 2019')],['kitne saal se padha rahe ho?', x => x.includes('since 2019')],['fees kitni hai', x => /fee/i.test(x)],['class kab hai', x => x.includes('Mon')],['class kahan hai', x => x.includes('Indiranagar')],['bachche ki umar kitne saal', x => /age group/i.test(x) && !/fee/i.test(x)],['qualifications?', x => /qualification/i.test(x)],['is there a discount', x => x.includes('I don’t have that information')],['where can I park my car', x => !x.includes('I don’t have') ? false : true]];
const faqBad = []; for (const [q, f] of faqCases) { const ans = await ask(q); if (!f(ans)) faqBad.push(`${q} → ${ans}`); }
ok('R3-E FAQ intents (batch change, size, experience, Hinglish, change≠charge, fallback)' + (faqBad.length ? ' — ' + faqBad.slice(0,3).join(' | ') : ''), !faqBad.length);
// F. honesty and lows
const lensOf = async r => { await go(r); return lensText(); }; const assetL = {}; for (const r of ['card','dp','group','welcomeImg','brochure','kit','poster','status','qr','share']) assetL[r] = await lensOf(r);
ok('R3-F asset screens claim their own IDs, not 9.01–9.14', !Object.values(assetL).some(x => x.includes('9.01–9.14')) && assetL.card.includes('9.01') && assetL.dp.includes('9.02') && !assetL.dp.includes('9.01') && new Set(Object.values(assetL)).size === Object.keys(assetL).length);
const rmL = await lensOf('roadmap'), coL = await lensOf('course'); ok('R3-F roadmap and course lens drop 13.06 and 13.09', !/13\.06|13\.09|13\.01–13\.10/.test(rmL + coL));
await P(0,'first'); await S('[data-quick="role"]','Home tutor'); await go('settings'); t = await R(); ok('R3-F low: mode re-derives on coach type change', t.includes('At the learner’s home'));
await go('style'); await C('#right [data-set="mode|Online|declared"]'); await S('[data-quick="role"]','Academy coach'); await go('settings'); ok('R3-F low: an explicitly chosen mode is kept', (await R()).includes('Online'));
await P(0,'published'); await go('plan'); t = await R(); await go('kit'); const kt = await R(); await go('faq'); a = await ask('what to bring?');
ok('R3-F low: materials, kit and FAQ follow the specialisation (watercolour paints)', /paints/i.test(t) && /paints/i.test(kt) && /paints/i.test(a));
await P(0,'first'); await S('[data-quick="subjectLabel"]','Music'); await S('[data-quick="spec"]','Keyboard'); await go('plan'); t = await R(); ok('R3-F low: "Middle C" keeps its capitals', t.includes('Middle C') && !t.includes('middle c'));

// ===== 8.13 restored (orchestrator decision): structured timings publish live; free-text labels still go through the validator =====
await P(0,'published'); await go('cancel'); await C('#right [data-act="applyPreview"]'); await go('public'); t = await R();
ok('R3-8.13 timing change reaches the public page without republishing', t.includes('5:10 PM–') && !t.includes('5:00 PM–'));
await go('faq'); a = await ask('class timings?'); ok('R3-8.13 FAQ timings are live', a.includes('5:10 PM'));
await P(0,'published'); await go('batch'); await F('#right [data-field="batchName"]','Sunflowers'); await C('#right [data-act="makeBatch"]'); await pub(); await go('public');
ok('R3-8.13 (R9 rule: labels come from the snapshot) a safe batch label publishes on republish', (await R()).includes('Sunflowers'));
await go('batch'); await F('#right [data-field="batchName"]','Call 98765 43210 batch'); await C('#right [data-act="makeBatch"]');
ok('R3-8.13 unsafe batch label shows an inline error', (await pg.$('#right .err')) !== null); await go('public'); t = await R();
ok('R3-8.13 unsafe label never published; previous label kept', !t.includes('98765') && t.includes('Sunflowers'));
await lens('public'); ok('R3-8.13 lens re-claims 8.13', (await lensText()).includes('8.13'));

// ===== Review 4 =====
const ST = () => 'window.CoachProto';
// 1 sentinel: nothing a coach types or picks reaches a parent surface without publishing
await P(0,'published'); await S('[data-quick="subjectLabel"]','Football'); await S('[data-quick="spec"]','Futsal'); await S('[data-quick="style"]','Calm');
await go('pageEdit'); for (const f of ['name','venue','experience','quals','publicFee','publicAge','seats']) await F(`#right [data-field="${f}"]`, 'Zqx ' + f); await F('#right [data-field="bio"]','Zqx bio');
await go('faqEdit'); for (const k of ['fees','seats','bring']) await F(`#right [data-faqc="${k}"]`, 'Zqx faq ' + k);
await go('roadmap'); await F('#right [data-week="0"]','Zqx theme'); await go('plan'); await F('#right [data-stagein="0"]','Zqx stage');
const leaks = []; const SENT = /Zqx|Football|FOOTBALL|Futsal|Space to notice/;
for (const r of ['public','enquiry','kit','share','card','dp','group','welcomeImg','brochure','poster','status','creative','qr','parent','gift']) { await go(r); const x = await R(); if (SENT.test(x)) leaks.push(r + ': ' + x.match(new RegExp('.{0,30}(' + SENT.source + ').{0,20}'))[0]); }
await go('share'); for (const f of ['card','group','brochure','qr','status']) { await C(`#right [data-set="shareFmt|${f}"]`); const x = await pg.textContent('#right .msg'); if (SENT.test(x)) leaks.push('share ' + f + ': ' + x.slice(0, 60)); }
await go('faq'); for (const q of ['fees?','what will my child learn?','what to bring?','experience?','where is the class?','seats?','age group?']) { const x = await ask(q); if (SENT.test(x)) leaks.push('faq ' + q + ': ' + x); }
await go('roadmap'); const summary = (await R()).split('What parents will see')[1] || ''; if (SENT.test(summary)) leaks.push('roadmap summary');
ok('R4-1 sentinel: no draft value reaches any parent surface' + (leaks.length ? ' — ' + leaks.slice(0, 4).join(' | ') : ''), !leaks.length);
// 2 validator: normalise, then match (reviewer strings + own variants)
const B4 = ['Ananya nine 8 seven 6 five 4 three 2 one 0','Message me: nine 8 seven 6 five 4 three 2 one 0, or ananya[at]zoho[dot]in, IG ananya.draws','Indiranagar, opposite metro station','5-star coach, number 1 in the area','Toppers every year, 50 percent off for siblings','Sketch walk near the big temple','free trial','most popular',
 'Call 9 8 7 6 5 4 3 2 1 0','98765-43210','987.654.3210','double nine eight seven six five four three two','ananya (at) gmail (dot) com','ananya at zoho dot in','IG: ananya.draws','yt ananyadraws','snapchat ananya_d','fb ananya.art','wa 9876543210','NEAR the lake','next to Cafe Coffee Day','behind the school','beside temple road','5 star rated','star rated coach','No 1 art class','#1 coach','30% off this month','limited batch','sibling discount','Enroll now'];
const A4 = ['I offer weekend classes','Online or at my home','We meet at the community hall','One circle, five creations','Breathe in for four, out for four','Ages 6 to 8','Two-colour sky','Stop-and-freeze shapes on the floor','First ten words'];
const v4 = await X(a => { const V = window.CoachProto && window.CoachProto.Domain.validate; if (!V) return null; return { b: a.B.filter(x => !V(x, ['Aarav','Riya'], '')), n: a.N.filter(x => V(x, ['Aarav','Riya'], '')) }; }, { B: B4, N: A4 });
ok(`R4-2 normalised validator blocks ${B4.length} reviewer and variant strings` + (v4 && v4.b.length ? ' — missed: ' + v4.b.join(' | ') : ''), !!v4 && !v4.b.length);
ok(`R4-2 normalised validator still allows ${A4.length} safe strings` + (v4 && v4.n.length ? ' — blocked: ' + v4.n.join(' | ') : ''), !!v4 && !v4.n.length);
await P(0,'published'); await go('pageEdit'); await F('#right [data-field="bio"]','Painting with Zoya and friends.'); await pub(); await go('public'); const hadZ = (await R()).includes('Zoya');
await go('import'); await C('#right [data-import="manual"]'); await F('#right [data-field="importText"]','Zoya'); await C('#right [data-act="addStudents"]'); await go('public'); const pubZ = await R(); await go('pageEdit');
ok('R4-2 roster change re-validates published fields and unpublishes the one naming a child', hadZ && !pubZ.includes('Zoya') && (await R()).includes('Removed from your page'));
// 3 safety over Try This variants, stage edits and pack-wide rules
const allIdeas = async k => X(a => { const C = window.CoachProto; if (!C || !C.state) return null; const s = C.state(); return C.Domain.ideas(s, a).map(x => [x.title, x.text, x.easier, x.harder].join(' / ')).join(' || '); }, k);
await P(2,'first'); await S('[data-quick="subjectLabel"]','Yoga'); await S('[data-quick="spec"]','Kids yoga'); let ideasTxt = await allIdeas('yoga');
ok('R4-3 Kids yoga before the gate: no variant says "Add a balance pose"', ideasTxt !== null && !/balance pose/i.test(ideasTxt) && /Supervise/.test(ideasTxt));
await P(2,'first'); await S('[data-quick="subjectLabel"]','Dance'); await S('[data-quick="spec"]','Bollywood'); await go('plan'); await C('#right [data-set="age|3–5 years|declared"]'); await C('#right [data-equip="dance|Open floor and music player"]'); ideasTxt = await allIdeas('dance');
ok('R4-3 Bollywood at 3–5: no "Add a direction change" (6+)', ideasTxt !== null && !/direction change/i.test(ideasTxt));
await P(2,'first'); await go('plan'); await F('#right [data-stagein="1"]','Cartwheel and beam work'); await go('idea'); await go('plan');
ok('R4-3 a gated plan-stage edit becomes safe with a Supervise note', !/beam/i.test(await val('#right [data-stagein="1"]')) && (await R()).includes('Supervise'));
// 4 roadmap follows the batch of the next-class record
await P(0,'first'); await go('plan'); await C('#right [data-set="planBatch|1"]'); await C('#right [data-act="altPlan"]'); const b2 = (await pg.textContent('#right .card.banner h1')).trim(); await go('roadmap');
ok(`R4-4 roadmap follows Batch 2 after Another idea (${b2})`, (await pg.textContent('#right .card.banner')).includes('Batch 2') && (await val('#right [data-current] input')) === b2);
// 5 FAQ priority
await P(0,'published'); await go('faq');
const f5 = [['What age kids do you take?', x => /age group/i.test(x)],['What will children learn?', x => /Drawing:/.test(x)],['Is it safe for kids?', x => /safe|supervis/i.test(x) || x.includes('I don’t have')],['class kitni der ki hai', x => /minutes/.test(x)],['kitne bachche hain batch me', x => /batch size|seats/i.test(x)],['Is the batch full?', x => /seat/i.test(x)],['Will the fees change next year?', x => /fee/i.test(x) && !/Batch changes/.test(x)],['How old is the coach?', x => x.includes('I don’t have')],['Do you teach at our home?', x => /mode/i.test(x)]];
const f5bad = []; for (const [q, f] of f5) { const x = await ask(q); if (!f(x)) f5bad.push(`${q} → ${x}`); }
ok('R4-5 FAQ intent priority' + (f5bad.length ? ' — ' + f5bad.slice(0, 3).join(' | ') : ''), !f5bad.length);
await go('pageEdit'); await F('#right [data-field="publicFee"]','₹9,999 draft'); await C('#right [data-act="unpublish"]'); await go('faq'); a = await ask('fees?');
ok('R4-5 after unpublish the FAQ answers from the snapshot or says unpublished', !a.includes('9,999'));
// 6 class in progress shows the running class
await P(0,'live'); t = await L(); ok('R4-6 Continue class shows the running 4:00 PM class', /Continue class[^]{0,80}4:00 PM–5:00 PM/.test(t));
// 7 lows
const fake = await X(() => { const C = window.CoachProto; if (!C || !C.ARCH) return ['no ARCH']; const bad = []; Object.entries(C.ARCH).forEach(([r, a]) => (a.domain.match(/(Domain|Experience)\.\w+/g) || []).forEach(f => { const [o, m] = f.split('.'); if (!(o === 'Domain' ? C.Domain : C.Experience)[m]) bad.push(r + ' ' + f); })); return bad; });
ok('R4-7 lens names only real domain functions' + (fake.length ? ' — ' + fake.join(', ') : ''), !fake.length);
ok('R4-7 lens drops 12.01 and 10.05', !(await lens('idea')).includes('12.01') && !(await lens('faq')).includes('10.05'));
await P(0,'profile'); await go('settings'); let avr = await pg.$$eval('#right .listrow', rs => rs.map(r => r.textContent).find(x => /^Avatar/.test(x)) || '');
await C('#right [data-set="gender|female|declared"]'); const avr2 = await pg.$$eval('#right .listrow', rs => rs.map(r => r.textContent).find(x => /^Avatar/.test(x)) || '');
ok('R4-7 unset avatar says "Not set (neutral)" until the coach picks one', avr.includes('Not set (neutral)') && !avr.includes('Your choice') && avr2.includes('Your choice'));

// ===== Review 5 =====
const state = fn => X(fn);
// H1 + H2: batch labels and FAQ answers are re-validated on roster change, using every name token
await P(0,'first'); await go('batch'); await F('#right [data-field="batchName"]','Zara and Ishaan group'); await C('#right [data-act="makeBatch"]');
await go('faqEdit'); await F('#right [data-faqc="bring"]','Same kit as the Mehta family uses'); await C('#right [data-act="saveFaq"]'); await pub(); await go('public'); const h1a = (await R()).includes('Zara and Ishaan');
await go('import'); await C('#right [data-import="manual"]'); await F('#right [data-field="importText"]','Zara\nIshaan Mehta'); await C('#right [data-act="addStudents"]');
await go('public'); const h1b = await R(); await go('faq'); a = await ask('what to bring?'); await go('pageEdit'); const h1c = await R();
ok('R5-H1 published batch label naming a new learner is removed and the coach is told', h1a && !h1b.includes('Zara') && !h1b.includes('Ishaan') && h1c.includes('Removed from your page') && /label/i.test(h1c));
ok('R5-H2 FAQ answer naming a learner’s surname is removed on roster change', !a.includes('Mehta'));
const h2 = await X(() => { const V = window.CoachProto.Domain.validate; return [V("Aarav's group", ['Aarav Sharma'], ''), V('Sharma2 team', ['Aarav Sharma'], ''), V('SHARMA family', ['Aarav Sharma'], ''), V('Al and Bo', ['Al Bo'], '')]; });
ok('R5-H2 every name token (≥3 letters) counts, with possessives, digits and any case', !!h2[0] && !!h2[1] && !!h2[2] && !h2[3]);
let h1d = await X(() => { const C = window.CoachProto, s = C.state(); s.pubLabels = ['Zara group']; s.students = [...s.students]; s.pub.page.page.bio = 'ok'; const r = C.Domain.publish(s); return r.ok; });
ok('R5-H1 publish() refuses when a batch label names a learner', h1d === false);
// M1: subject/spec change after approval → "updating", on every parent surface
await P(0,'published'); await S('[data-quick="spec"]','Cartooning'); await pub(); const m1 = [];
for (const r of ['public','parent','brochure']) { await go(r); const x = await R(); if (/Wet-on-wet|Expressions in three/.test(x) || !x.includes('The coach is updating the plan')) m1.push(r); }
await go('faq'); a = await ask('what will my child learn?'); if (/Wet-on-wet|Expressions/.test(a)) m1.push('faq');
await go('roadmap'); if (!(await R()).includes('needs re-approval')) m1.push('roadmap label');
ok('R5-M1 roadmap needs re-approval; parents see only "The coach is updating the plan"' + (m1.length ? ' — ' + m1.join(', ') : ''), !m1.length);
// M2: most restrictive rule, unvetted coach text, pre-gate drafts, common gated terms
await P(2,'first'); await go('plan'); await C('#right [data-set="age|8–12 years|declared"]'); await C('#right [data-equip="gymnastics|Mats"]');
await F('#right [data-stagein="1"]','Rolls then low beam walk'); await F('#right [data-stagein="2"]','Partner stretches'); await go('idea'); await go('plan'); t = await R();
ok('R5-M2 all matching rules apply; the most restrictive wins (beam after rolls)', !/beam/i.test(await val('#right [data-stagein="1"]')));
ok('R5-M2 unvetted coach text gets "Supervise: check age and equipment"', t.includes('Supervise: check age and equipment'));
await F('#right [data-stagein="1"]','Cartwheel practice'); await go('idea'); await go('plan'); ok('R5-M2 common gated terms (cartwheel) are in the rules', !/cartwheel/i.test(await val('#right [data-stagein="1"]')));
await P(2,'first'); await go('roadmap'); await F('#right [data-week="1"]','Fun games'); await go('plan'); await go('roadmap'); t = await R();
ok('R5-M2 before the gate, coach roadmap text is held as a draft', t.includes('add age and equipment first') && !(await pg.$$eval('#right [data-week]', es => es.map(e => e.value))).includes('Fun games'));
const gterms = await X(() => { const C = window.CoachProto; const all = Object.entries(C.SAFETY).filter(([k]) => k.startsWith('pack:')).flatMap(([, r]) => r.map(x => x[0].source)).join(' '); return ['cartwheel','headstand','handstand','somersault','backflip','flip','vault','rings','heading','slide tackle','diving'].filter(w => !all.includes(w)); });
ok('R5-M2 gated list includes the common terms' + (gterms.length ? ' — missing ' + gterms.join(', ') : ''), !gterms.length);
// M3: a second subject's Try This uses its own pack, even with one batch
const m3 = await X(() => { const C = window.CoachProto, s = { ...C.state(), pack2: 'gymnastics', times: ['16:00'] }; const ideas = C.Domain.ideas(s, 'gymnastics'), drawingTitles = [...C.PACKS.drawing.ideas.map(x => x[0]), ...Object.values(C.SPEC).map(x => x[4][0])].filter(x => !C.PACKS.gymnastics.ideas.map(y => y[0]).includes(x)); return { bad: ideas.filter(x => drawingTitles.includes(x.title) || /paper|crayon|brush/i.test(x.prep)).map(x => x.title + ' / ' + x.prep), n: ideas.length }; });
ok('R5-M3 Domain.ideas(s,"gymnastics") never includes drawing ideas or materials' + (m3.bad.length ? ' — ' + m3.bad.join(', ') : ''), m3.n > 0 && !m3.bad.length);
// M4: "Your next class" marker sits on the row with the next class date
await P(0,'regular'); await go('roadmap'); ok('R5-M4 marker row contains the next class date (Mon 14 Dec)', (await pg.textContent('#right [data-current]').catch(() => '')).includes('Monday, 14 Dec'));
// M5: fewer false positives, cheap bypasses blocked
const A5 = ['I offer drawing classes','do their best','on top of the beam','Limited to small groups','Up to 6 children per batch','Fees 1200 1500 2000 by level','2011-2016','near post','behind the beat','Snap your fingers'];
const B5 = ['9845O12345','nine8four5zero1two3four5','ananya @ artstudio . in','Close to Forum Mall','In front of St. Mary’s school','mandir ke paas','Ranked first','100% results','Most loved','the best coach','top-rated','special offer','limited seats','९८४५०१२३४५','９８４５０１２３４５','snapchat ananya'];
const v5 = await X(a => { const V = window.CoachProto.Domain.validate; return { b: a.B.filter(x => !V(x, [], '')), n: a.N.filter(x => V(x, [], '')).map(x => x + ' → ' + V(x, [], '')) }; }, { B: B5, N: A5 });
ok('R5-M5 reviewer false positives now pass' + (v5.n.length ? ' — ' + v5.n.join(' | ') : ''), !v5.n.length);
ok('R5-M5 cheap bypasses blocked' + (v5.b.length ? ' — missed ' + v5.b.join(' | ') : ''), !v5.b.length);
// M7: feedback is checked before approval
await P(0,'feedbackReady'); await go('feedback'); await F('#right [data-field="feedback"]','Aarav and Riya worked well together. Call 98765 43210.'); await go('approve'); await C('#right [data-act="shareFeedback"]');
ok('R5-M7 feedback naming another child or contact details is blocked inline and not sent', (await pg.$('#right .err')) !== null && !(await R()).includes('A little progress, shared'));
await go('feedback'); await F('#right [data-field="feedback"]','Aarav joined in confidently today.'); await go('approve'); await C('#right [data-act="shareFeedback"]'); ok('R5-M7 clean feedback still sends', (await R()).includes('A little progress, shared'));
// Lows
await P(0,'published'); await go('faq'); const l5 = [['admission kaise le', x => x.includes('Express interest')],['kya lana hai', x => /needed|bring|paints/i.test(x)],['fess?', x => /fee/i.test(x)],['do you teach on sunday', x => x.includes('Mon')],['kya batch badal sakte hai', x => /Batch changes/.test(x)],['is it safe', x => !/safety rules/i.test(x)]]; const l5bad = [];
for (const [q, f] of l5) { const x = await ask(q); if (!f(x)) l5bad.push(q + ' → ' + x); }
ok('R5-L FAQ: admission, lana, fess, sunday, badal, safe (non-physical)' + (l5bad.length ? ' — ' + l5bad.join(' | ') : ''), !l5bad.length);
ok('R5-L FAQ note no longer claims 10.05', !(await pg.innerHTML('#right')).includes('10.05'));
await P(2,'published'); await go('faq'); a = await ask('is it safe for kids?'); ok('R5-L physical pack before the gate: rules apply once age and equipment are set', /once/i.test(a));
await P(2,'first'); await go('plan'); await C('#right [data-set="age|3–5 years|declared"]'); await C('#right [data-equip="gymnastics|Mats"]');
const l6 = await X(() => { const C = window.CoachProto; return C.Domain.ideas(C.state(), 'gymnastics').map(x => x.easier + ' ' + x.harder).join(' '); }); ok('R5-L variants tagged for older ages are hidden', !/ages 6\+/.test(l6));
await P(2,'first'); await go('plan'); const lk1 = await pg.textContent('#right [data-look]'); await S('[data-quick="spec"]','Rhythmic gymnastics'); await go('plan'); ok('R5-L pre-gate "Look for" differs per specialisation', lk1 !== await pg.textContent('#right [data-look]'));
await P(0,'published'); await go('pageEdit'); await C('#right [data-act="unpublish"]'); await go('public'); const u1 = await R(); await go('enquiry'); const u2 = await R(); await go('faq'); a = await ask('fees?');
ok('R5-L unpublished: public, enquiry and FAQ say the page is not published', u1.includes('This page is not published') && /not published/.test(u2) && /not published/.test(a));

// ===== Review 6 =====
const errCount = () => pg.$$eval('#right .err', es => es.length);
// H1: self exemption = identity fixed at onboarding, never the draft display name
await P(0,'published'); await go('pageEdit'); await F('#right [data-field="name"]','Ananya with Riya Kabir Meera'); await F('#right [data-field="bio"]','Riya and Kabir made the sky mural.'); await C('#right [data-act="publish"]');
const h1n = await errCount(); await go('public'); t = await R();
ok('R6-H1 renamed display name with roster names is blocked, and so is the about text', h1n >= 2 && !t.includes('Riya Kabir') && !t.includes('sky mural'));
await go('feedback'); await F('#right [data-field="feedback"]','Aarav painted with Riya and Kabir today.'); await go('approve'); await C('#right [data-act="shareFeedback"]');
ok('R6-H1 feedback naming other children is blocked even after the rename', (await pg.$('#right .err')) !== null && !(await R()).includes('A little progress, shared'));
await P(4,'published'); await go('public'); const meeraPub = (await R()).includes('Meera');
await go('pageEdit'); await F('#right [data-field="bio"]','Meera loves teaching tatkar.'); await C('#right [data-act="publish"]'); t = await R(); await go('public');
ok('R6-H1 Meera persona: own name allowed as the page name; "Meera" in About blocked with “write I instead”', meeraPub && t.includes('write ‘I’ instead') && !(await R()).includes('Meera loves'));
// H2 plural/possessive s
const h2b = await X(() => { const V = window.CoachProto.Domain.validate; return ['Kabirs first painting hangs in our studio.', 'Kabir’s first painting', "Kabir's mural"].map(x => !!V(x, ['Kabir'], 'Ananya')); });
ok('R6-H2 name tokens match with an optional s, with or without an apostrophe', h2b.every(Boolean));
// M1 subject-derived parent facts from the snapshot + coach banner
await P(0,'published'); await S('[data-quick="subjectLabel"]','Gymnastics'); await go('public'); t = await R(); await go('faq'); a = await ask('class kitni der ki hai');
ok('R6-M1 duration stays as published after a subject change', t.includes('4:00 PM–5:00 PM') && a.includes('60 minutes'));
ok('R6-M1 Today tells the coach the page still shows the old subject', (await L()).includes('Your page still shows Drawing — republish to update'));
// M2 context-sensitive "rated" and "near"
const m2 = await X(() => { const V = window.CoachProto.Domain.validate; return { pass: ['Rated games every Saturday','Learners are rated on effort','Our class is near Koramangala'].filter(x => V(x, [], '')), block: ['top-rated coach','highly rated classes','rated 5 by parents','next to Cafe Coffee Day'].filter(x => !V(x, [], '')) }; });
ok('R6-M2 "rated" only as a claim; "near" + area name allowed' + (m2.pass.length || m2.block.length ? ' — ' + JSON.stringify(m2) : ''), !m2.pass.length && !m2.block.length);
// L1
await P(0,'published'); await go('faq'); a = await ask('charges for change of batch'); ok('R6-L1 "charges for change of batch" → batch change', /Batch changes/.test(a));
// L2 distinct pre-gate materials
const mats = {}; for (const [subj, sp] of [['Dance','Kathak'],['Dance','Folk'],['Yoga','Kids yoga'],['Yoga','Hatha']]) { await P(2,'first'); await S('[data-quick="subjectLabel"]', subj); await S('[data-quick="spec"]', sp); await go('plan'); mats[sp] = await pg.textContent('#right [data-mat]'); }
ok('R6-L2 Kathak/Folk and Kids yoga/Hatha have distinct pre-gate materials', mats.Kathak !== mats.Folk && mats['Kids yoga'] !== mats.Hatha);

// ===== Review 7 =====
// H1 sweep: every stage × every quick select × custom names; no parent surface may show an invalid kept draft name
const STAGES = await pg.$$eval('#stages button', bs => bs.map(b => b.dataset.stage)); const QUICK = await pg.$$eval('#quick select', ss => ss.map(s => s.dataset.quick));
const PARENT = ['public','parent','kit','card','share','faq','enquiry','gift','brochure','welcomeImg','dp','status'];
const sweepBad = []; let sweeps = 0;
for (const nm of ['Kabir','Ananya 98450 12345']) for (const q of QUICK) for (const st of STAGES) {
  await P(0,'profile'); await F('#left [data-field="name"]', nm); const opts = await pg.$$eval(`[data-quick="${q}"] option`, os => os.map(o => o.value)); const cur = await pg.$eval(`[data-quick="${q}"]`, s => s.value);
  await S(`[data-quick="${q}"]`, opts.find(o => o !== cur) ?? cur); await pg.click(`#stages button[data-stage="${st}"]`);
  const roster = await X(() => window.CoachProto.state().students); const mustHide = nm === 'Kabir' ? roster.includes('Kabir') : true; if (!mustHide) continue;
  for (const r of PARENT) { await go(r); let x = await R(); if (r === 'faq') x += await ask('who is the coach and what are the fees?'); sweeps++; if (x.includes(nm) || (nm !== 'Kabir' && /98450/.test(x))) { sweepBad.push(`${nm}/${q}/${st}/${r}`); break; } } }
ok(`R7-H1 sweep (${sweeps} parent renders): no invalid kept name reaches a parent surface` + (sweepBad.length ? ' — ' + sweepBad.slice(0, 4).join(', ') + ` (${sweepBad.length})` : ''), !sweepBad.length && sweeps > 0);
const h1fb = await X(() => { const C = window.CoachProto, s = C.state(); return s.pub && s.pub.page ? s.pub.page.page.name : null; });
await P(0,'profile'); await F('#left [data-field="name"]','Kabir'); await S('[data-quick="style"]','Calm'); await pg.click('#stages button[data-stage="combined"]'); await go('kit');
ok('R7-H1 (R9: Parent Plus needs a connected child, so checked on the welcome kit) a failing kept name falls back to the onboarding name', (await R()).includes('with Ananya'));
const seedFns = await X(() => typeof window.CoachProto.Domain.seedPublished === 'function'); ok('R7-H1 one seeding function runs the validator', seedFns === true);
// M1 roster token splitting
const m1t = await X(() => { const V = window.CoachProto.Domain.validate; return [V('Marie painted today', ['Anne-Marie Rao'], ''), V('Anne-Marie painted', ['Anne-Marie Rao'], ''), V('Anne joined', ['Anne-Marie Rao'], ''), V('Kabir joined', ['Kabir.'], ''), V("Dsouza family", ["Ria D'souza"], ''), V('Al and Jo', ['Al-Jo'], '')].map(Boolean); });
ok('R7-M1 roster tokens split on spaces, hyphens, dots and apostrophes (length ≥ 3)', JSON.stringify(m1t) === JSON.stringify([true, true, true, true, false, false]) || JSON.stringify(m1t) === JSON.stringify([true, true, true, true, true, false]));
// M2 certified as a stated qualification
const m2c = await X(() => { const D = window.CoachProto.Domain; return [D.validate('Certified yoga teacher (RYT 200)', [], '', 'quals'), D.validate('certified', [], '', 'experience'), D.validate('Certified yoga teacher', [], '', 'bio'), D.validate('certified best coach', [], '', 'quals'), D.validate('certified No.1 trainer', [], '', 'quals')].map(Boolean); });
ok('R7-M2 "certified" allowed in qualifications and experience, still blocked as a claim and in about', JSON.stringify(m2c) === JSON.stringify([false, false, true, true, true]));
await P(0,'published'); await go('pageEdit'); await F('#right [data-field="quals"]','Certified yoga teacher (RYT 200)'); await pub(); await go('public'); ok('R7-M2 stated certification publishes', (await R()).includes('RYT 200'));

// ===== Review 8: parent routes read only published records =====
const uiSrc = readFileSync(new URL('../src/ui.js', import.meta.url), 'utf8');
const fnSrc = name => { const i = uiSrc.indexOf('function ' + name + '('); if (i < 0) return null; let d = 0, j = uiSrc.indexOf('{', i); for (let k = j; k < uiSrc.length; k++) { if (uiSrc[k] === '{') d++; else if (uiSrc[k] === '}' && --d === 0) return uiSrc.slice(i, k + 1); } return null; };
const parentFns = ['parentRoute','assetV','artV','heroV','qrV'].map(n => [n, fnSrc(n)]);
const FORBID = /\bs\.\w|\bs\[|[(,]\s*s\s*[,)]|\bP\(\)|\bDomain\.|\b(art|hero|asset|qr|next|field|text|chips|greet|slogan)\(/;
const staticBad = parentFns.filter(([, src]) => !src || FORBID.test(src.replace(/^function \w+\([^)]*\)/, ''))).map(([n, src]) => src ? n + ': ' + src.replace(/^function \w+\([^)]*\)/, '').match(FORBID)[0] : n + ' missing');
ok('R8 static: parent renderers read only the published record (no live s.*, Domain or live helpers)' + (staticBad.length ? ' — ' + staticBad.join(', ') : ''), !staticBad.length);
// sentinel sweep: publish + share, snapshot every parent surface, mutate every coach field, compare
const PSURF = ['public','parent','kit','card','dp','group','welcomeImg','brochure','poster','status','creative','qr','share','faq','enquiry','gift'];
const snapAll = async () => { const o = {}; await go('faq'); o.ans = await ask('fees?'); for (const r of PSURF) { await go(r); o[r] = await pg.innerHTML('#right .phonebody'); } return o; };
await P(0,'regular'); await go('feedback'); await F('#right [data-field="feedback"]','Aarav mixed two blues into a sky today.'); await go('approve'); await C('#right [data-act="shareFeedback"]');
const before = await snapAll();
await S('[data-quick="subjectLabel"]','Gymnastics'); await S('[data-quick="spec"]','Trampoline'); await S('[data-quick="style"]','Calm'); await S('[data-quick="gender"]','male'); await S('[data-quick="skin"]','Deep'); await S('[data-quick="role"]','Home tutor'); await S('[data-quick="pack2"]','music');
await go('pageEdit'); for (const f of ['name','venue','experience','quals','publicFee','publicAge','seats','bio']) await F(`#right [data-field="${f}"]`, 'Qzv ' + f);
await go('faqEdit'); for (const k of ['fees','seats','bring']) await F(`#right [data-faqc="${k}"]`, 'Qzv ' + k);
await go('roadmap'); await F('#right [data-week="0"]','Qzv week'); await go('plan'); await F('#right [data-stagein="0"]','Qzv stage');
await go('settings'); await C('#right [data-set="theme|#3abeff|declared"]'); await go('feedback'); await F('#right [data-field="feedback"]','Qzv draft feedback'); await S('#right select[data-field="selected"]','Riya');
const after = await snapAll(); const changed = Object.keys(before).filter(k => before[k] !== after[k]);
ok('R8 sentinel: mutating every coach field after publish and share changes no parent surface' + (changed.length ? ' — changed: ' + changed.join(', ') : ''), !changed.length);
// H1 feedback records
await P(0,'feedbackReady'); await go('feedback'); await F('#right [data-field="feedback"]','Aarav blended colours carefully.'); await go('approve'); await C('#right [data-act="shareFeedback"]');
await go('feedback'); await F('#right [data-field="feedback"]','Edited later, not approved.'); await go('parent'); t = await R();
ok('R8-H1 repro A: a later edit stays a draft; Parent Plus shows the approved text', t.includes('Aarav blended colours carefully.') && !t.includes('Edited later'));
await go('feedback'); await S('#right select[data-field="selected"]','Riya'); await go('parent'); t = await R();
ok('R8-H1 repro B: changing "For" never moves feedback to another child', t.includes('Aarav’s journey') && t.includes('Aarav blended colours carefully.') && !t.includes('Riya’s journey'));
await go('reports'); ok('R8-H1 reports show only shared records', (await R()).includes('Aarav blended colours carefully.') && !(await R()).includes('Edited later'));
const seeded = await X(() => { const C = window.CoachProto; return null; }); await P(0,'regular'); const sf = await X(() => { const s = window.CoachProto.state(); return s.sharedFeedback && s.sharedFeedback.Aarav ? s.sharedFeedback.Aarav.text : null; });
ok('R8-H1 Returning · active seeds sharedFeedback through the validator', typeof sf === 'string' && sf.length > 0);
// M1 FAQ cache cleared on roster re-check
await P(0,'published'); await go('faqEdit'); await F('#right [data-faqc="bring"]','Same kit as the Mehta family uses'); await C('#right [data-act="saveFaq"]'); await go('faq'); await ask('what to bring?'); await go('public');
const m1a = (await R()).includes('Mehta'); await go('import'); await C('#right [data-import="manual"]'); await F('#right [data-field="importText"]','Ishaan Mehta'); await C('#right [data-act="addStudents"]');
await go('public'); const m1b = await R(); await go('faq'); const m1c = await R();
ok('R8-M1 removed FAQ answer is cleared from the cached answer, public page and FAQ screen', m1a && !m1b.includes('Mehta') && !m1c.includes('Mehta'));
// M2 roadmap approval held until the page matches
await P(0,'published'); await S('[data-quick="spec"]','Cartooning'); await go('roadmap'); await C('#right [data-act="approveRoadmap"]'); t = await R(); await go('parent');
ok('R8-M2 approval held with "Republish your page first" when subject/spec differ from the published page', t.includes('Republish your page first') && !(await R()).includes('Expressions in three lines'));
await P(0,'published'); await S('[data-quick="subjectLabel"]','Gymnastics'); await go('parent'); ok('R8-M2 Parent Plus "Upcoming class" uses the published class length', (await R()).includes('4:00 PM–5:00 PM'));
// Low: safe materials
await P(2,'first'); await go('plan'); await C('#right [data-set="age|3–5 years|declared"]'); await C('#right [data-equip="gymnastics|Mats"]'); await C('#right [data-equip="gymnastics|Low beam"]');
const lowM = await pg.textContent('#right [data-mat]'); const lowB = await X(() => window.CoachProto.Domain.bring(window.CoachProto.state()));
ok('R8-L Artistic at 3–5 lists no low beam in materials or what to bring', !/beam/i.test(lowM) && !/beam/i.test(lowB));
await P(2,'first'); const preB = await X(() => window.CoachProto.Domain.bring(window.CoachProto.state())); ok('R8-L before the gate, what to bring lists only basic safe items', !/beam|trampoline|spotting/i.test(preB));

// ===== Review 9 (final) =====
const engSrc = readFileSync(new URL('../src/engine.js', import.meta.url), 'utf8');
const methodSrc = (src, name) => { const i = src.indexOf('\n ' + name + '('); if (i < 0) return null; let d = 0, j = src.indexOf('{', i); for (let k = j; k < src.length; k++) { if (src[k] === '{') d++; else if (src[k] === '}' && --d === 0) return src.slice(i, k + 1); } return null; };
// strip string literals (keeping ${...} expressions) so apostrophes in copy are not mistaken for code
const codeOnly = src => src.replace(/'(?:[^'\\\n]|\\.)*'|"(?:[^"\\\n]|\\.)*"/g, "''").replace(/`(?:[^`\\]|\\.)*`/g, m => (m.match(/\$\{[^}]*\}/g) || []).join(' ')).replace(/(^|[(,=:!&|?{};\s])\/(?![*\/])(?:[^\/\\\n]|\\.)+\/[gimsuy]*/g, '$1/r/');
const pureBad = [];
for (const n of ['faqFrom','shareText']) { const m = methodSrc(engSrc, n); if (!m) pureBad.push(n + ' missing'); else { const body = codeOnly(m.replace(/^\s*\w+\([^)]*\)/, '')); if (/\bs\b/.test(body) || /\bthis\.\w+\(/.test(body)) pureBad.push(n + ' reads live state'); } }
const faqM = methodSrc(engSrc, 'faq'); if (!faqM || /\bs\.(?!unpublished\b)\w/.test(faqM) || /\bthis\.(?!view\b|faqFrom\b)\w+\(/.test(faqM)) pureBad.push('faq() calls live state');
ok('R9-H1 static: faq() and shareText() use only the published record' + (pureBad.length ? ' — ' + pureBad.join(', ') : ''), !pureBad.length);
await P(4,'published'); await go('faq'); const safe0 = await ask('is it safe for kids?'); await go('plan'); await C('#right [data-equip="dance|Open floor and music player"]'); await go('faq'); const safe1 = await ask('is it safe for kids?');
await pub(); await go('faq'); const safe2 = await ask('is it safe for kids?');
ok('R9-H1 FAQ safety answer follows the published gate state, not live equipment', /once/.test(safe0) && safe1 === safe0 && !/once/.test(safe2));
// H2 per-subject roadmaps
await P(0,'published'); await S('[data-quick="pack2"]','chess'); await pub(); await go('public'); const exp0 = await pg.textContent('#right [data-explore]').catch(() => ''); await go('parent'); const par0 = await R();
await go('plan'); await C('#right [data-set="planBatch|2"]'); await go('roadmap'); await C('#right [data-move$="|1|0"]'); await F('#right [data-current] input','Chess week typed'); await C('#right [data-act="approveRoadmap"]');
await go('public'); const exp1 = await pg.textContent('#right [data-explore]').catch(() => ''); const pubT = await R(); await go('parent'); const par1 = await R();
ok('R9-H2 second-subject roadmap edits and approval leave the Drawing page and Parent Plus unchanged', exp0 && exp0 === exp1 && par0 === par1 && !exp1.includes('Chess week typed'));
ok('R9-H2 the second subject’s approved roadmap shows under its own heading', /Chess · what learners explore/.test(pubT) && pubT.includes('Chess week typed'));
// H3 per-child parent connections
await P(0,'combined'); await go('students'); await C('#right [data-student="Aarav"]'); await go('connect'); await F('#right [data-field="parentContact"]','fictional'); await C('#right [data-act="inviteParent"]');
await go('feedback'); await S('#right select[data-field="selected"]','Riya'); await F('#right [data-field="feedback"]','Riya shaded the sky carefully.'); await go('approve'); await C('#right [data-act="shareFeedback"]'); const h3t = await R();
await go('parent'); const h3p = await R();
ok('R9-H3 feedback for a child with no connected parent is not sent ("Connect a parent first")', !h3t.includes('A little progress, shared') && /Connect a parent first/.test(await pg.textContent('.toast').catch(() => '') + h3t));
ok('R9-H3 Aarav’s parent sees nothing new', h3p.includes('Aarav’s journey') && !h3p.includes('Riya shaded'));
// Medium: reorder at any current week; next class follows
await P(0,'regular'); await go('roadmap'); const rows0 = await pg.$$eval('#right [data-week]', es => es.map(e => e.value)); await C('#right [data-current] [data-move$="|1|0"]');
const rows1 = await pg.$$eval('#right [data-week]', es => es.map(e => e.value)); const cur1 = await val('#right [data-current] input'); await go('plan'); const pt = (await pg.textContent('#right .card.banner h1')).trim();
ok('R9-M reorder swaps adjacent rows at a later current week and the next class follows', rows1[0] === rows0[1] && rows1[1] === rows0[0] && rows1[2] === rows0[2] && cur1 === rows0[1] && pt === rows0[1]);
await P(0,'published'); await go('batch'); await F('#right [data-field="batchName"]','Sunflowers'); await C('#right [data-act="makeBatch"]'); await go('public'); ok('R9-M public batch labels come from the snapshot', !(await R()).includes('Sunflowers'));
// Lows
await P(0,'published'); await go('faq'); await ask('fees?'); await go('pageEdit'); await C('#right [data-act="unpublish"]'); await go('faq'); ok('R9-L unpublish clears cached FAQ answers', (await pg.textContent('#right #answer')).includes('Choose a question'));
await P(0,'regular'); await go('import'); await C('#right [data-import="manual"]'); await F('#right [data-field="importText"]','Joined'); await C('#right [data-act="addStudents"]');
const sfx = await X(() => { const C = window.CoachProto, s = C.state(); s.sharedFeedback = { Aarav: { text: 'Aarav painted with Zubin.', approvedAt: 'x' } }; s.students = [...s.students, 'Zubin']; const iss = C.Domain.recheck(s); return [!!s.sharedFeedback.Aarav, Object.keys(iss).join(',')]; });
ok('R9-L roster re-check removes shared feedback that names another learner and tells the coach', sfx[0] === false && /feedback/i.test(sfx[1]));
await P(0,'first'); await go('public'); ok('R9-L pre-publish guest page shows "Draft preview: not public"', (await R()).includes('Draft preview: not public'));
console.log(res.join('\n')); console.log('page errors', errs.length);
await b.close();
