// Children's names never go to an AI service: "Mira was brave" goes out as "Child A was brave", and what comes back gets the names again (10-V6.6-CHANGES 6.4).
// The default is to hide (P314, 28 Dec 2026): a word that equals or sounds like a listed name, in either script and with an ending, never goes out, also where it is an ordinary word. No guess about grammar lets it through.
// Everything hidden is put back as the coach said it, so hiding too much costs little.
// Two children it could be, or a name that is not on the list: a label too, and the app asks who is meant. Nobody is guessed.
// Not found, and said so: a nickname the app does not know in small letters or in an Indian script; a name the speech service wrote as another word.
import type { AiChild } from './contract.ts';
import { ENDINGS, EVERYDAY_ENGLISH, ORDINARY, PLAIN_ENGLISH, SMALL_WORDS, TAILS, DOTS, canon } from './words.ts';

const words = (s: string) => new Set(s.split(' '));
/** Names that are also words, in English, in Hindi written in Latin letters and in Hindi: the child only where they stand like a name. The English ones are those of voice-draft/splitByChild.ts. */
const EVERYDAY = words('an am as art autumn basil bill bob brook can dawn do drew faith fern frank gene go grace grant guy hazel he heather hi hope iris is it ivy jack jade jay jewel joy june lily mark may me melody mercy miles my no noble on or patience pat pearl penny poppy ray rich river rob robin rose ruby sandy sky so sterling storm summer sunny true to up us violet we will winter '
  + 'april august sunday monday friday star angel lucky happy honey sweety baby prince king queen dance ball run sun moon sea '
  + 'diya kiya liya jaya gaya aya mera meri mere tera asha sona man mann jeet khel khushi shanti raj dil jal nadi hawa chand tara din raat kal aaj ab sab hum tum aap main ye yeh vo woh wo jo ek do teen char suman kiran '
  + 'दिया किया लिया जया गया आया मेरा मेरी मेरे तेरा आशा सोना मन जीत खेल खुशी ख़ुशी शांति राज दिल जल नदी हवा चाँद चांद तारा दिन रात कल आज अब सब हम तुम आप मैं ये यह वो वह जो एक दो तीन चार सुमन किरण');
const PEOPLE_DO = words('was is did didn cried cries liked likes jumps runs hops hopped plays sang drew does doesn has had hasn needs need needed got seemed seems found loved loves enjoyed enjoys helped helps tried tries struggled struggles ran made makes kept felt looked looks became joined learned learnt worked played jumped landed walked balanced forgot asked told said came went sat stood listened lost stayed showed finished could couldn wasn isn wants wanted ne ko ka ki ke se ने को का की के से');
const AND = words('and aur bhi with और भी');
const BEFORE_PEOPLE = words('and with for to by from asked told gave helped help let paired like aur hit kicked pushed bit slapped touched grabbed smacked tripped kissed hurt');
const MONTHS = words('may june april august sunday monday friday'), BEFORE_TIME = words('in on by until till since this next last from of');
/** Written large at the start of a sentence, or anywhere, and nobody's name. */
const NOBODY = words('today tomorrow yesterday everyone everybody nobody someone somebody anyone children child kids kid girls boys class classes some most many few both they this that these those the there then here it we he she you i all one two three four five time energy warm parents parent overall pace attendance our my your his her their group team what next last first when while where who how why if but and so because also only just maybe nothing everything something each every another other others more less much half very not no yes okay ok well good great nice '
  + 'practice practise landing balance jumping running drawing colour color colouring painting singing reading reciting listening blending dribbling passing shooting stretching music game games activity activities lesson beam ball mat mats cone cones floor paper room noise phonics football gymnastics dance art skating karate chess yoga english hindi marathi tamil telugu diwali holi christmas eid lego youtube zoom google whatsapp india mumbai pune delhi monday tuesday wednesday thursday friday saturday sunday january february march april may june july august september october november december purple red blue green yellow orange pink black white brown grey reading writing cutting pasting clapping coach teacher sir madam mam maam didi bhaiya mummy papa mother father');

/** Found by reading the app's own lessons and notes with common Indian names as the list. */
const MORE_COMMON = ('make makes made say says away ready join need rope rise path goal sit sits suit which base deep rava tala late shaam mini sigh raga eight mate hint six dish shine bath sing sings advanced gone rest contact nail speed handwriting calligraphy roman different castling clay bat bunny whoever controlled layers acrylic whose funny sketching role tick explaining notebook flexibility quiet intermediate fee matches tabla wed fri sat tue thu read reads road roll mode main name team done saw seen move moves '
  + 'paint paints painted warm warmup threw throw maine mai humne tumne aapne sabne '
  + 'maara maari maare maaro khel khela khele khelo sang came calm she there drum red rassi maine jaldi chalo chala chali bola boli dekha dekho '
  + 'bachhon bachchon bachon khush naya naye nayi beat '
  + 'aaram karna karne karke samay dhyan sahi tarah kala sawa leta lete baat maza mazaa accha acha achha bahut thoda kaam saath sath baad pani haath hath pair phir fir abhi lekin wala wali agli agle '
  + 'वार्म हैं दस रहे रहा रही बात काला काली कला स्वर माला गीत पुल पल रोशनी मुस्कान दिशा निशान पीली लेता लेते मेंढक साथ बाद हाथ पैर काम पानी').split(' ');
/** Marks nobody sees. */
export const UNSEEN = /[\u00AD\u061C\u180E\u200B-\u200F\u202A-\u202E\u2060-\u206F\uFE00-\uFE0F\uFEFF]/gu;
/** Before "ने" (and "ne") stands whoever did something: mostly a name. These are the others. */
const DOERS = words('सब सबने बच्चों बच्चे बच्ची बच्चियों दोनों तीनों चारों लड़कों लड़कियों लड़के लड़की किसी हर एक सभी कुछ लोगों ग्रुप टीम क्लास टीचर कोच मैडम सर मम्मी पापा माँ पिता पेरेंट्स दूसरे दूसरों बाकी जिस उस इस उन इन मैं हम आप तुम खुद भी ही sab sabhi bachchon bachon bachche bachhe bache dono teeno kisi har ek kuch logon group team class teacher coach madam sir mummy papa dusre dusron baaki jis us is un in main hum aap tum khud bhi hi ladkon ladkiyon ladke ladki unho inho'), DOER = new Set([...DOERS].map(w => w.normalize('NFC')));
/** Written large in front of a name, and no part of it: "Sirf Rehan", "Finally Rehan". */
const IN_FRONT = words('sirf haan han finally suddenly usually sometimes often surprisingly luckily thankfully still even later earlier again once twice shayad kabhi aakhir shuru subah shaam instead however although though since unless both neither either unlike dear bravo thanks give gave help helped ask asked tell told show encourage encouraged praise praised watch watched remind reminded keep try even after before let saw see next while with for call move pair push seat spend speak check loved noticed like little really great good well love use make put start bring because aur our वाह सिर्फ हाँ हां शायद');
const TITLES = words('mr mrs ms miss dr sir madam shri smt');

