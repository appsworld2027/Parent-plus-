import {expect,test,type Page} from '@playwright/test';
import {backend,login} from './support/backend';
// Coach Plus V3 screen titles. Oracle: docs/product/coach-plus/prototype (owner-schedule, owner-students).
test.use({viewport:{width:390,height:844}});
async function home(page:Page){await backend(page,{academy:true,readyClass:true});await login(page);await expect(page.getByRole('tab',{name:'Today',exact:true})).toBeVisible({timeout:15000});}
test('SCR-01 Schedule screen is titled Schedule with the V3 subtitle',async({page})=>{
  await home(page);await page.getByRole('tab',{name:'Schedule',exact:true}).click();
  await expect(page.getByRole('heading',{name:'Schedule',exact:true})).toBeVisible();
  await expect(page.getByText('Class sessions and repeating plans',{exact:true})).toBeVisible();
  await expect(page.getByRole('heading',{name:'Classes and attendance'})).toHaveCount(0);
});
test('SCR-02 Students screen is titled Students and counts children and batches',async({page})=>{
  await home(page);await page.getByRole('tab',{name:'Students',exact:true}).click();
  await expect(page.getByRole('heading',{name:'Students',exact:true})).toBeVisible();
  await expect(page.getByText('1 child · 1 batch',{exact:true})).toBeVisible();
});
test('SCR-03 Students rows show the attendance line, falling back safely with no marks',async({page})=>{
  await home(page);await page.getByRole('tab',{name:'Students',exact:true}).click();
  await expect(page.getByText('No attendance yet',{exact:true}).first()).toBeVisible();
  await expect(page.getByText('Fee overdue',{exact:true})).toHaveCount(0);
});
