import {start,menu,tab,shot,rec,dump,ALL,out} from './common.mjs'; import {body} from './lib.mjs';
const {b,p}=await start();
await menu(p,'Profile and verification');
await p.getByLabel('Full name').fill('Owner X Test'); await p.getByLabel('Phone number').fill(`<img src=x onerror="window.__q45=2"> '); DROP TABLE students;--`);
await p.getByLabel('About you').fill(`I teach chess. ${ALL}`); await p.getByLabel('Sports you coach').fill('Chess');
await p.getByLabel('Years of experience').fill(`<script>window.__q45=1</script>=1+1`);
await shot(p,'provider-profile-verification-X-018--typed'); await p.getByText('Save profile').click(); await p.waitForTimeout(3000);
await shot(p,'provider-profile-verification-X-018--after-save',true); let t=await body(p); console.log(t.split('Provider profile')[1]?.slice(0,600));
await rec(p,'profile-save',{msg:t.match(/[^\n]*(saved|valid|digits|number|Enter)[^\n]*/gi)?.slice(0,6)});
// numeric only years
await p.getByLabel('Years of experience').fill('5'); await p.getByText('Save profile').click(); await p.waitForTimeout(3000); t=await body(p);
await rec(p,'profile-save-years5',{msg:t.match(/[^\n]*(saved|valid|digits|number|Enter)[^\n]*/gi)?.slice(0,6)});
await p.getByLabel('Phone number').fill('+91 90000 45450'); await p.getByText('Save profile').click(); await p.waitForTimeout(3000); t=await body(p);
await rec(p,'profile-save-phone-ok',{msg:t.match(/[^\n]*(saved|valid|digits|number|Enter)[^\n]*/gi)?.slice(0,6)});
await p.reload({waitUntil:'networkidle'}); await p.waitForTimeout(5000); await menu(p,'Profile and verification');
await shot(p,'provider-profile-verification-X-022--after-reload',true);
await rec(p,'profile-reload',{vals:await p.locator('input,textarea').evaluateAll(es=>es.map(e=>e.value))});
// class page
await menu(p,'My Class Page');
for(const [l,v] of [['Activity',`Chess ${ALL}`],['About your classes',`Small friendly chess classes for beginners. ${ALL}`],['Age group',`6 to 10 <img src=x onerror="window.__q45=2">`],['Area or city',`Pune <script>window.__q45=1</script>`],['Price note',`=1+1 Robert'); DROP TABLE students;--`]]) await p.getByLabel(l,{exact:true}).fill(v);
await shot(p,'coach-plus-coach-page-X-006--typed',true); await p.getByText('Save draft').click(); await p.waitForTimeout(3000); t=await body(p);
await shot(p,'coach-plus-coach-page-X-006--after-save',true); await rec(p,'coachpage-save',{msg:t.match(/[^\n]*(saved|Saved|draft|characters|not)[^\n]*/g)?.slice(0,8)});
await p.getByText('Preview what parents see').click(); await p.waitForTimeout(2500); await shot(p,'coach-plus-coach-page-X-010--preview',true);
t=await body(p); await rec(p,'coachpage-preview',{text:t.split('· Owner')[1]?.slice(0,1200)});
const share=p.getByText('Share page by link'); if(await share.count()){ await share.first().click().catch(e=>console.log('share click',e.message)); await p.waitForTimeout(2500); }
await shot(p,'coach-plus-coach-page-X-049--share-unverified',true); t=await body(p); await rec(p,'coachpage-share-unverified',{msg:t.match(/[^\n]*(verified|Verified|Profile)[^\n]*/g)?.slice(0,8), shareDisabled: await share.first().getAttribute('aria-disabled').catch(()=>null)});
dump('profile-coachpage'); await b.close();
