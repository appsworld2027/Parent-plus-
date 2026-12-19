import {chromium,setup} from './mock.mjs';import {PREVIEW} from './lib.mjs';
const b=await chromium.launch();const c=await b.newContext({viewport:{width:390,height:844}});const p=await c.newPage();await setup(c,{batches:[]});await p.goto(PREVIEW+'/c/qa72-art');await p.waitForTimeout(2500);
const ans=async()=>p.evaluate(()=>{const all=document.body.innerText;const a=all.indexOf('Ask\n')+4;return all.slice(a,a+90).split('\n')[0]});
for(const q of ['what are the fees','how much does it cost','price?','monthly charges','fee kitni hai','kitne paise lagenge','when is class','what time','my child is 5 can he join','do you teach online','is there a trial class','where are the classes','what should I bring','what do I carry']){
 await p.getByLabel('Your question').first().fill(q);await p.getByText('Ask',{exact:true}).click();await p.waitForTimeout(500);console.log(q.padEnd(32),'=>',(await ans()).slice(0,80));}
await b.close();
