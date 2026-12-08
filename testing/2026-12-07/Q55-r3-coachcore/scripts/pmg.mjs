const {sess,tab}=await import('./s.mjs?'+Date.now());
export default async function(env){ const {L,log,q}=env; const {page}=await sess(env,'parent');
  const mode=q.get('mode')||'grant';
  await tab(page,'Parent Explore'); await page.getByRole('button',{name:/Media permissions for/}).click(); await page.waitForTimeout(2500);
  const on=mode==='grant';
  for(const n of ['Allow class photos of my child','Allow class videos of my child','Allow approved class media to be shared with linked parents']){ const c=page.getByRole('checkbox',{name:n}); if((await c.getAttribute('aria-checked')==='true')!==on) await c.click(); }
  await page.getByRole('checkbox',{name:'I am the guardian and confirm these choices'}).click();
  await page.getByRole('button',{name:'Save my media choices'}).click(); await page.waitForTimeout(4000);
  log((await L.lines(page,/saved|media|choice|permission|could not/i)).join('|').slice(0,800)); await L.shot(page,'dbg','parent-media-'+mode);
}
