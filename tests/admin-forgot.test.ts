// @vitest-environment happy-dom
// "Forgot password?" on both admin pages: the real pages and public/admin/forgot.js with a pretend server. Fictional addresses, no network.
import { readFileSync } from 'node:fs';
import { beforeEach, describe, expect, it } from 'vitest';
import client from '../config/public-client.json';

const read = (f: string) => readFileSync(`public/admin/${f}`, 'utf8'), $ = (s: string) => document.querySelector(s) as any;
const settle = async () => { for (let i = 0; i < 20; i++) await new Promise(r => setTimeout(r, 0)); };
const ADMIN = 'asha@example.test';
let calls: { url: string; body: any; auth?: string }[], answers: Record<string, { status: number; body: any }>, went: string[];
const sent = (part: string) => calls.filter(c => c.url.includes(part));

async function open(page: string, hash = '') {
  document.body.innerHTML = read(page).replace(/^[\s\S]*<body>|<script[\s\S]*$/g, ''); $('#in').hidden = false; sessionStorage.clear(); calls = []; answers = {}; went = [];
  (globalThis as any).fetch = async (url: string, init: any) => {
    const body = init?.body ? JSON.parse(init.body) : null; calls.push({ url, body, auth: init?.headers?.Authorization });
    const key = Object.keys(answers).find(k => url.includes(k)), a = key ? answers[key] : url.includes('library_admin_email') ? { status: 200, body: body.p_email.trim().toLowerCase() === ADMIN } : url.includes('library_admin_check') ? { status: 200, body: true }
      : url.includes('/verify') ? { status: 200, body: { access_token: 'tok', refresh_token: 'ren', expires_in: 3600 } } : { status: 200, body: {} };
    return { ok: a.status < 400, status: a.status, text: async () => JSON.stringify(a.body), json: async () => a.body };
  };
  const loc = { hash, search: '', pathname: `/admin/${page === 'index.html' ? '' : page}`, origin: 'https://preview.example.test', replace: (u: string) => { went.push(u); } };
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
  it('asked again within a minute: it says how long to wait, and the code already sent can still be typed (QA-DEF-13746)', async () => {
    await ask(ADMIN); await step1(); answers['/recover'] = { status: 429, body: { error_code: 'over_email_send_rate_limit', msg: 'For security purposes, you can only request this after 59 seconds.' } }; await submit('#fp1');
    expect($('#fpmsg').textContent).toBe('No new e-mail was sent. Use the one you have, or ask again in 59 seconds.'); expect($('#fpmsg').className).toBe(''); expect($('#fp2').hidden).toBe(false);
    fill('#fpc', '123456'); await submit('#fp2'); expect($('#fp3').hidden).toBe(false);
  });
  it('the code from the e-mail opens the new password, which is saved once and signs in here', async () => {
    await ask(ADMIN); fill('#fpc', ' 123 456 '); await submit('#fp2');
    expect(sent('/verify')[0].body).toEqual({ type: 'recovery', email: ADMIN, token: '123456' }); expect($('#fp3').hidden).toBe(false);
    await choose('short'); expect($('#fpmsg').textContent).toBe('Use at least 8 characters.'); await choose('longenough1', 'longenough2'); expect($('#fpmsg').textContent).toBe('The two passwords are not the same.'); await choose('é'.repeat(40)); expect($('#fpmsg').textContent).toBe('This password is too long.'); expect(sent('/user')).toEqual([]);
    await choose('longenough1'); expect(sent('/user')).toEqual([expect.objectContaining({ body: { password: 'longenough1' }, auth: 'Bearer tok' })]); expect(sent('/logout?scope=others')).toHaveLength(1);
    expect(JSON.parse(sessionStorage.getItem('cp_admin')!)).toMatchObject({ a: 'tok', r: 'ren' }); expect(went).toHaveLength(1);
  });
  it('the link itself, pasted, works as well; anything else is refused here', async () => {
    await ask(ADMIN); fill('#fpc', 'hello'); await submit('#fp2'); expect(sent('/verify')).toEqual([]); expect($('#fpmsg').textContent).toContain('Type the code');
    fill('#fpc', 'https://x.supabase.co/auth/v1/verify?token=abc123def&type=recovery&redirect_to=https://y'); await submit('#fp2'); expect(sent('/verify')[0].body).toEqual({ type: 'recovery', token_hash: 'abc123def' }); expect($('#fp3').hidden).toBe(false);
    expect(sent('/verify')[0].url).toBe(`${client.supabaseUrl}/auth/v1/verify`);
  });
  it('an old code is refused in plain words', async () => { await ask(ADMIN); answers['/verify'] = { status: 403, body: {} }; fill('#fpc', '123456'); await submit('#fp2'); expect($('#fpmsg').textContent).toContain('not right or too old'); expect($('#fp3').hidden).toBe(true); });
  it('a password the login service refuses is not reported as saved', async () => {
    await ask(ADMIN); fill('#fpc', '123456'); await submit('#fp2'); answers['/user'] = { status: 422, body: { error_code: 'same_password' } }; await choose('longenough1');
    expect($('#fpmsg').textContent).toBe('This is your old password. Choose another one.'); expect(sessionStorage.getItem('cp_admin')).toBeNull(); expect(went).toEqual([]);
  });
  it('the link of the e-mail opened here goes straight to the new password, for an admin only; its key leaves the address', async () => {
    const loc = await open(page, '#access_token=tok&expires_in=3600&refresh_token=ren&token_type=bearer&type=recovery'); expect(loc.hash).toBe(''); expect($('#fp3').hidden).toBe(false); expect(sent('library_admin_check')[0].auth).toBe('Bearer tok');
  });
  it('a link of somebody who is not an admin changes nothing', async () => {
    await ask(ADMIN); answers['library_admin_check'] = { status: 200, body: false }; fill('#fpc', '123456'); await submit('#fp2');
    expect($('#fp3').hidden).toBe(true); expect($('#fpmsg').textContent).toContain('not an admin'); expect(sent('/user')).toEqual([]);
  });
  it('an old link opened here says so', async () => { await open(page, '#error=access_denied&error_code=otp_expired'); expect($('#fpmsg').textContent).toContain('too old'); expect($('#fp1').hidden).toBe(false); });
  it('Back returns to the sign-in form and forgets what was typed', async () => { await ask(ADMIN); $('#fpback').click(); expect(document.body.classList.contains('fp')).toBe(false); $('#forgot').click(); expect($('#fp1').hidden).toBe(false); expect($('#fpmsg').textContent).toBe(''); });
});
