// Lane SVC: soundsLike (the second press before a spelling is saved) on right spellings and on everyday words.
import { expect, test } from 'vitest';
import { writeFileSync } from 'node:fs';
const W = process.env.W7_BUILD ?? '/tmp/w7/w33';
test('sounds', async () => {
  const { soundsLike, whyNotFits } = await import(/* @vite-ignore */ `${W}/src/shared/ownSpelling.ts`); const out: string[] = [];
  for (const [n, w] of [['Nandini', 'नन्दनी'], ['Nandini', 'नन्दिनी'], ['Nandini', 'नंदिनी'], ['Fathima', 'फ़ातिमा'], ['Fathima', 'फातिमा'], ['Aditya', 'आदित्य'], ['Justin', 'जस्टिन'], ['Balwinder', 'बलविंदर'], ['Kabir', 'चिड़िया'], ['Kabir', 'कबीर']]) out.push(`${n} ${w} fits:${whyNotFits(w, 'devanagari') ?? 'ok'} soundsLike:${soundsLike(n, w)}`);
  const day = 'और है आज कल को का की के में से ने हम सब तो भी मेरी मेरा आप अब यह वह हो था थी थे रोज़ दिन रात घर पानी खाना किताब रंग गाना नाच खेल समय कक्षा बच्चे माता पिता नमस्ते धन्यवाद कृपया अच्छा बहुत नया जल्दी देर साथ लिए लाओ आओ आणि मी तो ती आहे नाही छान उद्या वर्ग मुले पालक वेळ रोज राम आशा दिया तारा सोना'.split(' ');
  const names = 'Aarav Vihaan Aditya Arjun Reyansh Krishna Ishaan Rohan Kavya Ananya Myra Riya Tanvi Nisha Pooja Zoya Farhan Adrian Mira Om Dev Sai Jay Ria Anya Kia Rose Mary Asha Tara Diya Sara Sona Raj Ram Kiran Maya Neel Veda Lina Hana Ann Ali Amy Aisha Ira Noah Leo Sam Ben Max Mark Joy'.split(' ');
  for (const n of names) { const q = day.filter(w => soundsLike(n, w)); if (q.length) out.push(`${n}: saved without a warning: ${q.join(' ')}`); }
  writeFileSync('/tmp/w7/svc/sounds.txt', out.join('\n') + '\n'); expect(out.length).toBeGreaterThan(5);
});
