// P495: npx tsx testing/voice-lab/p495/more.mts. Whole names, two children in one sentence, an ending on the longer name. Said, heard, list, wanted right.
const { measure } = await import('../../../admin/voice-lab/hear/score.ts'); let bad = 0, n = 0;
for (const [s, h, l, want] of [
  ['Rishi ran', 'ऋषिकाने ran', ['Rishi', 'Rishika'], 0], ['ऋषिकाने कहा', 'Rishika ran', ['Rishi', 'Rishika'], 1], ['ऋषिकाने कहा', 'Rishi ran', ['Rishi', 'Rishika'], 0], ['Rishi and Rishika ran', 'ऋषिका and ऋषि ran', ['Rishi', 'Rishika'], 1],
  ['Rishi and Rishika ran', 'ऋषि and ऋषिका ran', ['Rishi', 'Rishika'], 2], ['Rishi and Rishika ran', 'ऋषिका and ऋषिका ran', ['Rishi', 'Rishika'], 1], ['Asha Dev ran', 'आशा देवकी ran', ['Asha Dev', 'Asha Devki'], 0], ['Asha Dev ran', 'आशा देव ran', ['Asha Dev', 'Asha Devki'], 1],
  ['आशा देवकी ran', 'Asha Devki ran', ['Asha Dev', 'Asha Devki'], 1], ['Dev ran', 'देवकी ran', ['Dev', 'Devki Rana'], 0], ['Dev ran', 'Devki ran', ['Dev', 'देवकी'], 0], ['Devki ran', 'Dev ran', ['देव', 'देवकी'], 0], ['Devki ran', 'Dev ki ran', ['Dev', 'Devki'], 0],
] as [string, string, string[], number][]) for (const list of [l, [...l].reverse()]) { n++; const r = measure(s, h, list)?.names; if (r?.right !== want) { bad++; console.log('OTHER', s, '|', h, '|', list.join(','), JSON.stringify(r), 'wanted', want); } }
console.log({ tried: n, other: bad });
