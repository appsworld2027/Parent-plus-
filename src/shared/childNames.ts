// THE rule for "does this text name a child?" (V6-R-26, AGENTS.md A8). Every way words can reach a group or another child's parent uses it: feedback, voice review, class messages,
// cancel, move and put-back notices, the month card. The database holds the same rule (supabase/candidates/202612231930_v6_child_names.sql); tests/child-names-db.test.ts runs one corpus through both.
// Any part of a name of 2 letters or more counts, as a whole word: "S. Anand" is "Anand", "Om" is a name. Accents, look-alike letters and capitals make no difference, in any script.
// The normal ways to write one name are one name: with or without its space, hyphen or apostrophe, and in Indian scripts whichever length of vowel, dot or nasal sign (202612231997).
// What only looks like a name, by its sound also in another script, is asked: namesIn (202612251000, docs/product/coach-v6/05-DECISIONS.md section 19). Not found: nicknames. The coach is shown the word of their own text, never a name that is not in it.
import { plainClassName } from './classWords';
import { ENGLISH_NAMES } from './englishNames';
import { SEPARATOR_RANGES, foldText, joinSingleLetters, nameKey } from '../coachpage/fold';

const SEP = SEPARATOR_RANGES.map(([a, b]) => `\\u{${a.toString(16)}}-\\u{${b.toString(16)}}`).join('');
const SPLIT = new RegExp(`[${SEP}]+`, 'u');
/** Small words every sentence needs. As a name ("An", "Will", "May") they count only with a capital: otherwise a class with a Will could never be written "we will draw". Same list in the database. */
export const SMALL_WORDS: readonly string[] = 'am an and are as at be but by can did do for from go had has have he her him his how if in is it its let may me my no not of off oh ok on or our out she so than that the them then they this to too up us was we were what when who why will with yes you your'.split(' ');
const SMALL = new Set(SMALL_WORDS);
// One form for the spellings that vary: a long i or u for a short one (अदिति, अदितीचा), no dot under a letter (ज़ोया, जोया), one nasal sign (आँचल, नन्दिनी), and a Malayalam last letter as it stands before an ending (അരുൺ, അരുണിന്റെ). Same steps in the database (name_canon).
const SHORT = 'िुিুਿੁિુିୁ', LONG = 'ीूীূੀੂીૂୀୂ', DOTS = /[\u093C\u09BC\u0A3C\u0ABC\u0B3C\u0CBC]/g, CHILLU: Record<string, string> = { 'ൺ': 'ണ്', 'ൻ': 'ന്', 'ർ': 'ര്', 'ൽ': 'ല്', 'ൾ': 'ള്', 'ൿ': 'ക്' };
const LENGTHS = new RegExp(`[${SHORT}]`, 'g');
export const canon = (w: string) => w.replace(/ৎ/g, 'ত্').replace(/[ॲऍ]/g, 'अॅ').replace(/ऑ/g, 'आॅ').replace(/ஶ/g, 'ஸ').replace(/[ऩऱऴ]/g, c => ({ 'ऩ': 'न', 'ऱ': 'र', 'ऴ': 'ळ' })[c]!).replace(DOTS, '').replace(LENGTHS, c => [...LONG][[...SHORT].indexOf(c)]).replace(/ँ/g, 'ं').replace(/[ङञणनम]्(?=[क-ह])/g, 'ं').replace(/[ൺൻർൽൾൿ]/g, c => CHILLU[c]);
/** Endings written onto a name in Hindi and Marathi, Gujarati, Bengali, Punjabi and Odia. For a name of two letters, and for words that only stand side by side, only these count: "मी" is not found in "मीठा", nor "मनन" in "मन नहीं". Same list in the database. */
export const ENDINGS: readonly string[] = 'ने को का की के से में पर ला चा ची चे च्या नी जी ને ના ની નો નું નાં માં થી પર એ কে ের তে ਨੂੰ ਨੇ ਦਾ ਦੇ ਦੀ ਦੀਆਂ ਤੋਂ ਨਾਲ କୁ ର ଙ୍କ ଙ୍କୁ ଙ୍କର ରେ'.split(' ').map(canon);
/** More words written onto a name or a common word (सईसाठी, रंगांचं). Same list in the database. */
export const TAILS: readonly string[] = 'ना साठी सोबत सह शी हून त चं ही तील मध्ये वर कडे कडून पासून ं ंनी ंना ंचा ंची ंचे ंच्या ंत ंसाठी ों ओं यों માટે સાથે એ ઓ ઓને ઓની માં રા গুলি গুলো র ে ਾਂ ਵਾਸਤੇ ਲਈ கள் களை க்கு ுக்கு ை யை ில் உடன் ுடன் లు లో కి కు ని ను ಗಳು ಗೆ ಅನ್ನು ಯನ್ನು ಯಲ್ಲಿ ങ്ങൾ ക്ക് ിൽ യിൽ യുടെ'.split(' ').map(w => canon(w.normalize('NFC')));
/** Ordinary words that start like a child's name (परीक्षा, परी). A word of this list, alone or with an ending, is no child, unless it is the name itself, alone or with an ending. When a word is missing here the text is
 *  refused and the coach rewords it: never the other way round. Do not add a word that is itself a common name. Same list in the database. */
export const ORDINARY: readonly string[] = ('नहीं नाही मीठा मीठी मीठे रंगीत रंगीन रंगवणे रंगवले रंगवला रंगवली रंगवा रंगकाम रंगमंच रंगोली रंगबिरंगी रंगीबेरंगी राजा राज्य राजधानी रामायण देवता देवनागरी जयंती नीला नीली नीले हरा हरे रवा तारे तारों तारीख परीक्षा परिवार परिणाम परिचय परिसर परे सोने सोनेरी आशीर्वाद '
  + 'नवीन वर्षा फुले फुलं फुलपाखरू तनाव पलकें वेदना हरेक अनुभव अनुसार अनुस्वार अभिभावक अभिव्यक्ति रेखाएँ अनुवाद अनुशासन अनुमति अनुमान मनुष्य कविता अभिनय अभिनंदन अभिमान अभिप्राय करना करनी करने करणे करण्यास करण्याचा करण्यासाठी सूर्यनमस्कार सूर्यास्त सूर्योदय कलाकार कलाकृति कलाकारी नवरात्र नवरात्रि नवा नवी नवे मनापासून मनोरंजन मनपसंद मनसे धन्यवाद धनुष शिवाय शिवण शिवणकाम '
  + 'दिनांक दिनचर्या जाना जाने जानकारी जानवर जानता जानते जानती जानेवारी मानना मानते मानसिक गाना गाने गाणे गाणी सुरू सुरुवात सुरक्षा सुरक्षित सुरेख प्रेमळ आनंदी शुभेच्छा शुभकामना शुभकामनाएं शुभारंभ विजयी विजयादशमी गणपती गणित गणना बालक बालवाडी रीतीने चित्रे चित्रों चित्रकला चित्रपट गीते गीतों रेखीव रेखाटन रेखांकन रेखाचित्र '
  + 'छायाचित्र वर्षे वर्षों वर्षी निशाण दिशेने आभार आभारी सारे सारी सारांश माहिती माहित शानदार नमस्कार नमस्ते आयुष्य आयुर्वेद ईश्वर यशस्वी विद्यार्थी विद्यार्थ्यां विद्यार्थिनी विद्यार्थियों विद्यालय साईकिल '
  + 'રંગીન રંગબેરંગી રાજા રાજ્ય રામાયણ જયંતી તારીખ તારો તારી તારે પરીક્ષા પરિવાર પરિણામ ધન્યવાદ નવરાત્રી નવું નવી નવા નવો આભાર આભારી સૂર્યનમસ્કાર વિદ્યાર્થી વિદ્યાલય કલાકાર કવિતા અનુભવ અભિનય અભિનંદન દિવસ મનોરંજન મનપસંદ આનંદી ગણિત ચિત્રકામ ચિત્રો '
  + 'রাজা রাজ্য তারিখ তারপর পরীক্ষা পরিবার পরিষ্কার ধন্যবাদ মনে মনোযোগ অনুষ্ঠান অনুশীলন অভিনয় অভিনন্দন অনুভব কবিতা রঙিন গণিত নতুন আনন্দে জয়ন্তী নববর্ষ দিনটি '
  + 'ਰਾਜਾ ਰਾਜ ਧੰਨਵਾਦ ਮਨਪਸੰਦ ਰੰਗੀਨ ਪਰਿਵਾਰ ਤਾਰੀਖ ਤਾਰੇ ਨਵਾਂ ਨਵੀਂ ਨਵੇਂ ਕਵਿਤਾ ਅਨੁਭਵ ਗਣਿਤ ଧନ୍ୟବାଦ ପରୀକ୍ଷା ପରିବାର ରଙ୍ଗୀନ ରାଜା ତାରିଖ କବିତା ଗଣିତ '
  + 'மணிநேரம் கவிதை இனிமேல் இனிய இனிப்பு இனிமை அன்புடன் அருமை அருமையாக அருமையான அருகில் ராஜா ధన్యవాదాలు ధన్యవాదములు కవిత కవితలు అనుభవం రంగులు మనస్సు మనసు తారీఖు '
  + 'भूमिका भूमिके जीतने जीतना महीने महीना महिने महिना दिशाओं दिशा निशाना निशाने மணிக்கு மணி മണിക്ക് ' // begins with a name, or a name with an ending: then it is asked, not refused
  + 'ಧನ್ಯವಾದ ಪರೀಕ್ಷೆ ಪರಿವಾರ ರಾಜ್ಯ ರಂಗೋಲಿ ಮನೆ ಮನೆಯ ಕವಿತೆ ಅನುಭವ ಅಭಿನಯ ತಾರೀಖು പരീക്ഷ കവിത രാജ്യം മനസ്സ് മണിക്കൂർ അനുഭവം അഭിനയം').split(' ').map(w => canon(w.normalize('NFC')));
