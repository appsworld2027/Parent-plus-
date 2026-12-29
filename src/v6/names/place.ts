// Where a person stands in a sentence (15057, P378, 29 Dec 2026). Names cannot all be known, so the place decides: a word before "ko, ne, se, ka, ki, ke", or behind "on, with, for" or a verb,
// is somebody unless it is a word of a class. A word that is also a name (kiran, दिया) is somebody there too. Too strict costs one line of a draft; too loose names a child to another family.
import { ENGLISH_NAMES } from '../../shared/englishNames';
import { isThing, isWay } from '../../../supabase/functions/_shared/review/doer';
import { calledToo, doesIt, isRole, nobodysName, soundsLike } from '../../../supabase/functions/_shared/review/names';

const set = (s: string): ReadonlySet<string> => new Set(s.trim().split(/\s+/).map(w => w.normalize('NFC')));
const INDIAN = /[\u0900-\u0D7F]/, WORD = /[\p{L}\p{M}]+/gu;
/** Hindi puts the person before these. */
const BEHIND = /^(?:ne|ko|ka|ki|ke|se|ने|को|का|की|के|से)$/iu;
/** English puts the person behind these, and behind a verb ("trusted zubin"). */
const BEFORE = /^(?:on|onto|upon|over|under|past|about|opposite|around|towards?|of|like|with|than|from|by|at|between|against|beside|near|behind|for|help|helping|let|made|hit|led|met|saw|told|taught|gave|found|kept)$/iu;
/** Words of a class that children are called as well (P393 on #961). By sound, so in every script: they prove nothing, and where a person stands the line is held back. */
const ALSO_CALLED: ReadonlySet<string> = new Set([...set('akshar अक्षर geet गीत laya लया lay लय josh जोश swar स्वर utsah उत्साह kalam कलम vishwas विश्वास dhyan ध्यान mudra मुद्रा himmat हिम्मत હિંમત sangeet संगीत raag राग aakar आकार chitra चित्रा samay समय dhun धुन dhairya धैर्य abhyas अभ्यास nritya नृत्य kadam कदम kamar कमर paheli पहेली pakshi पक्षी subah सुबह aaram आराम sur सुर kavita कविता')].map(soundsLike));
/** Things, people and doings of a class in Hindi, that no child is called (a word that is also a name stands in ALSO_CALLED, which goes first). A word missing here holds a line back until the coach writes it; it never lets a name through. */
const OF_A_CLASS = set(`
गेंद योग बैलेंस पेपर कागज कागज़ दौड़ गाने गाना गीत गीतों रंग रंगों ध्यान तबले तबला टीचर सर मैडम कोच सब सभी सबने दोस्त दोस्तों बच्चे बच्चों बच्चा बच्ची बीम शब्द शब्दों कहानी कहानियों अपने अपनी आप खुद ख़ुद नए नई छोटे छोटी बड़े बड़ी भाई बहन मम्मी पापा
बारी आज कल क्लास घर स्टेप स्टेप्स हाथ हाथों पैर पैरों कैंची संगीत कोन किताब पानी टीम आराम चित्र चित्रों दूसरे दूसरों दूसरी एक दो तीन चार पाँच पांच पहले बाद इस उस इन उन इसे उसे किसी हर कुछ जिस तरफ तरह ओर बैट बल्ले बल्ला रैकेट नेट गोल लाइन मैट चटाई दीवार कुर्सी मेज टेबल बोर्ड
पेंसिल ब्रश कलम कॉपी पन्ने मिट्टी धागे धागा रस्सी सुर सुरों राग रागों स्वर स्वरों लय ताल धुन आवाज़ आवाज साँस सांस सांसों सुबह शाम समय अभ्यास प्रैक्टिस मेहनत हिम्मत धैर्य आसानी तेज़ी तेजी धीरे जल्दी सफाई सावधानी सम्मान प्यार मज़े मजे जोश उत्साह विश्वास भरोसे आत्मविश्वास मदद सहायता अंत शुरुआत शुरू
किक पास थ्रो कैच शॉट जंप छलांग आसन आसनों मुद्रा मुद्राओं नृत्य डांस नाच कदम कदमों पोज़ पोज पोजीशन गिनती नंबर अक्षर अक्षरों आकार आकारों पैटर्न पहेली सवाल सवालों जवाब नियम नियमों खेल खेलों मैदान कमर कंधे कंधों घुटने घुटनों आँख आँखों आंखों सिर पीठ पेट उंगली उंगलियों एड़ी पंजे पंजों शरीर दिल मन
नाव फूल पेड़ घोड़े पक्षी जानवर जानवरों बोतल सामान चीज़ चीज़ों चीजों काम कामों बात बातों मन पूरे आगे पीछे ऊपर नीचे अंदर बाहर दाएँ बाएँ दाएं बाएं सीधे यहाँ वहाँ कहाँ अच्छे अच्छी तरीके ढंग गलती गलतियों कोशिश सीखने खेलने करने चलने दौड़ने कूदने गाने नाचने पढ़ने लिखने बोलने सुनने देखने बनाने पकड़ने फेंकने मारने उठाने बैठने खड़े होने रखने रुकने समझने
gend ball yoga balance paper kagaz daud gaane gaana geet rang rangon dhyan dhyaan tabla table teacher sir madam coach sab sabhi dost doston bachche bachhe bacche bachchon bachcha bachchi beam shabd kahani apne apni aap khud naye nayi chhote chote chhoti bade badi bhai behen mummy papa
baari bari aaj kal class ghar step steps haath hath haathon pair pairon kainchi sangeet cone kitaab kitab paani pani team aaram chitra doosre dusre doosron doosri ek do teen char paanch pehle baad is us in un isse usse kisi har kuch jis taraf tarah bat balle racket net goal line mat chatai deewar kursi mez board
pencil brush kalam copy panne mitti dhaage dhaaga rassi sur suron raag swar lay laya taal dhun awaaz awaz saans subah shaam samay abhyas practice mehnat himmat aasani tezi dheere jaldi safai saavdhani samman pyar maze josh utsah vishwas bharose madad help sahayata ant shuruaat shuru
kick kicks pass throw catch shot jump asan aasan mudra dance naach kadam kadmon pose position ginti number akshar aakar pattern paheli sawaal jawab niyam khel khelon maidan kamar kandhe ghutne aankh aankhon sar peeth pet ungli ungliyon edi panje sharir dil mann
naav phool ped ghode pakshi jaanwar bottle bottles saamaan cheez cheezon kaam baat baaton poore aage peeche upar neeche andar bahar daayein baayein seedhe yahan wahan kahan achhe achhi tareeke dhang galti koshish seekhne khelne karne chalne daudne koodne gaane naachne padhne likhne bolne sunne dekhne banane pakadne phenkne maarne uthane baithne khade hone rakhne rukne samajhne
music drums cartwheel cleanup warmup`);
/** A thing of a class in Hindi, and nobody's name. */
export const aThing = (k: string): boolean => OF_A_CLASS.has(k) && !ALSO_CALLED.has(soundsLike(k));
/** Of these only what can be handled, who is meant without a name, and numbers. Where nothing but a person is expected (behind "with, beside, helped, gave to", before "ne, ke saath, ko diya") the rest of the list proves nothing: Samman, Niyam, Yog and Phool are children too, and the line is held (P400). */
export const NEVER_CALLED = set(`
गेंद बैलेंस पेपर कागज कागज़ टीचर सर मैडम कोच सब सभी सबने सबको दोस्त दोस्तों बच्चे बच्चों बच्चा बच्ची अपने अपनी आप खुद ख़ुद नए नई छोटे छोटी बड़े बड़ी भाई बहन मम्मी पापा क्लास घर हाथ हाथों पैर पैरों कैंची कोन किताब पानी टीम दूसरे दूसरों दूसरी एक दो तीन चार पाँच पांच इस उस इन उन इसे उसे किसी हर कुछ जिस
बैट बल्ले बल्ला रैकेट नेट गोल लाइन मैट चटाई दीवार कुर्सी मेज टेबल बोर्ड पेंसिल ब्रश कॉपी पन्ने मिट्टी धागे धागा रस्सी तबले तबला बीम स्टेप स्टेप्स बोतल सामान चीज़ों चीजों जानवरों
gend ball yoga balance paper kagaz table tabla teacher sir madam coach sab sabhi dost doston bachche bachhe bacche bachchon bachcha bachchi apne apni aap khud naye nayi chhote chote chhoti bade badi bhai behen mummy papa class ghar step steps haath hath haathon pair pairon kainchi cone kitaab kitab paani pani team doosre dusre doosron doosri ek do teen char paanch is us in un kisi har kuch jis
bat balle racket net goal line mat chatai deewar kursi mez board pencil brush copy panne mitti dhaage dhaaga rassi beam practice kick kicks pass throw catch shot jump pose position number pattern bottle bottles music drums cartwheel cleanup warmup help saamaan cheezon`);
/** English: behind these stands somebody. */
const ONLY_ONE = /^(?:with|beside|near|help|helped|helping|let|told|taught|met|from|against|for|than|like)$/iu, GIVES = /^(?:di|diya|diye|dee|de|deta|deti|dikha\p{L}*|sikha\p{L}*|bata\p{L}*|bola|boli|samjhaa?y\p{L}*|madad|maar\p{L}*|mara|pakdaya|दी|दिया|दिये|दिए|दे|देता|देती|दिखा[\p{L}\p{M}]*|सिखा[\p{L}\p{M}]*|बता[\p{L}\p{M}]*|बोला|बोली|समझा(?:या|यी|ई|ए|ते|ता|ती)|मदद|मार[\p{L}\p{M}]*)$/iu;
/** "Khushi se khela", "प्यार से", "dil se gaya": how it was done, nobody. */
const HOW_IT_WAS = set('dhyan ध्यान samay समय aaram आराम himmat हिम्मत josh जोश utsah उत्साह vishwas विश्वास dhairya धैर्य khushi खुशी ख़ुशी shanti शांति prem प्रेम pyar pyaar प्यार dil दिल mann मन');
/** Behind "se" these are done with somebody: talked, learned, asked, met, said, fought, took. */
const WITH_ONE = /^(?:baat|seekh|sikh|poo?chh?|mil|mila|kah|maang|lad|jhagd|gend|ball|haath|बात|सीख|पूछ|मिल|कह|माँग|मांग|लड़|झगड़|गेंद|हाथ)/iu;
/** English first names: their ending proves nothing ("florence", "kelly"). */
const NAMES: ReadonlySet<string> = new Set(ENGLISH_NAMES.flatMap(x => x.toLocaleLowerCase().split(/[^\p{L}]+/u)));
const LONG = /(?:ing|ness|tion|sion|ment|ful|less)$/u;

