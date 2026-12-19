export default async function({S,L,log,q}){ const H=await import('./h.mjs?'+Date.now()); const page=S.coach.page;
 await page.getByRole('button',{name:'Open batch Sunrise Under-10'}).click(); await page.waitForTimeout(3000);
 log((await L.text(page,6000)).split('\n').slice(4).join(' | ').slice(0,3500)); log(JSON.stringify(await H.controls(page)));
}
