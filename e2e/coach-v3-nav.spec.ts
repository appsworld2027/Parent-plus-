import {expect,test,type Locator,type Page} from '@playwright/test';
import {backend,login} from './support/backend';
// Coach Plus V3 navigation and Today. Oracle: docs/product/coach-plus/prototype (b.shell.js, 0.css).
test.use({viewport:{width:390,height:844}});
async function today(page:Page){await backend(page,{academy:true,readyClass:true});await login(page);}
const box=async(l:Locator)=>(await l.boundingBox())!;
test('NAV-01 bottom navigation is Today, Schedule, Collect Feedback (screen Post), Students, Fees with the active tab marked aria-current',async({page})=>{
  await today(page);
  const tabs=page.getByRole('tablist').getByRole('tab');
  await expect(page.getByRole('tab',{name:'Today',exact:true})).toBeVisible({timeout:15000});
  expect((await tabs.allInnerTexts()).map(t=>t.trim().split('\n').pop())).toEqual(['Today','Schedule','Collect Feedback','Students','Fees']); // FB19 C24: visible label; the accessible name stays Post
  await expect(page.getByRole('tab',{name:'Today',exact:true})).toHaveAttribute('aria-current','page');
  await page.getByRole('tab',{name:'Students',exact:true}).click();
  await expect(page.getByRole('tab',{name:'Students',exact:true})).toHaveAttribute('aria-current','page');
  await expect(page.getByRole('tab',{name:'Today',exact:true})).not.toHaveAttribute('aria-current','page');
});
test('NAV-02 the Collect Feedback (Post) button does not cover its own label',async({page})=>{
  await today(page);
  const post=page.getByRole('tab',{name: 'Collect Feedback',exact:true});await expect(post).toBeVisible();
  const glyph=await box(post.getByTestId('nav-glyph')),label=await box(post.getByText('Collect Feedback',{exact:true}));
  expect(glyph.y+glyph.height).toBeLessThanOrEqual(label.y+1);
  const tb=await box(page.getByRole('tablist'));
  for(let i=0;i<5;i++){const b=await box(page.getByRole('tablist').getByRole('tab').nth(i));expect(b.y).toBeGreaterThanOrEqual(tb.y-1);}
});
test('NAV-03 Profile and My Class Page are reachable from the menu, not as tabs (Listing merged, FB16-B3)',async({page})=>{
  await today(page);
  await expect(page.getByRole('tab',{name:'Today',exact:true})).toBeVisible({timeout:15000});
  await expect(page.getByRole('tab',{name:'Profile',exact:true})).toHaveCount(0);
  await expect(page.getByRole('tab',{name:'Listing',exact:true})).toHaveCount(0);
  await page.getByRole('button',{name:'Menu',exact:true}).click();
  await page.getByRole('button',{name:'Profile',exact:true}).click();
  await expect(page.getByRole('tab',{name:'Today',exact:true})).toBeVisible();
  await page.getByRole('button',{name:'Menu',exact:true}).click();
  await expect(page.getByRole('button',{name:'Listing',exact:true})).toHaveCount(0);
  await page.getByRole('button',{name:'My Class Page',exact:true}).click();
  await expect(page.getByRole('tab',{name:'Today',exact:true})).toBeVisible();
});
test('TODAY-01 Today has an empty slot for the Parent messages inbox item',async({page})=>{
  await today(page);
  await expect(page.getByTestId('parent-messages-slot')).toHaveCount(1);
});
test('TODAY-02 the nav sits below the scrolling content, not over it',async({page},info)=>{
  await today(page);await expect(page.getByRole('tab',{name:'Today',exact:true})).toBeVisible({timeout:15000});
  await page.screenshot({path:info.outputPath('nav-today.png')});
  const nav=await box(page.getByRole('tablist')),scroll=await box(page.getByTestId('workspace-scroll'));
  expect(scroll.y+scroll.height).toBeLessThanOrEqual(nav.y+1);
});
