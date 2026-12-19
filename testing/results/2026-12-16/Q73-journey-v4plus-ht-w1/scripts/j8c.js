const L=require('./lib');const {shot}=L;const {execSync}=require('child_process');
const base={plan_ref:'J-HT-8-V4+',phase:'8 Account lifecycle',surface:'V4+ hosted preview (coach flag on via prefs)'};
const full=async p=>(await p.locator('body').innerText()).replace(/\n+/g,' | ');
const per=()=>JSON.parse(execSync('node pers.mjs',{cwd:__dirname}).toString());
const openP=async p=>{await L.menu(p,'Settings and account');await p.getByRole('button',{name:'Your personal style',exact:true}).click();await p.waitForTimeout(3000);};
(async()=>{const b=await L.launch();const c=await L.ctx(b);const p=await c.newPage();
await L.signin(p,'qa-q73-coach@example.test');await p.waitForTimeout(3500);await openP(p);
// display name validation
await p.getByRole('button',{name:'Change display name'}).click();await p.waitForTimeout(1000);
console.log(JSON.stringify(await p.evaluate(()=>[...document.querySelectorAll('input')].map(e=>[e.getAttribute('aria-label'),e.value]))));
const nameIn=p.getByRole('textbox').first();
await nameIn.fill('Meera Teacher');
await p.getByRole('button',{name:/Save name|Save display name|Save/}).first().click();await p.waitForTimeout(2500);let t=await full(p);let s=per();
await L.row(base,'Q73-J8-07','1.10/privacy: a display name that is a learner\'s name ("Meera Teacher", Meera is a child on the roster) is refused with a plain message; stored display_name unchanged ("Q73 Coach").','Change display name = "Meera Teacher" > Save',async()=>({ok:s.display_name==='Q73 Coach'&&/(child|learner|name)/i.test(t.slice(t.indexOf('Display name'))),actual:'stored='+s.display_name+' ; '+(t.match(/[^|]*(child|learner|another name)[^|]*/i)||['no message'])[0].slice(0,200),evidence:await shot(p,'Q73-J8-07','childname'),sev:'S2'}));
await nameIn.fill('');await p.getByRole('button',{name:/Save name|Save display name|Save/}).first().click();await p.waitForTimeout(2000);t=await full(p);s=per();
await L.row(base,'Q73-J8-08','1.10 boundary: empty display name is refused with a message; stored name unchanged.','Change display name = "" > Save',async()=>({ok:s.display_name==='Q73 Coach'&&/(enter|required|name)/i.test(t),actual:'stored='+s.display_name+' ; '+(t.match(/[^|]*(enter|required|between)[^|]*/i)||['no message'])[0].slice(0,200),evidence:await shot(p,'Q73-J8-08','emptyname')}));
await nameIn.fill('Q73 Coach Two');await p.getByRole('button',{name:/Save name|Save display name|Save/}).first().click();await p.waitForTimeout(2500);t=await full(p);s=per();
await L.row(base,'Q73-J8-09','1.10: a valid display name saves ("Q73 Coach Two"), shows YOUR CHOICE, and Reset to suggested returns the derived name.','Change display name = "Q73 Coach Two" > Save',async()=>({ok:s.display_name==='Q73 Coach Two',actual:'stored='+s.display_name+' ; '+(t.match(/Display name \| [^|]*\|[^|]*/)||[''])[0],evidence:await shot(p,'Q73-J8-09','name')}));
await p.getByRole('button',{name:'Reset display name to suggested'}).click();await p.waitForTimeout(2500);s=per();console.log('after reset',s.display_name);
// original look
await p.getByRole('button',{name:'Return to original V4 look'}).click();await p.waitForTimeout(2500);s=per();t=await full(p);
await L.row(base,'Q73-J8-10','2.10: "Return to original V4 look" stores prefs.originalLook=true and confirms "Original V4 look: no personalised artwork or accent."; button becomes "Use my personalised look".','press Return to original V4 look',async()=>({ok:s.prefs.originalLook===true&&/Original V4 look/.test(t)&&/Use my personalised look/.test(t),actual:'prefs.originalLook='+s.prefs.originalLook+' ; '+(t.match(/Original V4 look[^|]*/)||[''])[0],evidence:await shot(p,'Q73-J8-10','original')}));
await p.getByRole('tab',{name:/Today/}).click();await p.waitForTimeout(3500);const td=await full(p);
await L.row(base,'Q73-J8-11','2.10: with the original look on, Today is the V4 Today (no personalised "Little strokes. Big imagination." headline, no avatar celebration) and no data is lost (classes, children still listed).','open Today in original look',async()=>({ok:!/Little strokes|Big imagination|YOUR CLASSES ARE READY/.test(td)&&/Fictional Drawing 5 PM/.test(td),actual:td.slice(0,420),evidence:await shot(p,'Q73-J8-11','today-original'),sev:'S3'}));
await openP(p);await p.getByRole('button',{name:'Use my personalised look'}).click();await p.waitForTimeout(2500);s=per();
await L.row(base,'Q73-J8-12','2.10: "Use my personalised look" restores the personalised look; originalLook cleared; Today shows the personalised headline again.','press Use my personalised look; open Today',async()=>{await p.getByRole('tab',{name:/Today/}).click();await p.waitForTimeout(3500);const t2=await full(p);return{ok:!s.prefs.originalLook&&/Little strokes|Big imagination|YOUR CLASSES ARE READY|Peek at your plan/.test(t2),actual:'originalLook='+s.prefs.originalLook+' ; '+t2.slice(0,200),evidence:await shot(p,'Q73-J8-12','today-restored')};});
await b.close();})().catch(e=>console.error(e.message));
