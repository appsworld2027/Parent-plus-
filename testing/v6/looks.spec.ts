// Every look a coach can choose, on the whole Today screen beside the locked prototype: the eight themes and sixteen palettes that are not a subject's first one (V6-R-34, V6-R-41). The first ones are compared by every other spec.
import { expect, test } from '@playwright/test';
import { LOOK } from '../../src/library';
import { differences, measure, prototype } from './compare';
import { PHONE_OWN, SUBJECTS, openToday } from './w6-support';

// Two themes and four palettes a subject: [theme, palette] by their place in V6's own lists.
const PAIRS = [[1, 1], [2, 2], [1, 3], [2, 4]] as const;
for (const who of SUBJECTS) for (const [theme, palette] of PAIRS) {
  const t = LOOK.themes.filter(x => x.subject === who.id)[theme], p = LOOK.palettes.filter(x => x.subject === who.id)[palette];
  test(`${t.name} with ${p.name} matches V6, ${who.id}`, async ({ page, browser }) => {
    await openToday(page, who, { tables: { coach_look: [{ theme_id: `theme:${t.id}`, palette_id: `palette:${p.id}`, size_id: 'size:M' }] } });
    await expect(page.getByTestId('v6-loading')).toHaveCount(0); await expect(page.getByText(who.coach).first()).toBeVisible();
    const v6 = await prototype(browser, 'today', { state: `S.exp='${who.proto}';S.teach=null;setStage(7);S.theme=${theme};S.pal=${palette}` });
    // This coach teaches a first week, so there is no rhythm card yet (V6-R-18). Words, dates and the clock are today.spec's subject.
    await v6.evaluate(() => { document.querySelector('#p1 .c:has(.week)')!.remove(); document.querySelectorAll('#p1 .cdn').forEach(e => e.textContent = 'in 6 h 19 m 00 s'); });
    // The theme is this class's own week, V6's is a sample (V6.6-CHG-45): its value is today.spec's subject, its line stands in both.
    const themeLine = (await page.getByTestId('v6-today').getByText(/^Theme: ./).textContent())!; await v6.evaluate(words => { const line = [...document.querySelectorAll('#p1 .nxc .m')].find(e => e.textContent!.startsWith('Theme: '))!, b = line.closest('.nxc')!, was = line.textContent!; line.textContent = words; b.setAttribute('aria-label', b.getAttribute('aria-label')!.replace(was, words)); }, themeLine);
    const [want, got] = [await measure(v6, '#p1'), await measure(page, '[data-testid=v6-today]')];
    const colours = (all: typeof want) => new Map(all.filter(i => i.kind === 'button' && /Personalize|Next class|Add Students|Add a Batch/.test(i.text)).map(i => [i.text, i.bg]));
    expect(colours(got)).toEqual(colours(want));
    expect(differences(want, got, PHONE_OWN).filter(d => d.startsWith('picture'))).toEqual([]);
  });
}
