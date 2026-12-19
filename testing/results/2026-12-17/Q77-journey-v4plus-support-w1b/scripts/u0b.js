const L=require('./lib');
(async()=>{const b=await L.launch();const c=await L.ctx(b);const p=await c.newPage();await p.goto(L.BASE+'/');await p.waitForTimeout(3500);
const t=await L.body(p);console.log(t.slice(0,300));
const info=await p.evaluate(()=>{const w=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT);const out=[];let n;while(n=w.nextNode()){if(/switching spaces/i.test(n.textContent)){const e=n.parentElement;const r=e.getBoundingClientRect();const cs=getComputedStyle(e);out.push({tag:e.tagName,role:e.getAttribute('role'),h:Math.round(r.height),w:Math.round(r.width),x:Math.round(r.x),y:Math.round(r.y),op:cs.opacity,color:cs.color,fs:cs.fontSize,pos:cs.position,hid:e.closest('[aria-hidden=true]')!=null})}}return out});console.log(JSON.stringify(info));
await p.screenshot({path:'../evidence/Q77-J8-00b--signin-top.png',clip:{x:0,y:0,width:390,height:260}});await b.close();})();
