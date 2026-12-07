import * as H from './h.mjs';
export default async function({pages,L,log}){ const page=pages.coach2;
  await H.tab(page,'Post');
  await page.getByLabel('Feedback batch').selectOption({label:'Q58 Solo Batch'}); await page.waitForTimeout(800);
  await page.getByLabel('Observation text').fill('Ria Q58 Test practised coiling; a draft only.');
  await page.getByRole('button',{name:'Save draft to workspace'}).click(); await page.waitForTimeout(3500);
  log('after draft: '+(await H.text(page,9000)).split('\n').filter(l=>/saved|draft|Review and share|could not/i.test(l)).slice(0,6).join(' | '));
  await H.shot(page,'coach-needs-you-SC-006','01-draft-saved');
  await H.tab(page,'Today'); log('today after draft: '+await H.needs(page)); await H.shotAt(page,'coach-needs-you-SC-006','02-today-draft-only-still-1','1 child needs feedback');
}
