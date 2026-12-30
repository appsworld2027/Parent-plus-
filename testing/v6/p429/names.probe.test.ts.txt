// P429, own probe for #970: which spellings of another child's name pass a caption without a question. Fictional names. Prints; run on head and base.
import { writeFileSync } from 'node:fs';
import { it, vi } from 'vitest';
vi.mock('../../../src/auth/client', () => ({ supabase: null }));
import { captionNames, preview, type MomentForShare } from '../../../src/v6/picture/model';
const all = ['Meera Shah', 'Rehan Iyer', 'Neil Das', 'Om Rao', 'Aarav Jain', 'Ishaan Roy', 'Sunita Bose', 'Reehan Khan', 'Deepak Nair', 'Reed Paul', 'Tom Lal', 'Lok Sen'].map((name, i) => ({ id: `k${i}`, name }));
const only = (...n: string[]) => [all[0], ...all.filter(k => n.includes(k.name.split(' ')[0]) && k.id !== 'k0')];
const m = (more: Partial<MomentForShare> = {}): MomentForShare => ({ id: 'c', mode: 'photo', academy: 'a', session: 's', className: 'Art', activity: null, who: [all[0]], nobody: false, words: '', good: true, points: [], ...more });
const say = (caption: string, kids = all, own = true) => { const r = captionNames(m(own ? {} : { who: [], nobody: true }), caption, kids); return r.certain ? 'STOP' : r.ask.length ? `ask ${r.ask}` : 'PASSES'; };
it('prints', () => {
  const out: string[] = [], line = (who: string, words: string[]) => { for (const w of words) out.push(`${who.padEnd(8)} ${w.padEnd(12)} "${w} helped too": ${say(`${w} helped too`, only(who))} | "next to ${w.toLowerCase()} today": ${say(`next to ${w.toLowerCase()} today`, only(who))} | class: ${say(`${w} helped too`, only(who), false)}`); };
  line('Rehan', ['Rehan', 'Reehan', 'Reeehan', 'Rehaan', 'Reehaan', 'Reihan', 'Rihan', 'Riehan', 'Reahan', 'Reehans', "Reehan's", 'Reehanji', 'Reehanbhai', 'Ree-han', 'REEHAN', 'Réehan', 'Reehan2', '#TeamReehan', 'TeamReehan', 'Rhehan', 'Raehan', 'रीहान', 'रेहान']);
  line('Neil', ['Neel', 'Neal', 'Nel', 'Niel', 'Neels', 'Neelbhai']); line('Om', ['Oom', 'Ohm', 'Aum']); line('Aarav', ['Arav', 'Aaraav', 'Araav', 'Aravs']); line('Ishaan', ['Ishan', 'Eeshan', 'Eshaan', 'Iishan']);
  line('Sunita', ['Suneeta', 'Soonita', 'Suniita', 'Sooneeta']); line('Deepak', ['Dipak', 'Deepaak', 'Depak', 'Dipakbhai']); line('Reed', ['Red', 'Read']); line('Tom', ['Toom']); line('Lok', ['Look']);
  for (const own of ['Mera', 'Meerra', 'Meeraa', 'Mira', 'Meira']) out.push(`own ${own}: ${say(`${own} mixed green`)}`);
  for (const act of ['Rehan jump', 'Reehan jump', 'Colour table']) out.push(`activity "${act}" on the parent's card: ${preview(m({ activity: act }), 'Ananya', only('Rehan'))}`);
  for (const c of ['Mixed red and green', 'Took a look at the sun', 'It has been a good week', 'Feeling free to try, three trees', 'Cool colours all along the wall', 'Read a book in the room']) out.push(`plain "${c}": ${say(c)}`);
  if (process.env.OUT) writeFileSync(process.env.OUT, out.join('\n') + '\n');
});
