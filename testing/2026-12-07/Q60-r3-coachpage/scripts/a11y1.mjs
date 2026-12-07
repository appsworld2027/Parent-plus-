import fs from 'node:fs'; import {openCP} from './cpl.mjs'; import {openAtt} from './hh.mjs';
const AX=fs.readFileSync('/home/user/Parent-plus-/node_modules/axe-core/axe.min.js','utf8');
async function axe(page){ await page.evaluate(AX); return page.evaluate(async()=>{const r=await axe.run(document,{resultTypes:['violations']});return r.violations.map(v=>v.impact+':'+v.id+'('+v.nodes.length+')');}); }
export default async function({page,L,log}){
  await openAtt(page,L); const kit=page.getByTestId('class-close-kit'); log('kit present '+await kit.count());
  await kit.scrollIntoViewIfNeeded();
  log('KIT axe: '+(await axe(page)).join(', '));
  log('KIT aria: '+(await kit.ariaSnapshot()).replace(/\n+/g,' ').slice(0,700));
  for(const [w,h] of [[320,640],[390,844],[768,1024],[1440,900]]){ await page.setViewportSize({width:w,height:h}); await page.waitForTimeout(700);
    const o=await page.evaluate(()=>({sw:document.documentElement.scrollWidth,cw:document.documentElement.clientWidth,bsw:document.body.scrollWidth}));
    await kit.scrollIntoViewIfNeeded(); const draft=await page.getByRole('button',{name:/Draft update/}).first().isVisible().catch(()=>false);
    log(`KIT ${w}px scrollW=${o.sw} clientW=${o.cw} draftVisible=${draft}`); await L.shot(page,'coach-plus-class-share-X-025','w'+w); }
  await page.setViewportSize({width:195,height:422}); await page.waitForTimeout(700); await kit.scrollIntoViewIfNeeded(); log('KIT 200% scrollW='+await page.evaluate(()=>document.documentElement.scrollWidth)); await L.shot(page,'coach-plus-class-share-X-024','zoom200'); 
  await page.setViewportSize({width:390,height:844}); await page.waitForTimeout(500);
  // keyboard: focus first chip and Tab/Space
  const chip=page.getByRole('button',{name:/Warm-up/}).first(); await chip.scrollIntoViewIfNeeded(); await chip.focus(); await page.keyboard.press('Space'); await page.waitForTimeout(300);
  log('chip pressed after Space: '+await chip.getAttribute('aria-pressed')); await page.keyboard.press('Space'); 
  const seq=[]; for(let i=0;i<8;i++){ await page.keyboard.press('Tab'); seq.push(await page.evaluate(()=>{const e=document.activeElement;return (e.getAttribute('aria-label')||e.innerText||e.tagName).slice(0,30)})); } log('Tab order: '+seq.join(' > '));
  await L.shot(page,'coach-plus-class-share-SC-031','keyboard');
  // Today spotlight
  await page.reload({waitUntil:'networkidle'}); await L.waitToday(page); await page.waitForTimeout(3000);
  const sp=await page.getByText('Spotlight today').count(); log('Spotlight count '+sp); await page.getByText('Spotlight today').first().scrollIntoViewIfNeeded().catch(()=>{});
  await L.shot(page,'coach-spotlight-X-009','today'); log('TODAY: '+(await L.text(page,1800)).replace(/\n+/g,' | ').slice(300,1100));
  log('TODAY axe: '+(await axe(page)).join(', '));
  await openCP(page,L); log('CP axe: '+(await axe(page)).join(', ')); 
  const seq2=[]; await page.getByLabel('Activity',{exact:true}).focus(); for(let i=0;i<9;i++){ await page.keyboard.press('Tab'); seq2.push(await page.evaluate(()=>{const e=document.activeElement;return (e.getAttribute('aria-label')||e.innerText||e.tagName).slice(0,24)})); } log('CP tab: '+seq2.join(' > '));
  await L.shot(page,'coach-plus-coach-page-X-038','keyboard'); log('CP aria: '+(await page.locator('body').ariaSnapshot()).replace(/\n+/g,' ').slice(0,800));
}
