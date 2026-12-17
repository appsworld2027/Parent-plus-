const L=require('./lib');const {row,shot,body,alerts,goTab,menu,PH}=L;const base={plan_ref:'J-HT-4-V4',phase:PH[4]};
(async()=>{const b=await L.launch();
let cc=await L.ctx(b);let p=await cc.newPage();await L.signin(p,'qa-q68-coach@example.test');await p.waitForTimeout(12000);
const wa=async()=>p.evaluate(()=>[...document.querySelectorAll('button,a,[role=button]')].filter(e=>e.offsetParent&&/whatsapp/i.test((e.innerText||'')+(e.getAttribute('aria-label')||'')+(e.getAttribute('href')||''))).map(e=>(e.innerText||e.getAttribute('aria-label')||'').slice(0,60)+'|'+(e.getAttribute('href')||'').slice(0,80)));
const seen={};
await row(base,'Q68-J4-14','WhatsApp: no screen that holds child content (Post/Review and share, voice review, student profile, Reports, Child cards, Updates) offers a send-by-WhatsApp action for child feedback; the only WhatsApp share is the public class page (no child names).','Scan Post, Students profile, Updates, Reports, Child cards and My Class Page for WhatsApp actions',async()=>{
 await goTab(p,'Post');seen.post=await wa();
 await goTab(p,'Students');await p.getByRole('button',{name:'View profile for Aarav QA'}).click();await p.waitForTimeout(3000);seen.profile=await wa();
 for(const m of ['Updates','Reports','Child cards','My Class Page','Messages and announcements']){try{await menu(p,m);await p.waitForTimeout(2500);seen[m]=await wa();if(m==='My Class Page'){seen.classPageText=(await p.evaluate(()=>document.body.innerText)).replace(/\n+/g,' | ').slice(0,700);}}catch(e){seen[m]='ERR '+e.message.slice(0,60);}}
 const child=JSON.stringify(seen);return {ok:!/Aarav|Meera|Kabir/.test((seen.classPageText||'').replace(/QA-Q68/g,''))&&['post','profile','Updates','Reports','Child cards'].every(k=>Array.isArray(seen[k])&&seen[k].length===0),actual:child.slice(0,1100),evidence:await shot(p,'Q68-J4-14','classpage')};});
// Parent B sees nothing
let cb=await L.ctx(b);let q=await cb.newPage();await L.parentIn(q,'qa-q68-parentb@example.test');await q.waitForTimeout(4000);
await row(base,'Q68-J4-15','An unconnected parent (Parent B, own child "Other Child QA") sees none of the coach\'s updates, announcements or attendance and no names of Aarav/Meera/Kabir/Diya; the empty state invites connecting a coach.','Parent B Home',async()=>{const t=await q.evaluate(()=>document.body.innerText);return {ok:!/Aarav|Meera|Kabir|Diya|notebook|fractions|transcriber/.test(t)&&/Connect a coach/.test(t),actual:t.replace(/\n+/g,' | ').slice(0,500),evidence:await shot(q,'Q68-J4-15','parentB')};});
await b.close();})();
