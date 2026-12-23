// W7 round 2, lane STB: the prototype's own empty screens and toasts, to look at beside the app.
import { test } from '@playwright/test';
import { prototype } from '../compare';
import { OUT } from './stb-pop';
test('prototype empties and toasts', async ({ browser }) => {
  for (const r of ['students', 'glance', 'observe', 'inbox', 'fees', 'notif', 'growth', 'sim', 'par_enq', 'par_faq']) { const p = await prototype(browser, r, { state: `setStage(7);S.kids=[];S.sessions=[];S.enq=${r === 'par_enq' ? "['x'];S.f.enqDone=true" : '[]'};S.f.fbq=0;S.asked=[]`, ms: 0 }); if (r === 'par_faq') await p.evaluate(`act('ask:What are the timings?',1);act('ask:What are the fees?',1);act('ask:Is it safe?',1)`); await p.locator('#p1').screenshot({ path: `${OUT}v-${r}.png` }); await p.close(); }
  for (const [n, r, m] of [['two', 'students', 'Two children named Tara. Both kept'], ['fees', 'fees', 'Marked paid by you'], ['academy', 'academy', 'Invite link created'], ['share', 'share', 'Link copied. Only people you share it with see it'], ['opps', 'opps', 'Saved. We’ll help you plan it'], ['inbox', 'inbox', 'Reply drafted. You approve before it’s sent']]) { const p = await prototype(browser, r, { state: `setStage(7);S.enq=['Priya (parent)'];S.toast={l:1,m:${JSON.stringify(m)}}`, ms: 3000 }); await p.locator('#p1').screenshot({ path: `${OUT}v-toast-${n}.png` }); await p.close(); }
});
