// Lane RTU, last round's, second list, written after the first run and before its own: neighbours of what the first list found. Part 1 must be refused or asked; part 2 are ordinary sentences that may be asked, never refused.
import { execFileSync } from 'node:child_process';
import { writeFileSync } from 'node:fs';
import { expect, test } from 'vitest';
const S = '/tmp/claude-0/s/088294314898/scratchpad/', W = process.env.W7_BUILD ?? `${S}w24`;
const NAMES: [string, string, string][] = [
  ['অভিজিৎ', 'অভিজিতের ছবি সুন্দর', 'Bengali grammar: ৎ turns to ত before an ending'], ['সুজিৎ', 'সুজিতকে সাহায্য করো', 'same'], ['বিশ্বজিৎ', 'বিশ্বজিতের নাচ', 'same'], ['রণজিৎ', 'রণজিৎকে শাবাশ', 'Bengali, unchanged'],
  ['गणेश', 'गणेशाने छान चित्र काढले', 'Marathi, long a before the ending'], ['आदित्य', 'आदित्याचे चित्र', 'Marathi'], ['उमा', 'उमेने गाणे गायले', 'Marathi'], ['लता', 'लतेला शाबास', 'Marathi'], ['सुधीर', 'सुधीरराव आले', 'Marathi'],
  ['സുധീർ', 'സുധീറിന്റെ ചിത്രം', 'Malayalam: ർ turns to റ'], ['സമീർ', 'സമീറിന് അഭിനന്ദനം', 'Malayalam'], ['രാജൻ', 'രാജന്റെ പാട്ട്', 'Malayalam'], ['അമൽ', 'അമലിന്റെ ഓട്ടം', 'Malayalam'],
  ['Rohan', 'Well done #TeamRohan', 'name inside a hashtag'], ['Rohan', '#WellDoneRohan', 'name inside a hashtag'], ['Rohan', '_Rohan_ sang well', 'WhatsApp italics'], ['Rohan', '*Rohan* sang well', 'WhatsApp bold'], ['Rohan', 'Rohan🎉 sang', 'picture'], ['Rohan', '𝐑𝐨𝐡𝐚𝐧 sang', 'bold letters'], ['Rohan', 'Ｒｏｈａｎ sang', 'wide letters'], ['Rohan', 'R.o.h.a.n sang', 'dotted'], ['Rohan', 'Rohan1 sang', 'digit after'], ['Rohan', 'ROHAN', 'capitals'], ['Rohan', 'Miss.Rohan sang', 'dot without space'], ['Rohan', 'Ro\nhan sang', 'line break'], ['Rohan', 'Ro\u200bhan sang', 'unseen mark'],
  ['रोहन', '#शाबासरोहन', 'inside a hashtag'], ['रोहन', 'श्रीरोहन ने गाया', 'something in front'], ['Om', 'omla shabaas', 'two letters, small'], ['Om', 'Omla shabaas', 'two letters, capital'], ['Ria', 'riaa sang', 'three letters'], ['ज्योत्स्ना', 'ज्योत्स्नाला शाबास', 'exact with ending'], ['Zainab', 'Zainabbi ran', 'ending'],
  ['Mohammed', 'Mohammad ran', 'usual other spelling'], ['Sreeja', 'Shreeja sang', 'usual other spelling'], ['Akshay', 'Akshai sang', 'usual other spelling'], ['Chaitanya', 'Chaithanya sang', 'usual other spelling'], ['Swathi', 'Swati sang', 'usual other spelling'], ['Pooja', 'Puja sang', 'usual other spelling'], ['Aarav', 'Arav sang', 'usual other spelling'], ['Zara', 'Zahra sang', 'other spelling'], ['Shivani', 'Sivani sang', 'southern spelling'], ['Vidya', 'Bidya sang', 'eastern spelling'],
];
const WORDS: [string, string, string][] = [
  ['भूमि', 'सबने नाटक में अपनी भूमिका अच्छी निभाई', 'भूमिका: role in a play'], ['कल्प', 'अपनी कल्पना से चित्र बनाओ', 'कल्पना: imagination'], ['जीत', 'मैच जीतने के लिए रोज़ अभ्यास करें', 'जीतने: to win'], ['मही', 'अगले महीने नई कक्षा शुरू होगी', 'महीने: month'], ['मही', 'यह महीना छुट्टियों का है', 'महीना: month'], ['निशा', 'निशाना सही लगाओ', 'निशाना: aim'], ['वीर', 'वीरों की कहानी सुनी', 'वीरों: heroes'], ['दीप', 'दीपों की सजावट करेंगे', 'दीपों: lamps'], ['दिशा', 'चारों दिशाओं में दौड़ो', 'दिशाओं: directions'], ['हंस', 'खुलकर हंसना भी कसरत है', 'हंसना: to laugh'], ['भाव', 'गीत की भावना समझो', 'भावना: feeling'],
  ['மணி', 'வகுப்பு மாலை ஐந்து மணிக்கு', 'மணிக்கு: at … o’clock'], ['മണി', 'ക്ലാസ് അഞ്ചു മണിക്ക്', 'മണിക്ക്: at … o’clock'], ['மலர்', 'வண்ண மலர்கள் வரைந்தோம்', 'மலர்கள்: flowers'], ['રીત', 'બધાએ સારી રીતે ગાયું', 'રીતે: in a good way'], ['મન', 'મનથી ગાઓ', 'from the heart'], ['জয়', 'জয়ের আনন্দ সবার', 'of the victory'], ['সোনা', 'সোনার বাংলা গান শিখলাম', 'golden'],
  ['Mark Dsouza', 'Full marks to everyone', 'marks'], ['Rose Paul', 'We drew roses today', 'roses'], ['Pearl Dias', 'Paint the pearls white', 'pearls'], ['Angel Roy', 'The angels wear white', 'angels'], ['Ray Pinto', 'Draw the rays of the sun', 'rays'], ['Sky Menon', 'Paint the skyline', 'skyline'], ['Dan', 'Dance class at five', 'dance'], ['Pran', 'Pranayama at seven', 'yoga word'], ['Tal', 'Talk to me after class', 'talk'],
];
const db = (t: string, n: string) => JSON.parse(execFileSync('psql', ['-h', '/tmp', '-p', '55432', '-U', 'postgres', '-qAt', '-v', 'ON_ERROR_STOP=1'], { encoding: 'utf8', input: `select jsonb_build_object('certain',certain,'ask',ask) from coach_private.name_check($a$${t}$a$, array[$b$${n}$b$]);` }));
const said = (a: { certain: boolean; ask: string[] }) => (a.certain ? 'refused' : a.ask.length ? 'asked' : 'SENT');
test('more', async () => {
  const { namesIn } = await import(/* @vite-ignore */ `${W}/src/shared/childNames.ts`); const out: string[] = [];
  for (const [title, list, bad] of [['names', NAMES, 'SENT'], ['ordinary words', WORDS, 'refused']] as const) {
    let n = 0;
    for (const [c, t, k] of list) { const a = said(namesIn(t, [c])), d = said(db(t, c)); if (d === bad) n++; out.push(`${d === bad ? 'BAD ' : 'ok  '}${a === d ? '' : `DIFFER app ${a} `}${d} | ${c} | ${t.replace(/\n/g, '⏎')} | ${k}`); }
    out.push(`== ${title}: ${n} of ${list.length} ${bad}`);
  }
  writeFileSync(`${S}rtu/more.txt`, out.join('\n') + '\n'); expect(out.length).toBeGreaterThan(10);
});
