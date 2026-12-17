const L=require('./lib');const {PH,shot}=L;
const base={plan_ref:'J-HT-4-V4+',phase:PH[4],surface:'V4+ local build (env flag on) + parentplus-dev'};
const full=async p=>(await p.locator('body').innerText()).replace(/\n+/g,' | ');
const HOSTED='https://parent-plus-varcel-2vilf55gz-appsworld2027.vercel.app';
async function parentView(){const b=await L.launch();const c=await L.ctx(b);const p=await c.newPage();
await p.goto(HOSTED+'/parent');await p.waitForTimeout(2500);await p.getByRole('textbox',{name:'Email address'}).fill('qa-q73-parenta@example.test');await p.getByLabel('Password',{exact:true}).fill(L.PW);await p.getByRole('button',{name:'Sign in',exact:true}).click();await p.waitForTimeout(7000);
const t=await full(p);return{b,p,t};}
(async()=>{
// coach shares
const b=await L.launch();const c=await L.ctx(b);const p=await c.newPage();
await L.signin(p,'qa-q73-coach@example.test');await p.waitForTimeout(4000);
await p.getByRole('button',{name:'Write feedback for parents'}).click();await p.waitForTimeout(4000);
await p.getByRole('button',{name:'Open recorded observation'}).first().click();await p.waitForTimeout(3000);
await p.getByRole('button',{name:'Review and share to Parent'}).click();await p.waitForTimeout(3000);
// try sharing without the confirm checkbox
const dis=await p.getByRole('button',{name:'Share approved feedback to Parent'}).getAttribute('aria-disabled');let t=await full(p);const blocked=dis==='true';
await L.row(base,'Q73-J4-14','Explicit coach approval is required: the Share button is disabled (cannot be pressed) until ticking "I reviewed the feedback, recipients and media" does not publish; an explanation appears.','Review and share > press Share with the checkbox unticked',async()=>({ok:blocked&&/Meera drew/.test(t),actual:'Share button aria-disabled='+dis+' while review box unticked',evidence:await shot(p,'Q73-J4-14','share-unticked')}));
await p.getByRole('checkbox',{name:/I reviewed the feedback/}).check().catch(async()=>{await p.getByText('I reviewed the feedback, recipients and media for parents').click();});
await p.getByRole('button',{name:'Share approved feedback to Parent'}).click();await p.waitForTimeout(5000);t=await full(p);
const sharedTxt=t.slice(t.indexOf('Who should receive'),t.indexOf('Who should receive')+700);
await L.row(base,'Q73-J4-15','After ticking review and sharing: Meera (connected) is delivered in-app; message states delivered/held counts; no WhatsApp or device notification claimed.','tick review > Share approved feedback to Parent',async()=>({ok:/Meera/.test(t)&&!/WhatsApp (sent|message sent)/i.test(t)&&/(shared|delivered|published)/i.test(t),actual:sharedTxt,evidence:await shot(p,'Q73-J4-15','shared')}));
await b.close();
pv=await parentView();
await L.row({...base,persona:'Parent (connected)'},'Q73-J4-16','After approval, connected parent A sees Meera\'s approved text in the app (From coaches); text equals what the coach approved; no names of other children.','Parent A Home after share',async()=>({ok:/steady circle/.test(pv.t)&&!/Kabir|Aarav/.test(pv.t),actual:'contains note='+/steady circle/.test(pv.t)+' | '+pv.t.slice(0,400),evidence:await shot(pv.p,'Q73-J4-16','parent-after-share')}));
await pv.b.close();
})().catch(e=>console.error(e.message));
