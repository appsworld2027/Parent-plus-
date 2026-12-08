export default async function({S,L,log}){ const H=await import('./h.mjs?'+Date.now()); const page=S.coach.page;
 await page.waitForTimeout(1500);
 log((await L.text(page,6000)).split('\n').filter(l=>/Holiday|cancel|notice|Cancel|famil/i.test(l)).slice(0,10).join(' | '));
 await H.day(page,'Thu, 10 Dec'); log('10Dec: '+(await L.text(page,3000)).split('\n').filter(l=>/Cancel|Scheduled|Holiday/i.test(l)).slice(0,6).join(' | '));
 await H.shots(page,['schedule-changes-X-006'],'R03-10dec');
}