/* ---------- how a word sounds, in Latin or an Indian script ---------- */
// The Indian blocks of Unicode run side by side: a letter is moved to its place in Devanagari first.
const SIGNS: Record<string, string> = { अ: 'a', आ: 'a', इ: 'i', ई: 'i', उ: 'u', ऊ: 'u', ऋ: 'ri', ए: 'e', ऐ: 'ai', ऎ: 'e', ऍ: 'e', ओ: 'o', औ: 'au', ऒ: 'o', ऑ: 'o', 'ा': 'a', 'ि': 'i', 'ी': 'i', 'ु': 'u', 'ू': 'u', 'ृ': 'ri', 'े': 'e', 'ै': 'ai', 'ॆ': 'e', 'ॅ': 'e', 'ो': 'o', 'ौ': 'au', 'ॊ': 'o', 'ॉ': 'o', 'ं': 'n', 'ँ': 'n', 'ः': '', '्': '' };
const LETTERS: Record<string, string> = { क: 'k', ख: 'k', ग: 'g', घ: 'g', ङ: 'n', च: 'ch', छ: 'ch', ज: 'j', झ: 'j', ञ: 'n', ट: 't', ठ: 't', ड: 'd', ढ: 'd', ण: 'n', त: 't', थ: 't', द: 'd', ध: 'd', न: 'n', ऩ: 'n', प: 'p', फ: 'f', ब: 'b', भ: 'b', म: 'm', य: 'y', र: 'r', ऱ: 'r', ल: 'l', ळ: 'l', ऴ: 'l', व: 'v', श: 'sh', ष: 'sh', स: 's', ह: 'h' };
const INDIAN = /[\u0900-\u0D7F]/, BENGALI = /[\u0980-\u09FF]/;
const devanagari = (w: string) => [...w.normalize('NFD').replace(/[\u093C\u09BC\u0A3C\u0ABC\u0B3C\u0CBC\u200C\u200D]/g, '').normalize('NFC')].map(c => { const n = c.charCodeAt(0); return n >= 0x0980 && n < 0x0D80 ? String.fromCharCode(0x0900 + ((n - 0x0900) % 0x80)) : c; }).join('').normalize('NFC');
function spelled(w: string): string {
  const all = [...devanagari(w)]; let out = '';
  all.forEach((c, i) => { const l = LETTERS[c]; if (!l) { out += SIGNS[c] ?? c; return; } const next = all[i + 1]; const joined = all[i - 1] === '\u094D'; out += l + ((next === undefined && c === 'य' && joined) || next !== undefined && (LETTERS[next] || 'ंँः'.includes(next)) ? 'a' : ''); });
  return out;
}
const norm = (s: string) => s.replace(UNSEEN, '').normalize('NFKD').replace(/[\u0300-\u036f]/g, '').normalize('NFC').toLocaleLowerCase();
const FOLD: [RegExp, string][] = [[/^(?:ayy|aiy|iyy|iy)[ae]r$/, 'iyer'], [/ee|ie(?=.)/g, 'i'], [/oo/g, 'u'], [/ph/g, 'f'], [/ck/g, 'k'], [/chh/g, 'ch'], [/x/g, 'ks'], [/ch/g, '1'], [/sh/g, '2'], [/c(?=[eiy])/g, 's'], [/[cq]/g, 'k'], [/w/g, 'v'], [/z/g, 'j'], [/([tdbgkj])h/g, '$1'], [/m(?=[pb])/g, 'n'], [/(?<=[aeiou])y(?=[aeiou])/g, ''], [/(?<=[aeiou])h$/, ''], [/y$/, 'i'], [/(.)\1+/g, '$1']];
const sound = (w: string) => FOLD.reduce((s, [re, to]) => s.replace(re, to), INDIAN.test(w) ? spelled(w) : norm(w));
/** How a word sounds, in one way of writing for all scripts: "Meera", "Mira" and "मीरा" are one. */
export const soundsLike = sound;
/** Hindi does not write which short a is spoken ("सलमान" is Salman), and Latin often writes e for it ("वर्मा" is Verma): between the scripts long words are compared without any a. */
const bones = (s: string) => s.replace(/a/g, '');
/** Other usual ways to write what is heard: Laxmi and Lakshmi, Myra and मायरा, Aditya and आदित्य, Gyan and ज्ञान, Rose and रोज़. */
const OTHERWISE: [RegExp, string][] = [[/k[s2]+(?=[aeimv]|$)/g, 'X'], [/^(?:dny|jny?|gy|gn)/, 'G'], [/^h(?=ri)/, ''], [/(?<=[^aeiou])y(?=[^aeiouy])/g, 'ai'], [/a(?:ya|y|i)(?=[^aeiouy])/g, 'e'], [/ae(?=[^aeiou])/g, 'e'], [/a[uv](?=[^aeiou])|ou/g, 'o'], [/n(?=k)/g, 'm'],
  // Esha and Isha; Srishti, Shrishti and Shristi; Agarwal and Agrawal; Zoya and Zoia.
  [/^e(?=[^aeiou])/, 'i'], [/^2(?=r)/, 's'], [/2(?=t)/g, 's'], [/^ag(?:ar|ra)(?=v)/, 'agr'], [/(?<=[aeou])i(?=a$)/, '']];
