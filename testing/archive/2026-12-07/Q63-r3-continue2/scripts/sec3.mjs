export default async function({S,L,log,q}){ const H=await import('./h.mjs?'+Date.now()); const page=S.coach.page; let dlg=0; page.on('dialog',d=>{dlg++;d.dismiss();});
 await H.jump(page,'2027-02-03'); log('JUMP: '+await H.body(page,0,40,3000)); const t=page.getByText('<script>alert(1)</script>').first(); log('script text visible '+await t.count()); if(await t.count()) await t.scrollIntoViewIfNeeded();
 await H.shots(page,['repeating-classes-Q7-003'],'01-script-room-as-text'); log('dialogs '+dlg);
 await H.jump(page,'2027-02-04'); log('SQL: '+(await L.lines(page,/OR 1=1/,6000)).join('|')); await H.shots(page,['repeating-classes-Q7-003'],'02-sql-room-as-text');
}
