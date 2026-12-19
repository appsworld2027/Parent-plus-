import * as H from './ui.mjs';
const b=await H.launch();const c=await H.ctx(b);const p=await c.newPage();
await H.login(p,'qa-q96-tutor@example.test');await p.waitForTimeout(3000);
await H.tab(p,'Students');
await p.getByText('Aarav Mehta').first().click();await p.waitForTimeout(2500);
console.log('STUDENT DETAIL:',await H.body(p));await H.els(p);await H.shot(p,'p10','student');
await b.close();
