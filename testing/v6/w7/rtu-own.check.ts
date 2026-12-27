// Lane RTU: a note to one family (own child) that names another child whose name begins alike. What the genuine 1998 rule heard must still be refused or asked; and the child's own name with an ending: how often is it refused (a fault) or asked.
import { writeFileSync } from 'node:fs';
import { expect, test } from 'vitest';
const S = '/tmp/claude-0/s/088294314898/scratchpad/';
const P: [string, string[], string][] = [
  ['Devanagari', 'अथर्व अथर्वा,ओम ओमकार,राधा राधिका,जय जया,जय जयेश,ईशान ईशानी,वेद वेदिका,वेद वेदांत,यश यशोदा,शिव शिवानी,तनु तनुजा,आर्य आर्या,आर्या आर्यन,सान्वी सान्विका,मीरा मीरांश,रुद्र रुद्राणी'.split(','), 'ने को का की के से जी ला चा ची चे नं शी साठी बरोबर'],
  ['Gujarati', 'જય જયા,ધ્રુવ ધ્રુવી,મીત મીતા,હર્ષ હર્ષિલ,વેદ વેદાંત,યશ યશ્વી'.split(','), 'ને ના ની નો થી એ ભાઈ બેન'],
  ['Tamil', 'அருண் அருணா,தருண் தருணிகா,சிவா சிவானி,ஹரி ஹரிணி,கவி கவிதா,மீரா மீராபாய்'.split(','), 'வின் யின் க்கு வுக்கு யை வை வும் ும்'],
  ['Malayalam', 'അനു അനുപമ,ശ്രീ ശ്രീജ,കിരൺ കിരണ,നന്ദ നന്ദന,ഹരി ഹരിത'.split(','), 'യുടെ യെ വിന്റെ ക്ക് യും'],
  ['Bengali', 'শুভ শুভম,অনু অনুপম,দেব দেবজিৎ,রিয়া রিয়ান'.split(','), 'র এর কে ও টা'],
  ['Latin', 'Jay Jaya,Dev Devika,Om Omkar,Ria Riana,Yash Yashvi,Ann Anna,Ved Vedant,Shiv Shivani,Arya Aryan,Tanu Tanuja'.split(','), 's ’s bhai ji ने ला'],
];
test('another child in a note for one family', async () => {
  const old = await import(/* @vite-ignore */ `${S}rtu/old1998/src/shared/childNames.ts`), now = await import(/* @vite-ignore */ `${S}w24/src/shared/childNames.ts`), out: string[] = [];
  for (const [k, ps, es] of P) { let n = 0, h = 0; const lost: string[] = [], own: string[] = [], silent: string[] = [], asked: string[] = [];
    for (const p of ps) for (const [a, b] of [p.split(' '), p.split(' ').reverse()]) for (const e of ['', ...es.split(' ')]) { n++;
      const t = `well ${b}${e} today`, r = now.namesIn(t, [b], a), stop = r.certain || r.ask.length > 0, was = old.namesAChild(t, [b], a); if (was) h++; if (was && !stop) lost.push(`${b}${e} for ${a}`); if (!was && !stop) silent.push(`${b}${e} for ${a}`);
      const q = now.namesIn(`well ${a}${e} today`, [b], a); if (q.certain) own.push(`${a}${e} beside ${b}`); else if (q.ask.length) asked.push(`${a}${e} beside ${b}`); }
    out.push(`${k}: ${n} notes naming the other child, 1998 heard ${h}, lost ${lost.length} ${lost.join('; ')} | heard by neither ${silent.length} ${silent.slice(0, 20).join('; ')}\n   own name with its ending: refused ${own.length} ${own.slice(0, 20).join('; ')} | asked ${asked.length} ${asked.slice(0, 12).join('; ')}`); }
  writeFileSync(`${S}rtu/own.txt`, out.join('\n') + '\n'); expect(out.length).toBe(6);
});
