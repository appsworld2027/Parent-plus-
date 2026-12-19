// usage: node view.mjs email tag "Row1|Row2"  -> full text + screenshot of each menu page
import {open,BASE,shot,texts,signin} from './lib.mjs';
const [,,email,tag,list,w='390',h='844']=process.argv;
const {browser,ctx,page,log}=await open({viewport:{width:+w,height:+h}});
await signin(page,email);
for(const ti of list.split('|')){
  await page.goto(BASE); await page.waitForTimeout(3000);
  await page.getByText('☰',{exact:true}).first().click(); await page.waitForTimeout(1200);
  await page.getByText(ti,{exact:true}).first().click(); await page.waitForTimeout(3500);
  console.log('=== '+ti+'\n'+(await page.locator('body').innerText()).replace(/\n+/g,' | '));
  await shot(page,`${tag}-${w}`,ti.replace(/[^a-z]+/gi,'-'));
}
console.log(JSON.stringify(log)); await browser.close();
