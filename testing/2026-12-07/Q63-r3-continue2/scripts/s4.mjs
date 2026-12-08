export default async function({S,L,log,q}){ const H=await import('./h.mjs?'+Date.now()); const page=S.coach.page;
 await page.getByText('present',{exact:true}).nth(0).click(); await page.getByText('absent',{exact:true}).nth(1).click(); await page.getByText('excused',{exact:true}).nth(2).click(); await page.waitForTimeout(400);
 await page.getByRole('button',{name:'Save attendance to class'}).click(); await page.waitForTimeout(4000);
 log((await L.lines(page,/saved|Saved|marked|could not/i,5000)).slice(0,6).join(' | '));
}
