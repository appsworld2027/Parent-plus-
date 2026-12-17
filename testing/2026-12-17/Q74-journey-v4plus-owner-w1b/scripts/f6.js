const L=require('./lib2');
(async()=>{const b=await L.launch();const {c,p,w}=await L.postStudio(b);
const t=await L.studioText(p);console.log(t.slice(t.indexOf('Workspace history')-300));
const all=await L.body(p);console.log('ALLBTN');await L.btns(p);
await L.shot(p,'Q74-J4','post-after-draft');b.close();})().catch(e=>{console.error(e.message)});
