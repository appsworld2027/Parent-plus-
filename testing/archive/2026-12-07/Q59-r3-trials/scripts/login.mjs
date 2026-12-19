import * as L from './lib.mjs';
const {browser,ctx,page}=await L.open(); const s=L.shared();
const resp=[]; page.on('response',r=>{ if(/auth\/v1/.test(r.url())) resp.push(r.status()); });
await L.signInPw(page,s.coach.email,s.coach.password,'coach');
await ctx.storageState({path:L.CR+'coach-state.json'});
console.log('auth statuses',resp.join(','),'url',page.url()); console.log((await L.text(page,600)).replace(/\n+/g,' | '));
await L.shot(page,'setup','01-coach-home'); await browser.close();