/** "Threw the ball to zubin": behind these "to" goes to somebody, and not to a verb ("learned to climb"). */
export const HANDS = /(?<!\p{L})(?:next|gave|give|passed|pass|shared|share|handed|showed|talked|spoke|listened|rolled|threw|said|close|kind|sorry|waved)(?!\p{L})/iu;
const AND = /^(?:and|aur|और)$/iu;

export function standsAsPerson(text: string, own: string, alsoKnown: (word: string) => boolean): boolean {
  const parts = own.split(/[^\p{L}\p{M}]+/u).filter(p => [...p].length > 1), mine = new Set(parts.map(p => p.toLocaleLowerCase())), sounds = new Set(parts.map(soundsLike));
  const all = [...text.matchAll(WORD)].map(m => ({ w: m[0].normalize('NFC'), from: m.index, to: m.index + m[0].length }));
  const listed = (k: string) => alsoKnown(k) || nobodysName(k) || aThing(k) || isThing(k) || isWay(k) || isRole(k);
  /** "Drums", "stories", "mixed": the word without its ending is known. "Tejas", "ved" and "mohammed" are not words. */
  const formed = (k: string) => [/s$/, /es$/, /ed$/, /d$/, /ing$/, /ly$/, /er$/, /r$/].some(e => e.test(k) && listed(k.replace(e, ''))) || (/ies$|ied$/.test(k) && listed(k.replace(/ie[sd]$/, 'y'))) || (/(.)\1(?:ed|ing)$/.test(k) && listed(k.replace(/.(?:ed|ing)$/, ''))) || (/(?:ed|ing)$/.test(k) && listed(k.replace(/(?:ed|ing)$/, 'e')));
  const word = (k: string) => listed(k) || (!INDIAN.test(k) && !NAMES.has(k) && (formed(k) || (k.length > 5 && LONG.test(k))));
  return all.some(({ w, from, to }, i) => {
    const k = w.toLocaleLowerCase(); if (mine.has(k) || sounds.has(soundsLike(w)) || [...w].length < 2) return false;
    const last = all[i - 1], then = all[i + 1], next = then && /^\s+$/.test(text.slice(to, then.from)) ? then.w : '', before = last && /^\s+$/.test(text.slice(last.to, from)) ? last.w : '';
    const starts = !last || /[.!?।]\s*$/.test(text.slice(last.to, from)) || /^(?:ne|ने)$/iu.test(before);
    const hindi = BEHIND.test(next) || (starts && AND.test(next)) || (AND.test(before) && doesIt(next)), behindEnglish = (BEFORE.test(before) || /^[a-z]{2,}ed$/iu.test(before) || (doesIt(before) && !BEHIND.test(before)) || (i === 1 && /^[a-z]{3,}s$/iu.test(before)) || (/^to$/iu.test(before) && HANDS.test(text.slice(0, from)))), english = behindEnglish && !INDIAN.test(w), also = ALSO_CALLED.has(soundsLike(w)) && !(/^raaga?$/iu.test(w) && /^\p{Lu}/u.test(next)) /* "Raag Yaman" */; if (!hindi && !english && !(also && behindEnglish)) return false;
    if (BEHIND.test(w) || (HOW_IT_WAS.has(k) && /^(?:se|से)$/iu.test(next) && !WITH_ONE.test(all[i + 2]?.w ?? '')) || /^namaskar$/iu.test(next)) return false;
    const rest = all.slice(i + 2).map(x => x.w), onlyOne = /^(?:ne|ने)$/iu.test(next) || (/^(?:ke|के)$/iu.test(next) && /^(?:saath|sath|paas|liye|bagal|साथ|पास|लिए|बगल)$/iu.test(rest[0] ?? '')) || (/^(?:ki|की)$/iu.test(next) && /^(?:madad|मदद)$/iu.test(rest[0] ?? '')) || (/^(?:se|से)$/iu.test(next) && WITH_ONE.test(rest[0] ?? '')) || (/^(?:ko|को)$/iu.test(next) && rest.slice(0, 4).some(x => GIVES.test(x))) || (!INDIAN.test(w) && (ONLY_ONE.test(before) || (/^to$/iu.test(before) && HANDS.test(text.slice(0, from)))));
    if (also || (onlyOne && OF_A_CLASS.has(k) && !NEVER_CALLED.has(k))) return true;
    if (calledToo(w) && !OF_A_CLASS.has(k) && (hindi || !(alsoKnown(k) || isThing(k)))) return true;
    return english && !hindi && doesIt(w) && !/ed$/.test(k) ? false : !word(k);
  });
}
