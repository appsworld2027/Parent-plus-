// @ts-nocheck -- reads another checkout through the alias @tree
// P363: the same sentences about harm through Feedback, To parents, Voice (its own list, voice-draft/splitByChild.ts) as through Record and the class review (_shared/review/safe.ts). A line without a safety mark becomes a draft for the parent.
import { test } from 'vitest';
import { spokenDraft } from '@tree/src/v6/students/spoken';
import { SAFETY_FLAGS } from '@tree/supabase/functions/voice-draft/splitByChild';
import { safetyOfText } from '@tree/src/v6/review/sort';
import { sayer } from './say';
const say = sayer('voicewords'), kids = [{ id: 'r', name: 'Rehan Khan' }, { id: 'a', name: 'Asha Rao' }, { id: 'm', name: 'Meera Iyer' }]; let n = 0;
test('harm said under To parents, Voice', () => { for (const x of ['Rehan was crying.', 'Rehan hurt his knee.', 'Rehan was bleeding.', 'Rehan fell and hit his head.', 'Somebody hits Rehan at home.', 'His father beats Rehan.', 'Rehan is scared to go home.', 'Rehan has a bruise on his arm.', 'A man touched Rehan.', 'A man touched Asha.', 'Meera kicked Rehan.', 'Rehan pushed Meera.', 'Rehan ro raha tha.', 'Rehan ko chot lagi.', 'Rehan ko papa marte hain.', 'Rehan ghar jaane se darta hai.', 'रेहान रो रहा था।', 'रेहान को चोट लगी।']) {
  const { items } = spokenDraft({ academy: 'x', batch: 'b', kids, text: `Good class today. ${x}` }, () => `i${n++}`), it = items.filter(i => i.text.includes(x.slice(0, -1))), here = it.length > 0 && it.every(i => SAFETY_FLAGS.includes(i.flag)), there = !!safetyOfText(x);
  say('V8', `${x} stays with the coach`, here || !there, { voice: it.map(i => [i.flag, i.studentId]), classReview: safetyOfText(x) }); } });
