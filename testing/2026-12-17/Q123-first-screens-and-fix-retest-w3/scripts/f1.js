const L=require('./lib');
const rows=[];
(async()=>{const b=await L.launch();const p=await (await L.ctx(b)).newPage();const w=L.watch(p);
const go=async()=>{await p.goto(L.BASE+'/');await p.getByRole('textbox',{name:'Email address'}).waitFor();};
const snap=async(id,step,waits=[1500,6000])=>{let out=[];for(const ms of waits){await p.waitForTimeout(ms);out.push(await L.body(p));}return out;};
const info=async()=>({alerts:(await p.getByRole('alert').allInnerTexts().catch(()=>[])).map(s=>s.replace(/\n/g,' ')),dialogs:await p.locator('[role=dialog],[aria-modal=true]').count(),ref:/PP-/.test(await p.locator('body').innerText())});
// FS-01 empty submit
await go();let t0=Date.now();await p.getByRole('button',{name:'Sign in',exact:true}).click();let s=await snap('FS-01','empty',[800]);let e1=await info();let f=await L.shot(p,'Q123-FS-01','empty-submit');console.log('FS01',s[0],JSON.stringify(e1));
// FS-02 unknown account
await go();await p.getByRole('textbox',{name:'Email address'}).fill('qa-q123-nobody@example.test');await p.getByLabel('Password',{exact:true}).fill(L.PW);t0=Date.now();await p.getByRole('button',{name:'Sign in',exact:true}).click();
s=await snap('FS-02','unknown',[500,2500,6000]);console.log('FS02',s.map(x=>x.slice(0,400)),JSON.stringify(await info()));await L.shot(p,'Q123-FS-02','unknown-account');
console.log(JSON.stringify(w));await b.close()})();
