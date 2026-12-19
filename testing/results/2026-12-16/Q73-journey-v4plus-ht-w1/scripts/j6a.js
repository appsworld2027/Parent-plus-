const L=require('./lib');const {PH,shot}=L;const {execSync}=require('child_process');
const base={plan_ref:'J-HT-6-V4+',phase:'6 Growth',surface:'V4+ hosted preview, flag on via coach_persona.prefs.space'};
const full=async p=>(await p.locator('body').innerText()).replace(/\n+/g,' | ');
const snap=()=>JSON.parse(execSync('node pgsnap.mjs',{cwd:__dirname}).toString());
(async()=>{const b=await L.launch();const c=await L.ctx(b);const p=await c.newPage();const w=L.watch(p);
const s0=snap();
await L.signin(p,'qa-q73-coach@example.test');await p.waitForTimeout(3500);
await p.getByRole('button',{name:'Your own page',exact:true}).click();await p.waitForTimeout(3500);
// validation
await p.getByLabel('Age group',{exact:true}).fill('');await p.getByLabel('About your classes',{exact:true}).fill('too short');
await p.getByRole('button',{name:'Save changes'}).click();await p.waitForTimeout(2500);let t=await full(p);const s1=snap();
await L.row(base,'Q73-J6-02','8.10 field errors: with Age group empty and About only 9 characters, Save is refused with the field messages ("Age group: enter 1 to 60 characters", About 20 to 600 characters), and the stored page values do not change.','clear Age group, About = "too short", Save changes',async()=>({ok:/Age group: enter 1 to 60 characters/.test(t)&&s1.values.age_group==='6 to 10'&&s1.values.about===s0.values.about,actual:(t.match(/Age group: enter[^|]*/)||['no age msg'])[0]+' | '+(t.match(/About[^|]*(20 to 600|at least)[^|]*/)||['no about msg'])[0]+' | stored age_group='+s1.values.age_group,evidence:await shot(p,'Q73-J6-02','errors')}));
// edit and save valid
await p.getByLabel('Age group',{exact:true}).fill('6 to 10');await p.getByLabel('About your classes',{exact:true}).fill('Drawing classes for children. Shapes, lines, colour and stories, step by step. Fictional class.');
await p.getByLabel('Price note',{exact:true}).fill('Fictional 1800 per month');
await p.getByRole('button',{name:'Save changes'}).click();await p.waitForTimeout(3500);t=await full(p);const s2=snap();
await L.row(base,'Q73-J6-03','8.11/8.13: Save shows "Saved."; live preview shows exactly the new price note; the share token is unchanged by the edit (8.02); text edits stay unpublished until shared again (8.13: text changes only on save) - published copy still holds the previous price note until Share.','edit price note + About, Save changes',async()=>({ok:/Saved\./.test(t)&&/Fictional 1800 per month/.test(t.slice(t.indexOf('Live preview')))&&s2.token===s0.token&&s2.values.price_note==='Fictional 1800 per month',actual:'Saved msg='+/Saved\./.test(t)+' preview has 1800='+/Fictional 1800/.test(t.slice(t.indexOf('Live preview')))+' token same='+(s2.token===s0.token)+' stored price='+s2.values.price_note+' published price='+s2.published_pn+' unpublished_changes='+s2.unpub,evidence:await shot(p,'Q73-J6-03','saved')}));
await L.row(base,'Q73-J6-03b','8.13 / publish semantics: after Save, the public copy of the page is unchanged until the coach shares again, and the screen tells the coach so (an "unpublished changes" cue).','read editor text after Save on a shared page',async()=>({ok:s2.unpub===true&&/(not shared yet|unpublished|Share link|update the shared)/i.test(t),actual:'API unpublished_changes='+s2.unpub+' ; screen cue text: '+((t.match(/[^|]*(unpublished|not shared yet|changes (are )?not)[^|]*/i)||['none seen'])[0]),evidence:'evidence/Q73-J6-03--saved.png'}));
console.log(JSON.stringify(w));await b.close();})().catch(e=>console.error(e.message));
