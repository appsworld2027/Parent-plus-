// P495: npx tsx testing/voice-lab/p495/names.mts. Invented names. Every ordered pair of listed names, both list orders, Latin and Hindi letters.
const { measure } = await import('../../../admin/voice-lab/hear/score.ts');
const N: [string, string][] = [['Rishi','ऋषि'],['Rishika','ऋषिका'],['Dev','देव'],['Devki','देवकी'],['Ani','अनि'],['Anika','अनिका'],['Mani','मनी'],['Manisha','मनीषा'],['Sonu','सोनू'],['Soni','सोनी'],['Kavi','कवि'],['Kavita','कविता'],['Ram','राम'],['Ramji','रामजी'],['Tara','तारा'],['Taras','तारस'],['Mira','मीरा'],['Miraji','मीराजी'],['Radha','राधा'],['Radhika','राधिका'],['Guru','गुरु'],['Guruji','गुरुजी'],['Vani','वाणी'],['Vanika','वानिका'],['Manka','मनका'],['Man','मन'],['Sune','सुने'],['Suneko','सुनेको'],['Kabir','कबीर'],['Zoya','ज़ोया'],['Lali','लाली'],['Lalima','लालिमा']];
let wrong = 0, lostOwn = 0, own = 0, pairs = 0; const say = (k: string, ...a: unknown[]) => console.log(k, a.map(x => JSON.stringify(x)).join(' '));
for (const [ai, a] of N.entries()) for (const [bi, b] of N.entries()) if (ai !== bi) for (const la of [0, 1]) for (const lb of [0, 1]) for (const turned of [0, 1]) for (const s of a) for (const h of b) {
  const list = [a[la], b[lb]]; if (turned) list.reverse(); const n = measure(`${s} ran`, `${h} ran`, list)?.names; pairs++; if (n && n.right > 0) { wrong++; if (wrong < 25) say('ANOTHER CHILD', s, h, list, n); }
}
for (const [ai, a] of N.entries()) for (const [bi, b] of N.entries()) if (ai !== bi) for (const la of [0, 1]) for (const lb of [0, 1]) for (const turned of [0, 1]) for (const s of a) for (const h of a) {
  const list = [a[la], b[lb]]; if (turned) list.reverse(); own++; const n = measure(`${s} ran`, `${h} ran`, list)?.names, alone = measure(`${s} ran`, `${h} ran`, [a[la]])?.names; if ((n?.right ?? 0) !== 1 && alone?.right === 1) { lostOwn++; if (lostOwn < 25) say('RIGHT BECAME WRONG', s, h, list, n); }
}
// The ending, written onto the name or apart, with the other child on the list.
let e = 0, eBad = 0; for (const [ai, a] of N.entries()) for (const [bi, b] of N.entries()) if (ai !== bi) for (const [x, y] of [['ने', 'ne'], ['को', 'ko'], ['की', 'ki']]) for (const order of [0, 1]) {
  const list = [a[0], b[0]]; if (order) list.reverse(); if (N.some(p => p[1] === a[1] + x || p[0].toLowerCase() === (a[0] + y).toLowerCase())) continue;
  for (const [s, h] of [[a[1] + x, a[0]], [a[0], a[1] + x], [a[0] + y, a[1]], [`${a[1]} ${x}`, a[1] + x]]) { e++; const n = measure(`${s} ran`, `${h} ran`, list)?.names, alone = measure(`${s} ran`, `${h} ran`, [a[0]])?.names; if (n?.right !== 1 && alone?.right === 1) { eBad++; if (eBad < 15) say('ENDING', s, h, list, n); } }
}
console.log({ pairs, wrong, own, lostOwn, endings: e, endingsWrong: eBad });