/** English words of a sentence that make a name side by side ("a good win", Goodwin). In small letters two of them are no child. Same list in the database. */
export const PLAIN_ENGLISH: readonly string[] = 'all ball bell big bow bright car card child day door face fair fall field fire free game god gold good green hall hand happy hard heart hill home hop ink jump kind king land light long love low man mark men mill moon new nice old one pen pet place play queen rain red ring rock rose run sand sea sing slow small son song star step stone sun sweet tall time ton town tree two wall water way week well win wind wise wood word work worth year young'.split(' ');
const PLAIN = new Set(PLAIN_ENGLISH);
/** Everyday English words that common names begin (Sai, Sam, Parth, Bala, Dev). None is a name; they are not asked about. Same list in the database. */
export const EVERYDAY_ENGLISH: readonly string[] = 'said same sample part parts party partner partners balance balanced balances develop develops developed developing development device devices send sent bed monday tuesday wednesday thursday friday saturday sunday january february march april june july august september october november december'.split(' ');
const EVERYDAY = new Set(EVERYDAY_ENGLISH);
/** The days of the week, as far as every form of the word begins the same: रविवार is no child called रवि. In Indian scripts only; "Sunday" holds no name. Same list in the database. */
export const WEEKDAYS: readonly string[] = ('सोमवार मंगलवार मंगळवार बुधवार गुरुवार बृहस्पतिवार वीरवार शुक्रवार शनिवार रविवार इतवार सोमबार मंगलबार बुधबार बिहीबार शुक्रबार शनिबार आइतबार સોમવાર મંગળવાર બુધવાર ગુરુવાર શુક્રવાર શનિવાર રવિવાર '
  + 'সোমবার মঙ্গলবার বুধবার বৃহস্পতিবার শুক্রবার শনিবার রবিবার সোমবাৰ মঙলবাৰ মঙ্গলবাৰ বুধবাৰ বৃহস্পতিবাৰ শুক্ৰবাৰ শনিবাৰ দেওবাৰ ৰবিবাৰ ਸੋਮਵਾਰ ਮੰਗਲਵਾਰ ਬੁੱਧਵਾਰ ਬੁਧਵਾਰ ਵੀਰਵਾਰ ਸ਼ੁੱਕਰਵਾਰ ਸ਼ਨੀਵਾਰ ਸ਼ਨਿੱਚਰਵਾਰ ਐਤਵਾਰ ସୋମବାର ମଙ୍ଗଳବାର ବୁଧବାର ଗୁରୁବାର ଶୁକ୍ରବାର ଶନିବାର ରବିବାର '
  + 'திங்கட்கிழமை திங்கள்கிழமை செவ்வாய்க்கிழமை புதன்கிழமை வியாழக்கிழமை வெள்ளிக்கிழமை சனிக்கிழமை ஞாயிற்றுக்கிழமை సోమవార మంగళవార బుధవార గురువార శుక్రవార శనివార ఆదివార రవివార ಸೋಮವಾರ ಮಂಗಳವಾರ ಬುಧವಾರ ಗುರುವಾರ ಶುಕ್ರವಾರ ಶನಿವಾರ ಭಾನುವಾರ ರವಿವಾರ '
  + 'തിങ്കളാഴ് ചൊവ്വാഴ് ബുധനാഴ് വ്യാഴാഴ് വെള്ളിയാഴ് ശനിയാഴ് ഞായറാഴ്').split(' ').map(w => canon(w.normalize('NFC')));
const VOWEL_SIGN = /^[\u093E-\u094C\u09BE-\u09CC\u0A3E-\u0A4C\u0ABE-\u0ACC\u0B3E-\u0B4C\u0BBE-\u0BCC\u0C3E-\u0C4C\u0CBE-\u0CCC\u0D3E-\u0D4C]$/;
/** In front of a word of an Indian script that only stands side by side in the text (दिन कर). */
const GLUED = '\u0002';
const joinedOn = (rest: string) => TAILS.includes(rest) || ENDINGS.includes(rest) || (rest[0] === 'ा' && (ENDINGS.includes(rest.slice(1)) || TAILS.includes(rest.slice(1))));
/** An ordinary word, alone or with an ending. */
const isOrdinary = (word: string) => ORDINARY.some(o => word.startsWith(o) && (word === o || joinedOn(word.slice(o.length))));
const memories: (() => void)[] = [];
/** Remembers what a word gives: the names of an academy come back in every text. Only for functions of the word alone. */
function remembered<T>(work: (key: string) => T): (key: string) => T {
  const kept = new Map<string, T>(); memories.push(() => kept.clear());
  return key => { const hit = kept.get(key); if (hit !== undefined || kept.has(key)) return hit as T; const made = work(key); if (kept.size >= 5000) kept.clear(); kept.set(key, made); return made; };
}
/** A name as it stands before an ending: without its last virama, or with the m that a nasal sign becomes. */
const stemsOf = remembered((name: string): string[] => [name, name.replace(/[\u094D\u09CD\u0A4D\u0ACD\u0B4D\u0BCD\u0C4D\u0CCD\u0D4D\u0DCA]$/, ''), name.replace(/ം$/, 'മ').replace(/ం$/, 'మ').replace(/ಂ$/, 'ಮ'), ...(letters(name) >= 4 ? [name.replace(/[\u0902\u0A02\u0A82]$/, '')] : [])].filter(s => letters(s) >= 2));
/** How a word of an Indian script is this name: 2, the name alone or with a known ending (मीराने, மீராவின்); 1, a word that starts with it (सईसाठी, ધ્રુવે, आरवी), or has another vowel at its end (सीतेसोबत); 0, not. When in
 *  doubt it is the name: the coach can reword, a name that was read cannot be taken back (P125, 24 Dec, provisional). Same in the database (name_form). */
function form(said: string, name: string): 0 | 1 | 2 {
  const glued = said[0] === GLUED, word = glued ? said.slice(1) : said;
  if (word === name) return 2;
  const stems = stemsOf(name);
  const turned = letters(name) >= 3 && VOWEL_SIGN.test(name.slice(-1)) && word.startsWith(name.slice(0, -1)) && VOWEL_SIGN.test(word[name.length - 1] ?? '') ? word.slice(name.length) : null;
  const whole = (rest: string) => (glued ? ENDINGS.includes(rest) || (rest[0] === 'ा' && ENDINGS.includes(rest.slice(1))) : joinedOn(rest));
  if (stems.some(s => word.startsWith(s) && word !== s && whole(word.slice(s.length))) || (/[\u0900-\u097F]ा$/.test(name) && word[name.length - 1] === 'े' && turned && whole(turned))) return 2;
  if (glued || (turned === null && !stems.some(s => word.startsWith(s)))) return 0;
  return WEEKDAYS.some(d => word.startsWith(d)) || isOrdinary(word) ? 0 : 1;
}
const written = (word: string, name: string) => form(word, name) > 0;
/** The date as the app itself writes it into a notice ("Wed 5 May"): a child called May is not named by it. */
const APP_DATE = /\b(?:Mon|Tue|Wed|Thu|Fri|Sat|Sun),? (\d{1,2}) (?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sept?|Oct|Nov|Dec)\b/g;
const letters = (s: string) => [...s].length;
const split = (s: string) => s.split(SPLIT).filter(Boolean);
// In Indian and neighbouring scripts a vowel sign makes the name (आरव and आरवी are two children), and the shared key drops signs: these words are compared as they are written.
const AS_WRITTEN = new RegExp(`[^${SEP}]*[\\u0900-\\u109F\\u1780-\\u17FF][^${SEP}]*`, 'gu');
const INDIAN = /[\u0900-\u109F\u1780-\u17FF]/, DEVANAGARI = /[\u0900-\u097F]/;
const UNSEEN = /[\u0001-\u0008\u000E-\u001F\u007F-\u0084\u0086-\u009F\u00AD\u034F\u061C\u115F\u1160\u17B4\u17B5\u180B-\u180F\u200B-\u200F\u202A-\u202E\u2060-\u206F\u3164\uFE00-\uFE0F\uFEFF\uFFA0\u{E0000}-\u{E0FFF}]/gu, SPACES = /[\u0085\u00A0\u1680\u2000-\u200A\u2028\u2029\u202F\u205F\u3000]/g;
/** Without the marks nobody sees, and with one kind of space. Same in the database (name_tidy). */
const tidy = (s: string) => s.replace(UNSEEN, '').replace(SPACES, ' ').replace(MIXED, '$& ');
/** A Latin word with letters of another script written straight onto it, or the other way round: "Rohanने" is Rohan and an ending (QA-DEF-13580). Not Greek or Cyrillic: their letters are read as the Latin ones they look like. */
const LATIN = 'A-Za-z\\u00C0-\\u024F\\u1E00-\\u1EFF', OTHER = '\\u0590-\\u109F\\u1780-\\u17FF\\u3040-\\u30FF\\u3400-\\u9FFF\\uAC00-\\uD7AF';
const MIXED = new RegExp(`[${LATIN}][\\u0300-\\u036F]*(?=[${OTHER}])|[${OTHER}](?=[${LATIN}])`, 'gu');
/** Letters that have capitals: Latin, Greek, Cyrillic, Armenian and the like. In any other script a word counts as it stands. */
const CASED = /[A-Za-z\u00C0-\u02AF\u0370-\u03FF\u0400-\u052F\u0531-\u0587\u10A0-\u10CF\u13A0-\u13FD\u1C80-\u1CBF\u1D00-\u1DBF\u1E00-\u1FFF\u2C00-\u2D2F\uA640-\uA7FF\uAB30-\uABBF\uFB00-\uFB17]/, AHEAD = new RegExp(`^[${SEP}]+`, 'u');
const capital = (w: string) => { const c = [...w.replace(AHEAD, '')][0] ?? ''; return c !== c.toLowerCase(); }, caseless = (w: string) => !CASED.test(w) && /[^0-9]/.test(w);
/** The words of a text, in order, each in the one form names are compared in; and the words that dotted or spaced letters make (A a r a v). */
function wordsOf(text: string): { order: string[]; joined: string[] } {
  const raw = text.normalize('NFC').toLowerCase(), order: string[] = [], joined: string[] = []; let from = 0;
  const plain = (s: string) => { if (split(s).length || /\S/.test(s)) { const key = nameKey(s); order.push(...split(key)); joined.push(...split(joinSingleLetters(key))); } };
  for (const m of raw.matchAll(AS_WRITTEN)) { plain(raw.slice(from, m.index)); order.push(canon(m[0])); from = m.index + m[0].length; }
  plain(raw.slice(from)); return { order, joined };
}
// Words side by side that make one ("Sai Ram", Sairam). `min`: letters each must have in an Indian script; two in any other. Never across what stands between two children, never with a number, a small word or an ending: "a run" is not Arun.
const joinable = (w: string, min: number) => letters(w) >= (INDIAN.test(w) ? min : 2) && !w.includes('\u0001') && !/^[0-9]+$/.test(w) && !SMALL.has(w) && !ENDINGS.includes(w);
function runsOf(words: string[], min: number): string[] {
  const out: string[] = [];
  for (let i = 0; i < words.length; i++) for (let j = i, run = ''; j < i + 3 && j < words.length && joinable(words[j], min); j++) { run += words[j]; if (j > i) out.push(run); }
  return out;
}
/** The same in small letters ("sai ram"), in scripts that have no vowel signs of their own: not when both are ordinary English words. */
function lowRunsOf(words: string[]): string[] {
  const out: string[] = [], fits = (w: string | undefined) => !!w && !INDIAN.test(w) && joinable(w, 2);
  for (let i = 0; i + 1 < words.length; i++) if (fits(words[i]) && fits(words[i + 1]) && !(PLAIN.has(words[i]) && PLAIN.has(words[i + 1]))) out.push(words[i] + words[i + 1]);
  return out;
}
/** "Anne-Marie" and "D’Souza" closed up: Annemarie, DSouza. */
const closedUp = (text: string) => text.split(/\s+/).filter(w => /[^-'’][-'’][^-'’]/.test(w)).flatMap(w => wordsOf(w.replace(/[-'’]/g, '')).order);
const ARABIC = /[\u0600-\u06FF]/;
type Parts = { /** An Urdu name's part as written: its key folds letters into one. */ raws: Map<string, string>; keys: Set<string>; first: string | undefined; order: string[]; whole: string };
/** On a list these say which class, not who ("Riya Class 4"), unless the name starts with them. Same list in the database. */
export const LIST_WORDS: readonly string[] = ['class', 'batch', 'group', 'new'];
const NOT_NAMES = new Set(LIST_WORDS);
const known = new Map<string, Parts>();
memories.push(() => known.clear());
/** Signed out: no name stays in memory. */
export const forgetNames = () => memories.forEach(f => f());
function partsOf(name: string): Parts {
  const hit = known.get(name); if (hit) return hit;
  const plain = tidy(name), { order } = wordsOf(plain), closed = [...closedUp(plain), ...runsOf(order.filter(w => !NOT_NAMES.has(w)), 2)], isPart = (p: string) => letters(p) >= 2 && !/^[0-9]+$/.test(p), first = order.find(isPart);
  const raws = new Map(ARABIC.test(plain) ? plain.normalize('NFC').toLowerCase().split(SPLIT).filter(w => ARABIC.test(w)).map(w => [wordsOf(w).order.join(''), w] as const) : []);
  const parts = { raws, keys: new Set([...order, ...closed].filter(p => isPart(p) && (p === first || !NOT_NAMES.has(p)))), first, order, whole: order.join(' ') };
  if (known.size >= 2000) known.clear();
  known.set(name, parts); return parts;
}

