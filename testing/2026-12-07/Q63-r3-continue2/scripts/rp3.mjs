export default async function({S,L,log,q}){ const H=await import('./h.mjs?'+Date.now()); const pp=S.parent.page;
 log(JSON.stringify((await H.controls(pp)).filter(x=>/date|Date|week|Refresh|Show|Coming/i.test(x))));
 const d=pp.getByLabel(/class date/i); log('date inputs '+await d.count()); if(await d.count()){ await d.first().fill('2026-12-14'); const b=pp.getByRole('button',{name:/Refresh attendance|Show/}).first(); await b.click(); await pp.waitForTimeout(3000); }
 const t=await L.text(pp,20000); log((t.split('\n').filter(l=>/12-14|Sunrise|UTC/i.test(l))).join(' | ')); const n=pp.getByText(/2026-12-14/).first(); if(await n.count()) await n.scrollIntoViewIfNeeded(); await H.shots(pp,['repeating-classes-SC-011','repeating-classes-Q7-005'],'04-parent-date-14-dec');
}
