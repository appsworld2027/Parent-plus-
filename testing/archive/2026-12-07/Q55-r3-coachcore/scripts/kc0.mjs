const {sess,tab}=await import('./s.mjs?'+Date.now());
export default async function(env){ const {L,log}=env; const {page}=await sess(env,'coach');
  await tab(page,'Today'); await page.waitForTimeout(6000); const t=await L.text(page,8000);
  log(t.split('\n').filter(l=>/check-in|kind|absent|missed|Kiara|worth|Needs you|All caught/i.test(l)).join('|').slice(0,800));
  log(JSON.stringify((await L.buttons(page)).filter(x=>/check|Kiara|kind|Needs|dismiss/i.test(x))));
}
