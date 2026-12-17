// QA-PC-011 (PROVISIONAL, 7 Dec 2026): a tap-to-open invite link fills the Connect sheet; the code leaves the address
// bar at once; guardian-email binding and coach approval stay. All data fictional; backend simulated by parentBackend.
import {expect,test,type Page} from '@playwright/test';
import {parentBackend} from './support/parentBackend';
import {login} from './support/backend';

const invitation='e'.repeat(64);
async function seed(page:Page,email='coach@example.test'){
  await page.evaluate(([code,mail])=>{
    const state=window.__parentFixture;
    state.families.push({id:'family',owner_id:'00000000-0000-0000-0000-000000000001',name:'Fictional Family',parent_name:'Fictional Parent',timezone:'Asia/Kolkata'});
    state.children.push({id:'first',family_id:'family',name:'Fictional Ria',born_on:'2016-03-10',color:'sun',archived_at:null});
    state.invites[code]={student:window.__coachFixture.roster.students[0].id,used:false};state.inviteEmails[code]=mail;
    sessionStorage.setItem('__fictional_parent',JSON.stringify(state));
  },[invitation,email]);
}
const code=(page:Page)=>page.getByLabel('Coach invitation code',{exact:true});

test('QA-PC-011 tapping the invite link opens Connect with the code filled, strips it from the URL, and still needs coach approval',async({page})=>{
  await parentBackend(page);await login(page);await seed(page);
  await page.goto(`/parent#invite=${invitation}`);
  await expect(code(page)).toHaveValue(invitation);
  expect(page.url()).not.toContain(invitation);
  await page.getByRole('combobox',{name:'Child receiving this feedback',exact:true}).selectOption('first');
  await page.getByRole('button',{name:'Review coach invitation',exact:true}).click();
  await page.getByRole('checkbox',{name:'This is the right coach and child',exact:true}).check();
  await page.getByRole('button',{name:'Request coach approval',exact:true}).click();
  await expect(page.getByText('Waiting for coach approval',{exact:true})).toBeVisible();
  expect(await page.evaluate(()=>({requests:window.__parentFixture.requests.map(r=>r.status),links:window.__parentFixture.links.length}))).toEqual({requests:['pending'],links:0});
  await page.reload();await expect(code(page)).toHaveCount(0);
});

test('QA-PC-011 a link meant for another guardian email is refused (fail closed)',async({page})=>{
  await parentBackend(page);await login(page);await seed(page,'someone-else@example.test');
  await page.goto(`/parent#invite=${invitation}`);
  await expect(code(page)).toHaveValue(invitation);
  await page.getByRole('combobox',{name:'Child receiving this feedback',exact:true}).selectOption('first');
  await page.getByRole('button',{name:'Review coach invitation',exact:true}).click();
  await expect(page.getByRole('dialog').getByRole('alert')).toContainText('unavailable for this account');
  expect(await page.evaluate(()=>window.__parentFixture.requests.length)).toBe(0);
});

test('QA-PC-011 the link survives signing in and creating the family first',async({page})=>{
  await parentBackend(page);
  await page.addInitScript(code=>{const state={requests:[],inviteEmails:{[code]:'coach@example.test'},families:[],children:[],moments:[],todos:[],events:[],links:[],permissions:[],invites:{[code]:{student:'fictional-student',used:false}},loseMoment:false,missing:false,writes:[]};if(!sessionStorage.getItem('__fictional_parent'))sessionStorage.setItem('__fictional_parent',JSON.stringify(state));},invitation);
  await page.goto(`/parent#invite=${invitation}`);
  await expect(page.getByText('Welcome to Parent Plus',{exact:true})).toBeVisible();
  expect(page.url()).not.toContain(invitation);
  await page.getByLabel('Email address',{exact:true}).fill('coach@example.test');await page.getByLabel('Password',{exact:true}).fill('FictionalParentPassword123');await page.getByRole('button',{name:'Sign in',exact:true}).click();
  await page.getByLabel('Your parent name',{exact:true}).fill('Fictional Parent');await page.getByLabel('Family name',{exact:true}).fill('Fictional Family');await page.getByRole('button',{name:'Create my family workspace',exact:true}).click();
  await expect(code(page)).toHaveValue(invitation);
});

test('QA-PC-011 a malformed link opens nothing and is still stripped from the URL',async({page})=>{
  await parentBackend(page);await login(page);await seed(page);
  await page.goto(`/parent#invite=${invitation.slice(0,20)}`);
  await expect(page.getByRole('tab',{name:'Choose child Fictional Ria',exact:true})).toBeVisible();
  await expect(code(page)).toHaveCount(0);
  expect(page.url()).not.toContain('#invite');
});
