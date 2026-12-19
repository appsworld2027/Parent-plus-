
export default async function({S,L,log,q}){ const H=await import('./h.mjs?'+Date.now()); const page=S.coach.page;
 await page.getByRole('tab',{name:'Students',exact:true}).click(); await page.waitForTimeout(1500); await page.getByRole('button',{name:'Batches',exact:true}).click().catch(()=>{}); await page.waitForTimeout(800);
 log(JSON.stringify(await H.controls(page)));
}
