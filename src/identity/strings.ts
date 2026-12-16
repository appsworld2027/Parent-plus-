// 1.09 Language preference (module 17). English is the default; Hindi is optional. A missing translation falls back to English,
// and an unknown key to the key itself, so a screen is never blank. Pure: no clock, no database, no React. Strings are generic
// (no child data, no contact details). More keys are added by screen owners; Hindi may lag English and then falls back.
export const LANGUAGES = ['en', 'hi'] as const;
export type Language = (typeof LANGUAGES)[number];

const EN = {
  'today.greeting': 'Welcome back',
  'today.greetingNamed': 'Welcome back, {name}',
  'today.nextClass': 'Your next class',
  'today.markAttendance': 'Mark attendance',
  'share.pageInvite': 'See my classes and send an enquiry',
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
};
// Every Hindi string above whose key is listed here is NEW and unreviewed: NEEDS NATIVE REVIEW before launch.
export const NEEDS_NATIVE_REVIEW: readonly string[] = ['asset.classes', 'asset.timingsTbc', 'asset.scanDetails', 'asset.scanPage', 'asset.welcome', 'asset.welcomePrivate', 'asset.with', 'asset.withBoth', 'headline.general.1', 'headline.general.2'];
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
