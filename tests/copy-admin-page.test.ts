// @vitest-environment happy-dom
// Runs the real public/admin/copy.js in a page with a pretend server. No network, fictional data.
import { readFileSync } from 'node:fs';
import { beforeEach, describe, expect, it } from 'vitest';

const HTML = readFileSync('public/admin/index.html', 'utf8').replace(/^[\s\S]*<body>|<script[\s\S]*$/g, ''), CODE = readFileSync('public/admin/copy.js', 'utf8');
const preview = JSON.parse(readFileSync('public/admin/copy-seed.json', 'utf8')).preview;
const ID = 'app|today.title', $ = (s: string) => document.querySelector(s) as any;
const settle = async () => { for (let i = 0; i < 30; i++) await new Promise(r => setTimeout(r, 0)); };
const everyLine = JSON.parse(readFileSync('public/admin/copy-seed.json', 'utf8')).lines as { id: string }[];
let shipped: { id: string }[] = [], sent: { id: string }[][] = [];
let calls: string[], refuse: Record<string, { code: string; message: string } | undefined>, server: any, admin: boolean, past: unknown[], updates: any[] = [], known: any = {};
const reply = (body: unknown, ok = true) => ({ ok, status: ok ? 200 : 400, json: async () => body, text: async () => JSON.stringify(body) });

async function open(vars: string[] = ['name']) {
  document.body.innerHTML = HTML; calls = []; refuse = {}; admin = true; past = [{ version: 2, at: 0, changed: 1, note: 'Secret note' }, { version: 1, at: 0, changed: 1, note: '' }];
  server = { id: ID, place: 'Today', label: 'Title', vars, max: 40, options: ['Old words'], live: 1, inApp: 'Old words', at: 't1', ...known };
  sessionStorage.setItem('cp_admin', JSON.stringify({ a: 'token', r: 'renew', until: Date.now() + 1e6 }));
  (globalThis as any).fetch = async (url: string, init: any) => {
    if (url.endsWith('copy-seed.json')) return reply({ version: 6, preview, lines: shipped });
    const name = url.split('/').pop()!; calls.push(name); if (refuse[name]) return reply(refuse[name], false);
    const args = init?.body ? JSON.parse(init.body) : {};
    if (name === 'library_copy_sync') { sent.push(args.rows); if (args.rows.length > 2000) return reply({ code: '22023', message: 'Not a list of lines' }, false); }
    if (name === 'library_copy_update') { updates.push(args); return reply(args.rows.length); }
    if (name === 'library_admin_check') return reply(admin);
    if (name === 'library_copy_list') return reply([{ ...server }]);
    if (name === 'library_copy_save') { server = { ...server, options: args.p_options, live: args.p_live, at: 't2' }; return reply({ at: 't2' }); }
    if (name === 'library_copy_history') return reply(past);
    return reply(3);
  };
  new Function('module', CODE).call(globalThis, undefined); await settle();
  if (admin) { $('#tabs [data-v="app"]').click(); await settle(); }
}
const type = async (text: string) => { const t = $('#list textarea'); t.value = text; t.dispatchEvent(new Event('change', { bubbles: true })); await settle(); };
beforeEach(() => { shipped = []; sent = []; updates = []; known = {}; return open(); });

