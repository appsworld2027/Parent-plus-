// Lane RTL: retest of QA-DEF-13535 and 13536 with new names. Expected answers were written before the first run. The app's rule (build folder) and the database's rule, line by line.
import { execFileSync } from 'node:child_process';
import { writeFileSync } from 'node:fs';
import { expect, test } from 'vitest';
const W = process.env.W7_BUILD ?? '/tmp/claude-0/s/088294314898/scratchpad/w14';
type Row = [child: string, text: string, why?: string];
export const ORIGINAL: Row[] = [['अदिति', 'अदितीचा नाच छान झाला'], ['ऋषि', 'ऋषीला शाबास'], ['ज़ोया', 'जोया ने अच्छा गाया'], ['അരുൺ', 'അരുണിന്റെ പാട്ട് നന്നായി'], ['अदिति', 'अदितीचा वर्ग'], ['ऋषि', 'ऋषीचा वर्ग'], ['അരുൺ', 'അരുണിന്റെ ക്ലാസ്'], ['Annemarie Roy', 'Anne-Marie sang well'], ['Mary Ann Dsouza', 'Maryann sang well'], ['Sai Ram', 'Sairam sang well'], ['Annemarie Roy', 'Anne-Marie group'], ['Mary Ann Dsouza', 'Maryann group'], ['Sai Ram', 'Sairam group']];
export const STOP: Row[] = [
  ['सृष्टि', 'सृष्टीचा चित्र छान'], ['कृति', 'कृतीला शाबास'], ['स्मृति', 'स्मृतीने गाणे गायले'], ['विष्णु', 'विष्णूने छान काढले'], ['मधु', 'मधूची बॅच'], ['फ़रहान', 'फरहान ने अच्छा गाया'], ['जैनब', 'ज़ैनब की कक्षा'], ['गुड़िया', 'गुडिया ने गाया'], ['चाँदनी', 'चांदनी की कक्षा'], ['साईं', 'साई की कक्षा', 'nasal left out'], ['पूजा', 'पूजेचा नाच छान'], ['पूजा', 'पूजेसाठी टाळ्या', 'Marathi: for Pooja'], ['सीता', 'सीतेसोबत नाच केला', 'Marathi: with Sita'],
  ['ओम', 'ओमसाठी टाळ्या', 'Marathi: applause for Om'], ['यश', 'यशसोबत खेळलो', 'Marathi: with Yash'], ['सई', 'सईचं चित्र छान', 'Marathi: Sai’s picture'], ['सई', 'सईसाठी टाळ्या', 'Marathi: for Sai'], ['जय', 'जयबरोबर धावलो', 'Marathi: with Jay'], ['ओम', 'ओमकडे बघा', 'Marathi: look at Om'], ['ओम', 'ओमने छान गायले'], ['यश', 'यशचा गट'],
  ['ॲलिस', 'अॅलिस ने गाया', 'same letter typed another way'], ['रोहन', 'रोहनले राम्रो गायो', 'Nepali'],
  ['ધ્રુવ', 'ધ્રુવે સરસ ચિત્ર દોર્યું', 'Gujarati: Dhruv drew'], ['હર્ષ', 'હર્ષે ગીત ગાયું', 'Gujarati: Harsh sang'], ['કબીર', 'કબીરે સરસ ગાયું', 'Gujarati: Kabir sang'], ['ધ્રુવ', 'ધ્રુવનું ચિત્ર'], ['દિયા', 'દીયાએ ગાયું'], ['મીરા', 'મીરાનો વર્ગ'],
  ['রিয়া', 'রিয়ার ছবি সুন্দর'], ['অনিক', 'অনিকের দল'], ['জয়', 'জয়ের দল'], ['দিয়া', 'দীয়া গান গেয়েছে'], ['ਕਬੀਰ', 'ਕਬੀਰ ਨੇ ਗਾਇਆ'], ['ਜੋਇਆ', 'ਜ਼ੋਇਆ ਨੇ ਗਾਇਆ'],
  ['அருண்', 'அருணின் பாட்டு'], ['கவின்', 'கவினுக்கு பாராட்டு'], ['ஸ்ரீராம்', 'ஶ்ரீராம் நன்றாக பாடினான்', 'Shri typed the other way, looks the same'], ['அனு', 'அனுவின் வகுப்பு'],
  ['రవి', 'రవికి బహుమతి'], ['అర్జున్', 'అర్జున్‌కి చప్పట్లు'], ['ಕಿರಣ್', 'ಕಿರಣನ ಚಿತ್ರ'], ['ಮಧು', 'ಮಧುವಿನ ಹಾಡು'],
  ['അർജുൻ', 'അർജുന്റെ പാട്ട്'], ['അനിൽ', 'അനിലിന്റെ ക്ലാസ്'], ['നിഖിൽ', 'നിഖിലിനെ അഭിനന്ദിക്കുന്നു'], ['അർജുൻ', 'അർജുന്‍ നന്നായി പാടി', 'old way of writing the last letter'],
  ['Sai Krishna Rao', 'Saikrishna sang well'], ['Saikrishna', 'Sai Krishna sang well'], ['Abdul Rahman', 'Abdulrahman sang well'], ['Abdulrahman', 'Abdul-Rahman sang well'], ['Siya-Rose Paul', 'Siyarose sang well'], ["D'Souza Lia", 'DSouza sang well'], ["Neil O'Brien", 'O Brien sang well'], ['Jeanluc Pinto', 'Jean Luc sang well'], ['Mary Ann Dsouza', 'MaryAnn sang well'], ['Mary Ann Dsouza', 'Mary-Ann sang well'], ['Mary Ann Dsouza', 'maryann sang well', 'small letters'], ['Sairam', 'SAI RAM sang well'], ['Sairam', 'sai ram sang well', 'small letters'], ['Annemarie Roy', 'anne-marie sang well', 'small letters'], ['Annemarie Roy', 'Anne marie sang well', 'second word small'],
  ['James Paul', 'James’ turn was great'], ['Mira Shah', 'Mira`s kite'], ['Zoë Khan', 'Zoe’s team'], ['A J Thomas', 'AJ sang well', 'initials together'], ['K.L. Rahul', 'KL sang well', 'initials together'], ['आरव', 'आ र व ने गाया', 'spaced'], ['राम कुमार', 'रामकुमार ने गाया'], ['रामकुमार', 'राम कुमार ने गाया'], ['प्रिया-राज', 'प्रियाराज ने गाया'],
  ['أحمد', 'احمد غنى جيدا', 'Arabic, hamza left out'], ['علی', 'علي نے گایا', 'Urdu, the other yeh'], ['زویا', 'زویا نے گایا'],
];
export const SEND: Row[] = [
  ['Mira Shah', 'Beginners'], ['Art Shah', 'Beginners'], ['Mira Shah', 'Paper craft'], ['Kabir Rao', 'Under 7'], ['Om Patil', 'Weekend batch'], ['रवि', 'रविवार वर्ग'], ['सोम', 'सोमवार बैच'], ['राम', 'आराम से गाओ'], ['मन', 'हम मन लगाकर गाएंगे नहीं', 'the word mind'], ['दिनकर', 'दिन कर लो'], ['मीरा', 'मीठा गाना'], ['आरव', 'आरवी ने गाया'], ['Arun Rao', 'We had a run today'], ['Sairam', 'We sai ramps today'], ['Win Paul', 'winter camp'], ['Agood', 'What a good win'], ['ऋषि', 'कृषि की कहानी'], ['अदिति', 'अतिथि आए'], ['हरि', 'हरी पत्ती बनाई', 'green leaf'], ['शनि', 'शनिवार को छुट्टी'], ['അരുൺ', 'അരുവി വരച്ചു'], ['ധ്രുവ', 'നല്ല ക്ലാസ്'], ['દીપ', 'દીવો દોર્યો'], ['ઓમ', 'સોમવારે આવજો'], ['Mary Ann Dsouza', 'We sang and marched'], ['Anne Roy', 'Annex hall at 5'], ['ओम', 'सोमवारी सुट्टी'], ['यश', 'यशस्वी दिवस'], ['सई', 'सकाळी या'],
];
const lit = (s: string) => `'${s.replace(/'/g, "''")}'`;
const q = (s: string) => execFileSync('psql', ['-h', '/tmp', '-p', '55432', '-U', 'postgres', '-qAt', '-F', '|', '-c', s], { encoding: 'utf8' }).trim();
test('names', async () => {
  const { namesAChild } = await import(/* @vite-ignore */ `${W}/src/shared/childNames.ts`); const out: string[] = []; let bad = 0, differ = 0;
  const run = (l: string, rows: Row[], want: boolean) => { for (const [c, t, why] of rows) for (const left of [false, true]) {
    const app = namesAChild(t, [left ? { name: c, left: true } : c]), db = q(`select coach_private.text_names_child(${lit(t)}, array[${left ? `E'\\x02'||` : ''}${lit(c)}])`) === 't', page = left ? null : q(`select coalesce(coach_private.public_text_error(${lit(t)}, coach_private.roster_tokens(array[${lit(c)}]))->>'kind','-')`);
    const small = left && want && /small/.test(why ?? ''), ok = small || (app === want && db === want); if (!ok) bad++; if (app !== db) differ++;
    out.push(`${ok ? 'ok ' : 'BAD'} ${app === db ? '' : 'DIFFER '}${l}${left ? ' (left)' : ''} | ${c} | ${t} | app ${app ? 'stop' : 'send'} | database ${db ? 'stop' : 'send'}${page === null ? '' : ` | page words ${page}`}${why ? ` | ${why}` : ''}`); } };
  run('original', ORIGINAL, true); run('names', STOP, true); run('harmless', SEND, false); out.push(`lines ${out.length}, wrong ${bad}, app and database differ ${differ}`);
  writeFileSync(process.env.W7_OUT ?? '/tmp/claude-0/s/088294314898/scratchpad/rtl/names.txt', out.join('\n') + '\n'); expect(out.length).toBeGreaterThan(50);
});
