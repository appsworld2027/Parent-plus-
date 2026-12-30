// P491, blocking point 1: npx tsx testing/voice-lab/p491/proof.mts. Invented names. Each line: said, heard, the list, what the page counts.
const { measure } = await import('../../../admin/voice-lab/hear/score.ts');
for (const [said, heard, names] of [
  ['Rishi ran', 'ऋषिका ran', ['Rishi', 'Rishika']], ['Dev ran', 'देवकी ran', ['Dev', 'Devki']], ['Ani ran', 'अनिका ran', ['Ani', 'Anika']],
  ['ऋषिका ran', 'Rishi ran', ['Rishi', 'Rishika']], ['ऋषिका ran', 'Rishika ran', ['Rishi', 'Rishika']], ['ऋषिका ran', 'Rishika ran', ['Rishika', 'Rishi']],
] as [string, string, string[]][]) { const n = measure(said, heard, names)!.names!; console.log(`${said} | ${heard} | ${names} => ${n.right} of ${n.said}${n.lost.length ? `, lost ${n.lost}` : ''}`); }
