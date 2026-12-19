const L=require('./lib2');
(async()=>{const b=await L.launch();const {c,p,w}=await L.postStudio(b);
await p.getByRole('button',{name:'Class: Skating Beginners 6 PM'}).click();await p.waitForTimeout(2500);
await p.getByRole('button',{name:'For Meera'}).click();await p.waitForTimeout(3500);
// cross-child text
await p.getByRole('textbox',{name:'Feedback draft'}).fill('Meera skated well but Kabir kept falling behind today.');
await p.getByRole('button',{name:'Prepare from my note'}).click();await p.waitForTimeout(4000);
let t=await L.studioText(p);console.log('XCHILD',t.slice(t.indexOf('Prepare from my note'),t.indexOf('This week')));await L.shot(p,'Q74-J4','xchild');
// clean
await p.getByRole('textbox',{name:'Feedback draft'}).fill('Meera balanced well on one foot today and listened closely to each step.');
await p.getByRole('button',{name:'Area: balance'}).click();
await p.getByRole('button',{name:'Prepare from my note'}).click();await p.waitForTimeout(4000);
await p.getByRole('button',{name:'Review before sharing: Meera'}).click();await p.waitForTimeout(3000);
t=await L.studioText(p);console.log('REVIEW',t.slice(t.indexOf('Prepare from my note'),t.indexOf('This week')));await L.btns(p);await L.shot(p,'Q74-J4','review');
console.log(JSON.stringify(w));await b.close();})().catch(e=>{console.error(e.message)});
