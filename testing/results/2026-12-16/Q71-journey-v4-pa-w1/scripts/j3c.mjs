import * as H from './hl.mjs';const rec=H.rec;const base={plan_ref:'J-PA-3-V4',phase:'3 Daily operations'};
const b=await H.launch();const c=await H.ctx(b);const p=await c.newPage();
await H.psignin(p,'qa-q71-parenta@example.test');
await p.getByRole('tab',{name:/Choose child QA Q71 Kabir/}).waitFor({timeout:40000});await p.getByRole('tab',{name:/Choose child QA Q71 Kabir/}).click();await p.waitForTimeout(2500);
const t=await H.body(p);const att=t.slice(t.indexOf('Class attendance'),t.indexOf('Fees'));
rec({...base,row_id:'Q71-J3-06',expected_before_run:'When the coach marks the absence as excused (set on own row by SQL because REST save hung), Kabir\'s card shows "Coach recorded: excused" (not absent).',steps:'attendance row for Kabir set to excused > Kabir tab',actual:att.slice(0,260),status:(/Coach recorded: excused/.test(att)&&!/Coach recorded: absent/.test(att))?'PASS':'FAIL',evidence:await H.shot(p,'Q71-J3-06','excused')});
await b.close();
