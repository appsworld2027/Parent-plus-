#!/usr/bin/env node
// Makes the reference pack of the locked V6 prototype: pictures, layout.json, content.json (docs/product/coach-v6/README.md).
// Usage: node scripts/build-v6-reference.mjs [--only <text,text>] [--proto <file>] [--out <dir>]   makes them again
//        node scripts/build-v6-reference.mjs --compare [--only ...] [--proto <file>]             changes nothing; says how far a fresh run is from the pack
// It makes every picture of the pack (since V6.6: the bottom bar changed on all screens), except the eight Welcome slides, which it does not change.
// Taken at rest (reduced motion). What only makes sense while it moves (building, AI reads, listening) is held at 3.6 s, the moment testing/v6/compare.ts uses.
import { mkdirSync, existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { chromium } from 'playwright';

const args = process.argv.slice(2), value = (name, or) => (args.includes(name) ? args[args.indexOf(name) + 1] : or);
const V6 = 'docs/product/coach-v6', proto = resolve(value('--proto', `${V6}/prototype/coach-plus-v6.html`)), pack = `${V6}/reference`, out = value('--out', pack), compare = args.includes('--compare');
const SUBJECTS = ['drawing', 'phonetics', 'gym', 'football'];
const QUALITY = 0.8, HOLD = 3600;

// ---- What is photographed. `run` is a line of the prototype's own script, after its screen is open. ----
const SAY = 'I teach Beginners on Monday, Wednesday and Friday at 4 pm. Intermediate is on the same days at 5 pm, and Advanced at 6.';
const type = (id, words) => `(()=>{const n=document.querySelector('#p1 #${id}');n.value=${JSON.stringify(words)};n.dispatchEvent(new Event('input',{bubbles:true}))})();`;
const tab = (t) => `S.tab='${t}';render();`;
const sheet = (way) => `S.sessions=[];act('cap:${way}',1);`;
const READ = `act('capread',1);`, CHECK = `${READ}WAIT;`;
const text = (words) => `${sheet('text')}${type('captxt', words)}`;
const days = (list) => list.map((d) => `document.querySelector('#p1 [data-a="mday:${d}"]').click();`).join('');
const manual = (list, time, name) => `${tab('manual')}${days(list)}document.querySelector('#p1 #mtime').value='${time}';${type('mname', name)}`;
const ROUTES = [...new Set([...readFileSync(proto, 'utf8').matchAll(/\bSC\.(\w+)\s*=/g)].map((m) => m[1]))];
/** V6.6: a class that is over, with its sample history; three things kept with Record (words of a video, a photo, a picture for one parent). Each is saved the way the coach does it. */
const KEEP = (what) => `act('crdemo:${what}',1);act('crsave',1);WAIT;act('crfin',1);WAIT;`, OVER = `setStage(9);render();`, KEPT = `${OVER}${KEEP('ai')}${KEEP('photo')}${KEEP('shr')}`;
const show = (route, more = '') => `${more}L[1]={route:'${route}',stack:[]};render();`;
/** Enquiries is shown with one enquiry in it, the screens of V6.6 with something kept. */
const FILLED = { inbox: `S.enq=['Priya (parent)'];render();`, recs: KEPT + show('recs'), rec1: KEPT + show('rec1', 'S.libid=S.lib.at(-1).id;'), shr1: KEPT + show('shr1'), actm: OVER + show('actm', 'S.actn=acts().map((a)=>a[0]).sort((a,b)=>actSum(b).l.length-actSum(a).l.length)[0];'), ...Object.fromEntries(['chist', 'crec', 'teach'].map((r) => [r, OVER + show(r)])) };
const MANY = ROUTES.map((name) => ({ name, route: name, all: true, moving: ['build', 'published'].includes(name), run: FILLED[name] }));
const FULL = ['personalise', 'profprev', 'today', 'plan', 'students', 'feedback', 'page'].map((name) => ({ name: `${name}__full`, route: name, full: true }));
const ONE = [
  ...['manual', 'photo', 'text', 'voice'].map((t) => ({ name: `b_schedule_${t}`, route: 'b_schedule', run: `${t === 'manual' ? 'S.sessions=[];' : ''}${tab(t)}` })),
  { name: 'addclass_Tue', route: 'classes', run: `act('addon:Tue',1);` },
  ...[1, 2, 3, 4].map((n) => ({ name: `profprev_tab${n}`, route: 'profprev', run: `ptab=${n - 1};render();` })),
  ...['avatars', 'themes', 'palettes', 'fonts'].map((t) => ({ name: `library_${t}`, route: 'library', run: `S.libtab='${t}';render();` })),
];
ONE.push(
  { name: 'classes_Mon', route: 'classes', run: `selDay='Mon';selCls='';render();` },
  { name: 'classes_Mon_selected', route: 'classes', run: `selDay='Mon';selCls='';render();document.querySelector('#p1 [data-sel]').click();L[1]={route:'classes',stack:[]};L[2]={route:null,stack:[]};render();` },
  { name: 'classes_Tue', route: 'classes', run: `selDay='Tue';selCls='';render();` },
  { name: 'classes_Tue_added', route: 'classes', run: `act('addon:Tue',1);document.querySelector('#p1 #mtime').value='4:00 PM';${type('mname', 'Beginners')}act('sim:manual',1);` },
  ...['quick', 'type', 'voice'].map((m) => ({ name: `feedback_${m}`, route: 'feedback', run: `S.fbpane='msg';S.fb.mode='${m}';render();` })),
  ...['empty', 'error', 'loading', 'offline'].map((m) => ({ name: `state_${m}`, route: 'today', run: `S.sim='${m}';render();` })),
  // New with V6.5.
  { name: 'page_live', route: 'page', run: `S.f.pub=true;render();` },
  // New with V6.6: the other tabs and states of its screens.
  ...['m', 'a'].map((v) => ({ name: `chist_${{ m: 'moments', a: 'activities' }[v]}`, route: 'chist', run: OVER + show('chist', `S.chtab='${v}';`), measured: true })),
  ...['m', 'n'].map((v) => ({ name: `student_${{ m: 'moments', n: 'next' }[v]}`, route: 'student', run: KEPT + show('student', `S.kid=S.kids[1];S.sttab='${v}';`), measured: true })),
  { name: 'student_new', route: 'student', run: `S.hist=false;S.kid=S.kids[0];render();`, measured: true },
  { name: 'class_over', route: 'class', run: OVER + show('class'), measured: true },
  { name: 'feedback_new', route: 'feedback', run: `setStage(2);${show('feedback')}`, measured: true },
  { name: 'feedback_to_parents', route: 'feedback', run: KEPT + show('feedback', `S.fbpane='msg';`), measured: true },
  { name: 'today_reviewed', route: 'today', run: `act('rvdemo:kept',1);act('rvfin',1);`, measured: true },
  { name: 'today_unfinished', route: 'today', run: `act('rvdemo:review',1);act('rvclose',1);act('rvlater',1);`, measured: true },
  { name: 'crec_waiting', route: 'crec', run: KEPT + show('crec', `S.recid=HIST().at(-1).id;`), measured: true },
  { name: 'crec_delete', route: 'crec', run: `act('rvdemo:kept',1);act('rvfin',1);${show('crec', `S.recid=S.recs.at(-1).id;`)}act('recask',1);`, measured: true },
  { name: 'rec1_delete', route: 'rec1', run: `${KEPT}${show('rec1', 'S.libid=S.lib[0].id;')}act('crask:all',1);`, measured: true },
  { name: 'shr1_take_back', route: 'shr1', run: `${KEPT}${show('shr1')}S.recask=true;render();`, measured: true },
  { name: 'actm_empty', route: 'actm', run: OVER + show('actm', `S.actn=acts()[0][0];`), measured: true },
  ...['recs', 'shr1', 'chist', 'teach', 'crec'].map((r) => ({ name: `${r}_empty`, route: r, run: show(r, 'S.hist=false;'), measured: true })),
);
/** The two sheets of V6.6, state by state: Record anything (crBox) and Class review (rvBox). 03-SCREENS.md, "V6.6 for the builders", says the same. */
const cr = (what, more = '') => `${OVER}act('crdemo:${what}',1);${more}`, rv = (what, more = '') => `act('rvdemo:${what}',1);${more}`;
const SHEETS = [
  ['rec_choose', `${OVER}act('cropen',1);`], ['rec_audio_ready', cr('audio', `crO.st='ready';render();`)], ['rec_audio', cr('audio'), true], ['rec_audio_paused', cr('audio', `act('crpause',1);`)],
  ['rec_video_ready', cr('cam')], ['rec_video', cr('cam', `act('crgo',1);`), true], ['rec_video_paused', cr('cam', `act('crgo',1);act('crpause',1);`)], ['rec_photo_ready', cr('cam', `S.cr.mode='photo';render();`)],
  ['rec_file', `${OVER}act('cropen',1);act('crmode:file',1);`], ['rec_write', `${OVER}act('cropen',1);act('crmode:text',1);`], ['rec_off', cr('off')], ['rec_nothing', cr('off', `crO.fail='empty';render();`)],
  ['rec_video_check', cr('video')], ['rec_video_ai_reads', cr('video', `S.cr.none=true;act('crai',1);`), true], ['rec_video_ai_failed', cr('video', `S.cr.ai={st:'fail',c:'busy'};render();`)], ['rec_video_notes', cr('ai')],
  ['rec_photo_check', cr('photo')], ['rec_photo_not_agreed', cr('photo', `S.cr.who=[S.kids[3]];render();`)], ['rec_photo_two', cr('photo', `S.cr.who=S.kids.slice(0,2);render();`)], ['rec_photo_share', cr('shr')],
  ['rec_share_other_name', cr('shr', `S.cr.cap=first(S.kids[0])+' helped too';render();`)], ['rec_discarded', cr('photo', `act('crdisc',1);`)],
  ['rec_draft', cr('photo', `act('crclose',1);act('crlater',1);act('cropen',1);`)], ['rec_leave_recording', cr('audio', `act('crclose',1);`)], ['rec_leave_check', cr('photo', `act('crclose',1);`)],
  ['rec_kept', cr('ai', `act('crsave',1);WAIT;`)], ['rec_kept_shared', cr('shr', `act('crsave',1);WAIT;`)],
  ['rev_choose', rv('start')], ['rev_rec', rv('rec'), true], ['rev_paused', rv('rec', `act('rvpause',1);`)], ['rev_hear', rv('hear')], ['rev_write', rv('start', `act('rvwrite',1);`)], ['rev_reads', rv('hear', `act('rvprep',1);`), true],
  ['rev_check', rv('review')], ['rev_check_words', rv('review', `act('rvsr:'+S.rvd.items.find(i=>i.on).id,1);`)], ['rev_check_edit', rv('review', `act('rved:'+S.rvd.items.find(i=>i.on).id,1);`)], ['rev_taps', rv('start', `act('rvtaps',1);`)],
  ['rev_blocked', rv('blocked')], ['rev_offline', rv('offline', 'WAIT;')], ['rev_failed', rv('error', 'WAIT;')], ['rev_no_words', rv('empty', 'WAIT;')],
  ['rev_draft', rv('review', `act('rvclose',1);act('rvlater',1);act('rvrev:any',1);`)], ['rev_leave_recording', rv('rec', `act('rvclose',1);`)], ['rev_leave_check', rv('review', `act('rvclose',1);`)], ['rev_kept', rv('kept')],
].map(([name, run, moving]) => ({ name, route: 'today', run, moving, measured: true, full: false }));
/** The 12 stages of each subject, at their full length, and the 13 personas as they open. */
const STAGE = Array.from({ length: 12 }, (_, i) => ({ name: `stage${i + 1}`, stage: i + 1, all: true, full: true, measured: true, folder: 'journey', file: (s) => `${s}__stage${String(i + 1).padStart(2, '0')}` }));
const PERSONA = Array.from({ length: 13 }, (_, i) => ({ name: `p${i + 1}`, persona: `p${i + 1}`, folder: 'personas', file: () => `p${i + 1}` }));
/** New with V6.4; also measured in layout.json, where only the sheet or window on top is listed. */
const STATES = [
  ['cap_voice_tell', sheet('voice'), { moving: true }], ['cap_voice_read', sheet('voice') + READ, { moving: true }], ['cap_voice_check', sheet('voice') + CHECK],
  ['cap_voice_blocked', `S.sim='blocked';${sheet('voice')}`], ...['empty', 'offline', 'error'].map((s) => [`cap_voice_${s}`, `S.sim='${s}';${sheet('voice')}${CHECK}`]),
  ['cap_photo_live', sheet('photo')], ['cap_photo_shot', `${sheet('photo')}act('capshot',1);`], ['cap_photo_read', `${sheet('photo')}act('capshot',1);${READ}`, { moving: true }],
  ['cap_photo_check', `${sheet('photo')}act('capshot',1);${CHECK}`], ['cap_photo_enlarged', `${sheet('photo')}act('capshot',1);${CHECK}act('capbig',1);`],
  ['cap_photo_blocked', `S.sim='blocked';${sheet('photo')}`], ['cap_photo_empty', `S.sim='empty';${sheet('photo')}act('capshot',1);${CHECK}`],
  ['cap_text_empty', sheet('text')], ['cap_text_filled', text(SAY)], ['cap_text_read', text(SAY) + READ, { moving: true }], ['cap_text_check', text('Beginners Monday and Wednesday 4 pm. Intermediate Saturday 10 am.') + CHECK],
  ['cap_check_guess', text('Beginners Monday and Wednesday at 5. Advanced 6 pm.') + CHECK], ['cap_check_missing', text('Beginners on Monday and Wednesday. Advanced Saturday 6 pm.') + CHECK],
  ['cap_check_edit', `${text(SAY)}${CHECK}act('caped:0',1);act('tpo',1);`], ['cap_check_clash', `${text('Beginners Monday 4 pm. Advanced Monday 4:30 pm.')}${CHECK}`], ['cap_check_leave', `${text(SAY)}${CHECK}act('capclose',1);`],
].map(([name, run, more]) => ({ name, route: 'b_schedule', run, measured: true, ...more })).concat([
  { name: 'b_schedule_manual_time', route: 'b_schedule', run: `S.sessions=[];${tab('manual')}act('tpo',1);`, measured: true },
  { name: 'b_schedule_manual_ready', route: 'b_schedule', run: `S.sessions=[];${manual(['Tue', 'Thu'], '5:30 PM', 'Beginners')}`, measured: true },
  { name: 'b_schedule_manual_clash', route: 'b_schedule', run: `S.sessions=parseWeek('Mon Wed Fri 4pm Beginners');${manual(['Mon', 'Wed'], '4:00 PM', 'Advanced')}document.querySelector('#p1 .clash details').open=true;`, measured: true },
  { name: 'b_schedule_manual_repeat', route: 'b_schedule', run: `S.sessions=parseWeek('Mon Wed Fri 4pm Beginners');${manual(['Mon', 'Wed'], '4:00 PM', 'Beginners')}`, measured: true },
  { name: 'b_review_clash', route: 'b_review', run: `S.sessions=parseWeek('Mon Wed Fri 4pm Beginners, Mon Wed 4:30pm Intermediate, Sat 10am Advanced');render();`, measured: true },
  { name: 'profprev_help', route: 'profprev', run: `act('helpgo',1);`, measured: true },
  { name: 'profprev_help_answer', route: 'profprev', run: `act('helpgo',1);${type('helpq', 'How do I use the QR code?')}act('helpask',1);`, measured: true },
  { name: 'profprev_help_none', route: 'profprev', run: `act('helpgo',1);${type('helpq', 'What fee should I charge?')}act('helpask',1);`, measured: true },
]);

const fileOf = (j) => `${j.folder ?? 'screens'}/${j.file?.(j.subject) ?? `${j.subject}__${j.name}`}.webp`;
const jobs = [...MANY, ...FULL, ...ONE, ...STATES, ...SHEETS, ...STAGE, ...PERSONA].flatMap((s) => (s.all ? SUBJECTS : ['drawing']).map((subject) => ({ ...s, subject })));
const only = value('--only', '').split(',').filter(Boolean), wanted = jobs.filter((j) => !compare || existsSync(join(pack, fileOf(j)))).filter((j) => !only.length || only.some((o) => o === j.name || `${j.subject}/${j.name}` === o));

// ---- Opening, measuring, photographing ----
const face = (w, f) => `@font-face{font-family:'Plus Jakarta Sans';font-weight:${w};src:url(data:font/ttf;base64,${readFileSync(resolve('assets/fonts', `PlusJakartaSans_${f}.ttf`)).toString('base64')})}`;
const FONTS = face(400, '400Regular') + face(500, '500Medium') + face(600, '600SemiBold') + face(700, '700Bold') + face(800, '800ExtraBold');
const browser = await chromium.launch(existsSync('/opt/pw-browsers/chromium') ? { executablePath: '/opt/pw-browsers/chromium' } : {});

async function open(job) {
  const page = await browser.newPage({ viewport: { width: 1200, height: 1000 }, deviceScaleFactor: 2, reducedMotion: job.moving ? 'no-preference' : 'reduce' });
  await page.clock.install({ time: new Date('2026-12-21T13:49:00+05:30') }); await page.clock.pauseAt(new Date('2026-12-21T13:50:00+05:30'));
  await page.route(/^https?:/, (r) => r.abort());
  await page.goto(`file://${proto}`);
  await page.addStyleTag({ content: `${FONTS} *{caret-color:transparent!important}` });
  await page.evaluate(() => Promise.all([400, 500, 600, 700, 800].map((w) => document.fonts.load(`${w} 16px 'Plus Jakarta Sans'`))));
  // Stage 7: classes, students and course are there. Notes for reviewers off.
  if (job.persona) await page.evaluate(`S.fr=false;S.pid='${job.persona}';S.exp=P().exp;S.entry=PENTRY[S.pid]||'B';setStage(PSTAGE[S.pid]||7);render()`);
  else await page.evaluate(`S.exp='${job.subject}';S.fr=false;setStage(${job.stage ?? 7});${job.stage ? '' : `L[1]={route:'${job.route}',stack:[]};`}render()`);
  for (const [i, part] of (job.run ?? '').split('WAIT;').entries()) { if (i) await page.clock.runFor(3000); await page.evaluate(`(()=>{${part}})()`); }
  await page.evaluate(() => { document.activeElement?.blur?.(); return Promise.all([...document.images].map((i) => i.decode().catch(() => undefined))); });
  if (job.moving) await page.evaluate((t) => document.getAnimations().forEach((a) => { a.pause(); a.currentTime = t; }), HOLD);
  await page.waitForLoadState('load');
  return page;
}
/** Lets the phone grow to its whole content. Returns [height, how much a coach has to scroll]. */
const grow = (page) => page.evaluate(() => {
  const phone = document.getElementById('p1'), top = phone.querySelector('.hov .cbd, .hov .hlp'), part = top ?? phone.querySelector('.scr'), scrolls = part ? part.scrollHeight - part.clientHeight : 0;
  phone.style.maxHeight = 'none'; phone.style.height = top ? `${812 + scrolls}px` : 'auto';
  return [Math.round(phone.getBoundingClientRect().height), scrolls];
});
const measure = (page) => page.evaluate(() => {
  const phone = document.getElementById('p1'), o = phone.getBoundingClientRect(), root = phone.querySelector('.hov') ?? phone, round = (n) => Math.round(n * 10) / 10, clear = 'rgba(0, 0, 0, 0)';
// Listed: words, controls, pictures and these parts of a screen. Colours, corners and borders stand on controls and on the boxes only.
  const LISTED = /^(BUTTON|INPUT|TEXTAREA|SELECT|IMG|svg|NAV)$/, BOXES = /^(c|hero|chip|btn|cz|ic|tabs|pub|pvt|av|qr|art|banner|stat|vc|ring|hsh|cvf|clash|tpk|csr|mkp|crd|cwn|nbk|hans)$/, PARTS = /^(top|pt|seg|duo|rail|days|adb|rm|li|cph|cst|cft|ccl|avn)$/;
  return [...root.querySelectorAll('*')].flatMap((e) => {
    if (e.closest('svg') && e.tagName !== 'svg') return [];
    const r = e.getBoundingClientRect(), s = getComputedStyle(e); if (!r.width || !r.height || s.visibility === 'hidden') return [];
    const text = [...e.childNodes].filter((n) => n.nodeType === 3).map((n) => n.nodeValue.trim()).filter(Boolean).join(' ').replace(/\s+/g, ' '), names = e.tagName === 'svg' ? [] : [...e.classList], aria = e.getAttribute('aria-label');
    const box = /^(BUTTON|NAV)$/.test(e.tagName) || (e.tagName !== 'svg' && names.some((n) => BOXES.test(n)));
    if (!text && !box && !LISTED.test(e.tagName) && !names.some((n) => PARTS.test(n))) return [];
    const x = { t: e.tagName.toLowerCase() }, d = e.dataset;
    if (names.length) x.c = names.join('.');
    Object.assign(x, { x: round(r.x - o.x), y: round(r.y - o.y), w: round(r.width), h: round(r.height) });
    if (text) Object.assign(x, { text, font: `${round(parseFloat(s.fontSize))}px/${s.fontWeight}`, color: s.color });
    const act = d.a ?? ['open', 'go', 'tab'].filter((k) => d[k]).map((k) => `${k}:${d[k]}`)[0]; if (act) x.act = act;
    if (/^(INPUT|TEXTAREA|SELECT)$/.test(e.tagName)) { if (e.value) x.val = e.value; else if (e.placeholder) x.ph = e.placeholder; }
    else if (box) {
      if (s.backgroundImage !== 'none') x.bgi = s.backgroundImage.replace(/url\(.*?\)/g, 'url(asset)'); else if (s.backgroundColor !== clear) x.bg = s.backgroundColor;
      if (s.borderTopLeftRadius !== '0px') x.r = s.borderTopLeftRadius;
      if (parseFloat(s.borderTopWidth)) x.b = `${s.borderTopWidth} ${s.borderTopColor}`;
    }
    if (aria) x.aria = aria;
    return [x];
  });
});
const painter = await browser.newPage();
const webp = async (png) => Buffer.from((await painter.evaluate(async ([src, q]) => { const i = new Image(); i.src = src; await i.decode(); const c = document.createElement('canvas'); c.width = i.width; c.height = i.height; c.getContext('2d').drawImage(i, 0, 0); return c.toDataURL('image/webp', q); }, [`data:image/png;base64,${png.toString('base64')}`, QUALITY])).split(',')[1], 'base64');
/** How far two pictures are apart: average difference of a colour value (0 to 255), and the share of points that differ clearly. */
const apart = (a, b) => painter.evaluate(async (two) => { const [p, q] = await Promise.all(two.map(async (src) => { const i = new Image(); i.src = src; await i.decode(); const c = document.createElement('canvas'); c.width = i.width; c.height = i.height; const g = c.getContext('2d'); g.drawImage(i, 0, 0); return { w: i.width, h: i.height, d: g.getImageData(0, 0, i.width, i.height).data }; }));
  if (p.w !== q.w || p.h !== q.h) return `size ${p.w}x${p.h} and ${q.w}x${q.h}`; let sum = 0, far = 0; for (let i = 0; i < p.d.length; i += 4) { const m = [0, 1, 2].map((k) => Math.abs(p.d[i + k] - q.d[i + k])); sum += m[0] + m[1] + m[2]; if (Math.max(...m) > 48) far++; } const n = p.d.length / 4; return `average ${(sum / n / 3).toFixed(2)}, clearly different ${(far / n * 100).toFixed(2)}%`; }, [a, b].map((f) => `data:image/webp;base64,${f.toString('base64')}`));

const layout = JSON.parse(readFileSync(join(pack, 'layout.json'), 'utf8')), measured = {}, pictures = [];
async function one(job, at) {
  const page = await open(job), key = `${job.subject}/${job.name}`, file = fileOf(job);
  let size; if (job.full) size = await grow(page);
  const photo = await webp(await page.locator('#p1').screenshot()); pictures[at] = [file, photo];
  if (job.all || job.measured) { const [height, scrolls] = size ?? await grow(page); sizes[at] = [key, { height, ...(scrolls > 0 ? { scrolls } : {}), elements: await measure(page) }]; }
  await page.close();
  if (!compare) return;
  const was = layout[key], now = sizes[at]?.[1]; let words = 'not measured';
  if (was && now) { const same = was.elements.filter((e, i) => JSON.stringify(e) === JSON.stringify(now.elements[i])).length; words = `height ${was.height}/${now.height}, scrolls ${was.scrolls ?? 0}/${now.scrolls ?? 0}, elements ${was.elements.length}/${now.elements.length}, exactly the same ${same}`; }
  console.log(`${key}: ${words}; picture ${await apart(readFileSync(join(pack, file)), photo)}`);
  if (args.includes('--show') && was && now) was.elements.forEach((e, i) => { const [a, b] = [JSON.stringify(e), JSON.stringify(now.elements[i])]; if (a !== b) console.log(`  - ${a}\n  + ${b}`); });
}
// Six at a time; the order of the files stays that of the list.
const sizes = [], line = [...wanted.entries()];
await Promise.all(Array.from({ length: 6 }, async () => { for (let next = line.shift(); next; next = line.shift()) await one(next[1], next[0]); }));
Object.assign(measured, Object.fromEntries(sizes.filter(Boolean)));
// ---- Words, themes and palettes: the parts content.json already has, as the prototype has them now, those V6.4 brought, and the fixed wording, activities and samples of V6.6's recorder and review. ----
if (!compare && !only.length) {
  const page = await open({ subject: 'drawing', route: 'today' }), file = join(pack, 'content.json'), content = JSON.parse(readFileSync(file, 'utf8'));
  // A message is a function of the way it was given; each of its three wordings stands here once.
  const added = await page.evaluate(`({HELP,CAPN,CFAIL:Object.fromEntries(Object.entries(CFAIL).map(([k,f])=>[k,Object.fromEntries(Object.keys(CAPN).filter(m=>k!=='blocked'||m!=='text').map(m=>[m,f({mode:m})]))]))})`);
  const V66 = ['CRM', 'CRMAX', 'RVMAX', 'RVF', 'AIF', 'SRC', 'MN', 'aimT', 'AC', 'RX'], now = {};
  for (const name of new Set([...Object.keys(content), ...V66])) if (!(name in added)) { const got = await page.evaluate(`typeof ${name}==='undefined'?null:JSON.parse(JSON.stringify(${name}))`); if (got !== null) now[name] = got; } // one the prototype no longer has stays as it was
  await page.close(); mkdirSync(out, { recursive: true }); writeFileSync(join(out, 'content.json'), `${JSON.stringify({ ...content, ...now, ...added }, null, 1)}\n`);
}
await browser.close();
if (!compare) {
  mkdirSync(join(out, 'screens'), { recursive: true }); for (const folder of ['journey', 'personas']) mkdirSync(join(out, folder), { recursive: true }); for (const [file, photo] of pictures) writeFileSync(join(out, file), photo);
  writeFileSync(join(out, 'layout.json'), `{\n${Object.entries({ ...layout, ...measured }).map(([k, v]) => `${JSON.stringify(k)}:${JSON.stringify(v)}`).join(',\n')}\n}\n`);
  console.log(`${pictures.length} pictures, ${Math.round(pictures.reduce((n, [, p]) => n + p.length, 0) / 1024)} KB; ${Object.keys(measured).length} screens measured`);
}
