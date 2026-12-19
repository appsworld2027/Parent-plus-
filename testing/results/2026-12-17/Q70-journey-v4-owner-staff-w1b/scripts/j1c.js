const L=require('./lib');const {row,PH}=L;
(async()=>{const b=await L.launch();const base={plan_ref:'J-AS-1-V4',persona:'Academy staff (coach role)',phase:PH[1]};
const ca=await L.ctx(b);const a=await ca.newPage();await L.signin(a,'qa-q70-coach2@example.test');await a.waitForTimeout(6000);
const t0=await L.body(a);
await row(base,'Q70-AS1-08','Coach2 (assigned Drawing Evening only) signs in and lands on the academy Today with the role label Coach, sees Drawing Evening and no Maths Grade 6 or other batch.','Sign in as coach2',async()=>{return {ok:/Coach/.test(t0.slice(0,200))&&/Drawing Evening/.test(t0)&&!/Maths/.test(t0),actual:t0.slice(0,500)+' | Maths present='+/Maths/.test(t0),evidence:await L.shot(a,'Q70-AS1-08','coach2today')}});
const cb=await L.ctx(b);const o=await cb.newPage();await L.signin(o,'qa-q70-owner@example.test');await o.waitForTimeout(4000);await L.openStaff(o);
await o.getByRole('button',{name:'Remove qa-q70-coach2@example.test'}).click();await o.waitForTimeout(800);
await row(base,'Q70-AS1-09','Removing a person asks for confirmation naming them, with a Keep option.','Owner taps Remove coach2',async()=>{const t=await L.body(o);return {ok:/Yes, remove qa-q70-coach2/.test(t)&&/Keep/.test(t),actual:'confirm shown='+/Yes, remove/.test(t),evidence:await L.shot(o,'Q70-AS1-09','confirm')}});
await o.getByRole('button',{name:'Yes, remove qa-q70-coach2@example.test'}).click();await o.waitForTimeout(8000);
await row(base,'Q70-AS1-10','After removal the list no longer shows coach2 and shows Removed.','Confirm remove',async()=>{const t=await L.body(o);return {ok:!/coach2@example.test · Coach/.test(t)&&/Removed\./.test(t),actual:'rowGone='+!/coach2@example.test · Coach/.test(t)+' removedNotice='+/Removed\./.test(t)}});
// coach2 still open: act without reload
await a.getByRole('tab',{name:/Students/}).click();await a.waitForTimeout(8000);const t1=await L.body(a);
await row(base,'Q70-AS1-11','Coach2 session left open: after removal the next navigation (Students) shows no Q70 children (fails closed) or a plain "access ended" message.','Owner removes coach2; coach2 taps Students without reload',async()=>{const kids=/Aarav|Isha|Rohan|Diya|Kabir/.test(t1);return {ok:!kids,actual:'children visible='+kids+' | '+t1.slice(0,400),evidence:await L.shot(a,'Q70-AS1-11','afterremove'),sev:'S2'}});
await a.reload();await a.waitForTimeout(7000);const t2=await L.body(a);
await row(base,'Q70-AS1-12','After removal and reload, coach2 no longer sees the academy; sees account setup with a plain explanation, not the owner data.','Reload coach2',async()=>{const leak=/Q70 Sunrise|Aarav|Isha/.test(t2);return {ok:!leak,actual:'leak='+leak+' | '+t2.slice(0,500),evidence:await L.shot(a,'Q70-AS1-12','reload')}});
await b.close();})();
