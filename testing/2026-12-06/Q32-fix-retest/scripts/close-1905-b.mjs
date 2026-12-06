// QA-DEF-1905 variant b: the voice-draft call never reaches the server (Playwright holds it, as when the tab closes right after the upload); then the tab is closed.
export default async function({page,L,log}){
  const ev=[]; const T=L.trace(page,ev);
  await page.route('**/functions/v1/voice-draft', r=>{ ev.push(T()+' ROUTE held (never forwarded)'); });
  await L.openSpeakFor(page,'Clay Juniors');
  await page.getByRole('button',{name:'Start recording'}).click(); await page.waitForTimeout(4000);
  await page.getByRole('button',{name:/Stop/}).click(); ev.push(T()+' STOP');
  await page.waitForTimeout(3000); await L.shot(page,'QA-DEF-1905','04-before-close-draft-call-held'); ev.push(T()+' CLOSE TAB'); await page.close();
  log(ev.filter(e=>/STOP|CLOSE|voice|FAIL|ROUTE/.test(e)).join('\n'));
}
