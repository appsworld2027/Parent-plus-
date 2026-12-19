import * as R from './rv.mjs';
const b=await R.launch(); const [c,p]=await R.signin(b);
await p.getByRole('button',{name:/^Menu/}).first().click(); await p.waitForTimeout(1200); await p.getByText(/Workshops/).first().click(); await p.waitForTimeout(2500);
const F=n=>p.getByLabel(n,{exact:true}); const create=p.getByRole('button',{name:'Create workshop',exact:true});
await F('Workshop title').fill('Rv Bad Date'); await F('Starts on (YYYY-MM-DD)').fill('2026-13-45'); await F('Ends on (YYYY-MM-DD)').fill('2026-13-45'); await F('Capacity').fill('10'); await F('Fee in rupees').fill('500'); await create.click(); await p.waitForTimeout(2500);
console.log((await R.text(p,9000)).split('\n').filter(l=>/date|range|month|syntax|violat|created|Give/i.test(l)&&!/Starts on|Ends on|Fee and kit/.test(l)).join(' | ')); await R.shot(p,'coach-w5-tutor-extras-Q7-002','R04-date-both-bad');
await b.close();
