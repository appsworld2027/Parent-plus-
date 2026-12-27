// Lane RTQ: attack on the rule "a word that starts with a name is the name" (202612231998). Expected answers written before the first run. App rule (W7_BUILD) and database rule, line by line.
import { execFileSync } from 'node:child_process';
import { writeFileSync } from 'node:fs';
import { expect, test } from 'vitest';
const W = process.env.W7_BUILD ?? '/tmp/claude-0/s/088294314898/scratchpad/w17';
type Row = [child: string, text: string, why?: string, own?: string];
export const NEW: Row[] = [
  ['आरोही', 'आरोहीकडील वही', 'Marathi'], ['तन्मय', 'तन्मयकरिता बक्षीस', 'Marathi'], ['ओवी', 'ओवीपेक्षा उंच', 'Marathi'], ['ईशा', 'ईशेजवळ बस', 'Marathi'], ['मल्हार', 'मल्हारनं गाणं गायलं', 'Marathi'], ['शिव', 'शिवावाचून खेळ नाही', 'Marathi'], ['कृष्णा', 'कृष्णेची वही', 'Marathi'],
  ['अनाया', 'अनायावाला चित्र सुंदर है', 'Hindi'], ['युग', 'युगजी ने अच्छा गाया', 'Hindi'], ['लावण्या', 'लावण्याभर की मेहनत', 'Hindi'],
  ['હેત', 'હેતથીય સારું કોણ', 'Gujarati'], ['જિયા', 'જિયાબેને ગાયું', 'Gujarati'], ['વેદ', 'વેદવાળું ચિત્ર', 'Gujarati'], ['રાજ', 'રાજે સરસ દોર્યું', 'Gujarati'],
  ['অর্ণব', 'অর্ণবদের দল', 'Bengali'], ['তিথি', 'তিথিকেও শাবাশ', 'Bengali'], ['অঙ্কিতা', 'অংকিতা ভালো গেয়েছে', 'Bengali, the other nasal'], ['ঋষি', 'ঋষিটা দারুণ', 'Bengali'],
  ['நிலா', 'நிலாவோடு ஆடினோம்', 'Tamil'], ['கவின்', 'கவினால் முடியும்', 'Tamil'], ['செல்வம்', 'செல்வத்தின் படம் அழகு', 'Tamil: name in -am'], ['சண்முகம்', 'சண்முகத்துக்கு பாராட்டு', 'Tamil: name in -am'],
  ['రాము', 'రాముడితో ఆడాము', 'Telugu'], ['సిరి', 'సిరిగారి బొమ్మ', 'Telugu'], ['అంజలి', 'అంజలివల్ల గెలిచాం', 'Telugu'],
  ['ಅನಿಕಾ', 'ಅನಿಕಾಳ ಹಾಡು', 'Kannada'], ['ಗೌತಮ್', 'ಗೌತಮನಿಂದ ಕಲಿಯಿರಿ', 'Kannada'], ['ಸಿರಿ', 'ಸಿರಿಯೊಂದಿಗೆ ಆಡಿ', 'Kannada'],
  ['ദേവിക', 'ദേവികയോട് പറയൂ', 'Malayalam'], ['ശുഭം', 'ശുഭത്തിന്റെ ചിത്രം', 'Malayalam: name in -am'], ['നിഖിൽ', 'നിഖിലുമായി കളിച്ചു', 'Malayalam'],
  ['ਗੁਰਪ੍ਰੀਤ', 'ਗੁਰਪ੍ਰੀਤਵਾਲੀ ਤਸਵੀਰ', 'Punjabi'], ['ਸਿਮਰਨ', 'ਸਿਮਰਨੋਂ ਸੋਹਣਾ ਗਾਇਆ', 'Punjabi'],
  ['زویا', 'زویانے اچھا گایا', 'Urdu, written together'], ['سارا', 'ساراکی تصویر', 'Urdu, written together'], ['احمد', 'احمدکو شاباش', 'Urdu, written together'],
  ['Rohan', 'Rohan’ll lead the warm up', 'English'], ['Kiara', 'Kiara-style drawing for all', 'English'], ['Tara', 'Tara and I led the song', 'English'], ['James', 'James’s painting', 'English'], ['Rohans', 'Rohans’ kite', 'English'],
];
export const MIXED: Row[] = [['Rohan', 'Rohanने छान गायले', 'Latin name, Marathi ending'], ['Mira', 'Miraला शाबास', 'Latin name, Marathi ending'], ['Om', 'Omचा नाच छान', 'Latin name, Marathi ending'], ['Rohan', 'Rohanએ સરસ ગાયું', 'Latin name, Gujarati ending'], ['Arun', 'Arunக்கு பாராட்டு', 'Latin name, Tamil ending'], ['Arun', 'Arunന്റെ പാട്ട് നന്നായി', 'Latin name, Malayalam ending'], ['Diya', 'Diyaని అభినందించండి', 'Latin name, Telugu ending'], ['Rohan', 'Rohanदा वर्ग'], ['Rohan', 'Rohanla shabaas', 'Marathi in Latin letters'], ['Mira', 'Mirachi vahi sundar', 'Marathi in Latin letters'], ['Rohan', 'Rohanbhai sang well', 'Gujarati respect'], ['Mira', 'Miraben sang well', 'Gujarati respect'], ['Rohan', 'Rohanji sang well', 'Hindi respect']];
export const LISTED: Row[] = [
  ['राजा', 'राजा ने अच्छा गाया'], ['राजा', 'राजासाठी टाळ्या'], ['राजा', 'राजाभाऊ आला'], ['राज', 'राजाने छान गायले', 'Marathi: Raj sang'], ['कविता', 'कविता ने गाया'], ['कविता', 'कवितेने गायले'], ['वर्षा', 'वर्षासोबत नाच'], ['नील', 'नीलाने गायले'], ['तारा', 'तारेने गायले'], ['रवि', 'रवीवर विश्वास', 'trust in Ravi'], ['सोम', 'सोमवर विश्वास'], ['ਰਾਜ', 'ਰਾਜ ਨੇ ਗਾਇਆ'], ['ராஜா', 'ராஜா பாடினான்'], ['ராஜா', 'ராஜாவின் படம்'], ['కవిత', 'కవితకు బహుమతి'], ['കവിത', 'കവിതയുടെ പാട്ട്'],
  ['Rose Paul', 'Rose sang well'], ['Rose Paul', 'rose sang well', 'small letters'], ['Bell Dias', 'Bell sang well'], ['Sunny', 'sunny sang well', 'small letters'], ['Rose Bell', 'rosebell sang well'], ['Joy', 'Joys painting'], ['King', 'KING sang'], ['Star Lobo', 'star sang'], ['Goodwin', 'Goodwin sang'], ['Goodwin', 'Good Win sang well'], ['Rosemary', 'rose mary sang well'],
  ['Will Roy', 'Will sang well'], ['May Lobo', 'May’s painting'], ['यशराज', 'यश राज ने अच्छा गाया', 'one name, written with a space'], ['जयदेव', 'जय देव ने गाया', 'one name, written with a space'], ['ओमकार', 'ओम कार ने गाया', 'one name, written with a space'], ['ਹਰਪ੍ਰੀਤ', 'ਹਰ ਪ੍ਰੀਤ ਨੇ ਗਾਇਆ', 'one name, written with a space'], ['साईराम', 'साई राम ने गाया', 'one name, written with a space'], ['अंकिता', 'अङ्किता ने गाया'], ['नंदिनी', 'नन्दिनी ने गाया'],
];
// A note that goes to the family of `own`: the other child must not be in it.
export const TWO: Row[] = [
  ['ഏ', 'x'], ['അരുണ', 'അരുണയുടെ ചിത്രം നന്നായി', 'Malayalam', 'അരുൺ'], ['കാർത്തിക', 'കാർത്തികയുടെ പാട്ട് കേട്ടു', 'Malayalam', 'കാർത്തിക്'], ['കാർത്തിക', 'കാർത്തികയെ സഹായിച്ചു', 'Malayalam', 'കാർത്തിക്'], ['அருணா', 'அருணாவின் படம் அழகு', 'Tamil', 'அருண்'], ['கார்த்திகா', 'கார்த்திகாவுக்கு உதவினான்', 'Tamil', 'கார்த்திக்'], ['கார்த்திகா', 'கார்த்திகா உடன் ஆடினான்', 'Tamil', 'கார்த்திக்'], ['అరుణ', 'అరుణకు సహాయం చేశాడు', 'Telugu', 'అరుణ్'], ['కార్తీక', 'కార్తీకకు సహాయం చేశాడు', 'Telugu', 'కార్తీక్'], ['కార్తీక', 'కార్తీకతో ఆడాడు', 'Telugu', 'కార్తీక్'], ['ಅರುಣಾ', 'ಅರುಣಾಗೆ ಸಹಾಯ ಮಾಡಿದ', 'Kannada', 'ಅರುಣ್'], ['ಕಾರ್ತಿಕಾ', 'ಕಾರ್ತಿಕಾಳಿಗೆ ಸಹಾಯ', 'Kannada', 'ಕಾರ್ತಿಕ್'],
  ['अरुणा', 'अरुणाला मदत केली', 'Marathi', 'अरुण'], ['अरुणा', 'अरुणासाठी चित्र काढले', 'Marathi', 'अरुण'], ['अरुणा', 'अरुणाजवळ बसला', 'Marathi', 'अरुण'], ['अरुणा', 'अरुणाताईने शिकवले', 'Marathi', 'अरुण'], ['कार्तिका', 'कार्तिकाबरोबर नाचला', 'Marathi', 'कार्तिक'], ['ईशा', 'ईशाने मदत केली', 'Marathi', 'ईशान'], ['ईशा', 'ईशानं मदत केली', 'Marathi, spoken', 'ईशान'], ['રિયા', 'રિયાને મદદ કરી', 'Gujarati', 'રિયાન'], ['રિયા', 'રિયાનું ચિત્ર જોયું', 'Gujarati', 'રિયાન'], ['રિયા', 'રિયાનો હાથ પકડ્યો', 'Gujarati', 'રિયાન'], ['रिया', 'रियाला मदत केली', 'Marathi', 'रियान'], ['रिया', 'रियानंतर तो धावला', 'Marathi: after Riya', 'रियान'], ['દેવ', 'દેવે મદદ કરી', 'Gujarati', 'દેવેન'], ['দেব', 'দেবের সাথে খেলেছে', 'Bengali', 'দেবেশ'],
  ['अरुणा', 'अरुणा के साथ खेला', 'Hindi', 'अरुण'], ['हर्षल', 'हर्षलला मदत केली', 'Marathi', 'हर्ष'], ['देवांश', 'देवांशला मदत केली', 'Marathi', 'देव'], ['अनुज', 'अनुजसोबत खेळला', 'Marathi', 'अनु'], ['रियान', 'रियानला मदत केली', 'Marathi', 'रिया'], ['ईशान', 'ईशानला मदत केली', 'Marathi', 'ईशा'], ['सियान', 'सियानने मदत केली', 'Marathi', 'सिया'], ['રિયાન', 'રિયાનને મદદ કરી', 'Gujarati', 'રિયા'], ['Aruna Rao', 'Aruna helped him', 'English', 'Arun Rao'], ['Arun Das', 'Arun helped her', 'English', 'Aruna Rao'], ['Ann Roy', 'Ann helped her', 'English', 'Anna Roy'],
]; TWO.shift();
const lit = (s: string) => `'${s.replace(/'/g, "''")}'`;
const psql = (s: string) => execFileSync('psql', ['-h', '/tmp', '-p', '55432', '-U', 'postgres', '-qAt', '-c', s], { encoding: 'utf8' }).trim();
test('names', async () => {
  const { namesAChild } = await import(/* @vite-ignore */ `${W}/src/shared/childNames.ts`); const out: string[] = [];
  const run = (l: string, rows: Row[]) => { let bad = 0; for (const [c, t, why, own] of rows) { const app = namesAChild(t, own ? [c, own] : [c], own), db = psql(`select coach_private.text_names_child(${lit(t)}, array[${lit(c)}${own ? `,${lit(own)}` : ''}]${own ? `,${lit(own)}` : ''})`) === 't'; if (!app || !db) bad++;
    out.push(`${app && db ? 'ok ' : 'BAD'}${app === db ? '' : ' DIFFER'} ${l} | ${c}${own ? ` | read by the family of ${own}` : ''} | ${t} | app ${app ? 'stop' : 'send'} | database ${db ? 'stop' : 'send'}${why ? ` | ${why}` : ''}`); } out.push(`== ${l}: ${rows.length} lines, ${bad} get through`); };
  run('new endings', NEW); run('mixed letters', MIXED); run('listed words', LISTED); run('two children', TWO);
  writeFileSync('/tmp/claude-0/s/088294314898/scratchpad/rtq/lines.txt', out.join('\n') + '\n'); console.log(out.filter(x => /BAD|==/.test(x)).join('\n')); expect(out.length).toBeGreaterThan(50);
});
