const L=require('./lib');
(async()=>{const b=await L.launch();const {c,p,w}=await L.sess(b,'qa-q124-coach2@example.test');await p.waitForTimeout(4000);
console.log((await L.body(p)).slice(0,500));
await p.getByRole('button',{name:'Make it yours'}).first().click();await p.waitForTimeout(3000);console.log('PERSONA',(await L.body(p)).slice(100,500));await L.shot(p,'c2b','persona');
await p.getByRole('button',{name:'Back'}).first().click();await p.waitForTimeout(1500);
await L.getMenu;await p.getByRole('button',{name:'Menu'}).first().click();await p.waitForTimeout(1000);await p.getByRole('button',{name:'Profile',exact:true}).click();await p.waitForTimeout(3000);console.log('PROFILE',(await L.body(p)).slice(60,900));await L.shot(p,'c2b','profile');
await b.close();})();
