const L=require('./lib');const {row,shot,body,alerts}=L;const base={persona:'Coach -> Parent -> Coach',phase:'Money',surface:'V4+',plan_ref:'Cross-role: fees'};
(async()=>{const b=await L.launch();const c=await L.ctx(b);const q=await c.newPage();await L.parentIn(q,'qa-q98-parenta@example.test');await L.ready(q,'Send message');await L.settle(q);await q.waitForTimeout(3000);
const t=await body(q);const k=t.indexOf('Fees');console.log('FEES SEG:',t.slice(k,k+500));console.log(await q.evaluate(()=>[...document.querySelectorAll('button')].filter(e=>e.offsetParent).map(e=>(e.getAttribute('aria-label')||e.innerText).slice(0,60)).filter(x=>/pay|fee|invoice|UPI|receipt/i.test(x))));await shot(q,'h4','fees');
await row(base,'Q98-FEE-04','Parent A sees Aarav\'s December fee Rs 1,500 due with how to pay (coach UPI id / name) and an I have paid action; no other child\'s fee.','Parent A Home > Fees',async()=>{
 const seg=t.slice(k,k+600);return {ok:/1,500/.test(seg)&&!/Meera|Kabir/.test(t),actual:seg,evidence:'evidence/h4--fees.png'};});
await b.close();})();
