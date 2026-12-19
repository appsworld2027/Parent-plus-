const L=require('./lib');const {shot}=L;const {execSync}=require('child_process');
const base={plan_ref:'J-HT-8-V4+',phase:'8 Account lifecycle',surface:'V4+ hosted preview (coach flag on via prefs)'};
const full=async p=>(await p.locator('body').innerText()).replace(/\n+/g,' | ');
const per=()=>JSON.parse(execSync('node pers.mjs',{cwd:__dirname}).toString());
const openP=async p=>{await L.menu(p,'Settings and account');await p.getByRole('button',{name:'Your personal style',exact:true}).click();await p.waitForTimeout(3000);};
(async()=>{const b=await L.launch();const c=await L.ctx(b);const p=await c.newPage();
await L.signin(p,'qa-q73-coach@example.test');await p.waitForTimeout(3500);await openP(p);
let n=await p.getByRole('button',{name:'Reset everything to suggested'}).count();
L.rec({...base,row_id:'Q73-J8-01R',expected_before_run:'(Corrects J8-01, whose script looked for visible text "Reset everything to suggested" but the button\'s visible text is "Reset to suggested" with that aria-label.) 1.10: a Reset-everything control exists (accessible name "Reset everything to suggested").',steps:'open personal style; count buttons by accessible name',actual:'buttons named "Reset everything to suggested": '+n+'; source labels YOUR CHOICE / SUGGESTED / NOT ADDED shown per value (Q73-J8-01 actual)',status:n===1?'PASS':'FAIL',evidence:'evidence/Q73-J8-01--persona.png'});
await p.getByRole('button',{name:'Language Hindi'}).click();await p.waitForTimeout(2500);const s=per();
await p.reload();await p.waitForTimeout(5000);await openP(p);const t=await full(p);
L.rec({...base,row_id:'Q73-J8-05R',expected_before_run:'1.09: choosing Hindi stores language=hi in coach_persona (visible via REST), shows "Language saved.", and the preference survives a reload (screen still Hindi, nothing blank).',steps:'Language Hindi > REST read > reload > reopen personal style',actual:'stored language='+s.language+' ; after reload header area: '+t.slice(t.indexOf('☰')+2,t.indexOf('☰')+160),status:s.language==='hi'&&/[\u0900-\u097F]/.test(t)?'PASS':'FAIL',evidence:await shot(p,'Q73-J8-05R','hindi-reload')});
// Today in hindi
await p.getByRole('tab',{name:/Today|आज/}).click().catch(()=>{});await p.waitForTimeout(3500);const td=await full(p);
L.rec({...base,row_id:'Q73-J8-06',expected_before_run:'1.09: with Hindi chosen, Today pack copy (headline / next-class lines) follows the language or falls back to English, never blank.',steps:'open Today with language=hi',actual:td.slice(0,520),status:/[\u0900-\u097F]/.test(td)&&td.length>400?'PASS':'FAIL',reason_if_not_pass:'',evidence:await shot(p,'Q73-J8-06','today-hindi')});
await openP(p);await p.getByRole('button',{name:'Language English'}).click().catch(async()=>{await p.getByText('English',{exact:true}).last().click();});await p.waitForTimeout(2500);
console.log(JSON.stringify(per()));await b.close();})().catch(e=>console.error(e.message));
