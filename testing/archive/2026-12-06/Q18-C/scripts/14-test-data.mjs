// Q21: TEST_DATA-driven field checks. Parent email on the sign-up form (no submit reaches the server for invalid values),
// Child name and Moment note on parent B's real workspace (fictional records; B is disconnected from the coach).
import { open, snap, BASE, save } from './lib.mjs';
import { login, dump } from './common.mjs';
const res = []; const _push = res.push.bind(res); res.push = (...a) => { const n = _push(...a); save('test-data-results-2.json', { res }); console.log(JSON.stringify(a[0])); return n; };
const { browser, page, diag } = await open();
let dialogs = 0; page.on('dialog', d => { dialogs++; d.dismiss(); });
// Parent email
const signupCalls = []; page.on('request', r => { if (r.url().includes('/auth/v1/signup')) signupCalls.push(r.postData()); });
for (const [id, v] of [].concat(process.env.SKIPEMAIL ? [] : [['D-07', ''], ['D-09', 'coach01'], ['D-11', 'coach01@'], ['D-13', 'coach 01@example.test'], ['D-15', '@example.test'], ['D-17', "' OR '1'='1"], ['D-05', 'a@b.co'], ['D-03', '  coach02@example.test  ']])) {
  await page.goto(BASE + '/parent'); await page.getByRole('button', { name: 'Create an account', exact: true }).click();
  await page.getByLabel('Email address', { exact: true }).fill(v);
  await page.getByLabel('Password', { exact: true }).fill('short'); await page.getByLabel('Confirm password', { exact: true }).fill('short');
  await page.getByRole('button', { name: 'Create account', exact: true }).click(); await page.waitForTimeout(800);
  const t = await page.locator('body').innerText();
  res.push({ field: 'Parent email', id, value: v, emailError: t.includes('Enter a valid email address.'), passwordError: /15 characters/.test(t) });
}
await snap(page, 'core-parent-identity-X-003', '01-email-validation');
res.push({ note: 'signup requests sent during email checks (password deliberately short, so none expected)', count: signupCalls.length });
// Child names on parent B
await login(page, BASE, 'parentB'); await page.waitForTimeout(4000);
for (const [id, v] of [['D-04', 'a'], ['D-06', 'a'.repeat(100)], ['D-08', 'a'.repeat(101)], ['D-14', 'आरव शर्मा'], ['D-16', 'Zoë O\'Neil-D’Souza'], ['D-18', '<script>alert(1)</script>'], ['D-19', "Robert'); DROP TABLE students;--"], ['D-20', '<img src=x onerror=alert(1)>'], ['D-21', '=1+1']]) {
  try {
    await page.reload(); await page.getByRole('button', { name: 'Add a child', exact: true }).first().waitFor({ timeout: 30000 }); await page.waitForTimeout(1500);
    await page.getByRole('button', { name: 'Add a child', exact: true }).first().click();
    await page.getByLabel('Child name', { exact: true }).fill(v);
    const typed = await page.getByLabel('Child name', { exact: true }).inputValue();
    await page.getByRole('button', { name: 'Save child', exact: true }).click(); await page.waitForTimeout(3000);
    const alerts = (await page.getByRole('alert').allInnerTexts()).join(' / ');
    const open = await page.getByRole('button', { name: 'Save child', exact: true }).count();
    const tab = await page.getByRole('tab', { name: 'Choose child ' + typed.trim(), exact: true }).count();
    res.push({ field: 'Child name', id, value: v.slice(0, 30), typedLen: typed.length, saved: tab > 0, formStillOpen: open > 0, alerts: alerts.slice(0, 160) });

  } catch (e) { res.push({ field: 'Child name', id, err: String(e).slice(0, 150) }); }
}
await page.reload(); await page.waitForTimeout(6000);
res.push({ note: 'children tabs after reload', tabs: (await page.getByRole('tab').allInnerTexts()).map(x => x.replace(/\n/g, ' ').slice(0, 40)), dialogs });
await snap(page, 'core-parent-identity-X-010', '01-children-after-probes');
// Moment notes on parent B (selected child Kabir Test)
await page.getByRole('tab', { name: 'Choose child Kabir Test', exact: true }).click();
for (const [id, v] of [['D-05', ''], ['D-06', '     '], ['D-02', 'a'], ['D-03', 'a'.repeat(500)], ['D-04', 'a'.repeat(501)], ['D-07', 'आरव शर्मा'], ['D-08', 'Zoë O\'Neil-D’Souza'], ['D-09', '<script>alert(1)</script>'], ['D-10', "Robert'); DROP TABLE students;--"], ['D-12', '=1+1']]) {
  try {
    await page.reload(); await page.getByRole('tab', { name: 'Parent Explore', exact: true }).waitFor({ timeout: 30000 }); await page.waitForTimeout(1500);
    await page.getByRole('tab', { name: 'Choose child Kabir Test', exact: true }).click();
    await page.getByRole('tab', { name: 'Parent Explore', exact: true }).click();
    await page.getByRole('button', { name: 'Save a family memory', exact: true }).click();
    await page.getByLabel('Family moment', { exact: true }).fill(v);
    await page.getByLabel('Together minutes', { exact: true }).fill('5');
    await page.getByRole('button', { name: 'Save family record', exact: true }).click(); await page.waitForTimeout(3000);
    const alerts = (await page.getByRole('alert').allInnerTexts()).join(' / ');
    const open = await page.getByRole('button', { name: 'Save family record', exact: true }).count();
    res.push({ field: 'Moment note', id, value: v.slice(0, 30), len: v.length, saved: !open, alerts: alerts.slice(0, 160) });
  } catch (e) { res.push({ field: 'Moment note', id, err: String(e).slice(0, 150) }); }
}
await page.reload(); await page.getByRole('tab', { name: 'Parent Week', exact: true }).waitFor(); await page.waitForTimeout(1500); await page.getByRole('tab', { name: 'Parent Week', exact: true }).click(); await page.waitForTimeout(1500);
const wk = await page.locator('body').innerText();
res.push({ note: 'week view after moments', unicode: wk.includes('आरव शर्मा'), zoe: wk.includes('Zoë O\'Neil-D’Souza'), script: wk.includes('<script>alert(1)</script>'), formula: wk.includes('=1+1'), dialogs });
await snap(page, 'core-parent-workspace-X-006', '02-moment-probes-week');
save('test-data-results.json', { res, diag });

await browser.close();
