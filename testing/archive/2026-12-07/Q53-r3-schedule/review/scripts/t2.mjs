export default async function({S,L,log}){ const H=await import('./h.mjs?'+Date.now()); const page=S.coach.page;
 await page.getByRole('button',{name:'Describe how you teach',exact:true}).click(); await page.waitForTimeout(1500);
 log(JSON.stringify((await H.controls(page)).filter(x=>/path|draft|words|question|Back|Skip/i.test(x))));
 const tail=async(n=34)=>{ const t=(await L.text(page,16000)).split('\n'); const i=t.findIndex(l=>/^Teaching path$/.test(l)); return t.slice(i,i+n).join(' | '); };
 await page.getByRole('button',{name:'Draft my path',exact:true}).click(); await page.waitForTimeout(1200); log('BLANK: '+(await tail(6))); await H.shots(page,['teaching-path-SC-013'],'R01-blank');
 const W=page.getByLabel('Your words (check and correct)',{exact:true}); const ans=['In the first month I let children play with clay and learn to feel it.','Then we shape simple bowls and pinch pots.','I look for steady hands and patience, not speed.','We finish with glazing and a small show for parents.'];
 for(let i=0;i<4;i++){ await W.fill(ans[i]); await page.getByRole('button',{name:i<3?'Next question':/Next question|Draft/}).first().click().catch(()=>{}); await page.waitForTimeout(600); }
 await page.getByRole('button',{name:'Draft my path',exact:true}).click(); await page.waitForTimeout(3000);
 log('DRAFT: '+(await tail(40))); log(JSON.stringify((await H.controls(page)).filter(x=>/stage|Add|Approve|Share|line|Signs|When|words|Back|Continue|Stage|What we/i.test(x))));
}
