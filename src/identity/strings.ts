// 1.09 Language preference (module 17). English is the default; Hindi is optional. A missing translation falls back to English,
// and an unknown key to the key itself, so a screen is never blank. Pure: no clock, no database, no React. Strings are generic
// (no child data, no contact details). More keys are added by screen owners; Hindi may lag English and then falls back.
import { HEADLINE_REVIEW_KEYS } from './headlinesHi';
export const LANGUAGES = ['en', 'hi'] as const;
export type Language = (typeof LANGUAGES)[number];

const EN = {
  'today.greeting': 'Welcome back',
  'today.greetingNamed': 'Welcome back, {name}',
  'today.nextClass': 'Your next class',
  'today.markAttendance': 'Mark attendance',
  'share.pageInvite': 'See my classes and send an enquiry',
  'pack.awaitingSignOff.title': 'Waiting for a qualified coach to review this subject',
  'pack.awaitingSignOff.body': 'Plans for {subject} stay switched off until a qualified coach has reviewed them. Other subjects work as usual.',
  'hero.greetingNamed': 'Hi {name}',
  'hero.greeting': 'Hi there',
  'hero.ready': 'Your classes are ready',
  'hero.addDays': 'Add your class days to see your next plan',
  'common.save': 'Save',
  'common.notNow': 'Not now',
  // VIS-B persona fields (prototype STYLES, AGES, MODES).
  'persona.style': 'Style',
  'persona.ageGroup': 'Age group',
  'persona.teachingMode': 'Teaching mode',
  'persona.notSet': 'Not set (neutral)',
  'persona.fieldsNote': 'These only change how we word things. They never change your theme, your content or any price.',
  'persona.style.playful': 'Playful',
  'persona.style.structured': 'Structured',
  'persona.style.calm': 'Calm',
  'persona.style.energetic': 'Energetic',
  'persona.age.3_5': '3–5 years',
  'persona.age.5_7': '5–7 years',
  'persona.age.6_8': '6–8 years',
  'persona.age.8_12': '8–12 years',
  'persona.age.13_plus': '13+ years',
  'persona.age.mixed': 'Mixed ages',
  'persona.mode.at_home': 'At my home',
  'persona.mode.learner_home': 'At the learner’s home',
  'persona.mode.studio': 'Studio or venue',
  'persona.mode.online': 'Online',
  'persona.mode.hybrid': 'Hybrid',
  'persona.saved': 'Saved.',
  'persona.resetToSuggested': 'Reset to not set',
  'asset.classes': 'Classes',
  'asset.timingsTbc': 'Timings to be confirmed',
  'asset.scanDetails': 'Scan for details',
  'asset.scanPage': 'Scan to see the page',
  'asset.welcome': 'Welcome!',
  'asset.welcomePrivate': 'Updates about your child arrive privately in Parent Plus.',
  'asset.with': 'with {name}',
  'asset.withBoth': '{activity} with {name}',
  // Sharing studio chrome and share messages (lane P203). {subject} keeps its case, {subjectLower} is lower-cased by the caller.
  'share.heading': 'Made for you to share',
  'share.format': 'Format',
  'share.language': 'Language',
  'share.format.page': 'Page link',
  'share.format.card': 'Visiting card',
  'share.format.dp': 'WhatsApp picture',
  'share.format.group': 'Group icon',
  'share.format.brochure': 'Brochure',
  'share.format.qr': 'QR code',
  'share.format.status': 'WhatsApp Status',
  'share.noChildNames': 'No child names, no phone numbers. The link is your only contact.',
  'share.sheetHint': 'Share message opens your phone’s share sheet: choose WhatsApp or any app.',
  'share.shareMessage': 'Share message',
  'share.copyLink': 'Copy link',
  'share.tryAgain': 'Try again',
  'share.shared': 'Shared.',
  'share.downloaded': 'Message downloaded.',
  'share.linkCopied': 'Link copied.',
  'share.academyTitle': 'Your academy manages the public page',
  'share.academyNote': 'As an academy coach you have the teaching studio; the owner publishes pages and shares identity assets.',
  'share.msg.page': '{subject} classes with {name}: details for parents are here: {link}',
  'share.msg.card': 'Hello! Here is my coaching card for {subjectLower} classes. More at {link}',
  'share.msg.dp': '{name} · {subject} classes. Details for parents: {link}',
  'share.msg.group': 'Welcome to our {subjectLower} group. Class updates for your child arrive privately in Parent Plus.',
  'share.msg.brochure': 'Our {subjectLower} programme for the next four weeks. Details: {link}',
  'share.msg.qr': 'Scan to see my {subjectLower} classes: {link}',
  'share.msg.status': 'New {subjectLower} batch timings are on my page: {link}',
} as const;
export type StringKey = keyof typeof EN;
export const STRING_KEYS = Object.keys(EN) as StringKey[];

