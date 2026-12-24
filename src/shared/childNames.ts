// THE rule for "does this text name a child?" (V6-R-26, AGENTS.md A8). Every way words can reach a group or another child's parent uses it: feedback, voice review, class messages,
// cancel, move and put-back notices, the month card. The database holds the same rule (supabase/candidates/202612231930_v6_child_names.sql); tests/child-names-db.test.ts runs one corpus through both.
// Any part of a name of 2 letters or more counts, as a whole word: "S. Anand" is "Anand", "Om" is a name. Accents, look-alike letters and capitals make no difference, in any script.
// The normal ways to write one name are one name: with or without its space, hyphen or apostrophe, and in Indian scripts whichever length of vowel, dot or nasal sign (202612231997).
// Not found: nicknames and misspellings. No refusal says the name.
import { plainClassName } from './classWords';
import { SEPARATOR_RANGES, foldText, joinSingleLetters, nameKey } from '../coachpage/fold';

const SEP = SEPARATOR_RANGES.map(([a, b]) => `\\u{${a.toString(16)}}-\\u{${b.toString(16)}}`).join('');
const SPLIT = new RegExp(`[${SEP}]+`, 'u');
/** Small words every sentence needs. As a name ("An", "Will", "May") they count only with a capital: otherwise a class with a Will could never be written "we will draw". Same list in the database. */
export const SMALL_WORDS: readonly string[] = 'am an and are as at be but by can did do for from go had has have he her him his how if in is it its let may me my no not of off oh ok on or our out she so than that the them then they this to too up us was we were what when who why will with yes you your'.split(' ');
const SMALL = new Set(SMALL_WORDS);
// One form for the spellings that vary: a long i or u for a short one (अदिति, अदितीचा), no dot under a letter (ज़ोया, जोया), one nasal sign (आँचल, नन्दिनी), and a Malayalam last letter as it stands before an ending (അരുൺ, അരുണിന്റെ). Same steps in the database (name_canon).
const SHORT = 'िुিুਿੁિુିୁ', LONG = 'ीूীূੀੂીૂୀୂ', DOTS = /[\u093C\u09BC\u0A3C\u0ABC\u0B3C\u0CBC]/g, CHILLU: Record<string, string> = { 'ൺ': 'ണ്', 'ൻ': 'ന്', 'ർ': 'ര്', 'ൽ': 'ല്', 'ൾ': 'ള്', 'ൿ': 'ക്' };
const LENGTHS = new RegExp(`[${SHORT}]`, 'g');
const canon = (w: string) => w.replace(/[ॲऍ]/g, 'अॅ').replace(/ऑ/g, 'आॅ').replace(/ஶ/g, 'ஸ').replace(/[ऩऱऴ]/g, c => ({ 'ऩ': 'न', 'ऱ': 'र', 'ऴ': 'ळ' })[c]!).replace(DOTS, '').replace(LENGTHS, c => [...LONG][[...SHORT].indexOf(c)]).replace(/ँ/g, 'ं').replace(/[ङञणनम]्(?=[क-ह])/g, 'ं').replace(/[ൺൻർൽൾൿ]/g, c => CHILLU[c]);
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
  + 'ಧನ್ಯವಾದ ಪರೀಕ್ಷೆ ಪರಿವಾರ ರಾಜ್ಯ ರಂಗೋಲಿ ಮನೆ ಮನೆಯ ಕವಿತೆ ಅನುಭವ ಅಭಿನಯ ತಾರೀಖು പരീക്ഷ കവിത രാജ്യം മനസ്സ് മണിക്കൂർ അനുഭവം അഭിനയം').split(' ').map(w => canon(w.normalize('NFC')));
/** English words of a sentence that make a name side by side ("a good win", Goodwin). In small letters two of them are no child. Same list in the database. */
export const PLAIN_ENGLISH: readonly string[] = 'all ball bell big bow bright car card child day door face fair fall field fire free game god gold good green hall hand happy hard heart hill home hop ink jump kind king land light long love low man mark men mill moon new nice old one pen pet place play queen rain red ring rock rose run sand sea sing slow small son song star step stone sun sweet tall time ton town tree two wall water way week well win wind wise wood word work worth year young'.split(' ');
const PLAIN = new Set(PLAIN_ENGLISH);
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
/** How a word of an Indian script is this name: 2, the name alone or with a known ending (मीराने, மீராவின்); 1, a word that starts with it (सईसाठी, ધ્રુવે, आरवी), or has another vowel at its end (सीतेसोबत); 0, not. When in
 *  doubt it is the name: the coach can reword, a name that was read cannot be taken back (P125, 24 Dec, provisional). Same in the database (name_form). */
