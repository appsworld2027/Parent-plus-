const L=require('./lib');
// advance onboarding to step 3 whatever the resume state
exports.toStep3=async(p)=>{
 for(let i=0;i<4;i++){const t=await L.body(p);
  if(/Step 3 of 3/.test(t))return true;
  if(/Step 2 of 3/.test(t)){const a=p.getByLabel('Your academy name');await a.fill('Q124 Art Studio');const n=p.getByLabel('Your name',{exact:true});if(await n.count()&&!(await n.first().inputValue()))await n.first().fill('Q124 Coach');await p.getByRole('button',{name:'Next'}).click();await p.waitForTimeout(2000);continue;}
  if(/Step 1 of 3/.test(t)){await p.getByLabel('Your name',{exact:true}).fill('Q124 Coach');
    const pr=async(n)=>p.getByRole('button',{name:n,exact:true}).first().getAttribute('aria-pressed').catch(()=>null);
    await p.getByRole('button',{name:'Next'}).click();await p.waitForTimeout(1500);
    if(/Step 1 of 3/.test(await L.body(p))){for(const t of ['I am a teacher','F','Drawing'])await p.getByText(t,{exact:true}).first().click();await p.getByRole('button',{name:'Next'}).click();await p.waitForTimeout(1500);}
    continue;}
  await p.waitForTimeout(1500);}
 return false;};