/** Between two names in `own`: the children of one family, and each way a child's name is written. Every one is a name of its own, with its own first name (P266). Same in the database. */
export const AND = '\u0003';
type Own = { keys: Set<string>; firsts: Set<string | undefined>; orders: string[][]; whole: string; raws: Map<string, string> };
function ownOf(own: string): Own {
  const all = own.split(AND).filter(n => n.trim()).map(partsOf);
  return { keys: new Set(all.flatMap(p => [...p.keys])), firsts: new Set(all.map(p => p.first)), orders: all.map(p => p.order), whole: all.map(p => ` ${p.whole} `).join(AND), raws: new Map(all.flatMap(p => [...p.raws])) };
}

// The app's own opening of a notice, and what stands between two names that are two children ("Aarav, Dev"), not one ("Aarav Dev").
const OPENING = /^\s*(?:Class update|Holiday|Reminder):/, APART = '\u0001\u0001', BETWEEN = /[,;:!?()&/+|\n\r•–—।॥，。、]|\s-\s|(?<=[^\s.]{2})\.(?=\s|$)/g;
/** The words left when this child's own name, written in full (first name and then more of it), is taken out. */
function withoutOwn(order: string[], own: string[]): string[] {
  const ours = (w: string) => own.some(q => w === q || (INDIAN.test(w) && letters(q) >= 2 && written(w, q))), rest: string[] = [];
  for (let i = 0; i < order.length;) {
    let j = i; if (order[i] === own[0]) { j = i + 1; while (j < order.length && ours(order[j])) j++; }
    if (j - i >= 2) i = j; else rest.push(order[i++]);
  }
  return rest;
}

