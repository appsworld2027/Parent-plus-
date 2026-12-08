import * as L from './lib.mjs';
const {b,p}=await L.open(); const {em,pw}=L.cred();
await p.goto(L.BASE+'/',{waitUntil:'networkidle'}); await p.getByLabel('Email address',{exact:true}).fill(em); await p.getByLabel('Password',{exact:true}).fill(pw); await p.getByRole('button',{name:'Sign in',exact:true}).click(); await p.waitForTimeout(5000);
console.log(await L.txt(p,600));
await p.getByLabel('Your name',{exact:true}).fill('Review Coach Test'); await p.getByLabel('Academy name',{exact:true}).fill('Fictional R3 Q60-review Studio');
await p.getByRole('button',{name:'Create my workspace'}).click(); await p.waitForTimeout(8000);
console.log('---'); console.log(await L.txt(p,1500)); await L.shot(p,'setup','02-after-workspace');
await L.menu(p,'My Class Page'); console.log('--- CP'); console.log(await L.txt(p,2500)); await L.shot(p,'setup','03-class-page');
await b.close();
