import fs from 'node:fs';
export default async function({page,L,log,q}){
  const id='FIX-509'; const vp=page.viewportSize(); const tag=vp.width+'x'+vp.height;
  const axe=fs.readFileSync('/home/user/Parent-plus-/node_modules/axe-core/axe.min.js','utf8');
  const measure=async(label)=>{ const r=await page.evaluate(()=>{ const out=[]; const seen=new Set(); for(const e of document.querySelectorAll('button,[role=button],[role=tab],[role=radio],[role=checkbox],a[href],input,select,textarea,[tabindex="0"]')){ const cs=getComputedStyle(e); if(cs.visibility==='hidden'||cs.display==='none') continue; const b=e.getBoundingClientRect(); if(b.width===0||b.height===0) continue; if(e.offsetParent===null&&cs.position!=='fixed') continue; out.push({n:(e.getAttribute('aria-label')||e.innerText||e.placeholder||e.tagName).trim().replace(/\s+/g,' ').slice(0,36),w:Math.round(b.width*10)/10,h:Math.round(b.height*10)/10}); } return out; });
    const small=r.filter(x=>x.w<24||x.h<24); log(label+' '+tag+': '+r.length+' targets, '+small.length+' under 24px'+(small.length?': '+JSON.stringify(small):'')); return small; };
  const axeRun=async(label)=>{ await page.evaluate(axe); const r=await page.evaluate(async()=>{ const x=await window.axe.run(document,{resultTypes:['violations']}); return x.violations.map(v=>v.id+':'+v.impact+':'+v.nodes.length); }); log('axe '+label+': '+(r.join(', ')||'none')); };
  await page.reload({waitUntil:'networkidle'}); await page.waitForTimeout(5000);
  await measure('Home top'); await axeRun('Home');
  await page.getByText('Fees',{exact:true}).first().scrollIntoViewIfNeeded().catch(()=>{}); 
  for(const t of ['Parent Week','Parent Together','Parent Explore']){ await page.getByRole('tab',{name:t,exact:true}).click().catch(()=>{}); await page.waitForTimeout(1500); await measure(t); await axeRun(t); }
  await page.getByRole('tab',{name:'Parent Explore',exact:true}).click(); await page.waitForTimeout(1000);
  const cc=page.getByRole('button',{name:'Connect a coach',exact:true}); if(await cc.count()){ await cc.click(); await page.waitForTimeout(1500); await measure('Connect sheet'); await axeRun('Connect sheet'); await L.shot(page,id,'03-connect-'+tag); await page.getByRole('button',{name:/Close Parent form/}).first().click().catch(()=>{}); await page.waitForTimeout(800); }
  await page.getByRole('tab',{name:'Parent Home',exact:true}).click(); await page.waitForTimeout(1500);
  await page.getByRole('button',{name:'Add a child',exact:true}).first().click(); await page.waitForTimeout(1200); await measure('Add child sheet'); await axeRun('Add child sheet');
  // radio aria-checked update on tap
  const get=async()=>page.getByRole('radio').evaluateAll(es=>es.map(e=>e.getAttribute('aria-checked')).join(','));
  log('radios before tap: '+await get()); await page.getByRole('radio',{name:'Child colour sky'}).click(); await page.waitForTimeout(500); log('radios after tapping sky: '+await get());
  await L.shot(page,'FIX-2205','01-colour-radios-after-tap-'+tag);
  log('radiogroup accessible name: '+JSON.stringify(await page.getByRole('radiogroup').evaluateAll(es=>es.map(e=>{const l=document.getElementById(e.getAttribute('aria-labelledby')); return (e.getAttribute('aria-label')||(l&&l.innerText)||'(none)');}))));
  await page.getByRole('button',{name:/Close Parent form/}).first().click().catch(()=>{}); await page.waitForTimeout(800); 
  await page.reload({waitUntil:'networkidle'}); await page.waitForTimeout(4000);
  await page.evaluate(()=>window.scrollTo(0,0)); await L.shot(page,id,'01-home-'+tag);
}
