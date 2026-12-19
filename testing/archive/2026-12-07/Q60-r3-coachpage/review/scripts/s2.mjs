import * as L from './lib.mjs'; import fs from 'node:fs'; import {createRequire} from 'node:module';
const req=createRequire(import.meta.url);
const {b,p}=await L.open(); const log=(...a)=>console.log(...a);
await L.signin(p); await p.getByRole('tab',{name:'Today',exact:true}).waitFor({timeout:60000});
const P='coach-plus-coach-page-';
// ---- quick start invalid cases (SC-008) and create class with kids
const nm=p.getByLabel('Class name',{exact:true}), tm=p.getByLabel('Start time today (24-hour)',{exact:true}), ch=p.getByLabel('First names, one per line',{exact:true});
await nm.scrollIntoViewIfNeeded();
const a=n=>'a'.repeat(n); const kids=n=>Array.from({length:n},(_,i)=>'Child '+(i+1)).join('\n');
for(const [k,n,t,c] of [['blank','','16:30','Kid A'],['spaces','     ','16:30','Kid A'],['name101',a(101),'16:30','Kid A'],['t2500','q60 Clay','25:00','Kid A'],['t1630','q60 Clay','1630','Kid A'],['tempty','q60 Clay','','Kid A'],['nokids','q60 Clay','16:30',''],['13kids','q60 Clay','16:30',kids(13)],['kid101','q60 Clay','16:30',a(101)]]){
  await nm.fill(n); await tm.fill(t); await ch.fill(c); await p.getByRole('button',{name:'Create my class'}).click(); await p.waitForTimeout(700);
  const err=(await p.locator('[role=alert]').allInnerTexts()).join(' / '); const body=await L.txt(p,8000); log('QS',k,'alert=',err,'created=',/Setting up|Attendance saved|Mark attendance/.test(body));
  if(k==='t2500') await L.shot(p,'quick-start-safety-card-SC-008','t2500');
}
await nm.fill('q60 review Clay'); await tm.fill('17:30'); await ch.fill('Ria\nAarav\nLi Wei'); await p.getByRole('button',{name:'Create my class'}).click(); await p.waitForTimeout(9000);
log('QS create ->',(await L.txt(p,500)).replace(/\n+/g,' | '));
await L.shot(p,'quick-start-safety-card-SC-006','created');
await p.reload({waitUntil:'networkidle'}); await p.getByRole('tab',{name:'Today',exact:true}).waitFor({timeout:60000});
// ---- Class page
const F={activity:'Activity',about:'About your classes',age:'Age group',area:'Area or city',price:'Price note'};
const BASE={activity:'q60 Pottery',about:'q60 weekend clay classes for young kids',age:'3 to 7 years',area:'Koramangala',price:'Fictional 1500 per month'};
await L.menu(p,'My Class Page'); await p.getByLabel('Activity',{exact:true}).waitFor(); await p.waitForTimeout(1500);
const lines=async()=>(await p.locator('body').innerText()).split('\n').map(x=>x.trim()).filter(Boolean);
const base=new Set(await lines());
async function probe(tag,over,ids=[]){const v={...BASE,...over};for(const [k,l] of Object.entries(F)) await p.getByLabel(l,{exact:true}).fill(v[k]);
  await p.getByRole('button',{name:/^(Save draft|Save changes)$/}).click(); const sb=p.getByRole('button',{name:/^(Save draft|Save changes)$/}); await p.waitForTimeout(1200); for(let i=0;i<30&&await sb.isDisabled();i++) await p.waitForTimeout(300); await p.waitForTimeout(500);
  const m=await p.getByTestId('coach-page-message').allInnerTexts(); const ok=!!(m.length&&/saved/i.test(m[0])); const ex=(await lines()).filter(x=>!base.has(x)&&!Object.values(v).includes(x)&&!/saved/i.test(x));
  log(`${tag} saved=${ok} msg="${(m[0]||'').slice(0,40)}" err="${ex.join(' / ').slice(0,110)}"`); for(const id of ids) await L.shot(p,P+id,tag); return ok;}
await probe('base',{});
await probe('act-empty',{activity:''},['X-003']); await probe('act-spaces',{activity:'     '}); await probe('act-61',{activity:'a'.repeat(61)});
await probe('age-empty',{age:''},['X-011']); await probe('age-spaces',{age:'     '}); await probe('age-61',{age:'a'.repeat(61)});
for(const f of ['about','activity','price']) for(const [k,val] of [['phone','Call 98765 43210 now'],['p91','Call +91 98765 43210'],['email','mail me at a.b@example.test'],['flat','Flat 4B near temple'],['road','12 MG Road'],['link','see https://example.test/x']]) await probe('X053-'+f+'-'+k,{[f]:f==='about'?'q60 weekend classes '+val:val},f==='about'&&k==='phone'?['X-053']:[]);
for(const w of ['street','flat','house','plot','apartments','society','avenue','villa','tower','560001','near my house']) await probe('X052-'+w,{area:w},w==='society'?['X-052']:[]);
await probe('X052-ok-city',{area:'Koramangala, Bengaluru'});
await probe('X050-act-Ria',{activity:'Ria'},['X-050']); await probe('X050-about-Aarav',{about:'q60 classes for Aarav and friends'}); await probe('X050-area-Li',{area:'Li'}); await probe('X050-price-KIARA',{price:'RIA'}); await probe('X050-age-Wei',{age:'Li Wei'});
await probe('X050-lily-ok',{about:'q60 classes for Lily and friends, Lilypad style'});
await probe('X016-area-a',{area:'a'},['X-016']); await probe('X016-area-80',{area:'a'.repeat(80)}); await probe('X016-area-120',{area:'a'.repeat(120)},['X-016']);
await probe('X019-price-121',{price:'a'.repeat(121)},['X-019']); log('price len after',(await p.getByLabel('Price note',{exact:true}).inputValue()).length);
await probe('X020-about-601',{about:'q60 '+'a'.repeat(597)}); log('about len after',(await p.getByLabel('About your classes',{exact:true}).inputValue()).length);
await probe('CP04d-spelled',{about:'q60 classes: call nine eight seven six five four three two one zero'},['CP-04d']);
// unicode persist/reload
for(const [tag,over] of [['uni-age',{age:'३ से ७ साल'}],['uni-area',{area:'कोरमंगला'}],['uni-price',{price:'₹१५०० प्रति माह'}],['uni-all',{age:'३ से ७ साल',area:'कोरमंगला',price:'₹१५०० प्रति माह'}]]){
  const ok=await probe(tag,over); await p.reload({waitUntil:'networkidle'}); await p.getByRole('tab',{name:'Today',exact:true}).waitFor({timeout:60000}); await L.menu(p,'My Class Page'); await p.getByLabel('Activity',{exact:true}).waitFor(); await p.waitForTimeout(1500);
  const got={age:await p.getByLabel('Age group',{exact:true}).inputValue(),area:await p.getByLabel('Area or city',{exact:true}).inputValue(),price:await p.getByLabel('Price note',{exact:true}).inputValue()}; log(tag,'saved',ok,'reload',JSON.stringify(got)); await L.shot(p,P+'X-013',tag+'-reload');}
await b.close();
