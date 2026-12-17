const L=require('./lib');(async()=>{const {b,p}=await L.ctx();await L.plogin(p,'qa-q93-parent@example.test',10000);
let t=(await L.dump(p)).text.replace(/\n+/g,' | ');console.log('1:',t.slice(60,400));
const bt=p.getByRole('button',{name:/Load saved family records/});if(await bt.count()){await bt.click();await p.waitForTimeout(9000);t=(await L.dump(p)).text.replace(/\n+/g,' | ');console.log('2:',t.slice(60,700));}
await p.screenshot({path:L.EV+'parent-connected.png'});
const d=await L.dump(p);console.log(d.ctl.filter(x=>!/tab\|/.test(x)).join('\n'));
await b.close()})()