const usual = (s: string) => OTHERWISE.reduce((t, [re, to]) => t.replace(re, to), s);
/** Names whose other usual form no rule gives: English ones in Hindi letters, and second spellings. */
const OTHER_FORM = new Map<string, string[]>(); for (const [a, b] of 'john जॉन|michael माइकल|mary मैरी|sunny सनी|honey हनी|lucky लकी|eva ईवा|rose रोज़|bobby बॉबी|david डेविड|daniel डेनियल|joseph जोसेफ|sara सारा|angel एंजल|faith फेथ|jhanvi जान्हवी|janhvi जान्हवी|ahmed अहमद|rhea riya|anoushka anushka|gowri gauri|muhammad mohammed|zane zain|sye sai|joe jo|kyara kiara|jon john|katherine kathryn|eshan ishan|joy जॉय|jo जो|will विल|hope होप|grace ग्रेस|harry हैरी|jack जैक|tom टॉम|anna एना|maria मारिया|simon साइमन|peter पीटर|ruby रूबी|lily लिली|chris क्रिस'.split('|').flatMap(p => { const [l, h] = p.split(' '); return [[l, h.normalize('NFC')], [norm(h), l]] as [string, string][]; })) OTHER_FORM.set(a, [...(OTHER_FORM.get(a) ?? []), b]);
const TAMIL = /[\u0B80-\u0BFF]/;
/** Tamil has one letter for several sounds, and adds vowels: only the consonants are compared, k with g and h, t with d, p with b and f, ch with j, s and sh. Whether a word begins with a vowel counts too. */
const forTamil = (s: string) => s.replace(/[gh]/g, 'k').replace(/d/g, 't').replace(/[bf]/g, 'p').replace(/[12j]/g, 's').replace(/(.)\1+/g, '$1').replace(/^[aeiou]/, '_').replace(/[aeiouy]/g, '');
const folded = (t: string) => FOLD.reduce((s, [re, to]) => s.replace(re, to), t);
/** "~": another usual spelling. "^": only between the scripts. */
const sounds = (w: string): string[] => {
  const s = sound(w), indian = INDIAN.test(w), all = [s, ...(BENGALI.test(w) ? [s.replace(/b/g, 'v')] : []), ...(indian ? [folded(spelled(w).replace(/aya(?=[^aeiouy])/g, 'ai'))] : [])];
  return [...new Set([...all, ...all.map(k => `~${usual(k)}`), ...all.map(k => `^${usual(indian ? k : k.replace(/e/g, 'a')).replace(/e/g, 'a')}`)])].filter(k => k.length > 2 || /^[^~^]/.test(k));
};
/** Written onto a name: in Indian scripts the app's own list, longest first; in Latin letters what coaches type. */
const JOINED = [...new Set([...ENDINGS, ...TAILS].map(e => canon(e.normalize('NFC'))))].sort((a, b) => b.length - a.length), JOINED_LATIN = ['bhaiya', 'beta', 'mein', 'bhai', 'aur', 'koo', 'kee', 'didi', 'jee', 'ben', 'ji', 'ne', 'ko', 'ka', 'ki', 'ke', 'se'];
/** Where an ending of that list begins in a word as it was written, or -1. The list is kept in one spelling, so what stands at the end of the word is brought into the same one first ("નું" is "નૂં", "ിൽ" is "ില്"). */
export const endingWritten = (raw: string, ending: string): number => {
  if (tailsOf.raw !== raw) { tailsOf.raw = raw; tailsOf.at = new Map(); tailsOf.from = raw.length; tailsOf.seen = 0; }
  // Every tail that can be this ending is tried, and no other: in a word of thousands of letters nearly all are far too long. Composing makes at most four letters one and `canon` two, so a tail with more than eight times the letters of the ending is longer than it in any spelling. What both take away is not counted.
  while (tailsOf.from > 1 && tailsOf.seen <= 8 * ending.length) { const i = --tailsOf.from; if (!TAKEN_AWAY.test(raw[i])) tailsOf.seen++; tailsOf.at.set(canon(raw.slice(i).replace(UNSEEN, '').normalize('NFC')), i); }
  return tailsOf.at.get(ending) ?? -1;
};
/** The tails of the last word asked about, as far as they were needed: it is held against every ending in turn. */
const tailsOf = { raw: '', at: new Map<string, number>(), from: 0, seen: 0 };
const TAKEN_AWAY = new RegExp(`${UNSEEN.source}|${DOTS.source}`, 'u');
/** THE rule for what is written onto a name, for every script and every ending (P403, 29 Dec 2026): the letters that are left may be a listed child only when the word as heard, and each step on the way to the name, could not be the name of somebody else. "राशिका" is Rashika as well as "of Rashi", "Manas" is Manas as well as "Mana's": both are asked. No name ends in the vowels e and o in an Indian script, and none in a whole word such as "साठी" or "bhai". */
const couldBeNamed = (heard: string, ending: string): boolean => [...ending].length < 4 && !/^[a-z]{4,}ko$/i.test(heard) /* Marko and Niko are shorter */ && !(INDIAN.test(heard) && /[ेैोौंँःएओ]$/u.test(devanagari(heard)));
/** Gujarati "-ને" has two readings, "to Raj" and "Rajan did it" (રાજને). Only the sentence decides: behind these the word is the one who gets or needs something, behind those the one who does it. No native speaker has read them. */
const GETS = /^(?!.*(?<![\p{L}\p{M}])(?:નથી|નહીં|નહિ|નહોત[\p{M}]*|ન|ઘરે|ઘરમાં)(?![\p{L}\p{M}]).*(?:મળ|આવ|પડ))\s*(?:(?![\p{L}\p{M}]*(?:્ય[ોુાી]|ીધ|ધું|ધો|ઈને|ીને)|કે(?!\p{L}|\p{M}))[\p{L}\p{M}]+\s+){0,3}?(?:લાગ[\p{L}\p{M}]*|જોઈએ|જોઇએ|ગમ[\p{L}\p{M}]*|આવડ[\p{L}\p{M}]*|ફાવ[\p{L}\p{M}]*|વાગ[\p{L}\p{M}]*|મજા|મઝા|મળ(?:્ય[\p{M}]*|ી|ે|શે|તી|તું|તો|તા)|આવ(?:્ય[\p{M}]*|ી|ે|શે|તી|તું|તો|તા)|પડ(?:્ય[\p{M}]*|ી|ે|શે|તી|તું|તો|તા))(?![\p{L}\p{M}])/u, DOES_IT_GU = /^\s*(?:(?:સરસ|સારું|સારો|ખૂબ|આજે|એક|ગીત|ગરબા)\s+)*(?:(?:બોલ|બૉલ|દડો|કેચ|કૅચ) પકડ્ય[\p{L}\p{M}]*|રમ્ય[\p{L}\p{M}]*|ગાય[ુાો][\p{L}\p{M}]*|કૂદ્ય[\p{L}\p{M}]*|દોડ્ય[\p{L}\p{M}]*|નાચ્ય[\p{L}\p{M}]*|(?<=(?:સરસ|સારું|ખૂબ)\s+)કર્યું)(?![\p{L}\p{M}])/u;
/** "રેહાને ... ગીત ગાયું": what is done here is done to a thing and never to a person, and nobody else in the line does it (no other word in "-એ"), so the "-ને" is Rehan's own. "બોલ આપ્યો, મદદ કરી, કહ્યું, બતાવ્યું" can be done to Reha: they stay a question. */
const NO_OTHER_DOER = '(?:(?:[\\p{L}\\p{M}]+(?:ી|ઈ)ને|આજે|સાથે|માટે|હવે|વખતે|અંતે|ધીમે|ધીરે|દિવસે|કાલે|વચ્ચે|પાસે|રીતે|(?![\\p{L}\\p{M}]*[ેએ](?![\\p{L}\\p{M}]))(?!(?:મેં|અમે|તેણે|એણે|કે)(?![\\p{L}\\p{M}]))[\\p{L}\\p{M}]+)\\s+){0,7}?', DONE = '(?:્યો|્યું|્યા|્યાં|ી|યો|યું|યા|યાં|ઈ)(?:\\s+(?:છે|હતો|હતી|હતું|હતા|હતાં))?\\s*(?:[.!?।]|$)';
const TO_A_THING = new RegExp(`^\\s+${NO_OTHER_DOER}(?:(?:દોર|ગા|વગાડ|જાળવ|સુધાર|ફટકાર|ઝીલ|પૂર|ભેળવ|પાથર)${DONE}|(?:પ્રેક્ટિસ|પ્રૅક્ટિસ|કસરત|કસરતો|બેટિંગ|બોલિંગ|ફિલ્ડિંગ|ડ્રિબલિંગ|મહેનત|પ્રયત્ન|કોશિશ|ડાન્સ|નૃત્ય|યોગ|આસન|ગોલ|અભ્યાસ|સુધારો|નમન|રજૂઆત|નમસ્કાર|વોર્મઅપ|પૂરું|પૂરી|પૂરો|પૂરા) કર${DONE}|(?:બોલ|બૉલ|દડો|કેચ|કૅચ|તાલ|લય) પકડ${DONE}|ભાગ લી(?:ધો|ધું)\\s*(?:છે|હતો)?\\s*(?:[.!?।]|$)|(?:પોઇન્ટ|પોઈન્ટ|રન) (?:મેળવ|બનાવ)${DONE})`, 'u');
/** "રાજની મહેનત સારી હતી": a thing of the right gender right behind it, and then only what that thing is or did, to the end of the sentence. Then "-ની" and "-ના" can only mean "of", whoever the longer name could be. With a deed ("રાજની બેગ લાવી") Rajni may be the one, and a role ("કેપ્ટન છે") is no thing. */
const HOW_IT_IS = '(?:દરેક|આખ[ીા]|ખૂબ|બહુ|ઘણ[ીાોું]|એકદમ|આજે|હવે|પણ|વધુ|થોડ[ીાોું]|સરસ|સુંદર|ઉત્તમ|મસ્ત|જોરદાર|જબરદસ્ત|મજબૂત|સ્થિર|સ્પષ્ટ|યોગ્ય|બરાબર|ઝડપી|લાલ|વાદળી|સાર[ીા]|નવ[ીા]|જૂન[ીા]|મોટ[ીા]|નાન[ીા]|સીધ[ીા]|ઊંચ[ીા]|ધીમ[ીા]|પહેલ[ીા]|બીજ[ીા]|છેલ્લ[ીા]|બધ[ીા]|પાક[ીા]|ચોખ્ખ[ીા]|સ્વચ્છ)', IT_IS = '(?:(?:હત[ીા]|છે|નથી|નહોત[ીા]|દેખા(?:ઈ|ય|યા|ઇ)|વધ(?:ી|્યા|ે)|સુધર(?:ી|્યા|ે)|ઘટ(?:ી|્યા|ે)|થ(?:ઈ|યા|ાય)|બદલા(?:ઈ|યા)|લાગ(?:ી|્યા))(?![\\p{L}\\p{M}])\\s*){1,2}(?:[.!?।]|$)';
const OF_HER = new RegExp(`^\\s+(?:${HOW_IT_IS}\\s+){0,2}(?:બેગ|બૅગ|બોટલ|બૉટલ|વારી|પેન્સિલ|ચોપડી|નોટબુક|ખુરશી|સાઇકલ|સાયકલ|પ્રેક્ટિસ|પ્રૅક્ટિસ|કિક|બેટિંગ|બોલિંગ|ફિલ્ડિંગ|સર્વિસ|ગતિ|ઝડપ|સ્પીડ|મહેનત|એનર્જી|ઊર્જા|તાકાત|ટેકનિક|ટેક્નિક|પકડ|ગ્રીપ|લવચીકતા|એકાગ્રતા|ચપળતા|સ્ફૂર્તિ|શિસ્ત|આવડત|રમત|તૈયારી|ભૂલ|ડ્રોઇંગ|વાર્તા|છલાંગ|દોડ|યાદશક્તિ|આંગળીઓ|આંખો|મુદ્રા|સમજ|જિજ્ઞાસા|સ્થિરતા)\\s+(?:${HOW_IT_IS}\\s+){0,3}${IT_IS}`, 'u');
const OF_HIS = new RegExp(`^\\s+(?:${HOW_IT_IS}\\s+){0,2}(?:શોટ|શૉટ|શોટ્સ|પગ|હાથ|ખભા|ઘૂંટણ|સ્ટેપ|સ્ટેપ્સ|પાસ|કેચ|કૅચ|પંચ|થ્રો|સ્ટ્રોક|સ્ટ્રોક્સ|અક્ષરો|રંગો|શબ્દો|જવાબ|જવાબો|સવાલો|પ્રશ્નો|પ્રયત્નો|આસનો|પોઝ|કૂદકા|ગુણ|વાળ|શ્વાસ|હાવભાવ|મૂવ્સ|સ્કોર|રન|ચિત્રો)\\s+(?:${HOW_IT_IS}\\s+){0,3}${IT_IS}`, 'u');
/** "મેં રાજને બોલ આપ્યો": the one who gives stands right in front, so the "-ને" is "to Raj". */
const I_DID = /(?:^|[.!?।]\s*)(?:(?:આજે|કાલે|પછી|અને)\s+)?(?:મેં|અમે)\s+$/u;
/** Verbs that are also a name: "कर दिया" is no child. */
const GAVE = words('diya kiya liya gaya aya दिया किया लिया गया आया दी की ली');
/** Common words that sound like a name, or are one letter away from one. */
const COMMON = new Set([...SMALL_WORDS, ...PLAIN_ENGLISH, ...EVERYDAY_ENGLISH, ...ORDINARY, ...MORE_COMMON].map(w => w.normalize('NFC')));
/** Hindi words that no child is called, though they sound like a name. */
const NOT_A_NAME = words('में मे खेल खेला खेली खेले रस्सी आकार समय जी हैं दस रहे रहा रही बात काला काली पुल पल पीली लेता लेते साथ बाद हाथ पैर काम पानी वार्म मेरा मेरी करना करने करनी मीठा मीठी नीला नीली नीले नया नयी नई नए मन दिन रात कल आज सब हम तुम आप मैं');
/** The most common Hindi and Hinglish words of a class: hidden only when a name on the list is written exactly so (P314, 28 Dec 2026). Those that are also names, such as "khushi", stand in ALSO_WORDS instead. */
const OF_A_CLASS = new Set(words('शांत शान्त खेल खेला खेली खेले खेलो खेलते खेलना रस्सी समय आकार मेरा मेरी मेरे हमारा हमारी हमारे तुम्हारा उसका उसकी उसके इसका इसकी अपना अपनी अपने हम तुम आप मैं में मे मैंने हमने सबने उसने इसने उनको इनको मुझे हमें यह ये वह वो जो जब तब अब आज कल अभी फिर बाद पहले साथ पास दूर ऊपर नीचे आगे पीछे अंदर बाहर यहाँ यहां वहाँ वहां कहाँ कैसे क्यों क्या कौन कितना कितने बहुत थोड़ा थोड़ी ज़्यादा ज्यादा कम सब सभी कुछ एक दो तीन चार पांच पाँच दस बार है हैं था थी थे हो हुआ हुई हुए रहा रही रहे गए गई गयी जाना जाओ आना आओ आए आई आते करो करना करते करके कर रखना रखो पकड़ो पकड़ा पकड़ना कूदा कूदना कूदो दौड़ा दौड़ना दौड़ो भागा चला चली चले चलो चलना बैठा बैठो बैठना खड़ा खड़े उठा उठो देखा देखो देखना सुना सुनो सुनना बोला बोले बोलो सीखा सीखो सीखना सिखाया गाना गाया गाने नाच नाचे बनाया बनाना बनाए रंग लाल पीला पीली नीला काला काली हरा सफेद गोल गेंद बॉल खिलौना कागज कैंची काम पानी हाथ पैर सिर कमर घुटना मज़ा मजा मज़े मजे अच्छा अच्छी अच्छे सही गलत तेज़ धीरे जल्दी मुश्किल आसान बड़ा बड़ी छोटा छोटी नया नई नए बच्चे बच्चों बच्चा कक्षा क्लास कहानी कविता मिला मिले मिली मिलाया मिलाओ आराम '
  + 'khel khela kheli khele khelo khelte khelna rassi samay aakar akaar akar mera meri mere hamara hamari hamare uska uski uske iska iski apna apni apne hum tum main mein mai maine humne sabne usne isne unko mujhe hame yeh ye woh wo jab tab ab aaj kal abhi phir baad pehle saath sath paas door upar neeche niche aage peeche andar bahar yahan wahan kahan kaise kyun kya kaun kitna kitne bahut thoda thodi zyada jyada kam sab sabhi kuch ek teen paanch panch das baar hai hain tha thi the hua hui hue raha rahi rahe gaye gayi jana jao aana aao aaye aayi karo karna karte karke kar rakhna rakho pakdo pakda pakadna kooda koodna koodo dauda daudna daudo bhaga chala chali chale chalo chalna baitha baitho baithna khada khade utha utho dekha dekho dekhna suna suno sunna bola bole bolo seekha seekho seekhna sikhaya gaana gaya gaane naach naache banaya banana banaye rang laal peela peeli neela kaala kaali hara safed gol gend khilona kagaz kainchi kaam pani haath hath pair sir kamar ghutna maza mazaa maze accha acha acchi acche achha sahi galat tez dheere jaldi mushkil aasan bada badi chhota chota chhoti choti naya nayi naye bachche bachcho bachchon bachcha kaksha kahani mila mile mili milaya milao aaram aram').values().map(w => w.normalize('NFC')));
