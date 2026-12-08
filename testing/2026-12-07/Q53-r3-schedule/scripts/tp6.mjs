export default async function({S,L,log,q}){ const H=await import('./h.mjs?'+Date.now()); const page=S.coach.page; const ev=[]; L.trace(page,ev,/rpc\/publish|rpc\/.*teach|batch_teaching/);
 const seg=async(n=30)=>{ const t=(await L.text(page,16000)).split('\n'); const i=t.findIndex(l=>/^Teaching path$/.test(l)); return t.slice(i,i+n).join(' | '); };
 log('VIEW: '+(await seg(14))); log(JSON.stringify((await H.controls(page)).filter(x=>/Describe|Share|Edit path|Change/i.test(x))));
 await page.getByRole('button',{name:/Describe changes to how you teach/}).click(); await page.waitForTimeout(1200);
 const W=page.getByLabel('Your words (check and correct)',{exact:true}); log('talk ctl: '+JSON.stringify((await H.controls(page)).filter(x=>/words|Draft|Next|Skip|Create/i.test(x))));
 await page.getByText('Prefer to say it all at once').click().catch(()=>{});
 await page.waitForTimeout(500); log('after prefer: '+JSON.stringify((await H.controls(page)).filter(x=>/words|Draft|Next|Skip|Create|Describe|Your/i.test(x))));
}
