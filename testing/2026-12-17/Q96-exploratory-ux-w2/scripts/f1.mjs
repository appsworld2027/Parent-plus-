import * as H from './ui.mjs';
const b=await H.launch();const c=await H.ctx(b);const p=await c.newPage();
console.log(await H.login(p,'qa-q96-tutor@example.test'));
for(const [n,g,ph] of [['Riya Sen','Mona Sen','9876500001'],['Kabir Das','Anil Das','9876500002']]){
 await H.tab(p,'Students');await p.getByRole('button',{name:'Add a student'}).click();await p.waitForTimeout(1800);
 await p.getByRole('textbox',{name:'Student name'}).fill(n);await p.getByRole('textbox',{name:'Age (optional)'}).fill('9');
 await p.getByRole('textbox',{name:'Guardian name'}).fill(g);await p.getByRole('textbox',{name:'Guardian phone'}).fill(ph);
 await p.getByRole('checkbox',{name:'Drawing batch'}).click();
 await p.getByRole('button',{name:'Save student',exact:true}).click();await p.waitForTimeout(3000);console.log(n,(await H.body(p)).slice(0,200));}
await H.tab(p,'Fees');await p.getByRole('button',{name:'Fee plan'}).click();await p.waitForTimeout(4000);
console.log((await H.body(p)).slice(0,700));await H.els(p);
await b.close();
