// Standalone: password generated in-process, never written or printed.
import * as L from './lib.mjs';
const run=process.argv[2]; const email=`qa-q37-${run}-owner@example.test`; const pw=L.newPassword();
const {browser,page,log}=await L.open();
await page.addInitScript(()=>{ window.__opened=[]; const o=window.open; window.open=(u,...a)=>{ window.__opened.push(String(u)); return null; }; });
const P=(...a)=>console.log(...a);
await L.signup(page,email,pw,'Coach');
await page.getByLabel('Your name').fill('Coach Q42 WA'); await page.getByLabel('Academy name').fill('Q42 Fictional Music Room');
await page.getByRole('button',{name:'Create my workspace'}).click(); await page.waitForTimeout(9000);
await L.home(page); await L.settle(page);
await page.getByLabel('Class name').fill('Q42 Music Monday'); await page.getByLabel('Start time today').fill('07:00'); await page.getByLabel('Children names').fill('Dev Test');
await page.getByRole('button',{name:'Create my class'}).click(); await page.waitForTimeout(7000);
await L.home(page); await page.getByRole('tab',{name:/Students/}).click(); await L.settle(page); await page.waitForTimeout(1200);
await page.getByRole('button',{name:'Batches',exact:true}).click(); await page.waitForTimeout(2500); await page.getByRole('button',{name:'Open batch Q42 Music Monday'}).click(); await page.waitForTimeout(5000); await L.settle(page);
await page.getByRole('button',{name:'Add a trial request'}).click(); await page.waitForTimeout(1500);
const fields=await page.locator('input,textarea').evaluateAll(es=>es.map(e=>e.getAttribute('aria-label')).filter(Boolean)); P('FIELDS',JSON.stringify(fields));
const t=await L.texts(page,20000); P('FORM',t.slice(t.indexOf('Trial requests'),t.indexOf('Trial requests')+700));
const f=lab=>page.getByLabel(new RegExp(lab,'i')).first();
const tryPhone=async(ph,tag,name)=>{ if(!(await page.getByLabel('Trial child name').count())){ await page.getByRole('button',{name:'Add a trial request'}).click(); await page.waitForTimeout(1500);} await page.getByLabel('Trial child name').fill(name); if(await page.getByLabel(/age/i).count()) await f('age').fill('6'); await page.getByLabel('Trial guardian phone').fill(ph);
  await page.getByRole('button',{name:'Save trial request'}).click(); await page.waitForTimeout(3500); const tt=await L.texts(page,20000); const a=await page.getByRole('alert').allInnerTexts(); P('PHONE',JSON.stringify(ph),'ALERTS',JSON.stringify(a),tt.slice(tt.indexOf('Trial requests'),tt.indexOf('Trial requests')+400)); await L.shot(page,'core-whatsapp-share-X-003',tag); };
await tryPhone('0000000001','01-no-country-code','Ira Test');
await tryPhone('+1000000','02-seven-digits','Om Test');
await tryPhone('+91 98765 00042','03-phone-valid','Anaya & Co #1 🎨');
const t2=await L.texts(page,20000); P('LIST',t2.slice(t2.indexOf('Trial requests'),t2.indexOf('Trial requests')+800));
P('BTNS',JSON.stringify((await page.getByRole('button').allInnerTexts()).filter(x=>/WhatsApp|Accept|Propose|Reply|Offer/i.test(x))));
const pr=page.getByRole('button',{name:/^Propose a time for Anaya/}); if(await pr.count()){ await pr.first().click(); await page.waitForTimeout(1500);} const acc=page.getByRole('button',{name:/^Accept Anaya/}); if(await acc.count()){ await acc.first().click(); await page.waitForTimeout(4000); }
const prop=page.getByLabel(/Proposed day and time for Anaya/); if(await prop.count()){ await prop.first().fill('Saturday 4 pm & bring a #2 pencil 🙂'); await page.getByRole('button',{name:/^Propose a time for Anaya/}).click(); await page.waitForTimeout(4000); const tt=await L.texts(page,20000); P('AFTER PROPOSE',tt.slice(tt.indexOf('Anaya'),tt.indexOf('Anaya')+500)); }
for(const n of ['Ira Test','Om Test']){ const b=page.getByRole('button',{name:'Propose a time for '+n}); await b.click(); await page.waitForTimeout(1200); await page.getByLabel('Proposed day and time for '+n).fill('Saturday 4 pm'); await b.click(); await page.waitForTimeout(3500); const tt=await L.texts(page,20000); P('NOPHONE '+n,tt.slice(tt.indexOf(n+' ·'),tt.indexOf(n+' ·')+300)); }
await L.shot(page,'core-whatsapp-share-X-004','01-invalid-phones-after-propose');
P('BTNS2',JSON.stringify((await page.getByRole('button').allInnerTexts()).filter(x=>/WhatsApp|Accept|Propose|Reply|Offer|Send/i.test(x))));
const waBtn=page.getByRole('button',{name:/^Send proposed time to Anaya/}); 
if(await waBtn.count()){ const nb=await waBtn.first().innerText(); await waBtn.first().dblclick(); await page.waitForTimeout(2500); const op=await page.evaluate(()=>window.__opened); P('WA BUTTON',nb,'OPENED',JSON.stringify(op)); for(const u of op){ try{ P('DECODED',decodeURIComponent(new URL(u).searchParams.get('text')||'')); }catch{} }
  const tt=await L.texts(page,20000); P('AFTER TAP',/sent|delivered/i.test(tt.slice(tt.indexOf('Trial requests'),tt.indexOf('Trial requests')+900)), tt.slice(tt.indexOf('Trial requests'),tt.indexOf('Trial requests')+600)); await L.shot(page,'core-whatsapp-share-X-002','01-after-tap'); }
P('LOG',JSON.stringify(log).slice(0,800)); P('ACCOUNT',email);
await browser.close();
