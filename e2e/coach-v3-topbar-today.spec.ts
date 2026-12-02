import {expect,test,type Page} from '@playwright/test';
import {backend,login} from './support/backend';
import {academyDay,academyMonthStart,addDaysTo,testNow} from './support/academyDay';
// Coach Plus V3 top bar and Today header (tiles, Next class hero). Oracle: docs/product/coach-plus/prototype (#top, V.today, V.metric).
// UI_PARITY=1 also saves screenshots beside the V3 captures: docs/product/coach-plus/ui-parity/current/.
test.use({viewport:{width:390,height:844}});
const out='docs/product/coach-plus/ui-parity';
async function open(page:Page,withData=true,pastMark?:'present'|'absent'|'excused'){
  const now=testNow(),today=academyDay(now),month=academyMonthStart(now),inTwoDays=new Date(now.getTime()+2*864e5).toISOString(),fiveAgo=new Date(now.getTime()-5*864e5).toISOString(),dueDay=addDaysTo(today,-3);
  if(process.env.E2E_NOW)await page.clock.setFixedTime(now);
  await backend(page,{academy:true,readyClass:true});
  if(withData)await page.addInitScript(({inTwoDays,fiveAgo,dueDay,month})=>{
    const fx=(window as any).__coachFixture;
    fx.classes.push({id:'00000000-0000-0000-0000-000000000099',batch_id:fx.roster.batches[0]?.id??'x',starts_at:inTwoDays,ends_at:inTwoDays,room:'Room 1',status:'scheduled',attendance_revision:0});
    (window as any).__coachInvoices=[
      {id:'i1',academy_id:'a',enrolment_id:'00000000-0000-0000-0000-000000000041',billing_month:month,due_on:dueDay,amount_paise:250000,paid_paise:100000,balance_paise:150000,excess_paise:0,test_paise:0,student_name:'Fictional Ria',batch_name:'Fictional Clay Class',created_at:fiveAgo,created_by:null,voided_at:null,voided_by:null,void_reason:null}];
  },{inTwoDays,fiveAgo,dueDay,month});
  if(pastMark)await page.addInitScript(({mark,fiveAgo}:{mark:string;fiveAgo:string})=>{
    const fx=(window as any).__coachFixture,id='00000000-0000-0000-0000-000000000077';
    // This scenario asserts the attendance source for one past class. The
    // readyClass helper also creates today's class (0051), which would make
    // the 30-day detail show two classes and invalidate the one-class oracle.
    fx.classes = fx.classes.filter((session:any) => session.id !== '00000000-0000-0000-0000-000000000051');
    fx.classes.push({id,batch_id:fx.roster.batches[0]?.id??'x',starts_at:fiveAgo,ends_at:new Date(Date.parse(fiveAgo)+36e5).toISOString(),room:'Room 1',status:'scheduled',attendance_revision:1});
    fx.attendance[id]={'00000000-0000-0000-0000-000000000021':mark};
  },{mark:pastMark,fiveAgo});
  await login(page);await expect(page.getByRole('tab',{name:'Today',exact:true})).toBeVisible({timeout:15000});
}
const shot=async(page:Page,name:string)=>{if(process.env.UI_PARITY){await page.waitForTimeout(500);await page.screenshot({path:`${out}/current/${name}.png`});}};

