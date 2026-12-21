import {expect,test,type Page,type Locator} from '@playwright/test';
import {readFileSync} from 'node:fs';
import {backend,login} from './support/backend';
import {parentBackend} from './support/parentBackend';

// The owner's HTML is an independent visual oracle, including its late skins.
// Block its network and self-host the same licensed variable font as the app.
async function reference(page:Page,role:'coach'|'parent') {
  const ref=await page.context().newPage();
  // Freeze time at 14:00 IST (08:30 UTC) to avoid late-skin transitions.
  // This matches the app's Asia/Kolkata timezone used in greeting/skin logic.
  await ref.clock.install({time:new Date('2026-01-15T08:30:00Z').getTime()});
  await ref.setViewportSize(page.viewportSize()??{width:412,height:915});
  await ref.route('**/*',route=>route.abort());
  await ref.emulateMedia({reducedMotion:'reduce'});
  const file=role==='coach'?'ParentPlus_Coach_Tutor_App.html':'Parent_Plus_Aurora.html';
  const html=readFileSync(`founders/prototypes/${file}`,'utf8').replace(/<link\b[^>]*>/gi,'');
  await ref.setContent(html);
  const font=readFileSync('assets/fonts/BricolageGrotesque.ttf').toString('base64');
  await ref.addStyleTag({content:`@font-face{font-family:'Bricolage Grotesque';src:url(data:font/ttf;base64,${font});font-weight:200 800;font-style:normal}`});
  await ref.evaluate(()=>document.fonts.ready);
  await ref.evaluate(()=>{
    const probe=document.createElement('div');probe.id='visual-probes';
    probe.innerHTML='<div class="card">Card</div><button class="btn">Primary</button><input class="in" value="Reference"><input class="text-in" value="Reference"><div class="sheet">Sheet</div>';
    probe.style.cssText='position:absolute;top:0;left:0;opacity:0;pointer-events:none';document.querySelector('.phone')!.appendChild(probe);
  });
  return ref;
}
// V3 prototype, signed in at Today by its own "Start at Today" control; network blocked, time frozen.
async function v3Reference(page:Page){
  const ref=await page.context().newPage();
  await ref.setViewportSize(page.viewportSize()??{width:412,height:915});
  await ref.route('**/*',route=>route.abort());
  await ref.setContent(readFileSync('docs/product/coach-plus/prototype/coach-plus-prototype.html','utf8'));
  await ref.locator('#start').click();
  return ref;
}
async function css(element:Locator,property:string,pseudo?:string){return element.evaluate((node,args)=>getComputedStyle(node,args.pseudo).getPropertyValue(args.property),{property,pseudo});}
async function aurora(page:Page,ref:Page){
  const header=page.getByTestId('parent-aurora'),original=ref.locator('.aurora-header');
  await same(header,original,['background-image']);
  for(const [index,pseudo] of [[0,'::before'],[1,'::after']] as const) for(const property of ['background-image','background-size','opacity','filter']) await expect.poll(()=>css(header.locator(':scope > div[aria-hidden="true"]').nth(index),property)).toBe(await css(original,property,pseudo));
}
async function same(actual:Locator,ref:Locator,properties:string[]){for(const property of properties)await expect.poll(()=>css(actual,property),{message:`Prototype ${property}`}).toBe(await css(ref,property));}
async function parentHome(page:Page){
  await parentBackend(page);await login(page);
  await page.evaluate(()=>{
    const state=window.__parentFixture;
    state.families.push({id:'visual-family',owner_id:'00000000-0000-0000-0000-000000000001',name:'Fictional Family',parent_name:'Fictional Parent',timezone:'Asia/Kolkata'});
    state.children.push({id:'visual-child',family_id:'visual-family',name:'Fictional Tara',born_on:'2018-04-12',color:'sun',archived_at:null});
    sessionStorage.setItem('__fictional_parent',JSON.stringify(state));
  });
  await page.goto('/parent');await expect(page.getByRole('tab',{name:'Choose child Fictional Tara',exact:true})).toBeVisible();
}

