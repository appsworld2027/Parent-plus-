const L=require('./lib');const {audit}=require('./nf28');
(async()=>{const {b,p}=await L.ctx(320,2600);await L.login(p,'qa-q95-coach@example.test',4000);
await L.menu(p,'Settings and account');await p.getByRole('button',{name:'Your personal style',exact:true}).click();await p.waitForTimeout(3500);
const v=await audit(p);console.log('persona tall',JSON.stringify({h:v.hscroll,clipped:v.clipped,off:v.offscreen,s24:v.small24,s44:v.small44.slice(0,12),n44:v.small44.length}));await L.shot(p,'nf28-persona-320-tall');
await b.close()})()
