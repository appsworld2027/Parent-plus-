const L=require('./lib');
(async()=>{const b=await L.launch();const {c,p,w}=await L.sess(b,'qa-q124-coach@example.test');
await p.waitForTimeout(3000);
await L.goTab(p,'Students');
await p.getByRole('button',{name:'Add a student'}).click();await p.waitForTimeout(1500);
console.log('ADD',await L.body(p));await L.shot(p,'s10','addstudent');await L.btns(p);
await p.keyboard.press('Escape');
await b.close();})();
