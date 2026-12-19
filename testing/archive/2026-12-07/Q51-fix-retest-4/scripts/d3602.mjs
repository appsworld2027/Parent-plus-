// QA-DEF-3602: class update text refuses phone numbers (and the earlier empty/template rules). Accepted residuals per Q18:
// '98765/43210', and digits split by a newline, tab or 3+ spaces.
const CASES=[['spaced','Call 98765 43210 for pickup'],['plain','Call 9876543210'],['plus91','Call +91 98765 43210'],['dash','Call 98765-43210'],['double-dash','Call 98765--43210'],['dots','Call 98765.43210'],['brackets','Call (98765) 43210'],['2-spaces','Call 98765  43210'],['zero-width','Call 98765​43210'],['nbsp','Call 98765 43210'],['devanagari','Call ९८७६५४३२१०'],
 ['resid-slash','Call 98765/43210'],['resid-newline','Call 98765\n43210'],['resid-tab','Call 98765\t43210'],['resid-3spaces','Call 98765   43210'],
 ['ok-time','Class at 4:30 pm, bring 2 aprons and 500 g clay.'],['empty',''],['template','Bring {item} on {day}.']];
export default async function({page,L,log}){
  await page.getByRole('tab',{name:'Today',exact:true}).click(); await page.waitForTimeout(4000);
  await page.getByRole('button',{name:/Open attendance for Clay Twins at 17:0/}).first().click(); await page.waitForTimeout(4000);
  const ta=page.getByLabel('Class update text'); await ta.scrollIntoViewIfNeeded();
  const pv=page.getByRole('button',{name:'Preview update'});
  for(const [k,v] of CASES){
    await ta.fill('x'); await ta.fill(v); await ta.blur().catch(()=>{}); await page.waitForTimeout(600);
    const t=await L.text(page,9000); const i=t.indexOf('Class update for the group'); const seg=t.slice(i,i+500);
    const msg=(seg.match(/(Remove phone numbers[^\n]*|Write the class update first\.|Fill in the missing template value[^\n]*)/)||['(no message)'])[0];
    log(`3602 [${k}] previewDisabled=${await pv.isDisabled().catch(()=>'?')} msg=${msg}`);
    if(['spaced','dash','resid-slash','ok-time','devanagari'].includes(k)) await L.shot(page,'QA-DEF-3602',k);
  }
}
