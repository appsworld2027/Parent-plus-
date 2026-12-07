import {goStudents,discard} from './h.mjs';
export default async function({getPage,L,log}){ const p=await getPage('coach'); const alerts=async()=>(await p.getByRole('alert').allInnerTexts()).join(' // ')+' | '+(await L.text(p,6000)).split('\n').filter(l=>/sign in|signed out|session|expired|rejected|not saved|could not|Reference/i.test(l)).slice(0,3).join(' / ');
 const R401=r=>{ const u=r.request().url(); if(r.request().method()==='POST'&&/rest\/v1\/(rpc\/(?!get_|list_|student_safety_flags|announcement)|[a-z_]+$)/.test(u)) return r.fulfill({status:401,contentType:'application/json',body:'{"code":"PGRST301","message":"JWT expired"}'}); return r.continue(); };
 await p.route(/supabase\.co\/rest\/v1\//,R401);
 // add student
 await goStudents(p); await p.getByRole('button',{name:'Add a student',exact:true}).click(); await p.waitForTimeout(500); await p.getByLabel('Student name',{exact:true}).fill('Expired Session Test'); await p.getByLabel('Guardian name',{exact:true}).fill('Guardian Test'); await p.getByRole('button',{name:'Save student',exact:true}).click(); await p.waitForTimeout(5000);
 log('ADD student 401: '+await alerts()); await L.shot(p,'core-roster-X-036','01-add-student-401'); log('form kept: '+await p.getByLabel('Student name',{exact:true}).inputValue().catch(()=>'gone'));
 await p.getByRole('button',{name:'Back to students',exact:true}).click(); await p.waitForTimeout(500); await discard(p);
 // safety note
 await p.getByRole('button',{name:'View profile for Meera Test',exact:true}).click(); await p.waitForTimeout(2500); const n=p.getByLabel('Safety and health note',{exact:true}); await n.fill('Fictional expired-session note'); await p.getByRole('button',{name:'Save safety note'}).click(); await p.waitForTimeout(4000); await n.scrollIntoViewIfNeeded(); log('SAFETY NOTE 401: '+await alerts()); await L.shot(p,'safety-notes-X-016','01-note-save-401');
 // pause form (future dates)
 await p.getByRole('button',{name:'Pause Weekday U14'}).click(); await p.waitForTimeout(600); await p.getByLabel(/First paused day/).fill('2026-12-20'); await p.getByRole('button',{name:'Confirm pause in Weekday U14'}).click(); await p.waitForTimeout(4000); log('PAUSE 401: '+await alerts()); await L.shot(p,'pause-resume-Q7-014','01-pause-401');
 await p.unroute(/supabase\.co\/rest\/v1\//); }
