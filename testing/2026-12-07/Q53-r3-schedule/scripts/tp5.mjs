export default async function({S,L,log,q}){ const H=await import('./h.mjs?'+Date.now()); const page=S.coach.page; const ev=[]; L.trace(page,ev,/rpc\/|rest\/v1\/batch_teaching|functions/);
 const tail=async(n=14)=>{ const t=(await L.text(page,16000)).split('\n'); const i=t.findIndex(l=>/^Teaching path$/.test(l)); return t.slice(i,i+n).join(' | '); };
 const N1=page.getByLabel('Stage 1 name',{exact:true}), N2=page.getByLabel('Stage 2 name',{exact:true});
 await N1.fill(''); await page.getByRole('button',{name:'Approve path'}).click(); await page.waitForTimeout(1200); log('EMPTY NAME: '+await tail(6)); await H.shots(page,['teaching-path-SC-014'],'01-empty-name');
 // boundary 120/121 in stage name
 for(const n of [120,121]){ await N1.fill('a'.repeat(n)); await page.waitForTimeout(300); log(`stage name ${n} -> field length ${(await N1.inputValue()).length}`); }
 await H.shots(page,['teaching-path-X-004'],'01-boundary-121');
 await N1.fill('a'.repeat(121)); await page.getByRole('button',{name:'Approve path'}).click(); await page.waitForTimeout(1500); log('APPROVE 121: '+await tail(6));
 // probes
 await N1.fill('<script>alert(1)</script>'); await N2.fill("Robert'); DROP TABLE students;--");
 let dlg=0; page.on('dialog',d=>{dlg++; d.dismiss();});
 await page.getByRole('button',{name:'Approve path'}).click(); await page.waitForTimeout(2500); log('APPROVE probes: '+await tail(14)+' | dialogs='+dlg); await H.shots(page,['teaching-path-X-006'],'01-probe-approved');
 log(ev.join('\n'));
}
