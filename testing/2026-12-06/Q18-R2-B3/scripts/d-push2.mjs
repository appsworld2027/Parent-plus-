export default async function(S,log){ const L=S.L; const pp=S.pages.parent.page;
 await pp.getByRole('button',{name:'Turn on notifications'}).click(); await pp.waitForTimeout(6000);
 const t=await L.texts(pp,9000); log('TOP',t.slice(0,500)); log('ALERTS',JSON.stringify(await pp.getByRole('alert').allInnerTexts())); await L.shot(pp,'web-push-X-010','01-subscribe-refused-by-browser'); }
