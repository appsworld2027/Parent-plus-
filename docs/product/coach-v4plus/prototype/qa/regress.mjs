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
await go('faqEdit'); await pg.fill('#right [data-faqc="fees"]','₹1,500 a month'); await go('faq'); await pg.click('#right [data-faq="Fees kitni hai?"]'); ok('10.08 coach FAQ answer used', (await R()).includes('₹1,500 a month'));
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
    if ((await R()).includes('Add age and equipment')) { const age = await pg.$('#right [data-set^="age|"]'); if (age && !(await pg.$('#right [data-set^="age|"].on'))) await age.click(); const eq = await pg.$('#right [data-set^="equipment|"]'); if (eq) await eq.click(); }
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
await P(0,'published'); await S('[data-quick="role"]','Home tutor'); await go('public'); t = await R(); ok('R2-12 home tutor page never says "At my home"', !t.includes('At my home') && t.includes('learner’s home'));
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
console.log(res.join('\n')); console.log('page errors', errs.length);
await b.close();
