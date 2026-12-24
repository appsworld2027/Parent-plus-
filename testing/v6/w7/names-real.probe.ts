// "How do you write it in your language?" on the real local services (stack/up.sh): the database keeps the answer, asks by it, and refuses what is not the coach's (202612251700). Fictional names only.
import { expect, test, type Page } from '@playwright/test';
import { b, onboard, sql } from './real';

const EMAIL = `names-${Date.now().toString(36)}@example.test`, ask = (page: Page, name: string) => page.getByText(`How do you write ${name} in your language?`, { exact: true });
test.use({ actionTimeout: 15_000, timezoneId: 'Asia/Kolkata' });
const quiet = async (page: Page, route: string) => { await expect(page.getByTestId(`v6-${route}`)).toBeVisible(); await expect(page.getByTestId('v6-loading')).toHaveCount(0); };
const tab = async (page: Page, name: string) => { if (!(await page.getByTestId('v6-bottombar').isVisible())) { await page.goto('/'); await quiet(page, 'today'); } await page.getByTestId('v6-bottombar').getByRole('button', { name }).click(); await quiet(page, name.toLowerCase()); };
const add = async (page: Page, names: string) => { await tab(page, 'Students'); await b(page, /Add students$/).click(); await page.getByLabel('Student names', { exact: true }).fill(names); };
const said = () => sql(`select s.name, x.script, coalesce(x.written,'-') from coach_private.child_spellings x join students s on s.id=x.student_id join academies a on a.id=s.academy_id join auth.users u on u.id=a.owner_id where u.email='${EMAIL}' order by 1,2`);
const notes = () => sql(`select count(*) from observations o join academies a on a.id=o.academy_id join auth.users u on u.id=a.owner_id where u.email='${EMAIL}'`);
const preview = async (page: Page, words: string) => { await tab(page, 'Feedback'); await b(page, '⌨ Type').click(); await page.getByRole('textbox').last().fill(words); await b(page, 'Preview message').click(); await quiet(page, 'review'); };

test('a coach who writes in Hindi: from the first message to a name that is found by its own spelling', async ({ page }) => {
  test.setTimeout(240_000); await onboard(page, { email: EMAIL, name: 'Meera Joshi', call: 'Meera', gender: 'Female', week: 'Mon Tue Wed Thu Fri Sat Sun 4pm Beginners' });
  const SHOTS = process.env.W7_SHOTS ?? 'test-results/w7/'; const shot = (n: string) => page.screenshot({ path: `${SHOTS}names-${n}.png` });
  await add(page, 'Riya\nKabir\nSean'); await page.waitForTimeout(1500); await expect(page.getByText(/in your language/)).toHaveCount(0); console.log('new coach, nothing sent: not asked in Add students'); await b(page, 'Add these students').click(); await quiet(page, 'students');
  // The first message in Hindi: nobody has answered yet.
  await preview(page, 'आज सबने बहुत अच्छा काम किया'); console.log('review:', await page.getByText(/could not check/).allInnerTexts()); await shot('review'); await expect(page.getByText(/could not check these names in your language: .*Kabir/)).toBeVisible(); await b(page, 'Approve and send').click(); await quiet(page, 'sent');
  // Now the letters are known.
  await tab(page, 'Students'); await page.getByText('Sean', { exact: true }).click(); await quiet(page, 'student'); await expect(ask(page, 'Sean')).toBeVisible(); await shot('ask'); console.log('Sean offers:', await page.getByRole('button').allInnerTexts());
  const other = b(page, 'Another way'); if (await other.count()) await other.click(); else await b(page, 'Write it').click(); await page.getByLabel('Sean in your language', { exact: true }).fill('शॉन'); await b(page, 'Save').click(); await expect(ask(page, 'Sean')).toHaveCount(0); await expect(page.getByText('शॉन', { exact: true })).toBeVisible(); console.log('saved:', said());
  await page.reload(); await quiet(page, 'today'); await tab(page, 'Students'); await page.getByText('Sean', { exact: true }).click(); await quiet(page, 'student'); await expect(page.getByText('शॉन', { exact: true })).toBeVisible(); await expect(ask(page, 'Sean')).toHaveCount(0);
  // The spelling finds the child in a group message: the coach reads why, and a tap sends nothing (V6-R-26).
  await preview(page, 'आज शॉन ने बहुत अच्छा काम किया'); await page.waitForTimeout(500); await shot('named'); console.log('named:', (await page.getByTestId('v6-review').innerText()).replace(/\n+/g, ' | ')); await expect(page.getByText(/^About “शॉन”: A group note goes to every family/)).toBeVisible(); const kept = notes(); await b(page, 'Approve and send').click(); await page.waitForTimeout(1500); await expect(page.getByTestId('v6-review')).toBeVisible(); expect(notes()).toEqual(kept);
  // Add students asks now, and the answers reach the children.
  await b(page, 'Edit').click(); await page.goBack().catch(() => undefined); await page.goto('/'); await quiet(page, 'today'); await add(page, 'Tara\nVed'); await expect(ask(page, 'Tara')).toBeVisible(); await b(page, 'तारा').click(); await expect(ask(page, 'Ved')).toBeVisible(); await b(page, 'Skip').click(); await b(page, 'Add these students').click(); await quiet(page, 'students'); await expect.poll(said).toEqual(expect.arrayContaining(['Tara\tdevanagari\tतारा', 'Ved\tdevanagari\t-'])); console.log('saved:', said());
  // A corrected name is asked again.
  await page.getByText('Tara', { exact: true }).click(); await quiet(page, 'student'); await expect(page.getByText('तारा', { exact: true })).toBeVisible(); await page.getByText('Correct the name', { exact: true }).click(); await page.getByLabel('Name', { exact: true }).fill('Tanvi'); await b(page, 'Save the name').click(); await expect(ask(page, 'Tanvi')).toBeVisible(); console.log('after the correction:', said());
});
test('another coach reads and writes none of it', async () => {
  const [kid] = sql(`select s.id from students s join academies a on a.id=s.academy_id join auth.users u on u.id=a.owner_id where u.email='${EMAIL}' and s.name='Sean'`), [academy] = sql(`select a.id from academies a join auth.users u on u.id=a.owner_id where u.email='${EMAIL}'`), stranger = '00000000-0000-4000-8000-00000000dead';
  const as = (call: string) => { try { return sql(`begin; set local role authenticated; select set_config('request.jwt.claims','{"sub":"${stranger}","role":"authenticated"}',true); ${call}; rollback`).slice(1); } catch (e) { return [`refused: ${String((e as { stderr?: string }).stderr ?? e).split('\n')[0]}`]; } };
  const read = as(`select v6_child_spellings('${academy}')`), write = as(`select v6_save_child_spelling('${kid}','Sean','devanagari','अन्य')`); console.log({ read, write }); expect(read.join()).not.toContain('शॉन'); expect(write.join()).toContain('refused'); expect(said()).toContain('Sean\tdevanagari\tशॉन');
});