test('TOP-01 top bar shows Coach Plus, academy and role, bell with count and menu; no back on Today',async({page})=>{
  await open(page);
  await expect(page.getByText('Coach Plus',{exact:true})).toBeVisible();
  await expect(page.getByText('Fictional Test Academy',{exact:true})).toBeVisible();
  await expect(page.getByText('· Owner')).toBeVisible();
  await expect(page.getByRole('button',{name:'Go back',exact:true})).toHaveCount(0);
  await expect(page.getByRole('button',{name:'Open support and diagnostics',exact:true})).toBeVisible();
  // 1 child needs feedback + 1 student with overdue fees
  await expect(page.getByRole('button',{name:'2 items need you',exact:true})).toBeVisible();
  await expect(page.getByTestId('bell-count')).toHaveText('2');
  await shot(page,'topbar-today');
});
test('TOP-02 back arrow returns to Today from another tab; bell opens Today from anywhere',async({page})=>{
  await open(page);
  await page.getByRole('tab',{name:'Students',exact:true}).click();
  await page.getByRole('button',{name:'Go back',exact:true}).click();
  await expect(page.getByRole('tab',{name:'Today',exact:true})).toHaveAttribute('aria-current','page');
  await page.getByRole('tab',{name:'Fees',exact:true}).click();
  await page.getByRole('button',{name:/items need you/}).click();
  await expect(page.getByRole('tab',{name:'Today',exact:true})).toHaveAttribute('aria-current','page');
});
test('TOP-03 menu still opens Setup and support (every existing function reachable)',async({page})=>{
  await open(page);
  await page.getByRole('button',{name:'Open support and diagnostics',exact:true}).click();
  await expect(page.getByRole('heading',{name:'Menu',exact:true})).toBeVisible();
  await expect(page.getByRole('button',{name:'Go back',exact:true})).toBeVisible();
  await shot(page,'topbar-menu');
});
test('TILE-01 Today shows Fees collected, Attendance and Children updated tiles with honest values',async({page})=>{
  await open(page,true,'present');
  await expect(page.getByRole('button',{name:/^Fees collected: 40%/})).toBeVisible();
  await expect(page.getByRole('button',{name:/^Attendance: 100%/})).toBeVisible();
  await expect(page.getByRole('button',{name:/^Children updated: 0%/})).toBeVisible();
  await expect(page.getByText('Needs you',{exact:true})).toBeVisible(); // existing wording kept (K2/K3)
  await expect(page.getByTestId('parent-messages-slot')).toHaveCount(1);
  await shot(page,'owner-today-tiles');
});
test('TILE-02 a tile opens its Definition view with source records; back returns to Today',async({page})=>{
  await open(page);
  await page.getByRole('button',{name:/^Children updated/}).click();
  await expect(page.getByText('Definition',{exact:true})).toBeVisible();
  await expect(page.getByText('0 of 1 children')).toBeVisible();
  await expect(page.getByText(/does not measure parent reading/)).toBeVisible();
  await shot(page,'owner-metric-upd');
  await page.getByRole('button',{name:'Go back',exact:true}).click();
  await expect(page.getByRole('button',{name:/^Children updated/})).toBeVisible();
  await page.getByRole('button',{name:/^Fees collected/}).click();
  await expect(page.getByText(/₹1,000 of ₹2,500 · 1 invoice/)).toBeVisible();
  await page.getByRole('button',{name:'Open source records',exact:true}).click();
  await expect(page.getByRole('tab',{name:'Fees',exact:true})).toHaveAttribute('aria-current','page');
});
test('TILE-03 Attendance tile: real figure with source rule; failed read says Not available, never 0%; no classes says No data',async({page})=>{
  await open(page,true,'absent');
  await expect(page.getByRole('button',{name:/^Attendance: 0%/})).toBeVisible(); // a real all-absent 0%
  await page.getByRole('button',{name:/^Attendance/}).click();
  await expect(page.getByText(/Last 30 days/).first()).toBeVisible();
  await expect(page.getByText(/0 attended \(0 late\) · 1 absent · 0 excused · 1 class/)).toBeVisible();
  await shot(page,'owner-metric-att');
});
test('TILE-03b a failed attendance read shows Not available, never 0%',async({page})=>{
  await open(page,true,'present');
  await page.addInitScript(()=>{const f=window.fetch;window.fetch=async(i:any,o:any)=>String(i?.url??i).includes('/attendance')?new Response('{}',{status:500}):f(i,o);});
  await page.reload();
  await expect(page.getByRole('button',{name:/^Attendance: Not available/})).toBeVisible({timeout:15000});
  await page.getByRole('button',{name:/^Attendance/}).click();
  await expect(page.getByText(/could not load, so no figure is shown/)).toBeVisible();
});
test('TILE-03c no classes in 30 days shows No data (empty case)',async({page})=>{
  await open(page,false);
  await expect(page.getByRole('button',{name:/^Attendance: No data/})).toBeVisible({timeout:15000});
});
test('TILE-04 a failed fees load shows Not available, never 0%',async({page})=>{
  await open(page,false);
  await page.addInitScript(()=>{const f=window.fetch;window.fetch=async(i:any,o:any)=>String(i?.url??i).includes('/fee_invoice_balances')?new Response('{}',{status:500}):f(i,o);});
  await page.reload();
  await expect(page.getByRole('button',{name:/^Fees collected: Not available/})).toBeVisible({timeout:15000});
});
test('HERO-01 Next class hero shows the next scheduled class and Open goes to Schedule',async({page})=>{
  await open(page);
  await expect(page.getByText(/^Next class · /)).toBeVisible();
  await expect(page.getByText('Fictional Clay Class').first()).toBeVisible();
  await shot(page,'owner-today-hero');
  await page.getByRole('button',{name:/^Open Fictional Clay Class/}).click();
  await expect(page.getByRole('tab',{name:'Schedule',exact:true})).toHaveAttribute('aria-current','page');
});
test('HERO-02 no upcoming class means no hero (empty case)',async({page})=>{
  await backend(page,{academy:true});await login(page);
  await expect(page.getByRole('tab',{name:'Today',exact:true})).toBeVisible({timeout:15000});
  await expect(page.getByText(/^Next class · /)).toHaveCount(0);
});
test('TOP-04 a failed Needs you load never says nothing needs you and shows no count',async({page})=>{
  await open(page,false);
  await page.addInitScript(()=>{const f=window.fetch;window.fetch=async(i:any,o:any)=>String(i?.url??i).includes('/observations')?new Response('{}',{status:500}):f(i,o);});
  await page.reload();
  await expect(page.getByRole('button',{name:'Needs you could not be loaded',exact:true})).toBeVisible({timeout:15000});
  await expect(page.getByTestId('bell-count')).toHaveCount(0);
  await expect(page.getByRole('button',{name:'Nothing needs you',exact:true})).toHaveCount(0);
  await shot(page,'topbar-bell-error');
});
test('TOP-05 while Needs you is still loading the bell says Checking, never Nothing needs you; then shows the count',async({page})=>{
  await open(page);
  await page.addInitScript(()=>{const f=window.fetch;window.fetch=async(i:any,o:any)=>{if(String(i?.url??i).includes('/observations'))await new Promise(r=>setTimeout(r,2500));return f(i,o);};});
  await page.reload();
  await expect(page.getByRole('button',{name:'Checking what needs you',exact:true})).toBeVisible({timeout:15000});
  await expect(page.getByRole('button',{name:'Nothing needs you',exact:true})).toHaveCount(0);
  await expect(page.getByRole('button',{name:'2 items need you',exact:true})).toBeVisible({timeout:15000});
});
