export default async function({parent:page,L,log,q}){
  await page.reload({waitUntil:'networkidle'}); await page.getByRole('tab',{name:/Home/}).first().waitFor({timeout:30000}); await page.waitForTimeout(3500);
  const t=await L.text(page,6000); const a=t.indexOf('Class attendance'); log(t.slice(a,a+600).replace(/\n+/g,' / '));
  await page.getByText('Class attendance').first().scrollIntoViewIfNeeded(); await L.shot(page,'parent-attendance-SC-004','01-excused');
}
