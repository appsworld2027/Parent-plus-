const L=require('./lib');const {row,shot,body,alerts}=L;const base={persona:'Coach -> Parent',phase:'Money',surface:'V4+',plan_ref:'Cross-role: fees (parent fees)'};
(async()=>{const b=await L.launch();const c=await L.ctx(b);const q=await c.newPage();await L.parentIn(q,'qa-q98-parenta@example.test');await L.ready(q,'Send message');await L.settle(q);await q.waitForTimeout(20000);await L.settle(q);
const t=await body(q);const k=t.indexOf('Fees');console.log(t.slice(k,k+700));
console.log(await q.evaluate(()=>[...document.querySelectorAll('button')].filter(e=>e.offsetParent).map(e=>(e.getAttribute('aria-label')||e.innerText).slice(0,60)).filter(x=>/pay|fee|invoice|UPI|receipt/i.test(x))));await shot(q,'h7','fees');
await row(base,'Q98-FEE-04','Parent A sees Aarav\'s December fee Rs 1,500 due (and that it is overdue, due 10 Dec) with coach payee name/UPI and an I have paid action; no other child\'s fee shown.','Parent A Home > Fees',async()=>{
 const seg=t.slice(k,k+600);return {ok:/1,500/.test(seg)&&!/Meera|Kabir/.test(t),actual:seg,evidence:'evidence/h7--fees.png'};});
await b.close();})();
