import * as L from './lib.mjs';
const {b,p}=await L.open(); await L.signin(p); await p.getByRole('tab',{name:'Today',exact:true}).waitFor({timeout:60000}); await p.waitForTimeout(3000);
const t=await L.txt(p,6000); const i=t.indexOf('Spotlight'); console.log('SPOT',i<0?'none':t.slice(i,i+300).replace(/\n+/g,' | ')); console.log('startform', /Start with one class/.test(t));
const sp=p.getByText('Spotlight today'); if(await sp.count()){await sp.first().scrollIntoViewIfNeeded(); await L.shot(p,'M2-18-SC-001','today');}
const row=p.getByText(/No note yet/).first(); if(await row.count()){await row.click(); await p.waitForTimeout(2500); console.log('AFTER TAP',(await L.txt(p,400)).replace(/\n+/g,' | ')); await L.shot(p,'M2-18-SC-009','tap');}
await b.close();
