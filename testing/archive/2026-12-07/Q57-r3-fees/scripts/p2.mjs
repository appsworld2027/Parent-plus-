export default async function({page,L,log}){
  await page.waitForTimeout(8000); const t=await L.text(page,6000); const i=t.indexOf('From your coach'); log(t.slice(i,i+700).replace(/\n/g,' | '));
  await page.getByText('From your coach').first().scrollIntoViewIfNeeded(); await L.shot(page,'coach-plus-week-fees-unwell-X-061','02-parent-notice'); await L.shot(page,'coach-plus-week-fees-unwell-UN-H1','02-parent-notice');
}
