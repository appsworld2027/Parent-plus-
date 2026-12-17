const L=require('./lib');(async()=>{const {b,p}=await L.ctx();await L.login(p,'qa-q93-coach@example.test',4000);
await p.getByRole('tab',{name:'Students'}).click();await p.waitForTimeout(1500);
const names=['QA Q93 Meera','QA Q93 Arjun','QA Q93 Zoya'];
for(let i=0;i<names.length;i++){
await p.getByRole('button',{name:'Add a student'}).click();await p.waitForTimeout(1200);
await p.getByLabel('Student name').fill(names[i]);await p.getByLabel('Age (optional)').fill(String(7+i));
if(i===0){await p.getByLabel('Guardian name').fill('QA Q93 Parent');await p.getByLabel('Guardian email').fill('qa-q93-parent@example.test');}
await p.getByRole('checkbox',{name:'Drawing batch'}).click();
if(i===0)await p.screenshot({path:L.EV+'addstudent-filled.png',fullPage:true});
await p.getByRole('button',{name:'Save student',exact:true}).click();await p.waitForTimeout(3000);
const d=await L.dump(p);console.log(i,d.text.replace(/\n+/g,' | ').slice(0,400));}
await b.close()})()
