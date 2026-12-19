const L=require('./lib');
(async()=>{const b=await L.launch();const {c,p,w}=await L.sess(b,'qa-q124-coach@example.test');
await p.getByRole('button',{name:'Back'}).click();await p.waitForTimeout(800);
await p.getByLabel('Your name',{exact:true}).fill('Q124 Coach');
for(const t of ['I am a teacher','F','Drawing']) await p.getByText(t,{exact:true}).first().click();
await p.getByRole('button',{name:'Next'}).click();await p.waitForTimeout(1500);
console.log(await L.body(p));await L.btns(p);await L.shot(p,'s5c','x');await b.close();})();
