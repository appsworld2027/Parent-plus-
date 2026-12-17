const L=require('./lib');(async()=>{const {b,p}=await L.ctx(390,844);await L.plogin(p,'qa-q93-parent@example.test',10000);
const bt=p.getByRole('button',{name:/Load saved family records/});if(await bt.count()){await bt.click();await p.waitForTimeout(8000);}
let t=(await L.dump(p)).text.replace(/\n+/g,' | ');console.log(t.slice(60,1500));
const o=await L.audit(p,'NF03-parent-home-coach');console.log(L.sum(o));console.log(' small',o.smallList.join(';'),'| mo',(await L.mouseOnly(p)).join(';'));for(const v of o.ax.filter(v=>!/region|landmark|heading-one/.test(v.id)))console.log(' AX',v.id,v.impact,v.nodes.slice(0,3).map(x=>x.slice(0,140)));
await p.screenshot({path:L.EV+'NF03-parent-home-coach-full.png',fullPage:true});
await b.close()})()
