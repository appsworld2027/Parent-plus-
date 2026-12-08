import * as H from './h5.mjs';
export default async function({coach:page,L,log,q}){
  await H.freshPost(page); const ta=()=>page.getByLabel('Observation text'); const save=page.getByRole('button',{name:'Save feedback',exact:true});
  const id='coach-v3-post-contract-Q7-001';
  await save.click(); await page.waitForTimeout(1500); log('nothing chosen: '+await H.flash(page)); await H.shot(page,id,'01-nothing-chosen');
  await page.getByLabel('Feedback batch').selectOption({label:'Q58 Clay Juniors'}); await page.waitForTimeout(800); await page.getByRole('button',{name:'One child'}).click(); await page.waitForTimeout(500);
  await ta().fill('Text but no child chosen'); await save.click(); await page.waitForTimeout(1500); log('text, no child: '+await H.flash(page)); await H.shot(page,id,'02-no-child');
  await page.getByText('Ria Q58 Test',{exact:true}).first().click(); await ta().fill(''); await save.click(); await page.waitForTimeout(1500); log('child, empty text: '+await H.flash(page)); await H.shot(page,id,'03-empty-text');
  await ta().fill('   '); await save.click(); await page.waitForTimeout(1500); log('child, spaces only: '+await H.flash(page));
  const id2='coach-v3-post-contract-Q7-002';
  await ta().fill('a'.repeat(10001)); log('10,001 typed -> field length '+(await ta().inputValue()).length+'; counter: '+(await H.text(page,9000)).split('\n').filter(l=>/characters/.test(l)).join('|')); await save.click(); await page.waitForTimeout(2000); log('10,001 save: '+await H.flash(page)); await H.shot(page,id2,'01-10001');
  await ta().fill('a'.repeat(10000)); log('10,000 field length '+(await ta().inputValue()).length); await ta().fill('b'); log('1 char ok '+(await ta().inputValue()).length); await H.shot(page,id2,'02-1char');
}
