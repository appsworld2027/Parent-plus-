// Lane ACT: every door the locked prototype draws, screen by screen.
import { test } from '@playwright/test';
import { writeFileSync } from 'node:fs';
import { prototype } from '../compare';
import { DIR } from './act';
test('prototype doors', async ({ browser }) => {
  const page = await prototype(browser, 'today', { state: "S.exp='drawing';setStage(7)" });
  const all = await page.evaluate(`(() => { const out = {}; const at = (key, route, stage, more) => { S.exp='drawing'; setStage(stage); if (more) eval(more); L[1]={route,stack:[]}; L[2]={route:null,stack:[]}; render();
    out[key] = [...document.querySelectorAll('#p1 [data-a],#p1 [data-go],#p1 [data-open],#p1 [data-tab]')].filter(e => !/^(frtoggle|frclose|simok|resetj|continue)/.test(e.dataset.a || '')).map(e => ({ to: e.dataset.go ? 'go:' + e.dataset.go : e.dataset.open ? 'open:' + e.dataset.open : e.dataset.tab ? 'tab:' + e.dataset.tab : 'a:' + e.dataset.a, name: (e.getAttribute('aria-label') || e.textContent.replace(/\\s+/g, ' ').trim()).slice(0, 60) })); };
    for (let n = 2; n <= 12; n++) at('today' + n, 'today', n); for (const r of Object.keys(SC)) if (r !== 'today') at(r, r, 7);
    at('classes_picked', 'classes', 7, "selDay='Mon';selCls=ckey(S.sessions.find(x=>x.day==='Mon'))"); at('classes_empty', 'classes', 7, "selDay='Tue';selCls=''"); at('attendance_none', 'attendance', 7, 'S.kids=[]'); at('students_none', 'students', 7, 'S.kids=[]');
    at('inbox_none', 'inbox', 7, 'S.enq=[]'); at('inbox_one', 'inbox', 7, "S.enq=['Priya (parent)']"); at('notif_some', 'notif', 10, "S.enq=['Priya (parent)']"); at('fees_none', 'fees', 7, 'S.kids=[]'); at('page_live', 'page', 7, 'S.f.pub=true');
    for (const m of ['quick','voice','type']) at('feedback_' + m, 'feedback', 7, "S.fb.mode='" + m + "'"); for (const m of ['voice','photo','text','manual']) at('b_schedule_' + m, 'b_schedule', 7, "S.tab='" + m + "'"); return out; })()`) as Record<string, { to: string; name: string }[]>;
  writeFileSync(`${DIR}proto.json`, JSON.stringify(all));
  for (const [k, v] of Object.entries(all)) console.log(k + ': ' + [...new Set(v.filter(d => !d.to.startsWith('tab:')).map(d => d.to))].join('  '));
});
