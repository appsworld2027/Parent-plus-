// QA-DEF-1905: Stop a recording and close the tab within about 3 s (before the draft answer arrives).
export default async function({page,L,log,ctx}){
  const ev=[]; const T=L.trace(page,ev);
  await L.openSpeakFor(page,'Clay Juniors');
  await page.getByRole('button',{name:'Start recording'}).click(); await page.waitForTimeout(4000);
  await page.getByRole('button',{name:/Stop/}).click(); ev.push(T()+' STOP');
  await page.waitForTimeout(3000); await L.shot(page,'QA-DEF-1905','01-before-close'); ev.push(T()+' CLOSE TAB'); await page.close();
  log(ev.filter(e=>/STOP|CLOSE|voice|FAIL/.test(e)).join('\n'));
}
