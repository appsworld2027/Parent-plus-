import {open,signin} from './lib.mjs';
const {p,b,reqs}=await open();
await signin(p,'qa-q94-big@example.test');await p.waitForTimeout(9000);
await p.getByText('Students',{exact:true}).last().click();await p.waitForTimeout(6000);
let n=await p.getByText(/^Q94 Child \d{3}/).count();console.log('rows visible after open',n);
// scroll to load more
for(let i=0;i<6;i++){await p.mouse.wheel(0,4000);await p.waitForTimeout(500);}
n=await p.getByText(/^Q94 Child \d{3}/).count();console.log('rows after scroll',n);
const html=await p.locator('body').innerText();console.log('mentions Showing/more:',(html.match(/show(ing)? [^|\n]{0,40}|load more[^|\n]*|more children[^|\n]*/gi)||[]).slice(0,5));
const t=Date.now();await p.getByLabel('Search students').fill('Q94 Child 499');await p.getByRole('button',{name:'Search'}).click();
let ok=null;while(Date.now()-t<15000){if(/Q94 Child 499/.test(await p.locator('body').innerText())){ok=Date.now()-t;break;}await p.waitForTimeout(100);}
console.log('search 499 ms',ok);await p.screenshot({path:'../evidence/NF12-search.png'});
console.log((await p.locator('body').innerText()).replace(/\n+/g,' | ').slice(0,500));
await b.close();