/** Everyday Gujarati words of a class, above all those that end like a doer's name (-એ, -ને) or sound like a name: "જોઈએ" (needs) is not Joy (P385, 29 Dec 2026). No native speaker has read this list. */
for (const w of words('જોઈ જોઈએ જોઈને જોયું જોયો જોયા જોવા જોવું સવારે સાંજે બપોરે રાતે દિવસે વખતે સમયે સાથે હાથે પગે ઘરે અંતે છેલ્લે પહેલે પહેલા બીજે ત્રીજે આગળ પાછળ ઉપર નીચે વચ્ચે ધીમે ધીરે મારે તારે અમારે તમારે મને તને એને તેને તેમને અમને તમને બધાને કોઈને કોને જેને પોતાને એણે તેણે મેં તમે અમે આપણે બધાએ બધા સૌએ બંનેએ કોઈએ કોણે એકે બાળકોએ બાળકો બાળકે બાળકને છોકરાએ છોકરીએ છોકરાઓએ છોકરીઓએ છોકરાને છોકરીને શિક્ષકે કોચે ટીમે મમ્મીએ પપ્પાએ આવે જાય રમે કરે બોલે ચાલે દોડે કૂદે પકડે ફેંકે મૂકે રાખે શીખે સાંભળે બેસે ત્યારે જ્યારે અત્યારે ક્યારે અને છે હતો હતી હતા રમીને કરીને લઈને જઈને આવીને ગાઈને કૂદીને દોડીને પકડીને બેસીને હસીને બોલીને રહીને શીખીને સાંભળીને ચાલીને બનાવીને રમવાને બોલને દડાને ગીતને રંગને તાલને દોરડાને રમ્યો રમ્યું રમ્યા રમી આજે કાલે હવે પછી સારું સારી સરસ ખૂબ મદદ')) OF_A_CLASS.add(w.normalize('NFC'));
/** Names that are also words, by their sound, so in both scripts: such a child is always asked. Besides these, every word of the lists above. */
const ALSO_WORDS = new Set([...words('khushi joy asha aasha taara hope grace faith will may rose star sunny happy lucky honey sweety angel dream sky rain summer autumn winter spring april june august dawn eve holly ivy lily jasmine poppy daisy violet iris olive ruby pearl amber crystal jade gem jewel melody harmony mercy patience charity prudence verity trinity christian frank ernest mark bill bob jack rob nick pat drew art sandy rich rusty gene grant chase hunter miles river brook forest cliff glen heath ray skye king prince princess earl major '
  + 'om dil mann man suraj sooraj chand chanda jyoti roshni pooja puja prem pyar shanti shakti suman kiran kamal aarti arti deepak deep deepa sagar megha badal barsha varsha barkha pushpa phool lata gita geeta kavita kahani kalpana sapna smriti bharat laal lal nil neela nila hari shyam kala kali moti heera ratna mani sona chandi raja rani raj maharaja guru vir jeet jay vijay vijaya ajay khel akash aakash dharti usha sandhya rekha naina madhu amrit jal ganga nadi hawa pavan pawan anand ananda sukh karma dharma satya shraddha bhakti mala maya leela kriti aakriti vandana prarthana sadhana seema himmat bahadur noor nur iman insaan pari gulab chameli mehndi mehendi suhana suhani sundar pyari meethi laddu chotu chhotu motu munna munni guddu guddi babu baby prakash ujjwal aman shaan shan umang utsav tarang lehar sangeeta sangeet sur swara sargam raag taal nritya titli mor koyal mayur hans sher chetan chetna jeevan umeed ummeed dua barkat sahil kinara manzil mehak khushbu khushboo sugandh chandan kesar tulsi neem sneh prerna prerana bhavna bhavana ichha akanksha abhilasha tamanna armaan gaurav garima mahima samarth saksham sahaj saral shubh mangal ravi ekta anant amar kushal anmol param uday vani dhara tej tejas chanchal sheetal shital komal nirmal pavitra nishchay sankalp lakshya laksh kadam dhyan dhyaan vishwas samay gyan vidya shiksha pragati unnati vikas nayan lakshmi durga saraswati ganesh krishna shiva ram ')].filter(Boolean).map(sound));