/** A child of the list. One who has left is named only by a word with a capital, where the script has capitals: else "a joy to teach" could never be written again (P125, provisional). */
export type ChildName = string | { name: string; left?: boolean };
// How the coach writes a child typed in another script (src/shared/ownSpelling.ts): by child and script. A name like the typed one.
const spelt = new Map<string, Map<string, string>>(), listed = new Map<string, string[]>(); memories.push(() => { spelt.clear(); listed.clear(); });
/** `academy`: these are all its answers, and replace the ones known before. */
export function knowSpellings(said: readonly { student: string; script: string; written: string | null }[], academy?: string): void {
  if (academy !== undefined) { listed.get(academy)?.forEach(s => spelt.delete(s)); listed.set(academy, [...new Set(said.map(s => s.student))]); listed.get(academy)!.forEach(s => spelt.delete(s)); }
  for (const { student, script, written } of said) { const mine = spelt.get(student) ?? new Map<string, string>(); if (written) mine.set(script, written); else mine.delete(script); spelt.set(student, mine); }
}
const spellingsBy = (id: string | undefined) => (id ? [...(spelt.get(id)?.values() ?? [])] : []);
/** Is this word the first name itself, as the rule hears it? Not a middle name written alone, a last name written first, or a whole name joined by a sign (P266). */
const isFirst = (name: string, word: string): boolean => { if (/[-.'\u2019]/.test(word)) return false; const r = namesIn(word, [name]); return r.certain || r.ask.length > 0; };
const firstWord = (name: string) => nameWords(name)[0];
const nameWords = (name: string) => name.normalize('NFC').trim().toLowerCase().split(/\s+/), hears = remembered((both: string) => { const [name, word] = both.split('\n'); return isFirst(name, word); });
/** What of `written`, the way to write the child typed as `theirs`, is as well a word of the name `mine`: '' or a name of its own, first name first. Only a word typed exactly the same in both names is shared: Amit is not Ameet (P307,
 *  QA-DEF-14908). A first name is lent to a first name and a later word to a later one (a first name that is this child's last name stays the other child's). Words are matched by their place: as many written as typed, in the same
 *  order or, where that finds nothing, last name first; with another number only the first. Not lent: a written word that can be another word of their name, or (`taken`) a third child's first name. Same in the database (names_lent). */
function lentBy(mine: string, theirs: string, written: string, taken: (w: string) => boolean): string {
  const own = nameWords(mine), typed = nameWords(theirs), words = nameWords(written), n = words.length, heard = (w: string, name: string) => hears(`${name}\n${w}`), firsts: string[] = [], later: string[] = [];
  const at = typed.map((p, j) => own.findIndex((q, k) => (k === 0 || j > 0) && q === p)); if (at.every(k => k < 0)) return '';
  const only = typed.filter((_, j) => at[j] < 0);
  const lend = (w: string, j: number, turned: boolean) => {
    if (at[j] < 0 || !heard(w, typed[j]) || only.some(p => (turned || p[0] === typed[j][0]) && heard(w, p))) return;
    if (!(j === 0 && at[0] === 0 && !turned) && taken(w)) return; // the first word of a namesake is lent as before (QA-DEF-13779)
    (at[j] === 0 ? firsts : later).push(w);
  };
  if (n !== typed.length) lend(words[0], 0, false); else { words.forEach((w, i) => lend(w, i, false)); if (!firsts.length && !later.length) words.forEach((w, i) => lend(w, n - 1 - i, true)); }
  return firsts.length ? [...firsts, ...later].join(' ') : later.length ? [own[0], ...later].join(' ') : '';
}
/** The child a note is about: every way their name is written is theirs. Also what another child's written name shares with theirs, in letters nobody wrote this child in: Riya Das is रिया when Riya Shah is (QA-DEF-13779), and
 *  Kiran Patel is पटेल when Riya Patel is (QA-DEF-13794). Same in the database (child_own_name). */
export const ownNameOf = (child: { id?: string; name: string }, everyone: readonly { id?: string; name: string }[] = []): string => {
  const mine = child.id ? spelt.get(child.id) : undefined, others = everyone.filter(o => o.id && o.id !== child.id), first = firstWord(child.name), asked = new Map<string, boolean>(); let firsts: string[] | undefined;
  // First names of the others, typed and written; not of a namesake.
  const taken = (w: string) => { const hit = asked.get(w); if (hit !== undefined) return hit; firsts ??= [...new Set(others.filter(o => firstWord(o.name) !== first).flatMap(o => [o.name, ...spellingsBy(o.id)].map(firstWord)))]; const r = namesIn(w, firsts), is = r.certain || r.ask.length > 0; asked.set(w, is); return is; };
  const lent = others.flatMap(o => [...(spelt.get(o.id!) ?? [])].flatMap(([script, w]) => (mine?.has(script) ? [] : [lentBy(child.name, o.name, w, taken)])));
  return [child.name, ...spellingsBy(child.id), ...new Set(lent.filter(Boolean))].join(AND);
};
/** From rows that say when a child was archived. With an id also the coach's own spelling, as a name of its own. */
export const childNamesOf = (rows: readonly { id?: string; name: string; archived_at?: string | null; left?: boolean }[]): ChildName[] => rows.flatMap(r => [r.name, ...spellingsBy(r.id)].map(name => (r.left || r.archived_at ? { name, left: true } : name)));

/** The parts of a list of names, ready to be looked up. `wholes`: names of more than one word, by their first. `parts`: all but those of an Indian script, which a word can also begin with. */
type NameList = { parts: Set<string>; /** By their first letter: whatever begins with a name, or with what is left of it, has the same. */ indian: Map<string, string[]>; firsts: Set<string>; wholes: Map<string, string[]> };
const lists = new Map<string, { now: NameList; left: NameList | null }>(); memories.push(() => lists.clear());
/** What the names of a list are, as one word: a renamed or added child makes another. */
const idOf = (children: readonly ChildName[]) => children.map(c => (typeof c === 'string' ? `+${c}` : `${c.left ? '-' : '+'}${c.name}`)).join('\u0000');
function listOf(children: readonly ChildName[]) {
  const id = idOf(children), hit = lists.get(id); if (hit) return hit;
  const made = (names: string[]): NameList => {
    const all = [...new Set(names)].map(partsOf), keys = [...new Set(all.flatMap(p => [...p.keys]))], wholes = new Map<string, string[]>(), indian = new Map<string, string[]>();
    for (const p of keys) if (INDIAN.test(p)) indian.set(p[0], [...(indian.get(p[0]) ?? []), p]);
    for (const { order, whole } of all) if (whole.includes(' ')) wholes.set(order[0], [...(wholes.get(order[0]) ?? []), whole]);
    return { parts: new Set(keys.filter(p => !INDIAN.test(p))), indian, firsts: new Set(all.flatMap(p => p.first ?? [])), wholes };
  };
  const gone = children.flatMap(c => (typeof c !== 'string' && c.left ? [c.name] : [])), both = { now: made(children.flatMap(c => (typeof c === 'string' ? [c] : c.left ? [] : [c.name]))), left: gone.length ? made(gone) : null };
  if (lists.size >= 8) lists.delete(lists.keys().next().value!); lists.set(id, both); return both;
}

// "Will you bring crayons? May we start at 5?" beside a child called Will or May (QA-DEF-13540). The word is ordinary only where the sentence can hardly be read in another way: it opens the sentence, a subject and the plain form of a verb of
// the list follow, nothing behind them says something about somebody ("Will you know was sad?"), and a question mark ends it. Everything else is the child, as before. Same in the database (name_openings).
const r = String.raw, NO_LETTER = '(?![a-z])';
const VERBS = 'arrive|attend|be|begin|bring|buy|call|carry|change|check|choose|clean|click|close|collect|come|complete|confirm|continue|cook|cover|decide|do|draw|eat|end|fill|find|finish|follow|forget|get|give|go|happen|have|help|inform|invite|join|keep|last|learn|leave|look|make|meet|message|move|need|open|pack|paint|pass|pay|perform|pick|plan|play|practi[cs]e|prepare|print|rain|remember|reply|reschedule|return|run|send|share|show|sign|sing|sit|skip|sleep|speak|stand|start|stay|stop|submit|swim|take|talk|teach|tell|try|turn|update|use|visit|wait|walk|wash|watch|wear|work|write';
const ALSO = '(?: +(?:all|also|both|just|kindly|now|please|still))*', REST = r`(?:[^.!?\n\r]|\.[0-9])*`;
const PLAIN_VERB = `${ALSO} +(?:let +(?:me|us) +know|know(?= +(?:how|if|what|when|where|whether|which|who|why)${NO_LETTER})|${VERBS})`, OTHERS = '(?:they|everyone|everybody|anyone|anybody|someone|somebody|(?:all|any|both|each|some) +of +(?:them|us|you)|(?:our|the|this|your) +(?:batch|child|children|class|classes|daughter|family|hall|kids|lesson|session|show|son))';
/** "May you ..." is no question in English: it is said to May. And with "you" as the one asked, no second "you". */
const ASKED = r`(?:will +(?:you${PLAIN_VERB}(?!${REST}[^a-z]you${NO_LETTER})|(?:i|we|it|${OTHERS})${PLAIN_VERB}|there +be)|may +(?:i|we|${OTHERS})${PLAIN_VERB})${NO_LETTER}`;
/** As far as "if" or "know when": what follows has a subject of its own. */
const CLAUSE = r`(?:(?![^a-z](?:if|whether|know +(?:how|what|when|where|which|who|why))[^a-z])[^.!?\n\r]|\.[0-9])*`;
/** Said of somebody: with one of these words the sentence may be about the child. */
const SAID_OF = `(?:am|are|did|does|had|has|is|was|were|aren|didn|doesn|hadn|hasn|isn|wasn|weren|ate|began|broke|came|danced|drew|fell|felt|forgot|gave|got|hurt|left|lost|made|ran|said|sang|sat|slept|spoke|stood|threw|told|took|went|won|wrote|(?!(?:bed|feed|indeed|need|red|seed|shed|speed)${NO_LETTER})[a-z]+ed)${NO_LETTER}`;
/** The sentence starts again behind the question: it may have been said to the child ("Will you sing so nicely can you teach us?"). */
const AGAIN = `(?:[^a-z](?:can|could|don|may|shall|should|so|will|would|always|because|great|hard|never|nicely|well|[a-z]+(?:fully|antly))|[a-z0-9] +(?:and +|but +)?(?:he|i|she|they|we)|[^a-z](?:and|but) +(?:it|you))${NO_LETTER}`;
/** Behind a comma only a list or "please" may follow; and no other sign, "okay" or "right?" that sets a remark apart. */
const MORE = r` *(?:[0-9]|(?:and|at|by|for|from|in|on|or|please|with)${NO_LETTER}|(?!(?:and|he|how|i|it|or|she|that|they|we|what|who|why|you)${NO_LETTER})[^ ,?]+(?: +[^ ,?]+)?(?:,| +(?:and|or) ))`;
const APART_BY = r`(?:,(?!${MORE})|[;(\u2026]|[\u2013\u2014:](?![0-9])| - |[^a-z](?:ok|okay|thank|thanks|you +know|(?:na|no|right|yes) *(?=\?))${NO_LETTER})`;
/** The start of a line, with its bullet, number or quotation mark, or the end of the sentence before; not "Mr." nor an initial. */
const STARTS = r`(?:^|[\n\r])[ \t]*(?:[-*\u2022][ \t]*|[0-9]{1,2}[.)][ \t]*)?["'\u2018\u201C]?|(?:[!?]|[0-9]\.|[^\s.\uD800-\uDFFF]{2}(?<!(?<![a-z])(?:dr|jr|mr|mrs|ms|prof|smt|sr|st))\.)(?:[ \t"'\u2018\u2019\u201C\u201D\u2600-\u27BF]|[\uD83C-\uD83E][\uDC00-\uDFFF])*`;
export const OPENING_WORD = new RegExp(r`(${STARTS})(?=${ASKED}${REST}\?(?![ \t]*[?!]))(?:will|may)(?!${CLAUSE}(?:[^a-z]${SAID_OF}|${AGAIN}))(?!${REST}${APART_BY})`, 'gi');

/** The text as it is read: without the app's own opening and dates, and with what stands between two children marked. */
const readable = (text: string) => tidy(text).replace(OPENING, '').replace(OPENING_WORD, `$1 ${APART} `).replace(APP_DATE, '$1').replace(/['’]s(?![A-Za-z0-9])/gi, '').replace(BETWEEN, ` ${APART} `);
/** `least` 1: also a word that only begins with a name in an Indian script, and two words in small letters that make one. 2: only the name itself, alone or with a known ending. Same in the database (names_at). */
function namesAt(text: string, children: readonly ChildName[], own: string | null | undefined, least: 1 | 2): boolean {
  if (!text.trim() || !children.length) return false;
  const said = readable(text), mine = own ? ownOf(own) : null, { order, joined } = wordsOf(said);
  const folded = split(foldText(said)), capitals = new Set(folded.filter(capital).map(nameKey)), stands = new Set(folded.filter(caseless).map(nameKey));
  const big = (list: string[]) => list.map(w => (capitals.has(w) || stands.has(w) || INDIAN.test(w) ? w : APART)), glue = (list: string[]) => list.map(w => (INDIAN.test(w) ? GLUED + w : w));
  const hears = (list: string[], theirs: string[]) => {
    const words = new Set(list), indian = list.filter(w => INDIAN.test(w) && !WEEKDAYS.some(d => w.startsWith(d)));
    const is = (p: string) => SMALL.has(p) ? words.has(p) && capitals.has(p)
      // The longer name wins where it is as close; a shorter one only when it is closer, in Devanagari (ईशाने is ईशा, not ईशान; in Gujarati ઈશાને can be both). So a word that is this child's own name is not the other child's.
      : INDIAN.test(p) ? indian.some(w => { const as = form(w, p); if (w === p) return true; if (theirs.includes(w)) return false; if (least === 2) return form(w[0] === GLUED ? w : GLUED + w, p) === 2 && !isOrdinary(w) && !theirs.some(q => form(w, q) === 2); return as > 0 && !theirs.some(q => { const own = form(w, q); return own >= as && (letters(q) >= letters(p) || (own > as && DEVANAGARI.test(p))); }); })
      // "Oms brush": an s without its apostrophe. Not when that makes a word of its own ("his" from "Hi").
      : words.has(p) || (words.has(`${p}s`) && !SMALL.has(`${p}s`) && least === 1);
    /** A word of the text, or one without its s, that `fits` and is heard. */
    return { is, begins: [...new Set(indian.map(w => (w[0] === GLUED ? w[1] : w[0])))], words: (fits: (p: string) => boolean) => [...words].some(w => (fits(w) && is(w)) || (w.endsWith('s') && fits(w.slice(0, -1)) && is(w.slice(0, -1)))) };
  };
  // Side by side in capitals ("Sai Ram"), in small letters unless both are ordinary words ("a good win"), and in an Indian script only words of three letters or more.
  const theirs = [...(mine?.keys ?? [])], rest = mine && mine.orders.reduce(withoutOwn, order), together = glue(runsOf(big(order), 3)).filter(w => least === 1 || !INDIAN.test(w)), here = { order, heard: hears([...order, ...joined, ...glue(closedUp(said)), ...together, ...(least === 1 ? lowRunsOf(order) : [])], theirs), alone: rest && hears(rest, []) };
  // The same with the capitalised words only, for children who have left.
  const gone = children.some(c => typeof c !== 'string' && c.left) ? { order: big(order), heard: hears([...big(order), ...joined.filter(w => !order.includes(w)), ...glue(said.split(/\s+/).filter(w => capital(w) || caseless(w)).flatMap(closedUp)), ...together], theirs), alone: rest && hears(big(rest), []) } : here;
  const { now, left } = listOf(children), named = (list: NameList, { order: words, heard, alone }: typeof here) => {
    // The whole name of a child who shares a first name: "Mira K" in a note for Mira S.
    const running = ` ${words.join(' ')} `; if ([...new Set(words)].some(w => list.wholes.get(w)?.some(n => running.includes(` ${n} `) && !mine?.whole.includes(` ${n} `)))) return true;
    // Another child's first name that is this child's last name: "Dev helped Aarav" in a note for Aarav Dev.
    if (mine && alone && [...mine.keys].some(p => list.firsts.has(p) && !mine.firsts.has(p) && alone.is(p))) return true;
    // Of the parts in letters like ours only those can be heard that stand in the text: they are looked up, not walked through (QA-DEF-13778).
    return heard.words(p => list.parts.has(p) && !mine?.keys.has(p)) || heard.begins.some(c => list.indian.get(c)?.some(p => !mine?.keys.has(p) && heard.is(p)));
  };
  return named(now, here) || (!!left && named(left, gone));
}
/** true: `text` names one of `children`. `own`: the name of the child it is for, when it goes to one family; that name, and a last name another child shares with it, are theirs to read.
 *  For the public page and the coach's own name, where the whole text is refused. What goes to families is asked with `namesIn`, or `mayNameAChild` where nobody can be asked. */
export const namesAChild = (text: string, children: readonly ChildName[], own?: string | null): boolean => namesAt(text, children, own, 1);

// ---------- Looks like a child's name: asked, never guessed (V6-R-27, P125 on 13580 to 13583) ----------
// One spelling for the sounds that are written in more than one way. All Indian scripts are read as one, letter by letter (their Unicode blocks stand in the same order), so രവി and रवि are one word here.
const BLOCKS = [0x980, 0xA00, 0xA80, 0xB00, 0xB80, 0xC00, 0xC80, 0xD00];
const LATIN_SOUNDS: [RegExp, string][] = [[/^rhea/, 'riya'], [/ph/g, 'f'], [/ck/g, 'k'], [/x/g, 'ks'], [/([bdgjkst])h/g, '$1'], [/ee/g, 'i'], [/oo|ou/g, 'u'], [/w/g, 'v'], [/([^0-9])\1+/g, '$1'], [/y$/, 'i']];
/** The short e and o of English names at the start of a word (ऍड्रियन, ऑस्कर) are written as अॅ and आॅ by `canon`: as the ordinary ए and ओ (QA-DEF-13762). */
const INDIAN_SOUNDS: [RegExp, string][] = [[/अे/g, 'ए'], [/आे|अो/g, 'ओ'], [/[़ऽःॱ]/g, ''], [/म्$/, 'ं'], [/ृ/g, '्रि'], [/ऋ/g, 'रि'], [/[ङञणनऩम]्(?=[क-ह])/g, 'ं'], [/([क-ह])्\1/g, '$1'], [/्$/, '']];
export const SOUNDS_FROM = 'ीूईऊॆऎॊऒॅऍॉऑैौऐऔँंशषणऩऱळऴ॰ৰৱ', SOUNDS_TO = 'िुइउेएोओेएोओेोएओंंससननरललंरव';
/** How a word sounds, written one way. `w`: a key of wordsOf. Same in the database (name_sound). */
export const soundOf = remembered(makeSound);
function makeSound(w: string): string {
  if (!INDIAN.test(w)) return LATIN_SOUNDS.reduce((s, [from, to]) => s.replace(from, to), w);
  let out = ''; for (const c of w) { const n = c.codePointAt(0)!, at = c === 'ৰ' || c === 'ৱ' ? c : BLOCKS.includes(n & ~0x7F) ? String.fromCodePoint(0x900 + (n & 0x7F)) : c, i = SOUNDS_FROM.indexOf(at); out += i < 0 ? at : SOUNDS_TO[i]; }
  return INDIAN_SOUNDS.reduce((s, [from, to]) => s.replace(from, to), out);
}
// The usual other spellings of one name (Riya, Ria; Shreya, Shriya; Zahra, Zara; उज्ज्वल, उज्जवल): only for two whole words, never for what a word begins with ("diary" is no Diya). `sound`: what soundOf gives. Same in the database (name_spelt).
const LATIN_SPELT: [RegExp, string][] = [[/aye(?=[^aeiou])/g, 'ai'], [/[ei]y(?=a)/g, 'i'], [/ay(?=a)/g, 'ai'], [/([aeiou])h(?=[^aeiou])/g, '$1'], [/^(.{3,})ah$/, '$1a'], [/([bdgkmpt])ru(?=[dkst])/g, '$1ri'], [/([a-z])\1+/g, '$1']];
const speltOf = remembered((sound: string) => (INDIAN.test(sound) ? sound.replace(/्/g, '') : LATIN_SPELT.reduce((s, [from, to]) => s.replace(from, to), sound)));
const speltAlike = (a: string, b: string) => { const x = speltOf(a); return x === speltOf(b) && (INDIAN.test(a) ? letters(x) >= 4 : letters(x) >= 3 && Math.max(letters(a), letters(b)) >= 4); };
// ---------- The list in one script, the message in another (Rohan, रोहन) ----------
// A rough form in Latin letters: consonants first, a short or long "a" left out, the ways to write one sound made one. Same in the database (name_rough and the functions around it).
const LATIN_ROUGH: [RegExp, string][] = [[/^rhea/, 'riya'], [/^(.{3,})ah$/, '$1a'], [/nder(?![aeiou])/g, 'ndr'], [/x/g, 'ks'], [/chh?/g, 'C'], [/sh/g, 's'], [/zh/g, 'l'], [/dny|^gn|jn/g, 'gy'], [/^hr/, 'r'], [/([bdgjkpt])h/g, '$1'], [/[cq]/g, 'k'], [/C/g, 'c'], [/f/g, 'p'], [/z/g, 'j'], [/w/g, 'v'], [/ee/g, 'i'], [/oo/g, 'u'], [/([bdgkmpt])ru(?=[dkst])/g, '$1ri'], [/ao$/, 'av'], [/[oa][uv](?![aeiou])/g, 'av'], [/[ae]i/g, 'ay'], [/oi/g, 'oy'], [/i([ao])/g, 'iy$1'], [/ua/g, 'uva'], [/([^aeiou])y$/, '$1i'], [/^a+/, 'A'], [/a/g, ''], [/A/g, 'a']];
/** For the way 'loose', in front of the last three steps of LATIN_ROUGH: a nasal in front of a consonant or at the end is M, and au is o. */
const LATIN_LOOSE: [RegExp, string][] = [[/([mn])\1/g, '$1'], [/[mn](?=[b-df-hj-np-tv-z])/g, 'M'], [/m$/, 'M']];
const COMMON_ROUGH: [RegExp, string][] = [[/yi/g, 'y'], [/ye(?=[b-df-hj-np-tv-zM])/g, 'y'], [/ru/g, 'ri'], [/m(?=[bp])/g, 'n'], [/([a-z])\1+/g, '$1']];
/** Devanagari to the rough form, sign by sign; the first letter of a word on its own, because a vowel letter later in it is a glide (साई, रिआ). `-`: left out. Must equal the strings in name_rough. */
export const ROUGH_FROM = '\u095C\u095D\u095Fकखगघङचछजझञटठडढणतथदधनऩपफबभमयरऱलळऴवशषसहिीुूेॆॅोॊॉैौंँाः़्ऽॱअआइईएऍऎऐउऊओऑऒऔ', ROUGH_TO = 'ddykkggnccjjnttddnttddnnppbbmyrrlllvssshiiuueeeoooyvnn------yyyyyyyyvvvvvv', FIRST_FROM = 'अआइईउऊएऍऎओऑऒऐऔ', FIRST_TO = 'aaiiuueeeoooEO';
export const URDU_FROM = 'بپتٹثجچحخدڈذرڑزژسشصضطظعغفقکكگلمنںوؤہهھۃةیيىےئۓءاآأإlo', URDU_TO = 'bpttsjchkddjrrjjsssjtj-gpkkkglmnnbbhh-hhyyyyyy------h';
type Script = 'indian' | 'latin' | 'urdu' | null;
const scriptOf = remembered((k: string): Script => (INDIAN.test(k) ? 'indian' : ARABIC.test(k) ? 'urdu' : /^[a-z]+$/.test(k) ? 'latin' : null));
const mapped = (w: string, from: string, to: string) => { let out = ''; for (const c of w) { const i = [...from].indexOf(c), t = i < 0 ? c : [...to][i]; out += t === '-' ? '' : t; } return out; };
const devanagari = (w: string) => [...w.replace(/[ంಂം]$/, 'म')].map(c => { const n = c.codePointAt(0)!; return c === 'ৰ' ? 'र' : c === 'ৱ' ? 'व' : c === 'ੰ' ? 'ं' : BLOCKS.includes(n & ~0x7F) ? String.fromCodePoint(0x900 + (n & 0x7F)) : c; }).join('');
/** `as`: the script it is compared with. Tamil has one letter for k, g and h and the like, and a vowel inside kr and pr; Bengali reads y as j and writes no o; Urdu writes long vowels with a consonant, and short ones ('bare') not at all.
 *  'loose' is 'indian' once more, for what Devanagari writes with a dot (नम्रता, ओंकार, स्वयं: any nasal in front of a consonant or at the end) or with औ where the English has o (रौनक, Ronak). */
type Way = 'indian' | 'loose' | 'tamil' | 'bengali' | 'urdu' | 'bare';
const ROUGH: Record<Way, (w: string) => string> = { indian: remembered(w => makeRough(w, 'indian')), loose: remembered(w => makeRough(w, 'loose')), tamil: remembered(w => makeRough(w, 'tamil')), bengali: remembered(w => makeRough(w, 'bengali')), urdu: remembered(w => makeRough(w, 'urdu')), bare: remembered(w => makeRough(w, 'bare')) };
export const roughOf = (w: string, as: Way): string => ROUGH[as](w);
function makeRough(w: string, as: Way): string {
  const script = scriptOf(w), loose = as === 'loose'; let out = w;
  if (script === 'indian') { out = devanagari(w).replace(/ज्ञ/g, 'ग्य').replace(/ट्चु(?=[क-ह])/g, 'क्ष्').replace(/ट्च/g, 'क्ष').replace(/ृ/g, '्रि').replace(/ऋ/g, 'रि').replace(/^ह्र/, as === 'bare' ? 'ह्र' : 'र'); out = loose ? out.replace(/(?:[ंँ]|म्?)$/, 'M').replace(/[ंँ]/g, 'M').replace(/ौ/g, 'ो').replace(/^औ/, 'ओ') : out.replace(/[ंँ]$/, ''); out = mapped(mapped(out.slice(0, 1), FIRST_FROM, FIRST_TO) + out.slice(1), ROUGH_FROM, ROUGH_TO).replace('E', 'ay').replace('O', 'av'); }
  else if (script === 'urdu') out = (/^[اآأإعl]/.test(w) ? 'a' : '') + mapped(w.replace(/[ہهةۃo]$/, ''), URDU_FROM, URDU_TO);
  else { const steps = loose ? [...LATIN_ROUGH.slice(0, -3), ...LATIN_LOOSE, ...LATIN_ROUGH.slice(-3)] : LATIN_ROUGH; out = steps.reduce((s, [from, to]) => s.replace(from, to), loose ? w.replace(/[ao]u(?![aeiou])/g, 'o') : w); }
  if (script === 'latin' && as === 'urdu') out = out.replace(/^[ou]/, 'ab').replace(/^[ie]/, 'ay').replace(/[ou]/g, 'b').replace(/[ie]/g, 'y'); else if (script === 'latin' && as === 'bare') out = out.replace(/^[aeiou]+/, 'A').replace(/[aeiou]/g, '').replace('A', 'a');
  if (as !== 'bare') out = out.replace(/([nmlM])h(?=[b-df-hj-np-tv-z])/g, '$1'); // जान्हवी, Jhanvi
  if (as === 'bengali') out = out.replace(/^y/, 'j').replace(/o/g, '');
  if (as !== 'tamil') out = out.replace(/gn/g, 'gy').replace(/v/g, 'b'); // Tamil writes v apart from p and b
  if (as !== 'urdu' && as !== 'bare') out = out.replace(/^[eiy]+/, 'i');
  if (loose) out = out.replace(/M([mn])/g, '$1');
  out = COMMON_ROUGH.reduce((s, [from, to]) => s.replace(from, to), out);
  if (as === 'tamil') out = mapped(out, 'ghdbjc', 'kktpss').replace(/([ktps])[iu](?=r)/g, '$1').replace(/([a-z])\1+/g, '$1');
  return out;
}
/** Does it end in a long a? null: the script does not say. */
const endsInA = (w: string): boolean | null => { const s = scriptOf(w); return s === 'latin' ? /a$|...ah$/.test(w) : s === 'urdu' ? /[اہهةۃlo]$/.test(w) : /[\u0900-\u0AFF\u0B80-\u0BFF]$/.test(w) ? /[ाাਾાா]$/.test(w) : null; };
/** The ways a word of an Indian script is compared in. */
const waysOf = (w: string): readonly Way[] => (/[\u0B80-\u0BFF]/.test(w) ? ['tamil'] : /[\u0980-\u09FF]/.test(w) ? ['bengali'] : ['indian', 'loose']);
/** A spelling of the table in its rough form. One of two or three letters with the long a at its end, because the form leaves it out: "लिए", for, is no लिआ, and ध्यान no डायना. '' : too short. Same in the database (name_forms, the ways that begin with "table"). */
const LONG_A = /[ाাਾાாాಾാआআਆઆஆఆಆആ]$|[యಯയ]$/, tableForm = (w: string, way: Way) => { const f = roughOf(w, way); return f.length < 2 ? '' : f.length <= 3 && LONG_A.test(w) ? `${f}A` : f; };
/** The usual spellings of an English name, by the way they are compared in. Not remembered for a person: the table is the same for everybody. */
const ENGLISH = new Map(ENGLISH_NAMES.map(row => { const [name, ...own] = row.split(' '); return [name, own.map(w => canon(w.normalize('NFC').toLowerCase()))] as const; }));
const spellingsOf = remembered((name: string): ReadonlySet<string> | null => { const own = ENGLISH.get(name); return own ? new Set(own.flatMap(w => waysOf(w).map(way => `${way} ${tableForm(w, way)}`))) : null; });
/** Said for or of somebody in Malayalam and Tamil (ജോണിന്റെ, ஜானின்): only between two scripts. Same in the database (name_forms). */
export const SOUTHERN: readonly string[] = 'ിന്റെ ന്റെ ിനെ നെ ിന് ിനോട് ും ின் வின் ிடம் ுடைய ும்'.split(' ').map(w => canon(w.normalize('NFC')));
/** Everyday words that sound like Annie, Anne, Shaun, Nathan, Leah or Diana in English letters ("and", "come", "by all", "dance", "for", "attention"). None is a spelling of a name; asked in every message they would be tapped away. Between two scripts only. Same in the database (name_forms). */
export const NOT_ACROSS: readonly string[] = 'आणि અને आने सबने સૌને நடனம் लिए लिये ध्यान'.split(' ').map(w => canon(w.normalize('NFC')));
const ALL_ENDINGS = [...new Set([...ENDINGS, ...TAILS, ...SOUTHERN])];
/** How well a word is this name in another script: 3, the name; 2, with a known ending; 1, it begins with it; 0, not. `big`: written with a capital. */
export function acrossScripts(word: string, p: string, big: boolean): 0 | 1 | 2 | 3 {
  const a = scriptOf(word), b = scriptOf(p); if (!a || !b || a === b || (a !== 'latin' && b !== 'latin') || NOT_ACROSS.includes(word)) return 0;
  const other = a === 'latin' ? p : word, urdu = a === 'urdu' || b === 'urdu', ways: readonly Way[] = urdu ? ['urdu', 'bare'] : waysOf(other), table = urdu ? null : spellingsOf(a === 'latin' ? word : p); let best: 0 | 1 | 2 | 3 = 0;
  const spelt = (w: string) => !!table && ways.some(way => { const f = tableForm(w, way); return f !== '' && table.has(`${way} ${f}`); });
  if (spelt(other)) return 3;
  for (const way of ways) {
    const name = roughOf(p, way), n = name.length; if (n < 2 && !table) continue;
    const same = (w: string) => (a !== 'latin' && spelt(w)) || (n >= 2 && roughOf(w, way) === name && (n >= 3 || (endsInA(w) ?? endsInA(p) ?? true) === (endsInA(p) ?? endsInA(w) ?? true)));
    if (same(word)) return 3;
    if (best < 2 && a === 'indian' && ALL_ENDINGS.some(e => { const stem = word.slice(0, -e.length); return word.endsWith(e) && letters(stem) >= 2 && (same(stem) || (stem.endsWith('े') && same(`${stem.slice(0, -1)}ा`))); })) best = 2;
    if (!best && n >= (a === 'latin' && !big ? 4 : 3) && roughOf(word, way).startsWith(name)) best = 1;
  }
  return best;
}
const PLAIN_LETTERS = /^[\0-\u024F]*$/, NO_SPACES = /[\u0E00-\u0EFF\u3040-\u30FF\u3400-\u9FFF]/;
type Said = { show: string; key: string; /** As written, for Urdu: a key folds its letters. */ raw: string; big: boolean };
/** A word of the text looks like this part of a name: it begins with it, or sounds like it or like something that begins with it. `whole`: words that only stand side by side must be the whole name. */
function looksLike(word: Said, p: string, first: boolean, whole: boolean, written = p): boolean {
  const { key } = word, indian = INDIAN.test(p);
  if (scriptOf(key) !== scriptOf(p)) {
    const level = acrossScripts(word.raw, written, word.big); if (whole) return level === 3 && letters(p) >= 5;
    // A short last name only as it stands, and with a vowel written in it (दास, not दस, "ten"). An ordinary word that only begins like it (अनुभव) is none.
    if (!level || (!first && letters(p) < 4 && !(level === 3 && (INDIAN.test(key) ? /[\u093E-\u094C\u09BE-\u09CC\u0A3E-\u0A4C\u0ABE-\u0ACC\u0B3E-\u0B4C\u0BBE-\u0BCC\u0C3E-\u0C4C\u0CBE-\u0CCC\u0D3E-\u0D4C]/.test(key) : word.big)))) return false;
    return level >= 2 || !isOrdinary(key);
  }
  if (indian !== INDIAN.test(key)) return false;
  const a = soundOf(key), b = soundOf(p), n = letters(b);
  if (whole) return key === p || (indian && form(GLUED + key, p) === 2) || (a === b && n >= 3);
  if (indian) {
    if (isOrdinary(key)) return key !== p && form(key, p) === 2;
    if (speltAlike(a, b)) return true;
    // Another vowel at its end (सीता, सीते). In a name of three letters only the Marathi one (ईशा, ईशे) or with a known ending (કનો, કનાએ): what is left of அனு would begin அனைவரும், everyone.
    const turned = n >= 3 && a.startsWith(b.slice(0, -1)) && (n >= 4 ? VOWEL_SIGN.test(b.slice(-1)) && VOWEL_SIGN.test(a[n - 1] ?? '') : (b[2] === 'ा' && a[2] === 'े') || (letters(p) === 3 && VOWEL_SIGN.test(p[2]) && VOWEL_SIGN.test(key[2] ?? '') && key.length > 3 && joinedOn(key.slice(3)))), stem = n >= 4 ? b.replace(/ं$/, '') : b;
    // Whatever begins with the name as it is written, and in front of a name of four letters or more anything at all (#शाबासरोहन, श्रीरोहन).
    return form(key, p) === 2 || turned || stemsOf(p).some(x => key.startsWith(x)) || (n >= 2 && a.startsWith(stem)) || (letters(p) >= 4 && key.includes(p.replace(/्$/, ''))) || (roughOf(p, 'bare').length >= 5 && roughOf(p, 'bare') === roughOf(key, 'bare'));
  }
  if (!PLAIN_LETTERS.test(p)) return NO_SPACES.test(p) ? key.includes(p) : key.startsWith(p);
  if (speltAlike(a, b)) return true;
  // Short last names begin many everyday words (Sen, "send"; Das, "dash"): those only with a capital, as names of two letters.
  // Mohammad, Mohammed: the same consonants, four or more.
  const bare = roughOf(p, 'bare'); if (bare.length >= 4 && scriptOf(p) === 'latin' && scriptOf(key) === 'latin' && bare === roughOf(key, 'bare')) return true;
  if (letters(p) >= 5 && key.includes(p)) return true;
  // Without its apostrophe it may be a word of its own (Ray, "rays").
  if (key === `${p}s`) return true;
  return (key.startsWith(p) && (word.big || letters(p) >= (first ? 3 : 4))) || (n >= 4 && a.startsWith(b));
}
const humpsOf = (show: string): string[] => (/^[A-Za-z]*[a-z][A-Z][A-Za-z]*$/.test(show) ? show.replace(/([a-z])(?=[A-Z])/g, '$1 ').split(' ').slice(1) : []);
/** How many consonants a word has in the rough form. Same in the database (name_consonants). */
const consonants = (w: string) => roughOf(w, 'bare').replace(/[aeiou]/g, '').length;
export type Names = { /** A child is named: refused. */ certain: boolean; /** Words of the text, as written, that may be a child's name: the coach says for each whether it is one. */ ask: string[]; /** The word of the text that is a name, when it is one word: shown to the coach, who wrote it. */ word?: string };
type Roster = { id: string; /** Beside a child whose name is given: the others' written words that are read as one of theirs and are not (सुमीत beside सुमित). */ twins: string[]; /** The others' written words that are none of this child's; empty without a child. */ theirs: string[]; asWritten: Set<string>; mine: string[]; /** Of `mine`: without the words that are a classmate's first name and not this child's (Ravi for Sumit Ravi beside a Ravi): alone they are refused, so they make no longer word this child's (QA-DEF-14980). */ alone: string[]; names: [string, { gone: boolean; first: boolean }][]; written: (p: string) => string; /** Words already judged for these children. */ known: Map<string, boolean> };
const rosters = new Map<string, Roster>(); memories.push(() => rosters.clear());
/** Would this word alone stop a note beside a child of this name? */
const stopsAlone = (w: string, name: string): boolean => { const r = namesIn(w, [name]); return r.certain || r.ask.length > 0; };
/** The words of a name or a text in an Indian script, as they are written. */
const indianWords = (text: string): string[] => tidy(text).normalize('NFC').toLowerCase().split(SPLIT).filter(w => INDIAN.test(w) && letters(w) >= 2);
const WRITTEN_ON = [...new Set([...ENDINGS, ...TAILS])];
/** Vowel signs and other marks that stand on the letter before them, in the Indian scripts and their neighbours. Same in the database (name_ended). */
const MARK_FIRST = /^[\u0900-\u0903\u093A-\u093C\u093E-\u094F\u0951-\u0957\u0962-\u0963\u0981-\u0983\u09BC\u09BE-\u09C4\u09C7-\u09C8\u09CB-\u09CD\u09D7\u09E2-\u09E3\u09FE\u0A01-\u0A03\u0A3C\u0A3E-\u0A42\u0A47-\u0A48\u0A4B-\u0A4D\u0A51\u0A70-\u0A71\u0A75\u0A81-\u0A83\u0ABC\u0ABE-\u0AC5\u0AC7-\u0AC9\u0ACB-\u0ACD\u0AE2-\u0AE3\u0AFA-\u0AFF\u0B01-\u0B03\u0B3C\u0B3E-\u0B44\u0B47-\u0B48\u0B4B-\u0B4D\u0B55-\u0B57\u0B62-\u0B63\u0B82\u0BBE-\u0BC2\u0BC6-\u0BC8\u0BCA-\u0BCD\u0BD7\u0C00-\u0C04\u0C3C\u0C3E-\u0C44\u0C46-\u0C48\u0C4A-\u0C4D\u0C55-\u0C56\u0C62-\u0C63\u0C81-\u0C83\u0CBC\u0CBE-\u0CC4\u0CC6-\u0CC8\u0CCA-\u0CCD\u0CD5-\u0CD6\u0CE2-\u0CE3\u0CF3\u0D00-\u0D03\u0D3B-\u0D3C\u0D3E-\u0D44\u0D46-\u0D48\u0D4A-\u0D4D\u0D57\u0D62-\u0D63\u0D81-\u0D83\u0DCA\u0DCF-\u0DD4\u0DD6\u0DD8-\u0DDF\u0DF2-\u0DF3\u0E31\u0E34-\u0E3A\u0E47-\u0E4E\u0EB1\u0EB4-\u0EBC\u0EC8-\u0ECE\u0F18-\u0F19\u0F35\u0F37\u0F39\u0F3E-\u0F3F\u0F71-\u0F84\u0F86-\u0F87\u0F8D-\u0F97\u0F99-\u0FBC\u0FC6\u102B-\u103E\u1056-\u1059\u105E-\u1060\u1062-\u1064\u1067-\u106D\u1071-\u1074\u1082-\u108D\u108F\u109A-\u109D\u17B4-\u17D3\u17DD]/;
/** The child's own written names this word is, letter for letter, with a listed ending behind it. Not an ending that begins with a mark (े, ं): that changes the last letter of the name, and ईशे is said of Isha too. */
const endedOwn = (w: string, asWritten: ReadonlySet<string>): string[] => [...asWritten].filter(q => { const rest = w.slice(q.length); return rest !== '' && w.startsWith(q) && !MARK_FIRST.test(rest) && WRITTEN_ON.includes(canon(rest)); });
/** This child's written name with any listed ending. */
const endsOwn = (w: string, asWritten: ReadonlySet<string>): boolean => [...asWritten].some(q => w.startsWith(q) && WRITTEN_ON.includes(canon(w.slice(q.length))));
/** The word without its last one or two "even" and "only" (निशानेही, निशानेहीच). Not without a च behind an everyday word (रंगमंच), and no Gujarati જ and ય (withParticle). Same in the database (name_bases). */
const barer = (w: string): string[] => { const out: string[] = []; for (let now = w; out.length < 2; out.push(now)) { const next = now.endsWith('च') && isOrdinary(canon(now)) ? now : now.replace(/(?:ही|हि|च)$/, ''); if (next === now || letters(next) < 2) break; now = next; } return out; };
/** Gujarati "only" and "too": જ hides a word that is stopped without it (ઇશાજ, ઇશાનેજ), ય only one with a listed ending behind a stopped word (ઇશાનેય): it ends too many everyday words (સમય beside a Sam, રાજય beside a Raj), and so does જ behind a nasal sign (સાંજ, evening, beside a Saanvi) (QA-DEF-14969,
 *  14981). Same in the database (name_only). */
const withParticle = (w: string, stopped: (x: string) => boolean): boolean => {
  if (!/[\u0A80-\u0AFF][જય]$/.test(w)) return false;
  const b = w.slice(0, -1); if (letters(b) < 2 || !stopped(b)) return false;
  if (w.endsWith('જ') && !b.endsWith('ં')) return true;
  for (let j = 2; j < b.length; j++) if (WRITTEN_ON.includes(canon(b.slice(j))) && stopped(b.slice(0, j))) return true;
  return false;
};
/** The parts of these names, kept for the last few lists. By what the names are, never by the list itself: a renamed or added child makes a new one. */
function rosterOf(children: readonly ChildName[], own?: string | null): Roster {
  const id = `${own ?? ''}\u0000${idOf(children)}`, hit = rosters.get(id); if (hit) return hit;
  const its = own ? ownOf(own) : null, mine = [...(its?.keys ?? [])], first = new Set(children.map(c => partsOf(typeof c === 'string' ? c : c.name).first)), alone = mine.filter(q => !first.has(q) || its!.firsts.has(q)), raws = new Map(its?.raws ?? []), parts = new Map<string, { gone: boolean; first: boolean }>(), written = (p: string) => raws.get(p) ?? p;
  for (const c of children) {
    const its = partsOf(typeof c === 'string' ? c : c.name), gone = typeof c !== 'string' && !!c.left; its.raws.forEach((v, k) => raws.set(k, v));
    for (const p of its.keys) if (!alone.includes(p) && !SMALL.has(p)) { const was = parts.get(p); parts.set(p, { gone: gone && was?.gone !== false, first: p === its.first || !!was?.first }); }
  }
  // The key of an Indian word reads long and short vowels as one, so another child's spelling could pass as this child's own (QA-DEF-14909). Same in the database (name_twins).
  const asWritten = new Set(own ? own.split(AND).flatMap(indianWords) : []), keys = new Set([...asWritten].map(canon));
  const theirs = keys.size ? [...new Set(children.flatMap(c => indianWords(typeof c === 'string' ? c : c.name)))].filter(w => !asWritten.has(w)) : [], twins = theirs.filter(w => keys.has(canon(w)));
  const made: Roster = { id, twins, theirs, asWritten, mine, alone, names: [...parts], written, known: new Map() };
  if (rosters.size >= 8) rosters.delete(rosters.keys().next().value!); rosters.set(id, made); return made;
}
/** What stands in a text for families: names, and words that look like one. The database asks the same (name_check). */
export function namesIn(text: string, children: readonly ChildName[], own?: string | null): Names {
  if (namesAt(text, children, own, 2)) {
    const word = readable(text).split(SPLIT).find(w => w && !w.includes('\u0001') && namesAt(w, children, own, 2));
    return { certain: true, ask: [], ...(word && { word }) };
  }
  const roster = rosterOf(children, own), { twins, theirs, asWritten, mine, alone, names, written, known } = roster;
  const words: (Said | null)[] = readable(text).split(SPLIT).filter(Boolean).map(show => {
    const key = show.includes('\u0001') ? '' : wordsOf(show).order.join('');
    return !key ? null : { show, key, raw: ARABIC.test(show) ? show.normalize('NFC').toLowerCase() : key, big: capital(foldText(show)) || caseless(foldText(show)) || INDIAN.test(key) };
  });
  const ask = new Map<string, string>();
  const free = (w: Said) => letters(w.key) < 2 || /^[0-9]+$/.test(w.key) || SMALL.has(w.key) || (INDIAN.test(w.key) ? WEEKDAYS.some(d => w.key.startsWith(d)) : PLAIN.has(w.key) || EVERYDAY.has(w.key));
  // A word means the same in every text for these children, so a new letter costs one word, not the whole text.
  const check = (w: Said, whole: boolean, show = w.show) => {
    const ended = own && !whole && INDIAN.test(w.key) ? endedOwn(w.show.normalize('NFC').toLowerCase(), asWritten).filter(q => alone.includes(canon(q))) : [];
    const id = `${whole ? 1 : 0}${w.big ? 1 : 0}${w.key}\n${w.raw}\n${ended.join()}`; let is = known.get(id); if (is === undefined) { is = meant(w, whole, ended); if (ended.length) rosters.set(roster.id, roster); /* judging one name at a time has pushed this list out */ if (known.size >= 5000) known.clear(); known.set(id, is); }
    if (is) { const at = show.toLowerCase().normalize('NFC'); ask.set(at, ask.get(at) ?? show); }
  };
  const meant = (w: Said, whole: boolean, ended: readonly string[]): boolean => {
    // The child's own name, alone or with a known ending, is theirs, unless that is as well the other child's with one. ईशानं is asked: it is said for ईशा too.
    if (mine.some(q => w.key === q || w.key === `${q}s`)) return false;
    const rank = (p: string) => (scriptOf(w.key) !== scriptOf(p) ? acrossScripts(w.raw, written(p), w.big) : w.key === p ? 3 : INDIAN.test(p) ? form(w.key, p) : w.key === `${p}s` ? 2 : w.key.startsWith(p) ? 1 : 0);
    const owns = (p: string) => alone.some(q => {
      // Read in the other script it can be the child's own; not when it is as well the other child's in a third script (अरुणा for Arun beside அருணா), or that longer name with letters behind it (રિયાને for Riya beside રિયાન) (P266).
      if (scriptOf(w.key) !== scriptOf(q)) { const mineIs = rank(q), theirsIs = rank(p), a = soundOf(w.key), b = soundOf(p); return mineIs > theirsIs && !(theirsIs === 0 && speltAlike(a, b)) && !(a.startsWith(b) && ((theirsIs === 0 && a === b) || (mineIs < 3 && (theirsIs === 0 || (!DEVANAGARI.test(p) && consonants(written(p)) > consonants(q)))))); }
      // It begins with the child's own name as written ("Meeraji" for Meera, beside a Mira), and the other name does not explain more of it ("Ishan" in a note for Isha, beside an Eeshan or ईशान).
      if (w.key.startsWith(q) && letters(q) >= 3 && consonants(written(p)) <= consonants(q) && (scriptOf(p) !== scriptOf(q) ? rank(p) < 2 : rank(p) === 0 && !(soundOf(w.key).startsWith(soundOf(p)) && letters(soundOf(p)) > letters(soundOf(q))))) return true;
      return INDIAN.test(q) ? INDIAN.test(p) && form(w.key, q) === 2 && form(w.key, p) < 2 && w.key[q.length] !== 'ं' && (DEVANAGARI.test(p) || letters(p) <= letters(q) || !soundOf(w.key).startsWith(soundOf(p))) : letters(q) > letters(p) && w.key.startsWith(q) && q.startsWith(p);
    });
    const explain = names.filter(([p, is]) => (!is.gone || w.big) && looksLike(w, p, is.first, whole, written(p)));
    // This child's own spelling, letter for letter, with a listed ending is theirs beside names that all sound like the bare own one too (सुमितने for Sumit, beside Sumeet); one that explains only the longer word is another child (रविना beside a
    // Ravina, दीपको for Dip beside a Deepak), also where `owns` would take it for this child's (QA-DEF-14913). Same in the database (name_check, excused).
    return explain.some(([p]) => !owns(p)) && !ended.some(q => explain.every(([p]) => stopsAlone(q, written(p))));
  };
  words.forEach((w, i) => {
    if (w && !free(w)) check(w, false);
    // #TeamRohan: each part that begins with a capital, on its own.
    if (w && scriptOf(w.key) === 'latin' && !mine.some(q => w.key === q || w.key === `${q}s`)) for (const part of humpsOf(w.show)) { const h: Said = { show: part, key: part.toLowerCase(), raw: part.toLowerCase(), big: true }; if (!free(h)) check(h, false, w.show); }
    for (let j = i + 1, run = w; run && j < i + 3; j++) {
      const next = words[j]; if (!next || !joinable(run.key, 2) || !joinable(next.key, 2)) break;
      const pair: Said = { show: `${run.show} ${next.show}`, key: run.key + next.key, raw: run.raw + next.raw, big: run.big && next.big };
      if (!(j === i + 1 && PLAIN.has(words[i]!.key) && PLAIN.has(next.key))) check(pair, true);
      run = pair;
    }
  });
  // The verdict on a word is the same in every text for these children, so it is remembered as those above are.
  const once = (kind: string, w: string, judge: () => boolean): boolean => { const id = `${kind}\n${w}`; let is = known.get(id); if (is === undefined) { is = judge(); known.set(id, is); rosters.set(roster.id, roster); } return is; };
  // What is stopped without -ही or -च is asked about with it: "निशानेही" was taken for the word निशान, or in a note for Ishaan for his own name (QA-DEF-14963). And a classmate's own spelling with a listed ending that is not, letter for
  // letter, this child's (देवीका for Devika, देविका, beside a Devi). Same in the database (name_check, names_classmate).
  for (const show of readable(text).split(SPLIT)) for (const w of indianWords(show)) {
    if (ask.has(w) || asWritten.has(w)) continue;
    if (once('also', w, () => {
      const stopped = (x: string) => { const r = namesIn(x, children, own); return r.certain || r.ask.length > 0; };
      for (const x of barer(w)) { if (stopped(x)) return true; if (asWritten.has(x)) break; }
      if (withParticle(w, stopped)) return true;
      // This child's own word with an ending, where the bare one is stopped because a classmate is called so too: रविसोबत for Sumit Ravi, beside a Ravi (QA-DEF-14965, 14966); with any other ending the check above asks (`alone`).
      if ([...asWritten].some(q => w.startsWith(q) && WRITTEN_ON.includes(canon(w.slice(q.length))) && stopped(q))) return true;
      return theirs.length > 0 && !endsOwn(w, asWritten) && theirs.some(p => w.startsWith(p) && WRITTEN_ON.includes(canon(w.slice(p.length))));
    })) ask.set(w, show);
  }
  // Another child's own spelling, alone or with a known ending: asked about once, though it is read like this child's (QA-DEF-14909).
  if (twins.length) for (const show of readable(text).split(SPLIT)) for (const w of indianWords(show)) {
    if (!asWritten.has(w) && !endsOwn(w, asWritten) && twins.some(p => w.startsWith(p) && (w === p || stopsAlone(w, p)))) ask.set(w, ask.get(w) ?? show);
  }
  return { certain: false, ask: [...ask.values()] };
}
/** Where nobody can be asked (an earlier screen, a class name, a notice the app writes): a word that looks like a name counts as one. */
export const mayNameAChild = (text: string, children: readonly ChildName[], own?: string | null): boolean => { const found = namesIn(text, children, own); return found.certain || found.ask.length > 0; };

/** What families read in place of a class name that names a child ("Mira and Kabir"). */
export const YOUR_CLASS = 'your class';
export const classNameForFamilies = (name: string, children: readonly ChildName[]): string => (mayNameAChild(name, children) ? YOUR_CLASS : name);

/** What a guest reads in place of a class name (HIDDEN_CLASS_LABEL in src/coachpage/pageV2.ts is the same). */
export const CLASS_GROUP = 'Class group';
/** The name of a class as a guest may read it: made of class words only, and none of them a word of a child's name ("Tamil’s class" with a Tamil in the academy). `children`: everyone, those who left too. */
export function classNameForGuests(name: string, children: readonly string[]): string {
  if (!plainClassName(name)) return CLASS_GROUP;
  const words = new Set(wordsOf(tidy(name)).order.filter(w => letters(w) >= 2 && !/^[0-9]+$/.test(w) && !SMALL.has(w) && !NOT_NAMES.has(w)));
  return children.some(child => wordsOf(tidy(child)).order.some(w => words.has(w))) ? CLASS_GROUP : name;
}
