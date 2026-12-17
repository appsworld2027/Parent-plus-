const L=require('./lib');
(async()=>{const b=await L.launch();const c=await L.ctx(b);const p=await c.newPage();const w=L.watch(p);
const t0=Date.now();
try{await L.newCoach(p,'qa-q124-coach@example.test','Q124 Coach','Q124 Art Studio');}catch(e){console.log('ERR',e.message.slice(0,200))}
console.log('signup->today ms',Date.now()-t0);
console.log(await L.body(p));await L.shot(p,'s1','today');await L.btns(p);console.log(JSON.stringify(w));
await c.storageState({path:'/tmp/claude-0/s/934626150196/scratchpad/q124_coach_state.json'});
await b.close();})();