function form(said: string, name: string): 0 | 1 | 2 {
  const glued = said[0] === GLUED, word = glued ? said.slice(1) : said;
  if (word === name) return 2;
  const stems = [name, name.replace(/[\u094D\u09CD\u0A4D\u0ACD\u0B4D\u0BCD\u0C4D\u0CCD\u0D4D\u0DCA]$/, ''), name.replace(/ം$/, 'മ').replace(/ం$/, 'మ').replace(/ಂ$/, 'ಮ'), ...(letters(name) >= 4 ? [name.replace(/[\u0902\u0A02\u0A82]$/, '')] : [])].filter(s => letters(s) >= 2);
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
const tidy = (s: string) => s.replace(UNSEEN, '').replace(SPACES, ' ');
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
type Parts = { keys: Set<string>; first: string | undefined; order: string[]; whole: string };
/** On a list these say which class, not who ("Riya Class 4"), unless the name starts with them. Same list in the database. */
export const LIST_WORDS: readonly string[] = ['class', 'batch', 'group', 'new'];
const NOT_NAMES = new Set(LIST_WORDS);
const known = new Map<string, Parts>();
function partsOf(name: string): Parts {
  const hit = known.get(name); if (hit) return hit;
  const plain = tidy(name), { order } = wordsOf(plain), closed = [...closedUp(plain), ...runsOf(order.filter(w => !NOT_NAMES.has(w)), 2)], isPart = (p: string) => letters(p) >= 2 && !/^[0-9]+$/.test(p), first = order.find(isPart);
  const parts = { keys: new Set([...order, ...closed].filter(p => isPart(p) && (p === first || !NOT_NAMES.has(p)))), first, order, whole: order.join(' ') };
  if (known.size >= 2000) known.clear();
  known.set(name, parts); return parts;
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
/** From rows that say when a child was archived. */
export const childNamesOf = (rows: readonly { name: string; archived_at?: string | null; left?: boolean }[]): ChildName[] => rows.map(r => (r.left || r.archived_at ? { name: r.name, left: true } : r.name));

/** true: `text` names one of `children`. `own`: the name of the child it is for, when it goes to one family; that name, and a last name another child shares with it, are theirs to read. */
export function namesAChild(text: string, children: readonly ChildName[], own?: string | null): boolean {
  if (!text.trim() || !children.length) return false;
  const said = tidy(text).replace(OPENING, '').replace(APP_DATE, '$1').replace(/['’]s(?![A-Za-z0-9])/gi, '').replace(BETWEEN, ` ${APART} `), mine = own ? partsOf(own) : null, { order, joined } = wordsOf(said);
  const folded = split(foldText(said)), capitals = new Set(folded.filter(capital).map(nameKey)), stands = new Set(folded.filter(caseless).map(nameKey));
  const big = (list: string[]) => list.map(w => (capitals.has(w) || stands.has(w) || INDIAN.test(w) ? w : APART)), glue = (list: string[]) => list.map(w => (INDIAN.test(w) ? GLUED + w : w));
  const hears = (list: string[], theirs: string[]) => {
    const words = new Set(list), indian = list.filter(w => INDIAN.test(w) && !WEEKDAYS.some(d => w.startsWith(d)));
    return (p: string) => SMALL.has(p) ? words.has(p) && capitals.has(p)
      // The longer name wins where it is as close; a shorter one only when it is closer, in Devanagari (ईशाने is ईशा, not ईशान; in Gujarati ઈશાને can be both). So a word that is this child's own name is not the other child's.
      : INDIAN.test(p) ? indian.some(w => { const as = form(w, p); return as > 0 && !theirs.some(q => { const own = form(w, q); return own >= as && (letters(q) >= letters(p) || (own > as && DEVANAGARI.test(p))); }); })
      // "Oms brush": an s without its apostrophe. Not when that makes a word of its own ("his" from "Hi").
      : words.has(p) || (words.has(`${p}s`) && !SMALL.has(`${p}s`));
  };
  // Side by side in capitals ("Sai Ram"), in small letters unless both are ordinary words ("a good win"), and in an Indian script only words of three letters or more.
  const theirs = [...(mine?.keys ?? [])], rest = mine && withoutOwn(order, mine.order), together = glue(runsOf(big(order), 3)), here = { order, heard: hears([...order, ...joined, ...glue(closedUp(said)), ...together, ...lowRunsOf(order)], theirs), alone: rest && hears(rest, []) };
  // The same with the capitalised words only, for children who have left.
  const gone = children.some(c => typeof c !== 'string' && c.left) ? { order: big(order), heard: hears([...big(order), ...joined.filter(w => !order.includes(w)), ...glue(said.split(/\s+/).filter(w => capital(w) || caseless(w)).flatMap(closedUp)), ...together], theirs), alone: rest && hears(big(rest), []) } : here;
  return children.some(child => {
    const its = partsOf(typeof child === 'string' ? child : child.name), { order: words, heard, alone } = typeof child !== 'string' && child.left ? gone : here, running = ` ${words.join(' ')} `;
    // The whole name of a child who shares a first name: "Mira K" in a note for Mira S.
    if (its.whole.includes(' ') && running.includes(` ${its.whole} `) && !(mine && ` ${mine.whole} `.includes(` ${its.whole} `))) return true;
    // Another child's first name that is this child's last name: "Dev helped Aarav" in a note for Aarav Dev.
    if (mine && alone && its.first && its.first !== mine.first && mine.keys.has(its.first) && alone(its.first)) return true;
    return [...its.keys].some(p => !mine?.keys.has(p) && heard(p));
  });
}
/** What families read in place of a class name that names a child ("Mira and Kabir"). */
export const YOUR_CLASS = 'your class';
export const classNameForFamilies = (name: string, children: readonly ChildName[]): string => (namesAChild(name, children) ? YOUR_CLASS : name);

/** What a guest reads in place of a class name (HIDDEN_CLASS_LABEL in src/coachpage/pageV2.ts is the same). */
export const CLASS_GROUP = 'Class group';
/** The name of a class as a guest may read it: made of class words only, and none of them a word of a child's name ("Tamil’s class" with a Tamil in the academy). `children`: everyone, those who left too. */
export function classNameForGuests(name: string, children: readonly string[]): string {
  if (!plainClassName(name)) return CLASS_GROUP;
  const words = new Set(wordsOf(tidy(name)).order.filter(w => letters(w) >= 2 && !/^[0-9]+$/.test(w) && !SMALL.has(w) && !NOT_NAMES.has(w)));
  return children.some(child => wordsOf(tidy(child)).order.some(w => words.has(w))) ? CLASS_GROUP : name;
}
