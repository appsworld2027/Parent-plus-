import {dd} from './att3.mjs';
export default async function({getPage,L,log,q}){ const p=await getPage('coachb'); await dd(p);
 const item=q.get('item'); await p.getByRole('button',{name:/^Menu/}).first().click(); await p.waitForTimeout(1000); await p.getByText(item,{exact:true}).first().click(); await p.waitForTimeout(3500);
 log((await L.text(p,5000)).replace(/\n+/g,' | ')); log(JSON.stringify(await L.btns(p))); await L.shot(p,'ex4',item.replace(/\W+/g,'-')); }
