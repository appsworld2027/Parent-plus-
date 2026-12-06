import {launch,signIn,BASE} from './lib.mjs'; import {audit} from './audit.mjs';
const b=await launch(); const s=[640,400];
const tab=async(p,n)=>{await p.getByRole('tab',{name:n,exact:true}).click(); await p.waitForTimeout(2500)};
const menu=async(p,item)=>{await tab(p,'Today'); await p.getByRole('button',{name:'Open support and diagnostics'}).click(); await p.waitForTimeout(1200); if(item){await p.getByRole('button',{name:item,exact:true}).click(); await p.waitForTimeout(2500);}};
{ const p=await (await b.newContext({viewport:{width:s[0],height:s[1]}})).newPage();
  await signIn(p,'qa-q17-coach-mxb99a2o@example.test'); await p.waitForTimeout(3000);
  
  await menu(p); await audit(p,'zoom200-coach-menu',s);
  for(const [id,item] of [['families','Families'],['reports','Reports'],['settings','Settings and account'],['path','My Teaching Path'],['trials','Trials']]){ await menu(p,item); await audit(p,'zoom200-coach-'+id,s); } }
{ const p=await (await b.newContext({viewport:{width:s[0],height:s[1]}})).newPage();
  await p.goto(BASE+'/parent'); await p.getByRole('button',{name:'Sign in',exact:true}).waitFor(); await audit(p,'zoom200-parent-signin',s);
  await signIn(p,'qa-q17-parent-mxb9avgu@example.test','/parent'); await p.getByRole('tab',{name:'Parent Home',exact:true}).waitFor(); await p.waitForTimeout(2500); await audit(p,'zoom200-parent-home',s);
  for(const n of ['Week','Together','Explore']){ await tab(p,'Parent '+n); await audit(p,'zoom200-parent-'+n.toLowerCase(),s); }
  await tab(p,'Parent Home'); await p.getByRole('button',{name:'Add a child'}).first().click(); await p.waitForTimeout(1500); await audit(p,'zoom200-parent-add-child',s);
  const save=await p.evaluate(()=>{const e=[...document.querySelectorAll('[role=button]')].find(x=>x.textContent.trim()==='Save child');const r=e.getBoundingClientRect();return {top:Math.round(r.top),bottom:Math.round(r.bottom),inner:innerHeight}}); console.log('save at 200%',JSON.stringify(save));
  const tabsBottom=await p.evaluate(()=>[...document.querySelectorAll('[role=tab]')].map(t=>Math.round(t.getBoundingClientRect().bottom))); console.log('parent tabs bottom',tabsBottom);
}
await b.close();
