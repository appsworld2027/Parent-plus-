import {expect,test,type Page} from '@playwright/test';
import {backend,login} from './support/backend';
// Parent messages inbox item on Today (slot wired to CoachMessagesToday).
test.use({viewport:{width:390,height:844}});
async function open(page:Page,inbox:'rows'|'empty'|'fail'){
  await backend(page,{academy:true,readyClass:true});
  const sid='00000000-0000-0000-0000-000000000021';
  const rows=inbox==='empty'?[]:[
    {link_id:'link-1',student_id:sid,student_name:'Fictional Ria',side:'coach',last_sender:'parent',last_body:'Will Ria need an apron?',last_at:'2026-12-01T05:00:00Z',unread_count:2,thread_open:true},
    {link_id:'link-2',student_id:'other',student_name:'Fictional Ravi',side:'coach',last_sender:'parent',last_body:'Thanks',last_at:'2026-12-01T04:00:00Z',unread_count:1,thread_open:false}];
  // The fixture backend replaces window.fetch in the page, so wrap that one for the inbox call only.
  await page.addInitScript(({mode,rows})=>{
    const real=window.fetch.bind(window);
    window.fetch=async(input:RequestInfo|URL,init?:RequestInit)=>{
      const url=String(typeof input==='string'?input:input instanceof URL?input.href:(input as Request).url);
      if(url.includes('/rpc/list_message_inbox')){
        if(mode==='fail')return new Response(JSON.stringify({message:'boom'}),{status:500,headers:{'content-type':'application/json'}});
        return new Response(JSON.stringify(rows),{status:200,headers:{'content-type':'application/json'}});
      }
      return real(input,init);
    };
  },{mode:inbox,rows});
  await login(page);await expect(page.getByTestId('parent-messages-slot')).toBeVisible({timeout:15000});
}
test('MSG-T01 the slot shows the unread count and the next action',async({page})=>{
  await open(page,'rows');const slot=page.getByTestId('parent-messages-slot');
  await expect(slot.getByText('3 unread messages from families')).toBeVisible();
  await expect(slot.getByText("Reply to Fictional Ria's family")).toBeVisible();
  await expect(slot.getByText("Read it. Messaging has ended for Fictional Ravi, so you cannot reply")).toBeVisible();
});
test('MSG-T02 tapping a message opens that student profile',async({page})=>{
  await open(page,'rows');
  await page.getByRole('button',{name:"Open messages from Fictional Ria's family"}).click();
  await expect(page.getByRole('button',{name:'Back to students'})).toBeVisible();
  // The profile of the tapped student, not the student list: profile-only control, her name, and no list-only button.
  await expect(page.getByRole('button',{name:'Add batch to this student'})).toBeVisible();
  await expect(page.getByText('Fictional Ria',{exact:true}).first()).toBeVisible();
  await expect(page.getByRole('button',{name:'Add a student',exact:true})).toHaveCount(0);
  await expect(page.getByRole('tab',{name:'Students',exact:true})).toHaveAttribute('aria-current','page');
});
test('MSG-T03 no messages is an honest empty state',async({page})=>{
  await open(page,'empty');await expect(page.getByTestId('parent-messages-slot').getByText('No new messages from families.')).toBeVisible();
});
test('MSG-T04 a load failure shows an error with Try again, not silence',async({page})=>{
  await open(page,'fail');const slot=page.getByTestId('parent-messages-slot');
  await expect(slot.getByRole('alert')).toContainText('Messages could not be loaded');
  await expect(slot.getByRole('button',{name:'Try again'})).toBeVisible();
});