describe('Admin page', () => {
  it('the app has more lines than the database takes at once (2000): they go in parts, each line once, and the page opens', async () => {
    shipped = everyLine; expect(shipped.length).toBeGreaterThan(2000); await open();
    expect(sent.length).toBeGreaterThan(1); expect(sent.flat().map(l => l.id)).toEqual(everyLine.filter(l => l.id !== ID).map(l => l.id)); expect($('#msg').textContent).toBe(''); expect($('#list textarea')).not.toBeNull();
  });
  it('a later app: changed and missing lines are sent with the number of the file, unchanged ones are not, and the page says what came', async () => {
    const mine = { id: ID, place: 'Today', label: 'Title', vars: ['name'], max: 40, options: ['Old words'] }; known = { shipped: ['Old words'], v: 5 };
    shipped = [mine, { ...mine, id: 'app|new.line' }] as never; await open(); expect(updates).toEqual([{ p_version: 6, rows: [shipped[1]] }]); expect(sent).toEqual([]);
    updates = []; shipped = [{ ...mine, options: ['Better words'] }] as never; await open(); expect(updates.map(u => u.rows.map((r: any) => r.options[0]))).toEqual([['Better words']]); expect($('#msg').textContent).toContain('1 line has newer words from the app'); expect($('#msg').className).toBe('ok');
    updates = []; known.v = 7; await open(); expect(updates, 'an older page').toEqual([]);
  });
  it('a line that stops Publish is named', async () => { await type('x'.repeat(41)); $('#pub').click(); await settle(); expect($('#msg').textContent).toContain('Title'); expect(calls).not.toContain('library_copy_publish'); });
  it('S1: a placeholder name reaches the page as text, never as markup', async () => {
    await open(['<img src=x onerror=alert(1)>']);
    expect($('#list img')).toBeNull(); expect($('#list').textContent).toContain('{<img src=x onerror=alert(1)>}');
  });
  it('S2: the database message for a line changed by someone else is shown', async () => {
    refuse.library_copy_save = { code: 'P0409', message: 'Someone else changed this line. Reload to see it.' }; await type('New words');
    expect($('#msg').textContent).toBe('Not saved: Someone else changed this line. Reload to see it.');
  });
  it('S4: Publish stops when an edit was not saved, keeps the words, and works once saving works again', async () => {
    refuse.library_copy_save = { code: 'XX000', message: 'Something went wrong. Try again.' }; await type('New words');
    $('#pub').click(); await settle();
    expect(calls).not.toContain('library_copy_publish'); expect($('#list textarea').value).toBe('New words');
    expect($('#msg').textContent).toContain('Not saved'); expect($('#msg').className).toBe(''); expect($('#pub').disabled).toBe(false);
    refuse = {}; $('#pub').click(); await settle();
    expect(server.options).toEqual(['New words']); expect(calls).toContain('library_copy_publish'); expect($('#msg').textContent).toContain('Published as version 3');
  });
  it('S4: "Go back to this" stops when an edit was not saved', async () => {
    refuse.library_copy_save = { code: 'P0409', message: 'Someone else changed this line. Reload to see it.' }; await type('New words');
    $('#his').click(); await settle(); $('[data-back]').click(); $('[data-back]').click(); await settle();
    expect(calls).not.toContain('library_copy_restore'); expect($('#list textarea').value).toBe('New words'); expect($('#msg').textContent).toContain('Not saved'); expect($('[data-back]').disabled).toBe(false);
  });
  it('S4: "Go back to this" also stops when an edit breaks a rule and so was never sent', async () => {
    await type('x'.repeat(41)); $('#his').click(); await settle(); $('[data-back]').click(); $('[data-back]').click(); await settle();
    expect(calls).not.toContain('library_copy_restore'); expect($('#list textarea').value).toBe('x'.repeat(41)); expect($('#msg').textContent).toContain('Not saved');
    await type('Shorter'); $('[data-back]').click(); await settle(); expect(calls).toContain('library_copy_restore');
  });
  it('History ends with the wording that came with the app, so the first publish can be undone; after two taps it goes back (QA-DEF-14442)', async () => {
    const asked: any[] = []; const before = globalThis.fetch; (globalThis as any).fetch = (u: string, i: any) => { if (u.endsWith('library_copy_restore')) asked.push(JSON.parse(i.body)); return before(u, i); };
    past = [{ version: 1, at: 0, changed: 1, note: '' }]; $('#his').click(); await settle(); const rows = [...document.querySelectorAll('#hist li')]; expect(rows).toHaveLength(2); expect(rows[1].textContent).toContain('The wording that came with the app');
    const back = rows[1].querySelector('button')!; back.click(); await settle(); expect(asked).toEqual([]); back.click(); await settle(); expect(asked).toEqual([{ p_version: 0 }]); expect($('#msg').textContent).toContain('Back on that wording');
  });
  it('before anything is published there is nothing to go back from', async () => { past = []; $('#his').click(); await settle(); expect($('#hist').textContent).toContain('Nothing published yet'); expect($('[data-back]')).toBeNull(); });
  it('M5: signing out leaves no wording or history in the page', async () => {
    $('#his').click(); await settle(); $('#tabs [data-v="tone"]').click(); expect($('#ph').innerHTML).not.toBe(''); $('#tabs [data-v="app"]').click();
    expect($('#list').textContent).toContain('Old words'); expect($('#hist').textContent).toContain('Secret note');
    $('#out').click(); await settle();
    for (const s of ['#list', '#ph', '#hist ul']) expect($(s).innerHTML, s).toBe('');
    expect($('#app').hidden).toBe(true); expect($('#hist').hidden).toBe(true); expect(sessionStorage.getItem('cp_admin')).toBeNull();
  });
  it('M5: an answer that arrives after signing out is not shown', async () => {
    $('#his').click(); $('#out').click(); await settle();
    expect($('#hist ul').innerHTML).toBe(''); expect($('#list').innerHTML).toBe('');
  });
});
