// Hindi pack headline pairs (1.09), data only: no imports, so strings.ts and headlines.ts can both read it.
// Each row is [English pair, Hindi pair] in the same order as the pack's `copy.headlines`; its review key is `headline.<pack>.<n>`
// (n from 1). NEEDS NATIVE REVIEW: every Hindi pair below is a machine draft not read by a native speaker (founder item).
type Pair = readonly [string, string];
export const HEADLINES_HI: Readonly<Record<string, readonly (readonly [Pair, Pair])[]>> = {
  general: [[['Little steps.', 'Big progress.'], ['छोटे कदम।', 'बड़ी प्रगति।']], [['Every class.', 'A little step.'], ['हर कक्षा।', 'एक छोटा कदम।']]],
  drawing: [[['Little strokes.', 'Big imagination.'], ['छोटी लकीरें।', 'बड़ी कल्पना।']], [['One line at a time.', 'A world of colour.'], ['एक-एक रेखा।', 'रंगों की दुनिया।']], [['Small hands.', 'Bold ideas.'], ['छोटे हाथ।', 'साहसी विचार।']]],
  phonetics: [[['Little sounds.', 'Big discoveries.'], ['छोटी ध्वनियाँ।', 'बड़ी खोजें।']], [['One sound at a time.', 'A world of words.'], ['एक-एक ध्वनि।', 'शब्दों की दुनिया।']], [['Listen. Discover.', 'Say it proud.'], ['सुनें। खोजें।', 'गर्व से बोलें।']]],
  gymnastics: [[['Small moves.', 'Big confidence.'], ['छोटी हरकतें।', 'बड़ा आत्मविश्वास।']], [['Find your balance.', 'Grow your strength.'], ['संतुलन पाएँ।', 'ताकत बढ़ाएँ।']], [['Step by step.', 'Move with confidence.'], ['कदम-कदम।', 'आत्मविश्वास से चलें।']]],
  football: [[['Small touches.', 'Big teamwork.'], ['छोटे स्पर्श।', 'बेहतरीन टीमवर्क।']], [['Keep it close.', 'Play it together.'], ['गेंद पास रखें।', 'मिलकर खेलें।']], [['One pass at a time.', 'Play with confidence.'], ['एक-एक पास।', 'आत्मविश्वास से खेलें।']]],
  dance: [[['Feel the beat.', 'Move your way.'], ['ताल को महसूस करें।', 'अपने ढंग से थिरकें।']], [['Small steps.', 'Big expression.'], ['छोटे कदम।', 'बड़ी अभिव्यक्ति।']], [['Count, move, smile.', 'Dance with confidence.'], ['गिनें, थिरकें, मुस्कुराएँ।', 'आत्मविश्वास से नाचें।']]],
  music: [[['Small sounds.', 'Big feelings.'], ['छोटी धुनें।', 'बड़े एहसास।']], [['Listen closely.', 'Play with heart.'], ['ध्यान से सुनें।', 'दिल से बजाएँ।']], [['One beat at a time.', 'A world of music.'], ['एक-एक ताल।', 'संगीत की दुनिया।']]],
  chess: [[['Think first.', 'Then move.'], ['पहले सोचें।', 'फिर चाल चलें।']], [['One move at a time.', 'A plan takes shape.'], ['एक-एक चाल।', 'योजना बनती जाती है।']], [['Small pieces.', 'Big ideas.'], ['छोटे मोहरे।', 'बड़े विचार।']]],
  maths: [[['Small numbers.', 'Big ideas.'], ['छोटी संख्याएँ।', 'बड़े विचार।']], [['Count it, see it.', 'Think it through.'], ['गिनें, देखें।', 'सोच-समझकर हल करें।']], [['One step at a time.', 'A world of patterns.'], ['एक-एक कदम।', 'पैटर्न की दुनिया।']]],
  storytelling: [[['Once upon a time.', 'Your story begins.'], ['एक समय की बात है।', 'आपकी कहानी शुरू होती है।']], [['Small voices.', 'Big stories.'], ['छोटी आवाज़ें।', 'बड़ी कहानियाँ।']], [['Imagine it.', 'Tell it your way.'], ['कल्पना करें।', 'अपने ढंग से सुनाएँ।']]],
  yoga: [[['Slow breath.', 'Calm mind.'], ['धीमी साँस।', 'शांत मन।']], [['Stretch gently.', 'Stand tall.'], ['धीरे से खिंचाव करें।', 'तनकर खड़े हों।']], [['One pose at a time.', 'Move with care.'], ['एक-एक आसन।', 'ध्यान से करें।']]],
  handwriting: [[['Steady hands.', 'Clear letters.'], ['स्थिर हाथ।', 'साफ़ अक्षर।']], [['One stroke at a time.', 'Writing with care.'], ['एक-एक लकीर।', 'ध्यान से लिखना।']], [['Small loops.', 'Proud pages.'], ['छोटे गोले।', 'गर्व भरे पन्ने।']]],
  tuition: [[['Ask questions.', 'Understand deeply.'], ['सवाल पूछें।', 'गहराई से समझें।']], [['One concept at a time.', 'Learning with confidence.'], ['एक-एक अवधारणा।', 'आत्मविश्वास से सीखना।']], [['Steady practice.', 'Clear thinking.'], ['नियमित अभ्यास।', 'स्पष्ट सोच।']]],
  skating: [[['Steady feet.', 'Smooth glides.'], ['स्थिर पैर।', 'सहज फिसलन।']], [['Balance first.', 'Confidence next.'], ['पहले संतुलन।', 'फिर आत्मविश्वास।']], [['One push.', 'One glide.'], ['एक धक्का।', 'एक फिसलन।']]],
  martial_arts: [[['Strong stance.', 'Calm mind.'], ['मज़बूत मुद्रा।', 'शांत मन।']], [['Respect first.', 'Technique next.'], ['पहले सम्मान।', 'फिर तकनीक।']], [['Step by step.', 'Focus and control.'], ['कदम-कदम।', 'ध्यान और नियंत्रण।']]],
};
export const HEADLINE_REVIEW_KEYS: readonly string[] = Object.entries(HEADLINES_HI).flatMap(([pack, rows]) => rows.map((_r, i) => `headline.${pack}.${i + 1}`));
