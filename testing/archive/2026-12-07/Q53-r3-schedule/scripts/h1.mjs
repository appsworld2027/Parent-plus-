export default async function({S,L,log,q}){ const H=await import('./h.mjs?'+Date.now()); const page=S.coach.page; const ev=[]; L.trace(page,ev,/rpc\/add_academy/);
 const vals=['2026-11-29','2000-01-01','2100-12-31','2028-02-29','1999-12-31','2101-01-01','2027-02-29','29-11-2026','2026-13-01',''];
 // Part 1: jump to date
 for(const v of vals){ await H.sched(page); if(!(await page.getByLabel('Class date (YYYY-MM-DD)').count())){ await page.getByRole('button',{name:'Jump to a date'}).click(); await page.waitForTimeout(500);} await page.getByLabel('Class date (YYYY-MM-DD)').fill(v); await page.getByRole('button',{name:'Show date'}).click(); await page.waitForTimeout(1800);
   const t=await L.text(page,6000); log(`JUMP '${v}': `+t.split('\n').filter(l=>/Check the date|valid|holiday|No classes scheduled|\d{4}-\d\d-\d\d|Enter/i.test(l)&&!/Weekly/.test(l)).slice(0,3).join(' | ')); }
 // Part 2: add holiday
 await H.sched(page); await page.getByRole('button',{name:'Holidays'}).click(); await page.waitForTimeout(1200);
 for(const v of vals){ await page.getByLabel('Holiday date').fill(v); await page.getByLabel('Holiday name').fill('Fictional Q53 boundary'); await page.getByRole('button',{name:'Add holiday'}).click(); await page.waitForTimeout(2200);
   const t=await L.text(page,12000); log(`ADD '${v}': `+t.split('\n').filter(l=>/saved|Saved|valid|Check|between|Enter|could not|already|range|Choose/i.test(l)&&!/Mark this|Weekly/.test(l)).slice(0,3).join(' | ')); }
 log(ev.filter(e=>/DONE/.test(e)).map(e=>e.slice(0,110)).join('\n'));
}
