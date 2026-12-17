const L=require('./lib2');
(async()=>{const b=await L.launch();const {c,p,w}=await L.postStudio(b,'qa-q75-owner@example.test');
const r=await L.shareDraft(p);const i=r.rev.indexOf('Review and share');console.log('REV',r.rev.slice(i,i+1500));console.log('AFTER',r.after.slice(r.after.indexOf('Shared')-100).slice(0,900));await L.shot(p,'PA4','shared');
console.log(JSON.stringify(w));await b.close();})().catch(e=>console.error(e.message));