// Coach Plus (G10): tokens read from the Coach Plus prototype, the oracle for the Coach palette.
function coachPlusTokens(){const css=readFileSync('docs/product/coach-plus/prototype/src/0.css','utf8');const root=css.match(/:root\{([^}]*)\}/)![1];return Object.fromEntries([...root.matchAll(/--(\w+):(#[0-9a-fA-F]{6})/g)].map(m=>[m[1],m[2].toUpperCase()]));}
const pageErrors=new WeakMap<Page,string[]>();
test.beforeEach(async({page})=>{const errors:string[]=[];pageErrors.set(page,errors);page.on('pageerror',error=>errors.push(error.message));});
test.afterEach(async({page},info)=>{expect(pageErrors.get(page)).toEqual([]);if(info.status!==info.expectedStatus)await page.screenshot({path:info.outputPath('visual-failure.png'),fullPage:true,animations:'disabled'});});

test('VIS-01 Coach auth and controls match the final prototype palette and loaded font',async({page},info)=>{
  // Freeze time at 14:00 IST (08:30 UTC) to avoid late-skin transitions in both app and reference.
  await page.clock.install({time:new Date('2026-01-15T08:30:00Z').getTime()});
  await backend(page,{academy:true});await page.goto('/');
  const ref=await reference(page,'coach');
  await same(page.getByTestId('prototype-phone'),ref.locator('.phone'),['background-color']);
  await same(page.getByRole('button',{name:'Sign in',exact:true}),ref.locator('#visual-probes .btn'),['background-color','border-radius']);
  await same(page.getByRole('button',{name:'Sign in',exact:true}).locator('div').first(),ref.locator('#visual-probes .btn'),['color','font-size','font-weight']);
  // FB16 UX (founder 17 Dec): fields are lighter than the card so they are easy to find, so the field box (background, border) intentionally differs from the old prototype; text colour and size still match.
  await same(page.getByLabel('Email address',{exact:true}),ref.locator('#visual-probes .in'),['color','font-size']);
  const tokens=coachPlusTokens();
  expect({sun:tokens.sun,rose:tokens.rose,mint:tokens.mint,grape:tokens.grape,tang:tokens.tang,blue:tokens.blue}).toEqual({sun:'#F2D58A',rose:'#F1B9C7',mint:'#AEDFC8',grape:'#CDBBEB',tang:'#F5C6A2',blue:'#B2D4F0'});
  expect(await css(page.getByTestId('prototype-phone'),'background-color')).toBe('rgb(12, 23, 34)');expect(tokens.paper).toBe('#0C1722');
  expect(await css(page.getByLabel('Email address',{exact:true}),'font-family')).toContain('Bricolage');
  expect(await page.evaluate(()=>Array.from(document.fonts).some(face=>face.family.includes('Bricolage')&&face.status==='loaded'&&face.weight==='200 800'))).toBe(true);
  await page.screenshot({path:info.outputPath('coach-auth.png'),fullPage:true,animations:'disabled'});await ref.close();
});

test('VIS-02 Coach heading, literal pastel stats, floating navigation and SVG match the reference',async({page},info)=>{
  // Freeze time at 14:00 IST (08:30 UTC) to avoid late-skin transitions in both app and reference.
  await page.clock.install({time:new Date('2026-01-15T08:30:00Z').getTime()});
  await backend(page,{academy:true,readyClass:true});await login(page);
  const heading=page.getByRole('heading',{name:/Good (morning|afternoon|evening)/});await expect(heading).toBeVisible();
  const ref=await reference(page,'coach');
  await same(heading,ref.locator('.title h2'),['color','font-size','font-weight','line-height','letter-spacing']);
  // Coach Plus V3 is the oracle for navigation (docs/product/coach-plus/prototype, #nav).
  const v3=await v3Reference(page);
  await same(page.getByRole('tablist'),v3.locator('#nav'),['border-radius','background-color','border-top-color','border-top-width']);
  await same(page.getByRole('tab',{name:'Today',exact:true}),v3.locator('#nav button[aria-current=true]'),['background-color','border-radius','min-height']);
  expect(await page.getByRole('tablist').evaluate(n=>getComputedStyle(n).position)).not.toBe('absolute');
  expect(await v3.locator('#nav button').allInnerTexts().then(a=>a.map(t=>t.split('\n').pop()))).toEqual(await page.getByRole('tab').allInnerTexts().then(a=>a.map(t=>t.trim().split('\n').pop()).map(t=>t==='Collect Feedback'?'Post':t)));
  await v3.close();
  // Coach Plus (G10): stat backgrounds are the Coach Plus pastels; geometry still matches the reference.
  for(const [label,index,rgb] of [["View today's active classes",0,'rgb(174, 223, 200)'],["View today's cancelled classes",1,'rgb(178, 212, 240)'],['View saved attendance',2,'rgb(242, 213, 138)']] as const) {
    await same(page.getByRole('button',{name:label,exact:true}),ref.locator('.stat').nth(index),['border-radius']);
    await expect.poll(()=>css(page.getByRole('button',{name:label,exact:true}),'background-color'),{message:'Coach Plus pastel'}).toBe(rgb);
  }
  const dismiss=page.getByRole('button',{name:'Dismiss notification',exact:true});if(await dismiss.isVisible())await dismiss.click();
  await page.screenshot({path:info.outputPath('coach-today.png'),fullPage:true,animations:'disabled'});
  await page.getByRole('button',{name:'Create a batch',exact:true}).click();
  await same(page.getByLabel('Batch name',{exact:true}),ref.locator('#visual-probes .in'),['background-color','color','border-color','font-size']);
  await page.screenshot({path:info.outputPath('coach-batch-form.png'),fullPage:true,animations:'disabled'});
  for(const name of ['Schedule','Post','Students','Fees']) {
    const tabName=name==='Post'?'Collect Feedback':name;await page.getByRole('tab',{name:tabName,exact:true}).click();
    await expect(page.getByRole('tab',{name:tabName,exact:true})).toHaveAttribute('aria-current','page');
    await page.screenshot({path:info.outputPath(`coach-${name.toLowerCase()}.png`),fullPage:true,animations:'disabled'});
  }
  await ref.close();
});

test('VIS-03 Parent final Aurora surface, type, selected child and floating navigation match the reference',async({page},info)=>{
  // Freeze time at 14:00 IST (08:30 UTC) to avoid late-skin transitions in both app and reference.
  await page.clock.install({time:new Date('2026-01-15T08:30:00Z').getTime()});
  await parentHome(page);const ref=await reference(page,'parent');await aurora(page,ref);
  await same(page.getByTestId('prototype-phone'),ref.locator('.phone'),['background-color']);
  await same(page.getByRole('heading',{name:/Good (morning|afternoon|evening)/}),ref.locator('.head-title h1'),['color','font-size','font-weight','line-height','letter-spacing']);
  const child=page.getByRole('tab',{name:'Choose child Fictional Tara',exact:true});
  await same(child,ref.locator('.kid.on'),['background-color','border-color','border-radius']);
  const nav=page.getByRole('tab',{name:'Parent Home',exact:true}).locator('..');
  await same(nav,ref.locator('.bottomnav .in'),['height','background-color','border-color','border-radius']);
  expect(await css(page.getByRole('tab',{name:'Parent Home',exact:true}).locator('div').last(),'font-size')).toBe('10px');
  await same(page.getByRole('button',{name:'Add a family plan',exact:true}),ref.locator('.next-band'),['background-color','border-radius']);
  await expect(page.getByRole('button',{name:'Log a family moment',exact:true}).locator('svg path').last()).toHaveAttribute('stroke','#000000');
  await page.screenshot({path:info.outputPath('parent-home.png'),fullPage:true,animations:'disabled'});
  await page.getByRole('button',{name:'Add a child',exact:true}).click();
  await same(page.getByLabel('Child name',{exact:true}),ref.locator('#visual-probes .text-in'),['background-color','color','border-color','font-size']);
  await page.screenshot({path:info.outputPath('parent-child-form.png'),fullPage:true,animations:'disabled'});
  await page.getByRole('button',{name:'Close Parent form',exact:true}).click();
  for(const name of ['Week','Together','Explore']) {
    await page.getByRole('tab',{name:`Parent ${name}`,exact:true}).click();
    await expect(page.getByRole('tab',{name:`Parent ${name}`,exact:true})).toHaveAttribute('aria-selected','true');
    await page.screenshot({path:info.outputPath(`parent-${name.toLowerCase()}.png`),fullPage:true,animations:'disabled'});
  }
  await ref.close();
});

test('VIS-04 desktop phone dimensions and modal containment preserve prototype geometry',async({page},info)=>{
  // Freeze time at 14:00 IST (08:30 UTC) to avoid late-skin transitions in both app and reference.
  await page.clock.install({time:new Date('2026-01-15T08:30:00Z').getTime()});
  await page.setViewportSize({width:1280,height:1024});await backend(page,{academy:true});await page.goto('/');
  let ref=await reference(page,'coach');
  for(const property of ['width','height','border-radius'])await same(page.getByTestId('prototype-phone'),ref.locator('.phone'),[property]);
  expect(await css(page.getByTestId('prototype-phone'),'background-color')).toBe('rgb(12, 23, 34)');expect(coachPlusTokens().paper).toBe('#0C1722');
  await page.screenshot({path:info.outputPath('coach-desktop.png'),fullPage:true,animations:'disabled'});await ref.close();
  await page.unrouteAll();await parentHome(page);ref=await reference(page,'parent');
  await same(page.getByTestId('prototype-phone'),ref.locator('.phone'),['width','height','border-radius']);
  await page.getByRole('button',{name:'Add a child',exact:true}).click();
  const phone=await page.getByTestId('prototype-phone').boundingBox();const input=await page.getByLabel('Child name',{exact:true}).boundingBox();
  expect(phone).not.toBeNull();expect(input).not.toBeNull();expect(input!.x).toBeGreaterThanOrEqual(phone!.x);expect(input!.x+input!.width).toBeLessThanOrEqual(phone!.x+phone!.width);
  await page.screenshot({path:info.outputPath('parent-desktop-form.png'),fullPage:true,animations:'disabled'});
  await page.getByRole('button',{name:'Close Parent form',exact:true}).click();
  await page.setViewportSize({width:1280,height:800});await ref.setViewportSize({width:1280,height:800});
  await same(page.getByTestId('prototype-phone'),ref.locator('.phone'),['width','height']);
  expect(await page.evaluate(()=>document.body.scrollHeight)).toBeGreaterThan(800);
  await page.mouse.move(1100,400);await page.mouse.wheel(0,1000);
  await expect.poll(()=>page.evaluate(()=>document.body.scrollTop)).toBeGreaterThan(0);
  await expect.poll(async()=>(await page.getByTestId('prototype-phone').boundingBox())!.y+(await page.getByTestId('prototype-phone').boundingBox())!.height).toBeLessThanOrEqual(800);
  await page.evaluate(()=>document.body.scrollTop=0);
  await page.setViewportSize({width:320,height:740});await ref.setViewportSize({width:320,height:740});
  await same(page.getByTestId('prototype-phone'),ref.locator('.phone'),['width','height','border-radius']);
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBe(320);await aurora(page,ref);
  await page.screenshot({path:info.outputPath('parent-narrow.png'),fullPage:true,animations:'disabled'});await ref.close();
});
