import * as H from './h4.mjs';
export default async function({coach:page,L,log,q}){ const t=await H.text(page,15000); log('x run length: '+Math.max(...(t.match(/x{20,}/g)||['']).map(s=>s.length))); log('y run length: '+Math.max(...(t.match(/y{20,}/g)||['']).map(s=>s.length)));
 const title=page.getByLabel('Follow-up title',{exact:true}); await title.fill('z'.repeat(130)); log('field value length after typing 130: '+(await title.inputValue()).length+' maxlength attr='+await title.getAttribute('maxlength')); await title.fill(''); }
