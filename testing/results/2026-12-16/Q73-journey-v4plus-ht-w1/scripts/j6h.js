const L=require('./lib');const {shot}=L;const {execSync}=require('child_process');
const base={plan_ref:'J-HT-6-V4+',phase:'6 Growth',surface:'V4+ hosted preview (coach flag on via prefs)'};
const full=async p=>(await p.locator('body').innerText()).replace(/\n+/g,' | ');
const snap=()=>JSON.parse(execSync('node pgsnap.mjs',{cwd:__dirname}).toString());
(async()=>{const b=await L.launch();const c=await L.ctx(b);const p=await c.newPage();
await L.signin(p,'qa-q73-coach@example.test');await p.waitForTimeout(3500);
await p.getByRole('button',{name:'Your own page',exact:true}).click();await p.waitForTimeout(3500);
await p.getByRole('button',{name:'Stop sharing'}).click();await p.waitForTimeout(3000);
const s1=snap();
await p.getByLabel('Area or city',{exact:true}).fill('');
await p.getByRole('button',{name:'Share page by link'}).click();await p.waitForTimeout(3500);const t=await full(p);const s2=snap();
await L.row(base,'Q73-J6-11R','Re-run of Q73-J6-11 (flake check), same expected: with Area cleared in the form, pressing Share must not publish and must say what to fix.','Stop sharing > clear Area (unsaved) > Share page by link',async()=>({ok:s2.status==='off'&&/Area or city: enter 2 to 80/.test(t),actual:'before status='+s1.status+' after status='+s2.status+' ; stored area='+s2.values.area+' ; screen: '+(t.match(/Coach page for parents \| [^|]*/)||[''])[0]+' || '+(t.match(/[^|]*(Area or city: enter|Fix the fields|Try again|not changed)[^|]*/g)||[]).join(' || '),reason:'Share publishes the last SAVED draft even though the form shows an unsaved invalid Area; screen shows both the error and the Shared state',evidence:await shot(p,'Q73-J6-11R','share-with-invalid-form'),sev:'S4'}));
// restore form
await p.reload();await p.waitForTimeout(3000);
await b.close();})().catch(e=>console.error(e.message));
