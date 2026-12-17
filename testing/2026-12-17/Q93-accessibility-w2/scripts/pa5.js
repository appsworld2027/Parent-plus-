const L=require('./lib');(async()=>{const {b,p}=await L.ctx();await L.plogin(p,'qa-q93-parent@example.test',12000);
const d=await L.dump(p);console.log(d.text.replace(/\n+/g,' | ').slice(0,900));console.log(d.ctl.join('\n'));await p.screenshot({path:L.EV+'pa5.png'});await b.close()})()
