export default async function(S,log){ const L=S.L,page=S.pages.owner.page;
 const seg=async(n=900)=>{const t=await L.texts(page,20000); const i=t.indexOf('Support and safety cases'); return t.slice(i,i+n)};
 const inputs=async()=>JSON.stringify(await page.locator('input,textarea').evaluateAll(es=>es.map(e=>[e.getAttribute('aria-label'),e.getAttribute('maxlength'),e.value.length])));
 await L.home(page); await L.menu(page,'Support and safety'); await L.settle(page); log('INPUTS',await inputs());
 const add=page.getByRole('button',{name:'Add case',exact:true});
 await add.click(); await page.waitForTimeout(2000); log('BLANK',await seg(700)); await L.shot(page,'support-cases-SC-002-V2','01-blank');
 const box=page.locator('textarea').first(); await box.fill('x'.repeat(301)); log('len after 301',(await box.inputValue()).length); await add.click(); await page.waitForTimeout(2500); log('301',await seg(700)); await L.shot(page,'support-cases-Q7-001','01-301-chars');
 await box.fill('Q42 test: a parent asked about fee timing for the art class. Fictional.'); await page.getByText('fee',{exact:true}).click();
 await add.dblclick(); await page.waitForTimeout(5000); log('ADDED',await seg(1200)); await L.shot(page,'support-cases-Q7-006','01-double-tap-add');
 log('BTNS',JSON.stringify(await page.getByRole('button').allInnerTexts()));
}