const alsoWord = (raw: string): boolean => { const k = norm(raw); return EVERYDAY.has(k) || COMMON.has(k) || NOBODY.has(k) || OF_A_CLASS.has(k) || NOT_A_NAME.has(raw.normalize('NFC')) || EVERYDAY.has(raw.normalize('NFC')) || ALSO_WORDS.has(sound(raw)); };
/** What may stand on a name that is still that name, letter for letter. */
const SURE_ENDINGS = words('ko ne ka ki ke se को ने का की के से');
/** An ordinary word and no name in itself: "more", "make"; "will" and "joy" only in small letters. */
const isVerb = (raw: string): boolean => GAVE.has(raw.normalize('NFC'));
const isWord = (raw: string): boolean => { const k = norm(raw); return isVerb(raw) || (INDIAN.test(raw) && NOT_A_NAME.has(raw.normalize('NFC'))) || !INDIAN.test(raw) && (COMMON.has(k) || NOBODY.has(k)) && (!EVERYDAY.has(k) || raw[0] === raw[0].toLocaleLowerCase()); };
/** A word that nobody is called, or that says nothing about a person where it stands. */
export const nobodysName = (raw: string): boolean => { const k = norm(raw); return NOBODY.has(k) || COMMON.has(k) || EVERYDAY.has(k) || OF_A_CLASS.has(k) || IN_FRONT.has(k) || PEOPLE_DO.has(k) || DID.has(k) || BEFORE_PEOPLE.has(k) || NOT_A_NAME.has(raw.normalize('NFC')); };
/** Behind a name: somebody does something. */
const IS_DOING = new Set([...PEOPLE_DO].filter(w => !/^(?:ka|ki|ke|se|का|की|के|से)$/.test(w))), TO_PERSON = words('give gave help helped ask asked tell told show showed remind praise encourage encouraged watched saw let paired');
/** Also names, and nothing one says of a class: typed in small letters they are the child. */
const HARDLY_WORDS = words('raj ravi akash aakash gaurav vijay vijaya ajay krishna ganesh lakshmi laxmi durga saraswati shiva hari shyam garima mahima vikas tejas anmol vir jeet aman chetan naina kiran suman');
/** In no other list, but children are called so. */
const CALLED_TOO = new Set([...words('दिया jaya roshni रोशनी navin नवीन')].map(sound));
const HARDLY_SOUNDS = new Set([...HARDLY_WORDS].map(sound));
const COMMON_WORD = (w: string): boolean => !HARDLY_WORDS.has(norm(w));
/** "Taught", "climbed", "was": behind a name it says what somebody does. */
/** A word that is somebody's name as well: with a capital inside a sentence it is most likely the name. */
/** The most common Hindi words of a class in Latin or Hindi letters, written exactly so. */
export const ofAClass = (raw: string): boolean => OF_A_CLASS.has(norm(raw));
export const alsoAName = (raw: string): boolean => EVERYDAY.has(norm(raw));
/** A word of a class that children are called as well (kiran, दिया, आशा, vikas): where a person stands it is the child. */
export const calledToo = (raw: string): boolean => ALSO_WORDS.has(sound(raw)) || HARDLY_WORDS.has(norm(raw)) || HARDLY_SOUNDS.has(sound(raw)) || CALLED_TOO.has(sound(raw));
export const doesIt = (raw: string): boolean => { const k = norm(raw); return IS_DOING.has(k) || DID.has(k) || /^[a-z]{2,}ed$/.test(k); };
/** Letters this rule cannot read (Urdu, Cyrillic and others): a name in them would not be found, so the sentence is not sent. */
export const unreadable = (text: string): boolean => /[^\p{Script=Latin}\p{Script=Common}\p{Script=Inherited}\u0900-\u0D7F]/u.test(text.replace(UNSEEN, ''));
const apartByOne = (a: string, b: string) => { if (a === b || Math.abs(a.length - b.length) > 1) return false; let i = 0; while (i < a.length && a[i] === b[i]) i++; const x = a.slice(i), y = b.slice(i); return x.slice(1) === y.slice(1) || x.slice(1) === y || x === y.slice(1); };

