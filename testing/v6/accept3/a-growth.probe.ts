// P303 A: rules 28 and 29 on the screens, own arithmetic from the facts.
import { test, type Page } from '@playwright/test';
import { check, into, make, menu, phone, shot, words } from './a-kit';
const inr = (n: number) => '₹' + n.toLocaleString('en-IN');
const open = async (p: Page, x: string) => { await p.getByText(x).first().click(); await p.waitForTimeout(1100); };
test('R28 R29', async ({ browser }) => {
  const s = make<Record<string, { email: string }>>('a28', `
a=coach('a28a','Asha Rao',('drawing',)); x=batch(a,'Beginners',120000); weekly(a,x,[1,3,5],at='14:00'); y=batch(a,'Advanced',180000); weekly(a,y,[2,4],at='17:00',minutes=90)
for i in range(5): kid(a,f'Kid {chr(65+i)}lpha',[x])
for i in range(8): kid(a,f'Kid {chr(65+i)}beta',[y])
b=coach('a28b','Vikram Das',('football',),'M'); z=batch(b,'Squad',250000); weekly(b,z,[1,2,3,4,5,6,7],at='06:00'); weekly(b,z,[1,2,3,4,5],at='18:00')
c=coach('a28c','Sam Paul',('chess',),'M'); w=batch(c,'Openings',0); weekly(c,w,[6],at='10:00')
out(OUT,a=a,b=b,c=c)`);
  // sessions a week, batches, starting students, starting fee (rupees): from the rows above
  const want = { a: [5, 2, 7, 1200], b: [12, 1, 4, 2500], c: [1, 1, 4, 500] } as const;
  for (const k of ['a', 'b', 'c'] as const) { const [n, g, kids, fee] = want[k], p = await phone(browser); await into(p, s[k].email); await menu(p, 'Growth'); const m = Math.round(n * 52 / 12), h = n * 52, w = await words(p); await shot(p, `R28-${k}`);
    check(`R28 ${k} ${m} a month, ${h} hours`, new RegExp(`\\| ${m} \\| sessions[^|]*\\| ${h} \\| hours[^|]*\\| ${g} \\|`, 'i').test(w), w.slice(0, 420));
    await open(p, 'Business growth simulator'); let t = await words(p); await shot(p, `R29-${k}`); check(`R29 ${k} label`, /hypothetical/i.test(t) && await p.getByText(/^hypothetical$/i).isVisible(), t);
    check(`R29 ${k} start ${g * kids} ${inr(g * kids * fee)}`, t.includes(`| ${g * kids} |`) && t.includes(inr(g * kids * fee)) && t.includes(inr(fee)), t.slice(0, 260));
    const bars = p.getByTestId('v6-slider').or(p.getByRole('slider')); const bar = p.getByRole('slider'); for (let i = 0; i < 3; i++) await bar.nth(0).press('ArrowRight'); for (let i = 0; i < 4; i++) await bar.nth(1).press('ArrowRight'); await p.waitForTimeout(300); t = await words(p); await shot(p, `R29-${k}-moved`);
    check(`R29 ${k} moved ${g * (kids + 3)} ${inr(g * (kids + 3) * (fee + 400))}`, t.includes(`| ${g * (kids + 3)} |`) && t.includes(inr(g * (kids + 3) * (fee + 400))), t.slice(0, 260)); void bars;
    await menu(p, 'Growth'); await p.getByText('At a glance', { exact: false }).first().click(); await p.waitForTimeout(900); check(`R28 ${k} glance`, new RegExp(`\\| ${m} \\|`).test(await words(p)), (await words(p)).slice(0, 700)); await shot(p, `R28-${k}-glance`); await p.context().close(); }
});
