import {dd} from './att3.mjs'; import {newOne} from './fo5.mjs';
export default async function({getPage,L,log}){ const p=await getPage('coachb'); const dialogs=[]; p.on('dialog',d=>{dialogs.push(d.message()); d.dismiss().catch(()=>{});});
 const rec=async(tag)=>{ await p.getByRole('button',{name:'Save feedback'}).click(); await p.waitForTimeout(3500); const t=await L.text(p,9000); log(tag+' -> '+t.split('\n').filter(l=>/Recorded|recorded in|Enter|Write an|Choose|Select|another child|names|only one|could not|Could not|not allowed|Remove/i.test(l)&&!/Write feedback, save it|Nothing reaches|Observation draft|Edit recorded|Choose a batch|Remove this device/i.test(l)).slice(0,4).join(' | ').slice(0,300)); await L.shot(p,'fo6',tag.split(':')[0].replace(/\W+/g,'-')); };
 // N1: individual note naming another child
 await newOne(p,'Kiara Test',L); await p.getByLabel('Observation text',{exact:true}).fill('Kiara Test worked well with Aarav Test today'); await rec('N1 text naming another child');
 // N2: individual note, no student
 await newOne(p,'Kiara Test',L); await p.getByRole('button',{name:'Kiara Test',exact:true}).click(); await p.waitForTimeout(300); await p.getByLabel('Observation text',{exact:true}).fill('A note with no student'); log('N2 selected count text: '+(await L.text(p,5000)).split('\n').filter(l=>/Selected students/.test(l)).join('')); await rec('N2 no student');
 // N3: individual note two students
 await newOne(p,'Kiara Test',L); const b=p.getByRole('button',{name:'Meera Test',exact:true}); const bc=await b.count(); if(bc){ await b.click(); } log('N3 selected count text: '+(await L.text(p,5000)).split('\n').filter(l=>/Selected students/.test(l)).join('')); await p.getByLabel('Observation text',{exact:true}).fill('Note for two children'); await rec('N3 two students individual');
 log('dialogs fired: '+JSON.stringify(dialogs)); }