// Hindi covers the keys below; any key left out falls back to English (never blank).
const HI: Partial<Record<StringKey, string>> = {
  'today.greeting': 'वापसी पर स्वागत है',
  'today.greetingNamed': 'वापसी पर स्वागत है, {name}',
  'today.nextClass': 'आपकी अगली कक्षा',
  'today.markAttendance': 'उपस्थिति दर्ज करें',
  'hero.greetingNamed': 'नमस्ते {name}',
  'hero.greeting': 'नमस्ते',
  'hero.ready': 'आपकी कक्षाएँ तैयार हैं',
  'hero.addDays': 'अगली योजना देखने के लिए अपनी कक्षा के दिन जोड़ें',
  'common.save': 'सहेजें',
  'common.notNow': 'अभी नहीं',
  // VIS-B: Hindi below is a machine draft, native review pending.
  'persona.style': 'शैली',
  'persona.ageGroup': 'आयु वर्ग',
  'persona.teachingMode': 'पढ़ाने का तरीका',
  'persona.notSet': 'तय नहीं (तटस्थ)',
  'persona.fieldsNote': 'ये केवल हमारे शब्दों का ढंग बदलते हैं। ये आपकी थीम, आपकी सामग्री या किसी कीमत को कभी नहीं बदलते।',
  'persona.style.playful': 'खेल-खेल में',
  'persona.style.structured': 'क्रमबद्ध',
  'persona.style.calm': 'शांत',
  'persona.style.energetic': 'ऊर्जावान',
  'persona.age.3_5': '3–5 वर्ष',
  'persona.age.5_7': '5–7 वर्ष',
  'persona.age.6_8': '6–8 वर्ष',
  'persona.age.8_12': '8–12 वर्ष',
  'persona.age.13_plus': '13+ वर्ष',
  'persona.age.mixed': 'मिली-जुली उम्र',
  'persona.mode.at_home': 'मेरे घर पर',
  'persona.mode.learner_home': 'विद्यार्थी के घर पर',
  'persona.mode.studio': 'स्टूडियो या स्थल',
  'persona.mode.online': 'ऑनलाइन',
  'persona.mode.hybrid': 'मिश्रित',
  'persona.saved': 'सहेजा गया।',
  'persona.resetToSuggested': 'तय नहीं पर लौटाएँ',
  // NEEDS NATIVE REVIEW (founder item, register 1.09): new Hindi strings below were not reviewed by a native speaker; see NEEDS_NATIVE_REVIEW.
  'asset.classes': 'कक्षाएँ',
  'asset.timingsTbc': 'समय की पुष्टि होनी है',
  'asset.scanDetails': 'जानकारी के लिए स्कैन करें',
  'asset.scanPage': 'पेज देखने के लिए स्कैन करें',
  'asset.welcome': 'स्वागत है!',
  'asset.welcomePrivate': 'आपके बच्चे की जानकारी Parent Plus में निजी रूप से आती है।',
  'asset.with': '{name} के साथ',
  'asset.withBoth': '{name} के साथ {activity}',
  // Sharing (lane P203): machine-drafted Hindi, NEEDS NATIVE REVIEW (listed in NEEDS_NATIVE_REVIEW).
  'share.pageInvite': 'मेरी कक्षाएँ देखें और पूछताछ भेजें',
  // G+5 (machine draft, NEEDS NATIVE REVIEW)
  'pack.awaitingSignOff.title': 'इस विषय की समीक्षा के लिए योग्य कोच का इंतज़ार है',
  'pack.awaitingSignOff.body': '{subject} की योजनाएँ तब तक बंद रहेंगी जब तक कोई योग्य कोच उनकी समीक्षा नहीं कर लेता। बाकी विषय सामान्य रूप से काम करेंगे।',
  'share.heading': 'आपके साझा करने के लिए तैयार',
  'share.format': 'प्रारूप',
  'share.language': 'भाषा',
  'share.format.page': 'पेज लिंक',
  'share.format.card': 'विज़िटिंग कार्ड',
  'share.format.dp': 'WhatsApp चित्र',
  'share.format.group': 'ग्रुप आइकन',
  'share.format.brochure': 'ब्रोशर',
  'share.format.qr': 'QR कोड',
  'share.format.status': 'WhatsApp स्टेटस',
  'share.noChildNames': 'किसी बच्चे का नाम या फ़ोन नंबर नहीं। लिंक ही आपका एकमात्र संपर्क है।',
  'share.sheetHint': 'संदेश साझा करें दबाने पर आपके फ़ोन की शेयर शीट खुलती है: WhatsApp या कोई भी ऐप चुनें।',
  'share.shareMessage': 'संदेश साझा करें',
  'share.copyLink': 'लिंक कॉपी करें',
  'share.tryAgain': 'फिर कोशिश करें',
  'share.shared': 'साझा किया गया।',
  'share.downloaded': 'संदेश डाउनलोड हो गया।',
  'share.linkCopied': 'लिंक कॉपी हो गया।',
  'share.academyTitle': 'सार्वजनिक पेज आपकी अकादमी संभालती है',
  'share.academyNote': 'अकादमी कोच के रूप में आपके पास शिक्षण स्टूडियो है; पेज प्रकाशित करना और पहचान सामग्री साझा करना मालिक का काम है।',
  'share.msg.page': '{name} के साथ {subject} क्लास: अभिभावकों के लिए जानकारी यहाँ है: {link}',
  'share.msg.card': 'नमस्ते! {subject} क्लास के लिए मेरा कार्ड। अधिक जानकारी: {link}',
  'share.msg.dp': '{name} · {subject} क्लास। जानकारी: {link}',
  'share.msg.group': 'हमारे {subject} ग्रुप में स्वागत है। बच्चे की अपडेट Parent Plus में निजी रूप से आएगी।',
  'share.msg.brochure': 'अगले चार हफ़्तों का कार्यक्रम: {link}',
  'share.msg.qr': 'मेरी क्लास देखने के लिए स्कैन करें: {link}',
  'share.msg.status': 'नई बैच टाइमिंग मेरे पेज पर: {link}',
};
// Every Hindi string above whose key is listed here is NEW and unreviewed: NEEDS NATIVE REVIEW before launch.
const SHARE_REVIEW = ['share.pageInvite', 'share.heading', 'share.format', 'share.language', 'share.format.page', 'share.format.card', 'share.format.dp', 'share.format.group', 'share.format.brochure', 'share.format.qr', 'share.format.status', 'share.noChildNames', 'share.sheetHint', 'share.shareMessage', 'share.copyLink', 'share.tryAgain', 'share.shared', 'share.downloaded', 'share.linkCopied', 'share.academyTitle', 'share.academyNote', 'share.msg.page', 'share.msg.card', 'share.msg.dp', 'share.msg.group', 'share.msg.brochure', 'share.msg.qr', 'share.msg.status'];
export const NEEDS_NATIVE_REVIEW: readonly string[] = ['asset.classes', 'asset.timingsTbc', 'asset.scanDetails', 'asset.scanPage', 'asset.welcome', 'asset.welcomePrivate', 'asset.with', 'asset.withBoth', ...SHARE_REVIEW, 'pack.awaitingSignOff.title', 'pack.awaitingSignOff.body', ...HEADLINE_REVIEW_KEYS];
const TABLES: Record<Language, Partial<Record<StringKey, string>>> = { en: EN, hi: HI };

export function resolveLanguage(input: unknown): Language {
  if (typeof input !== 'string') return 'en';
  const v = input.trim().toLowerCase();
  return (LANGUAGES as readonly string[]).includes(v) ? (v as Language) : 'en';
}

export function tr(key: StringKey, language: Language, values?: Record<string, string>): string {
  const lang = resolveLanguage(language);
  const has = (t: Partial<Record<StringKey, string>>) => (typeof key === 'string' && Object.hasOwn(t, key) ? t[key] : undefined);
  const raw = has(TABLES[lang]) || has(EN) || String(key);
  return raw.replace(/\{(\w+)\}/g, (_m, k: string) => (values && Object.hasOwn(values, k) && values[k] ? values[k] : '')).replace(/[,\s]+$/, '').replace(/\s{2,}/g, ' ');
}
