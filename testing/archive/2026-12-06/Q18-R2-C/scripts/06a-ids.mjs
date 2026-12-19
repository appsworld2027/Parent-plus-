// Capture tokens (in memory) and own ids for each fictional account; print ids (no tokens).
import { open, login, api, save } from './lib.mjs';
const out = {};
for (const who of ['parentA', 'parentB']) {
  const { browser, page } = await open(); await login(page, who); const t = page.__token;
  const r = {};
  r.families = JSON.parse((await api('GET', '/rest/v1/parent_families?select=id,name', null, t)).text);
  r.children = JSON.parse((await api('GET', '/rest/v1/family_children?select=id,name,family_id', null, t)).text);
  r.conn = JSON.parse((await api('POST', '/rest/v1/rpc/get_parent_coach_connections', {}, t)).text);
  r.feed = JSON.parse((await api('GET', '/rest/v1/parent_feedback_feed?select=id,child_id,reviewed_at', null, t)).text);
  r.signals = JSON.parse((await api('POST', '/rest/v1/rpc/get_parent_today_signals', {}, t)).text);
  r.att = [];
  for (const c of r.children) r.att.push(JSON.parse((await api('POST', '/rest/v1/rpc/get_parent_attendance_sessions', { target_child: c.id, target_day: '2026-12-06', after_start: null, after_id: null }, t)).text));
  out[who] = r; await browser.close();
}
save('ids.json', out); console.log(JSON.stringify(out, null, 1).slice(0, 5000));