/** Who somebody is to a child, never what they are called: such a word may stand on any page. A list, and nothing by its ending: "Salman" and "Peter" are names. Words that are also names (Anna, Prince, Guru, Nan) are left out: a name too many hidden is better than one shown (P314, rule A8). */
const ROLE = new RegExp(`^(?:${'uncle|aunt|aunty|auntie|mother|father|mom|mum|mummy|mommy|mumma|mamma|mama|mami|maa|dad|daddy|papa|pitaji|parent|parents|brother|sister|sibling|cousin|grand(?:ma|pa|mother|father|parents?)|granny|step(?:father|mother|brother|sister|dad|mom)|nephew|niece|husband|wife|family|guardian|friend|friends|neighbou?r|stranger|teacher|sir|madam|ma[’\']?am|miss|coach|trainer|tutor|helper|assistant|instructor|principal|doctor|dentist|nurse|driver|conductor|watchman|guard|chowkidar|cook|maid|nanny|ayah|babysitter|carer|caretaker|cleaner|sweeper|gardener|mali|shopkeeper|plumber|electrician|photographer|policeman|police|man|men|woman|women|boy|boys|girl|girls|child|children|kid|kids|baby|someone|somebody|everyone|everybody|nobody|chacha|chachu|chachi|taya|tau|tauji|tai|taiji|mausa|mausi|masi|maushi|bua|phupha|fufa|dada|dadi|dadaji|dadiji|nana|nani|nanaji|naniji|bhai|bhaiya|behen|bahan|didi|jija|jiju|bhabhi|devar|dost|saheli|padosi|padosan|naukar|naukrani|malik|aadmi|admi|aurat|ladka|ladki|ladke|baccha|bachcha|bacche|bachche|bacchon|bachchon|kisi|koi|अंकल|आंटी|माँ|मां|मम्मी|पापा|पिताजी|भाई|भैया|बहन|दीदी|चाचा|चाचू|चाची|ताऊ|ताई|मामा|मामी|मौसा|मौसी|बुआ|फूफा|दादा|दादी|नाना|नानी|जीजा|भाभी|दोस्त|सहेली|पड़ोसी|नौकर|मालिक|आदमी|औरत|लड़का|लड़की|लड़के|बच्चा|बच्चे|बच्चों|टीचर|सर|मैडम|कोच|डॉक्टर|ड्राइवर|चौकीदार|गार्ड|किसी|कोई'})$`, 'iu');
/** "uncle Child D": a role and then a name on no list. The role says enough. */
export const roleBefore = (text: string, unlisted: (label: string) => boolean): string => text.replace(/([\p{L}\p{M}]+) (Child [A-Z]{1,2})(?![A-Za-z])/gu, (all, w: string, l: string) => (ROLE.test(w) && unlisted(l) ? w : all));
export const isRole = (w: string): boolean => ROLE.test(w);
type Word = { raw: string; from: number; to: number };
const WORD = /[\p{L}\p{M}\p{N}][\p{L}\p{M}\p{N}\u00AD\u061C\u180E\u200B-\u200F\u202A-\u202E\u2060-\u206F\uFEFF]*/gu;
/** "R.e.h.a.n": single letters with a stop, a space or a line between them. */
const SPACED = /(?<![\p{L}\p{M}\p{N}])\p{L}(?:[.\-_*\u00B7 ]{1,2}\p{L}){2,}(?![\p{L}\p{M}\p{N}])/gu;
const large = (w: string) => w[0] !== w[0].toLocaleLowerCase();
/** English words an answer may use though a child is called so; written small they are the word. */
const AS_WORD = words('joy hope grace will may faith rose star sunny happy can rich mark dawn summer winter spring autumn');
/** What a line may begin with. */
const DID = words('held kept sang drew read ran made took gave stood sat built found felt put hit let lost threw caught swung hung fell got went came did had was used hold keep try give take make put stand sit run sing draw say said swam rode wrote drank ate spoke heard knew thought brought bought taught led met won began broke chose spun slid');
/** Links, with http or without, and mail addresses. */
const LINK = /(?:https?:\/\/|www\.)\S+|(?<![\w@.])(?:[\w-]{2,}(?:\.[\w-]+)*\.(?:com|in|org|net|ly|io|co|me|app|link|gl|be|info|xyz|ai|shop|site|online)(?:\/\S*)?|t\.me\/\S*)(?![\w.])/g;
const cut = (s: string): Word[] => [...s.matchAll(WORD)].filter(m => !(/^s$/i.test(m[0]) && /['\u2019]/.test(s[m.index - 1] ?? ''))).map(m => ({ raw: m[0], from: m.index, to: m.index + m[0].length }));
const letter = (i: number): string => (i < 26 ? '' : String.fromCharCode(64 + Math.floor(i / 26))) + String.fromCharCode(65 + (i % 26));
/** The label of the child at this place in the list. */
export const labelOf = (i: number) => `Child ${letter(i)}`;
const LABEL = /\bChild ([A-Z]{1,2})(?![A-Za-z])/g;

export type Who = { /** Children it may be. */ ids: string[]; /** The word as said, when nobody on the list is spelled like it; `ids` then holds whom it sounds like. */ unknown: string | null; /** Exactly one child, without doubt. */ sure: boolean; /** Not without doubt, but only this one child of the class fits. */ guess: boolean; /** As the coach said it. */ said: string; /** Somebody of the academy, by the name itself and not by a word that may be one. */ listed: boolean; /** A Hindi verb ("कर दिया"). */ verb: boolean; /** Hidden only because it sounds like a listed name; here it is most likely the ordinary word ("more"). */ word: boolean };
export type Hidden = { text: string; /** Every label in the text once, in order. */ labels: string[]; /** From a place in the hidden text to the same place in the coach's words. */ back(from: number, to: number): [number, number] };
export type Disguise = { hide(text: string): Hidden; who(label: string): Who | null; /** What stands on the screen for a label. */ name(label: string): string | null; labelsIn(text: string): string[]; /** On another child's page: a listed child is "a classmate", and so is a name on no list, which is most likely another child; "uncle" and "driver" stay as said. In a safety line, which never goes to a parent, a name on no list stays too (P314). A listed name that is also a word stays only where it is most likely the word ("मार दिया"); `person`: it is known that a person stands here. */ mate(label: string, safety?: boolean, person?: boolean): string; /** An answer of the service holds a real name: one of the academy, or (`also`: what the coach said) one nobody gave it. */ strays(text: string, also?: string): boolean; show(text: string, as: (label: string) => string | null): string };

/** A word held against the list. */
type Look = { readonly exact: ReadonlySet<number>; readonly all: ReadonlySet<number>; /** Too little to go by: asked. */ readonly soft?: boolean };
/** `plain`: words of the class that are nobody's name, such as its activities. */
export function disguise(children: readonly AiChild[], others: readonly string[] = [], plain: readonly string[] = [], /** The coach typed these words: a name in small letters is no doubt. */ typed = false): Disguise {
  const spelling = new Map<string, Set<number>>(), heardLatin = new Map<string, Set<number>>(), heardIndian = new Map<string, Set<number>>(), bareLatin = new Map<string, Set<number>>(), bareIndian = new Map<string, Set<number>>(), tamil = new Map<string, Set<number>>(), alike = new Map<string, Set<number>>(), written = new Map<string, Set<number>>(), forms = new Map<string, Set<number>>(), near = new Map<number, string[]>();
  const add = (m: Map<string, Set<number>>, key: string, who: number) => { if (!key) return; const l = m.get(key); if (l) l.add(who); else m.set(key, new Set([who])); };
  const learn = (name: string, who: number) => {
    const own = cut(name).map(w => w.raw).filter(w => [...w].length > 1);
    for (const w of own) { add(written, norm(w), who); for (const f of OTHER_FORM.get(norm(w)) ?? []) add(forms, norm(f), who); }
    for (const w of [...own, ...(own.length > 1 ? [own.join('')] : [])]) add(spelling, norm(w), who);
    for (const w of [...own, ...(own.length > 1 ? [own.join('')] : []), ...own.flatMap(w => OTHER_FORM.get(norm(w)) ?? [])]) { for (const s of sounds(w)) add(alike, s, who); if (who < children.length) { const k = sound(w); if (k.length > 2) near.set(k.length, [...(near.get(k.length) ?? []), k]); } for (const s of sounds(w)) if (s.length > 1) { add(INDIAN.test(w) ? heardIndian : heardLatin, s, who); if (/^[^~^]/.test(s) && forTamil(s).length > 1) add(tamil, forTamil(s), who); if (/^[^~^]/.test(s) && bones(s).length > 2) add(INDIAN.test(w) ? bareIndian : bareLatin, bones(s), who); } }
  };
  children.forEach((c, i) => c.names.forEach(n => learn(n, i))); others.forEach((n, i) => learn(n, children.length + i));
  const almost = (raw: string) => { const k = sound(raw); return k.length > 3 && [-1, 0, 1].some(d => near.get(k.length + d)?.some(p => p.length > 3 && p[0] === k[0] && apartByOne(p, k))); };
  const tokens = children.map(c => c.names.map(n => cut(n).map(w => w.raw.normalize('NFC')))), capital = (w: string) => w.charAt(0).toLocaleUpperCase() + w.slice(1);
  /** First names as they sound, for a word that is nearly one. */
  const firstSounds = children.flatMap((c, i) => c.names.flatMap(n => cut(n).slice(0, 1).map(w => ({ kid: i, k: sound(w.raw), raw: w.raw }))));
  /** Misheard in Indian letters ("આર્વ", "तमवी"): the children it is nearly. They are offered, never guessed. */
  const nearly = (raw: string): number[] => {
    const k = sound(raw), b = bones(k); if (!INDIAN.test(raw) || k.length < 3) return [];
    return [...new Set(firstSounds.filter(f => f.k.length > 3 && f.k[0] === k[0] && (f.k === k || apartByOne(f.k, k) || (b.length > 1 && bones(f.k) === b) || (b.length > 3 && apartByOne(bones(f.k), b)))).map(f => f.kid))];
  };
  /** Only a loose likeness between the scripts, and too little of it: "રેયો" and Rao share one consonant; "जोई" is not how Joy is written ("जॉय"). Then the child is asked about, with whoever else it may be. */
  const loosely = (raw: string, kid: number): boolean => {
    if (!INDIAN.test(raw)) return false; const hits = sounds(raw).filter(s => alike.get(s)?.has(kid)), own = tokens[kid].flat();
    if (hits.length && hits.every(s => s[0] === '^' && s.slice(1).replace(/[aeiouy]/g, '').length < 2)) return true;
    const k = sound(raw), same = own.filter(w => sound(w) === k); return /[\u0907\u0908\u0A87\u0A88]$/.test(raw.normalize('NFC')) && same.length > 0 && same.every(w => /[aeo]y$/i.test(w));
  };
  const rivals = (raw: string): number[] => { const k = sound(raw); return firstSounds.filter(f => f.k.length > 2 && f.k[0] === k[0] && apartByOne(f.k, k)).map(f => f.kid); };
  /** Whoever has a name that sounds like this one. */
  const soundAlikes = (raw: string) => new Set([raw, ...(OTHER_FORM.get(norm(raw)) ?? [])].flatMap(w => sounds(w)).flatMap(s => [...(alike.get(s) ?? [])]));
  /** The one rule for being sure (P314, 28 Dec 2026): the listed name itself, letter for letter and with a capital, from its first word on; a name that is also a word (Diya, Khushi) only with a capital where a person stands (`person`); typed words also in small letters ("raj was shy") when nobody would use the name as a word in a class; and no other child of this class has a name that sounds the same: the note is about this class, so a namesake in another one changes nothing (P314). `rest`: what is written onto it. */
  const certain = (kid: number, said: { raw: string; rest: string }[], person: boolean): boolean => {
    const own = said.map(w => w.raw.normalize('NFC')); if (said.some((w, i) => w.rest && (i < said.length - 1 || !SURE_ENDINGS.has(w.rest.normalize('NFC')))) || own.some(w => alsoWord(w) && !(INDIAN.test(w) ? false : large(w) ? person : typed && !COMMON_WORD(w)) || (!INDIAN.test(w) && !large(w) && !typed))) return false;
    if (!tokens[kid].some(name => { let at = -1; return own.every((w, i) => { at = name.findIndex((n, k) => k > at && (n === w || capital(n) === w || (typed && n.toLocaleLowerCase() === w))); return i === 0 ? at === 0 : at > 0; }); })) return false;
    const [first, ...more] = own.map(soundAlikes); return ![...first].some(n => n !== kid && isKid(n) && more.every(m => m.has(n)));
  };
  const nobody = new Set(plain.flatMap(p => cut(p).map(w => norm(w.raw)))), isKid = (n: number) => n < children.length;
  const known = new Map<string, { label: string; who: Who }>(), byLabel = new Map<string, Who>(); let next = children.length;
  children.forEach((c, i) => byLabel.set(labelOf(i), { ids: [c.id], unknown: null, sure: true, guess: false, said: c.names[0] ?? '', listed: true, word: false, verb: false }));
  /** `kids`: whom it may be. Exactly one, spelled as on the list, is that child; everything else is asked. */
  const labelFor = (kids: number[], sure: boolean, said: string, spelled = false, listed = false, word = false, guess = false): string => {
    if (sure && kids.length === 1) return labelOf(kids[0]); const key = `${kids.join()} ${said} ${listed} ${word} ${guess}`, had = known.get(key); if (had) return had.label;
    const label = labelOf(next++), who: Who = { ids: kids.map(k => children[k].id), unknown: kids.length && spelled ? null : said, sure: false, guess: guess && kids.length === 1, said, listed, word, verb: word && isVerb(said) }; known.set(key, { label, who }); byLabel.set(label, who); return label;
  };
  const firsts = children.map(c => norm(cut(c.names[0] ?? '')[0]?.raw ?? '')), /** Of the whole academy. */ callNames = new Set([...firsts, ...others.map(n => norm(cut(n)[0]?.raw ?? ''))]);

  /** Whom a word may be follows from the word and the list alone: each different word is looked up once, however often it stands in a long text. Kept with this one class, never beyond it. */
  const lookedUp = new Map<string, Look | null>(), /** Words that are nobody's, with every ending tried. */ nobodys = new Set<string>();

  function hide(text: string): Hidden {
    const swaps: { from: number; to: number; put: string }[] = [];
    for (const [re, put] of [[LINK, 'an address'], [/[\w.+-]+@[\w-]+(?:\.[\w-]+)+/g, 'an address'], [/\+?\d[\d \-()]{6,}\d/g, 'a number'], [/\b[Cc]hild(?= [A-Z]{1,2}\b)/g, 'kid']] as const)
      if (put !== 'an address' || re === LINK || text.includes('@')) for (const m of text.matchAll(re)) if (!swaps.some(s => m.index < s.to && s.from < m.index + m[0].length)) swaps.push({ from: m.index, to: m.index + m[0].length, put });
    let all = cut(text).filter(w => !swaps.some(s => w.from < s.to && s.from < w.to)), beside = (i: number) => i > 0 && i < all.length && /^[\s.'\u2019-]*$/.test(text.slice(all[i - 1].to, all[i].from)) && !/\.\s+$/.test(all[i - 1].raw.length > 1 ? text.slice(all[i - 1].to, all[i].from) : '');
    const starts = (i: number) => i === 0 || /[.!?।\n:"“]/.test(text.slice(all[i - 1].to, all[i].from));
    const follows = (i: number, set: Set<string>) => i + 1 < all.length && !starts(i + 1) && set.has(norm(all[i + 1].raw)), after = (i: number, set: Set<string>) => i > 0 && !starts(i) && set.has(norm(all[i - 1].raw));
    /** Who a word may be: `exact` as spelled on the list, `all` also by its sound; and how much of it is the name. `inName`: it stands right behind the first name. */
    type Found = Look & { to: number; /** It may be the word. */ doubt?: boolean; };
    const look = (said: string): Look | null => { let was = lookedUp.get(said); if (was === undefined) lookedUp.set(said, was = lookUp(said)); return was; };
    const lookUp = (said: string): Look | null => {
      let thin = false;
      const raw = /\p{L}/u.test(said) ? said.replace(/\p{N}+/gu, '') : said, exact = new Set(spelling.get(norm(raw))), all = new Set([...exact, ...(forms.get(norm(raw)) ?? [])]), indian = INDIAN.test(raw), own = indian ? heardIndian : heardLatin, other = indian ? heardLatin : heardIndian;
      // The children of this class by their sound. Everybody else of the academy as spelled, in both scripts: with hundreds of names nearly every word would sound like one (P314).
      for (const s of sounds(raw)) { if (raw.length > 2 && s[0] !== '^') own.get(s)?.forEach(n => isKid(n) && all.add(n)); other.get(s)?.forEach(n => { if (s[0] === '^' && !all.has(n)) thin = true; all.add(n); }); if (!all.size && /^[^~^]/.test(s) && bones(s).length > 2) (indian ? bareLatin : bareIndian).get(bones(s))?.forEach(n => { all.add(n); thin = true; }); }
      // An ending may stand behind the name: "கபீருக்கு", for Kabir.
      if (TAMIL.test(raw)) { const t = forTamil(sound(raw)); for (let n = t.length; n > 1 && !all.size; n--) if (n === t.length || n > 2) tamil.get(t.slice(0, n))?.forEach(k => all.add(k)); }
      // Without its a's "अमीरा" is Mira and "समीरा" is Samir: another a at either end is another name.
      const edges = (k: string) => `${k[0] === 'a'}${k.endsWith('a')}`, mine = edges(sound(raw)); if (thin) thin = ![...all].some(n => isKid(n) && tokens[n].flat().some(t => edges(sound(t)) === mine && (bones(sound(t)) === bones(sound(raw)) || sounds(t).some(x => sounds(raw).includes(x)))));
      // "Manish Shah" read as one word sounds like Manisha: where only first name and surname together sound like it, somebody else may be meant (P415).
      const heard = sounds(raw), seam = [...all].some(n => isKid(n) && !exact.has(n) && tokens[n].some(name => name.length > 1 && sounds(name.join('')).some(x => heard.includes(x))) && !tokens[n].flat().some(t => sounds(t).some(x => heard.includes(x))));
      return all.size ? { exact, all, ...((thin || seam) && { soft: true }) } : null;
    };
    const ownersOf = (i: number, inName = false): Found | null => {
      const w = all[i]; if (nobodys.has(w.raw)) return null; const key = norm(w.raw), indian = INDIAN.test(w.raw), big = large(w.raw), common = EVERYDAY.has(key) || COMMON.has(key) || NOBODY.has(key);
      const free = OF_A_CLASS.has(key) && (indian || !big || starts(i)); let found = free ? null : look(w.raw), to = w.to, soft = false, doer = false;
      if (free) { const exact = new Set(written.get(key)); if (!exact.size) return null; found = { exact, all: exact }; }
      // Up to three endings, one behind the other: "ashajiko", "आशाजीको".
      const cutOff = (raw: string, times: number): void => { for (const e of indian ? JOINED : ['s', ...JOINED_LATIN]) if (!found && !OF_A_CLASS.has(key)) { const at = indian ? endingWritten(raw, e) : norm(raw).endsWith(e) ? raw.length - e.length : -1, stem = raw.slice(0, Math.max(at, 0)); if ([...stem].length < 2) continue; found = look(stem); if (found) to = w.from + stem.length; else if (times) cutOff(stem, times - 1); if (found && couldBeNamed(raw, e) && !(raw === w.raw && ((e === 'ની' && OF_HER.test(text.slice(w.to))) || (e === 'ના' && OF_HIS.test(text.slice(w.to)))))) soft = true; } };
      if (!found) cutOff(w.raw, 2);
      // Gujarati writes the doer's -એ as a sign on the last letter: "કબીરે", "રેહાને". On a short name or a word it is asked; in Hindi letters the word is only compared with first names, further down.
      if (!found && !common && /\u0AC7$/.test(w.raw)) { const stem = w.raw.slice(0, -1); found = [...stem].length > 1 ? look(stem) : null; doer = !!found; if (found) soft = sound(stem).length < 4 || alsoWord(stem); }
      // A word of a class is judged by where it stands, every other one by itself alone: that answer holds wherever it comes again.
      if (!found) { if (!OF_A_CLASS.has(key)) nobodys.add(w.raw); return null; }
      if ((doer || to < w.to) && /ને$/u.test(w.raw) && !w.raw.endsWith('નને')) {
        const other = look(w.raw.slice(0, doer ? -2 : -1)); if (other) found = { exact: new Set([...found.exact, ...other.exact]), all: new Set([...found.all, ...other.all]) };
        const toHim = !doer && I_DID.test(text.slice(0, w.from)); if ((other && !toHim) || (!toHim && !(doer ? DOES_IT_GU.test(text.slice(w.to)) || TO_A_THING.test(text.slice(w.to)) : GETS.test(text.slice(w.to)))) || (doer && I_DID.test(text.slice(0, w.from)))) soft = true;
      }
      // "રાજની બેગ" is Raj's bag, also where a Rajni is in the class.
      if (to === w.to && !doer && /[\u0A80-\u0AFF]ન[ીા]$/u.test(w.raw) && bones(sound(w.raw.slice(0, -2))).replace(/[aeiou]/g, '').length > 1) soft = true;
      const hit = { ...found, to, soft: soft || !!found.soft }; if (!common || (inName && (big || indian))) return hit;
      if ((big && MONTHS.has(key) && after(i, BEFORE_TIME)) || !(follows(i, PEOPLE_DO) || (big && !starts(i)) || (big && follows(i, AND)))) return { ...hit, doubt: true }; return hit;
    };
    const labels: string[] = [];
    const swap = (from: number, to: number, kids: number[], sure: boolean, rest = '', spelled = false, listed = false, word = false, guess = false) => { const label = labelFor(kids, sure, text.slice(from, to), spelled, listed, word, guess); if (!labels.includes(label)) labels.push(label); swaps.push({ from, to: to + rest.length, put: label + (/^s$/i.test(rest) ? "'s" : rest ? ` ${rest}` : '') }); };
    const kidsOf = (who: ReadonlySet<number>) => [...who].filter(isKid).sort((a, b) => a - b);
    for (const m of text.matchAll(SPACED)) { const raw = m[0].replace(/[^\p{L}\p{M}]/gu, ''), f = raw.length > 2 && !swaps.some(s => m.index < s.to && s.from < m.index + m[0].length) ? look(raw) : null; if (f) swap(m.index, m.index + m[0].length, kidsOf(f.all), false, '', false, true); }
    all = all.filter(w => !swaps.some(s => w.from < s.to && s.from < w.to));
    for (let i = 0; i < all.length; i++) {
      const w = all[i], found = ownersOf(i);
      if (!found) {
        if ([...w.raw].length < 3) continue; const key = norm(w.raw); if (OF_A_CLASS.has(key) || NOBODY.has(key) || nobody.has(key) || EVERYDAY.has(key) || COMMON.has(key)) continue;
        if (/^(?:ने|ne)$/i.test(all[i + 1]?.raw ?? '') && beside(i + 1) && !DOER.has(w.raw.normalize('NFC').toLowerCase())) { swap(w.from, w.to, nearly(w.raw), false); continue; }
        const stem = /^(.+?)(?:ને|એ|ે|(?<!ा)ने|े)$/u.exec(w.raw)?.[1] /* "मिलाने" is a verb */, offered = stem ? nearly(stem) : []; if (offered.length) { swap(w.from, w.to, offered, false); continue; }
        const near = almost(w.raw); if ((INDIAN.test(w.raw) || !large(w.raw)) && !near) continue;
        // Reads like a name that is not on the list.
        const mid = !starts(i), pair = i + 2 < all.length && follows(i, AND) && large(all[i + 2].raw), row = mid && /^,\s*$/.test(text.slice(all[i - 1].to, w.from)) && (follows(i, AND) || text[w.to] === ',');
        if (near || follows(i, PEOPLE_DO) || pair || row || (mid && after(i, BEFORE_PEOPLE))) swap(w.from, w.to, [], false);
        continue;
      }
      let { exact, all: who, to, doubt = false, soft = false } = found, stranger = i > 0 && TITLES.has(norm(all[i - 1].raw)) && /^\.? $/.test(text.slice(all[i - 1].to, w.from)); const from = w.from, start = i, said = [{ raw: text.slice(w.from, to), rest: text.slice(to, w.to) }];
      while (to === all[i].to && beside(i + 1)) {
        const more = ownersOf(i + 1, true); if (!more) break; const both = new Set([...who].filter(n => more.all.has(n)));
        if (!both.size) { // "Rehan Shah", where Rehan is a Khan: somebody else.
          // "Rehan Mira ko maar raha tha": two children of the academy side by side, no surname (P314).
          if (!callNames.has(norm(all[i + 1].raw)) && text.slice(all[i].to, all[i + 1].from) === ' ' && large(all[i].raw) && large(all[i + 1].raw) && !INDIAN.test(all[i].raw)) { stranger = true; to = more.to; i++; } break; }
        who = both; doubt = false; exact = new Set([...exact].filter(n => more.exact.has(n))); to = more.to; i++; said.push({ raw: text.slice(all[i].from, to), rest: text.slice(to, all[i].to) });
      }
      // "Mohammed Rehan", "Rehan S": another large word right beside it may make it somebody else.
      const strange = (n: number) => { const x = all[n]?.raw ?? ''; return !!x && !INDIAN.test(x) && large(x) && !NOBODY.has(norm(x)) && !COMMON.has(norm(x)) && !OF_A_CLASS.has(norm(x)) && !IN_FRONT.has(norm(x)); };
      const kids = kidsOf(who), alone = kids.length === 1 && !(beside(i + 1) && strange(i + 1)) && !(beside(start) && strange(start - 1)), behind = text.slice(to), next = norm(all[i + 1]?.raw ?? ''), person = /^['’]s(?!\p{L})/u.test(behind) || /^\s*(?:ko|ne)(?!\p{L})/iu.test(behind) || (/^\s+$/.test(text.slice(to, all[i + 1]?.from ?? to)) && (IS_DOING.has(next) || DID.has(next) || /^[a-z]{2,}ed$/.test(next))) || (start > 0 && !starts(start) && TO_PERSON.has(norm(all[start - 1].raw))), sure = alone && certain(kids[0], said, person && !MONTHS.has(norm(w.raw)));
      // A word that is also a name: only where it stands like one. "Khushi se", "khushi ki baat" is joy. And a name spelled as that of a child of another class is that child's.
      const asWord = said.some(s => alsoWord(s.raw)) && ((doubt && !(large(w.raw) && /^['’]s(?!\p{L})/u.test(text.slice(to))) && !(starts(start) && large(w.raw) && i + 1 < all.length && !starts(i + 1) && (DID.has(next) || /^[a-z]{2,}ed$/.test(next)))) || next === 'se' || next === 'से' || /^(?:baat|बात)$/.test(norm(all[i + 2]?.raw ?? '')));
      if (!soft && kids.length === 1 && said.length === 1 && loosely(said[0].raw, kids[0])) { soft = true; kids.push(...rivals(said[0].raw).filter(n => !kids.includes(n))); kids.sort((a, b) => a - b); }
      const likely = !soft && alone && !stranger && !asWord && !(exact.size && !kids.some(k => exact.has(k))); swap(from, to, stranger ? [] : kids, sure && likely, !INDIAN.test(all[i].raw) ? text.slice(to, all[i].to) : '', !doubt && kids.some(k => exact.has(k)), true, doubt && !stranger && !likely && isWord(w.raw), likely);
    }
    swaps.sort((a, b) => a.from - b.from); let out = '', at = 0; const places: { from: number; to: number; a: number; b: number }[] = [];
    for (const s of swaps) { out += text.slice(at, s.from); places.push({ from: out.length, to: out.length + s.put.length, a: s.from, b: s.to }); out += s.put; at = s.to; }
    out += text.slice(at);
    const point = (n: number, end: boolean) => { let shift = 0; for (const p of places) { if (n >= p.to) shift = p.b - p.to; else { if (n > p.from) return end ? p.b : p.a; break; } } return n + shift; };
    return { text: out, labels, back: (from, to) => [point(from, false), point(to, true)] };
  }
  const labelsIn = (t: string) => [...new Set([...t.matchAll(LABEL)].map(m => m[0]))];
  /** The labels are taken out first; what is then still a name was not given to the service: read from a shirt, or invented. */
  const strays = (t: string, also?: string): boolean => {
    const bare = t.replace(LABEL, '-'), h = hide(bare); if (h.labels.some(l => { const w = byLabel.get(l)!; return w.listed && !w.word && !(AS_WORD.has(w.said)); })) return true; if (also === undefined) return false;
    const given = new Set(cut(also).map(w => norm(w.raw))), all = cut(bare), first = all[0], then = all[1]?.raw ?? '';
    // "Zubin waits": a first word nobody said, in front of what somebody does.
    if (first && large(first.raw) && [...first.raw].length > 2 && !given.has(norm(first.raw)) && !NOBODY.has(norm(first.raw)) && !COMMON.has(norm(first.raw)) && !/(?:ed|ing|s|ly)$/.test(first.raw) && !DID.has(norm(first.raw)) && (PEOPLE_DO.has(then) || /^[a-z]{3,}[^s\W]s$/.test(then)) && /^\s$/.test(bare.slice(first.to, all[1].from))) return true;
    return all.some((w, i) => i > 0 && !/[.!?:\n]/.test(bare.slice(all[i - 1].to, w.from)) && [...w.raw].length > 2 && w.raw[0] !== w.raw[0].toLocaleLowerCase() && !given.has(norm(w.raw)) && !NOBODY.has(norm(w.raw)));
  };
  const mate = (l: string, safety = false, person = false): string => { const w = byLabel.get(l); return !w ? 'a child' : (w.word && !person && (safety || w.verb || (!large(w.said) && !INDIAN.test(w.said)))) || (!w.ids.length && (w.word || (!w.listed && (safety || ROLE.test(w.said.trim().normalize('NFC')))))) ? w.said : 'a classmate'; };
  return { hide, strays, labelsIn, mate, who: l => byLabel.get(l) ?? null, show: (t, as) => t.replace(LABEL, l => as(l) ?? 'a child'), name(l) {
    const i = children.findIndex((_c, n) => l === labelOf(n)), who = byLabel.get(l); if (!who) return null; if (i < 0) return who.said;
    const full = children[i].names[0] ?? '', first = cut(full)[0]; return first && firsts.filter(f => f === firsts[i]).length === 1 ? full.slice(0, first.to).trim() : full;
  } };
}
