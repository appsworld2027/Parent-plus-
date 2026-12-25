// @vitest-environment happy-dom
// "Forgot password?" on both admin pages: the real pages and public/admin/forgot.js with a pretend server. Fictional addresses, no network.
import { readFileSync } from 'node:fs';
import { beforeEach, describe, expect, it } from 'vitest';
import client from '../config/public-client.json';

const read = (f: string) => readFileSync(`public/admin/${f}`, 'utf8'), $ = (s: string) => document.querySelector(s) as any;
const settle = async () => { for (let i = 0; i < 20; i++) await new Promise(r => setTimeout(r, 0)); };
const ADMIN = 'asha@example.test';
let calls: { url: string; body: any; method?: string; auth?: string }[], answers: Record<string, { status: number; body: any }>, went: string[], reloads = 0, hold: Promise<void> | null = null;
const sent = (part: string) => calls.filter(c => c.url.includes(part)), puts = () => calls.filter(c => c.method === 'PUT');
const LINK = '#access_token=tok&expires_in=3600&refresh_token=ren&token_type=bearer&type=recovery';

async function open(page: string, hash = '', first: typeof answers = {}, signedIn = '') {
  document.body.innerHTML = read(page).replace(/^[\s\S]*<body>|<script[\s\S]*$/g, ''); $('#in').hidden = false; sessionStorage.clear(); if (signedIn) sessionStorage.setItem('cp_admin', signedIn); calls = []; answers = { ...first }; went = []; reloads = 0; hold = null;
  (globalThis as any).fetch = async (url: string, init: any) => {
    const body = init?.body ? JSON.parse(init.body) : null; if (hold && init?.method === 'PUT') await hold; calls.push({ url, body, method: init?.method, auth: init?.headers?.Authorization });
    const key = Object.keys(answers).find(k => url.includes(k)), a = key ? answers[key] : url.includes('library_admin_email') ? { status: 200, body: body.p_email.trim().toLowerCase() === ADMIN } : url.includes('library_admin_check') ? { status: 200, body: true }
      : url.includes('/user') ? { status: 200, body: { id: 'u1', email: ADMIN } } : { status: 200, body: {} };
    if (!a.status) throw new TypeError('Failed to fetch');
    return { ok: a.status < 400, status: a.status, text: async () => JSON.stringify(a.body), json: async () => a.body };
  };
  const loc = { hash, search: '', pathname: `/admin/${page === 'index.html' ? '' : page}`, origin: 'https://preview.example.test', replace: (u: string) => { went.push(u); }, reload: () => { reloads++; } };
  new Function('location', 'history', read('forgot.js'))(loc, { replaceState: () => { loc.hash = ''; } }); await settle(); return loc;
}
const fill = (id: string, v: string) => { $(id).value = v; }, submit = async (id: string) => { $(id).dispatchEvent(new Event('submit', { bubbles: true, cancelable: true })); await settle(); };
const ask = async (mail: string) => { $('#forgot').click(); fill('#fpem', mail); await submit('#fp1'); };
/** Back to the first step, as a person does. */
const step1 = async () => { $('#fpback').click(); $('#forgot').click(); fill('#fpem', ADMIN); };
const choose = async (a: string, b = a) => { fill('#fpn', a); fill('#fpr', b); await submit('#fp3'); };

