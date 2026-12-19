export default async function({S,L,log}){ const H=await import('./h.mjs?'+Date.now()); const page=S.coach.page;
 await page.waitForTimeout(2500); log((await L.text(page,2500)).split('\n').slice(8,24).join(' | '));
 await H.shots(page,['core-classes-attendance-X-016'],'R03-after');
}
