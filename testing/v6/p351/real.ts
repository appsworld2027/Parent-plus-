// @ts-nocheck -- P351: helpers of the acceptance walks on the local services (testing/v6/w7/stack/up.sh), on top of P303's kit.
import { b, home, into, make, phone, sql, tab } from '../accept3/a-kit';
import { sayer } from './say';
export { b, home, into, make, phone, sql, tab, sayer };
export const OUT = process.env.P351_OUT;
/** The subject of this run (SUB) and what the app calls things there: the running class's first activity, a skill, the four weeks. */
export const SUB = process.env.SUB ?? 'gymnastics', { act: ACT, skill: SKILL, weeks: WEEKS } = {
  gymnastics: { act: 'Feet first', skill: 'Balance', weeks: ['Balance on lines', 'Strong, still shapes', 'Scarves and flow', 'Calm and flexible'] },
  drawing: { act: 'Quick recap', skill: 'Line control', weeks: ['Discover shapes and lines', 'Explore colour and expression', 'Create characters and stories', 'Bring it all together'] },
  phonetics: { act: 'Sound effects', skill: 'Blending', weeks: ['Listen and discover sounds', 'Letter sounds: s, a, t, p', 'Blend sounds into words', 'Bring it all together'] },
  football: { act: 'Moving warm-up', skill: 'Ball control', weeks: ['Getting to know the ball', 'Moving with the ball', 'Passing and aiming', 'Play together'] },
}[SUB];
/** TZONE: another time zone for the academy, for the hours around midnight in India, when a class 'in 50 minutes' is tomorrow's.
 *  One coach, classes 21, 14 and 7 days ago and one that ended five minutes ago; children with names that are easily mixed up. */
export const world = (tag, more = '', subject = SUB) => make(tag, `o=coach('${tag}','Ananya Rao',subjects=('${subject}',)); sql("update academies set timezone='${process.env.TZONE ?? 'Asia/Kolkata'}' where id='%s'"%o.ac); a=batch(o,'Beginners')
for d in (21,14,7): one(o,a,'-%d days'%d)
one(o,a,'-65 minutes'); one(o,a,'1 day')
kids={n:kid(o,n,[a]) for n in ('Aarav Mehta','Meera Iyer','Rehan Khan','Mira Shah','Mira Das')}
sql("update public.enrolments set starts_on=current_date-60 where batch_id='%s'"%a)
${more}
out(OUT,o=o,a=a,kids=kids)`);
export const seen = async p => (await p.locator('body').innerText()).replace(/\s*\n\s*/g, ' | ');
export const step = async (p, name, n = 1100) => { await p.waitForTimeout(n); await p.screenshot({ path: `${OUT}/shots/${name}.png` }); const w = await seen(p); console.log(`## ${name}: ${w.slice(0, Number(process.env.LONG ?? 900))}`); return w; };
export const record = p => p.getByTestId('v6-record');
export const sheet = p => p.getByRole('dialog').last();
/** Every request the page sends: address, size and the first letters of what goes out. */
export const listen = p => { const all = []; p.on('request', r => { const u = r.url(); if (/^(data|blob):/.test(u) || r.method() === 'GET' && !/functions/.test(u)) return; all.push({ m: r.method(), u: u.replace(/^https?:\/\/[^/]+/, ''), body: r.postData() ?? '', n: r.postDataBuffer()?.length ?? 0 }); }); return all; };
export const names = p => p.getByRole('button').evaluateAll(l => l.map(e => `${(e.getAttribute('aria-label') || e.textContent).trim().slice(0, 60)}${e.getAttribute('aria-disabled') === 'true' ? ' (off)' : ''}`));
export const look = async (p, name, wait = 900) => { await p.waitForTimeout(wait); await p.screenshot({ path: `${OUT}/shots/${name}.png` }); const s = sheet(p), on = await s.count(); const w = on ? (await s.innerText()).replace(/\s*\n\s*/g, ' | ') : await seen(p); console.log(`## ${name}: ${w.slice(0, Number(process.env.LONG ?? 900))}\n   BUTTONS ${on ? (await names(s)).join(' ; ').slice(0, 700) : ''}`); return w; };
/** What lies on the phone: every store of the browser, with the kinds of the files in it. */
export const onPhone = p => p.evaluate(async () => { const out = { idb: [], local: Object.keys(localStorage), localWords: JSON.stringify({ ...localStorage }), caches: await caches.keys(), session: Object.keys(sessionStorage) };
  for (const d of await indexedDB.databases()) { const db = await new Promise((ok, no) => { const r = indexedDB.open(d.name); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); }); for (const n of db.objectStoreNames) { const rows = await new Promise(ok => { const q = db.transaction(n).objectStore(n).getAll(); q.onsuccess = () => ok(q.result); }); const kinds = v => v instanceof Blob ? [`blob ${v.type} ${v.size}`] : v instanceof ArrayBuffer ? [`bytes ${v.byteLength}`] : ArrayBuffer.isView(v) ? [`bytes ${v.byteLength}`] : v && typeof v === 'object' ? Object.values(v).flatMap(kinds) : []; for (const r of rows) out.idb.push({ store: `${d.name.replace(/[0-9a-f-]{30,}/, '<coach>')}/${n}`, files: kinds(r), text: JSON.stringify(r)?.slice(0, 260) }); } db.close(); } return out; });
/** A small file store in place of Supabase Storage, which the local services do not have. It keeps bytes in memory and writes the row the database looks for. Who may read is NOT tested here (db.probe.ts asks the database). */
export const store = async (ctx, files) => ctx.route(/\/storage\/v1\//, async r => {
  const q = r.request(), u = new URL(q.url()), path = decodeURIComponent(u.pathname.replace(/^.*\/storage\/v1\/object\/(sign\/|authenticated\/|public\/)?/, '')), cors = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*' }; if (q.method() === 'OPTIONS') return r.fulfill({ status: 204, headers: cors });
  files.log.push(`${q.method()} ${u.pathname}`); const [bucket, ...rest] = path.split('/'), name = rest.join('/');
  if (/\/object\/sign\//.test(u.pathname) && q.method() === 'POST') return files[name] ? r.fulfill({ json: { signedURL: `/object/sign/${bucket}/${name}?token=t` }, headers: cors }) : r.fulfill({ status: 400, json: { error: 'not_found' }, headers: cors });
  if (q.method() === 'GET') return files[name] ? r.fulfill({ body: files[name], contentType: 'image/jpeg', headers: cors }) : r.fulfill({ status: 404, headers: cors });
  let body = q.postDataBuffer(); const at = body.indexOf(Buffer.from([0xff, 0xd8, 0xff])), end = body.lastIndexOf(Buffer.from([0xff, 0xd9])); if (at < 0) { files.log.push('NOT A JPEG'); return r.fulfill({ status: 400, json: {}, headers: cors }); } body = body.subarray(at, end + 2); files[name] = body;
  sql(`insert into storage.objects(bucket_id,name,metadata) values ('${bucket}','${name}','{"mimetype":"image/jpeg","size":${body.length}}')`); return r.fulfill({ json: { Key: path, Id: '1' }, headers: cors });
});
export const press = async (p, x, at = sheet(p)) => { const l = at.getByRole('button', { name: x }).first(); await l.click(); await p.waitForTimeout(350); };
export const media = p => p.evaluate(() => [...document.querySelectorAll('video,audio')].map(v => ({ tag: v.tagName, controls: v.controls, pip: v.disablePictureInPicture, remote: v.disableRemotePlayback, list: v.getAttribute('controlslist'), inline: v.playsInline, menu: !v.dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, cancelable: true })) })));