for (const page of ['index.html', 'courses.html']) describe(`Forgot password on ${page}`, () => {
  beforeEach(async () => { await open(page); });
  it('the page loads the shared part, with the public address and key only, and no e-mail address stands in it', () => {
    expect(read(page)).toContain('<script src="/admin/forgot.js"></script>'); const code = read('forgot.js');
    expect(code).toContain(client.supabaseUrl); expect(code).toContain(client.supabasePublishableKey); expect(code + read(page) + readFileSync('supabase/candidates/202612251500_v6_admin_email.sql', 'utf8')).not.toMatch(/[\w.]+@[\w.]+\.\w+/);
  });
  it('takes the address over from the sign-in form', () => { fill('#em', ADMIN); $('#forgot').click(); expect($('#fpem').value).toBe(ADMIN); expect(document.body.classList.contains('fp')).toBe(true); });
  it('somebody who is not an admin reads whom to ask, and no e-mail goes out', async () => {
    await ask('someone@example.test');
    expect($('#fpmsg').textContent).toBe('This e-mail is not an admin. Contact an admin to be added as admin.'); expect(sent('/recover')).toEqual([]); expect($('#fp1').hidden).toBe(false);
  });
  it('an admin gets the e-mail, with a way back to this page', async () => {
    await ask(' Asha@Example.test ');
    expect(sent('/recover')).toHaveLength(1); expect(sent('/recover')[0].body).toEqual({ email: ADMIN }); expect(decodeURIComponent(sent('/recover')[0].url)).toContain(`redirect_to=https://preview.example.test/admin/${page === 'index.html' ? '' : page}`);
    expect($('#fp2').hidden).toBe(false); expect($('#fpmsg').textContent).toContain('E-mail sent');
  });
  it('when the check or the e-mail service fails it says so and never claims an e-mail was sent', async () => {
    answers['library_admin_email'] = { status: 500, body: { message: 'x' } }; await ask(ADMIN); expect(sent('/recover')).toEqual([]); expect($('#fpmsg').textContent).toBe('Something went wrong. Try again.'); expect($('#fp2').hidden).toBe(true);
    delete answers['library_admin_email']; answers['/recover'] = { status: 429, body: {} }; await submit('#fp1'); expect($('#fpmsg').textContent).toBe('No new e-mail was sent. Too many were asked for. Use the last one you have, or ask again in an hour.'); expect($('#fp2').hidden).toBe(false); await step1();
    answers['/recover'] = { status: 400, body: { error_code: 'email_address_not_authorized' } }; await submit('#fp1'); expect($('#fpmsg').textContent).toContain('cannot send to this address yet'); expect($('#fp2').hidden).toBe(true);
    (globalThis as any).fetch = async () => { throw new TypeError('offline'); }; await submit('#fp1'); expect($('#fpmsg').textContent).toBe('No connection. Try again.');
  });
  it('asked again within a minute: it says how long to wait, and the e-mail already sent still counts (QA-DEF-13746)', async () => {
    await ask(ADMIN); await step1(); answers['/recover'] = { status: 429, body: { error_code: 'over_email_send_rate_limit', msg: 'For security purposes, you can only request this after 59 seconds.' } }; await submit('#fp1');
    expect($('#fpmsg').textContent).toBe('No new e-mail was sent. Use the one you have, or ask again in 59 seconds.'); expect($('#fpmsg').className).toBe(''); expect($('#fp2').hidden).toBe(false);
  });
  it('after the e-mail there is nothing to type: it names the address and says to open the link (founder, 25 Dec 2026)', async () => {
    await ask(' Asha@Example.test '); expect($('#fp2').querySelector('input')).toBeNull(); expect($('#fp2').textContent).toContain(ADMIN); expect($('#fp2').textContent).toContain('Open the link'); expect(document.body.textContent).not.toMatch(/code/i);
    $('#fpagain').click(); expect($('#fp1').hidden).toBe(false); expect($('#fpem').value).toBe(ADMIN); expect(sent('/recover')).toHaveLength(1);
  });
  it('the link opens the new password for its own account only: the login service says whose it is, and the save uses that key', async () => {
    const loc = await open(page, LINK); expect(loc.hash).toBe(''); expect($('#fp3').hidden).toBe(false); expect(sent('library_admin_check')[0].auth).toBe('Bearer tok'); expect(sent('/user')).toEqual([expect.objectContaining({ method: 'GET', auth: 'Bearer tok' })]);
    expect($('#fpwho').value).toBe(ADMIN); expect($('#fpwho').readOnly).toBe(true);
    await choose('short'); expect($('#fpmsg').textContent).toBe('Use at least 8 characters.'); await choose('longenough1', 'longenough2'); expect($('#fpmsg').textContent).toBe('The two passwords are not the same.'); await choose('é'.repeat(40)); expect($('#fpmsg').textContent).toBe('This password is too long.'); expect(puts()).toEqual([]);
    await choose('longenough1'); expect(puts()).toEqual([expect.objectContaining({ body: { password: 'longenough1' }, auth: 'Bearer tok' })]); expect(sent('/logout?scope=others')).toHaveLength(1);
    expect(JSON.parse(sessionStorage.getItem('cp_admin')!)).toMatchObject({ a: 'tok', r: 'ren' }); expect(went).toHaveLength(1);
  });
  it('a link for another account shows that account, whatever was typed or signed in here before', async () => {
    await open(page, LINK, { '/user': { status: 200, body: { id: 'u2', email: 'ravi@example.test' } } }, '{"a":"other","r":"x"}'); expect($('#fpwho').value).toBe('ravi@example.test');
    await choose('longenough1'); expect(puts().map(c => c.auth)).toEqual(['Bearer tok']);
  });
  it('when the login service does not say whose link it is, no password can be set', async () => {
    for (const user of [{ status: 500, body: {} }, { status: 200, body: {} }, { status: 401, body: {} }]) { await open(page, LINK, { '/user': user }); expect($('#fp3').hidden).toBe(true); expect($('#fp1').hidden).toBe(false); expect($('#fpmsg').textContent).not.toBe(''); await choose('longenough1'); expect(puts()).toEqual([]); }
  });
  it('a password the login service refuses is not reported as saved', async () => {
    await open(page, LINK); answers['/user'] = { status: 422, body: { error_code: 'same_password' } }; await choose('longenough1');
    expect($('#fpmsg').textContent).toBe('This is your old password. Choose another one.'); expect(sessionStorage.getItem('cp_admin')).toBeNull(); expect(went).toEqual([]);
  });
  it('a link of somebody who is not an admin changes nothing', async () => {
    await open(page, LINK, { library_admin_check: { status: 200, body: false } }); expect($('#fp3').hidden).toBe(true); expect($('#fpmsg').textContent).toContain('not an admin'); await choose('longenough1'); expect(puts()).toEqual([]);
  });
  it('no answer just when the link is opened: it works only once, so a new e-mail is needed (QA-DEF-14971)', async () => {
    await open(page, LINK, { library_admin_check: { status: 0, body: null } }); expect($('#fp1').hidden).toBe(false); expect($('#fpmsg').textContent).toBe('The link could not be checked, and it works only once. Ask for a new e-mail.');
  });
  it('Back waits while the new password is being saved, and answers again after a refusal (QA-DEF-14971)', async () => {
    await open(page, LINK); let end = () => {}; hold = new Promise<void>(r => { end = r; }); answers['/user'] = { status: 500, body: {} }; await choose('longenough1');
    expect($('#fpback').disabled).toBe(true); expect($('#fpmsg').textContent).toBe('Saving. Please wait.'); $('#fpback').click(); expect(document.body.classList.contains('fp')).toBe(true);
    hold = null; end(); await settle(); expect($('#fpback').disabled).toBe(false); expect($('#fpmsg').textContent).toBe('Not saved. Try again.');
  });
  it('a second link put into the address of the same tab is read as well (QA-DEF-14973)', async () => {
    const loc = await open(page); loc.hash = '#something'; window.dispatchEvent(new Event('hashchange')); expect(reloads).toBe(0); loc.hash = LINK; window.dispatchEvent(new Event('hashchange')); expect(reloads).toBe(1); loc.hash = '';
  });
  it('an old link opened here says so', async () => { await open(page, '#error=access_denied&error_code=otp_expired'); expect($('#fpmsg').textContent).toContain('too old'); expect($('#fp1').hidden).toBe(false); });
  it('Back returns to the sign-in form and forgets what was typed', async () => { await ask(ADMIN); $('#fpback').click(); expect(document.body.classList.contains('fp')).toBe(false); $('#forgot').click(); expect($('#fp1').hidden).toBe(false); expect($('#fpmsg').textContent).toBe(''); });
});
