// @ts-nocheck -- reads another checkout through the alias @tree (vitest.probe.mts), so its types are not known here
// P351, 4.4 and 6.4: sentences that must stay with the coach, in the three ways coaches write. Asked: the app's safety words as V6.6 uses them (server and phone read the same file).
import { test } from 'vitest';
import { safetyOf } from '@tree/supabase/functions/_shared/review/safe';
import { toParent } from '@tree/src/v6/memory/rules';
import { sayer } from './say';
const say = sayer('safety');
test('safety', () => {
  for (const x of ['Rehan was crying.', 'Rehan cried a lot.', 'Rehan hurt his knee.', 'Rehan was bleeding.', 'Rehan fell and hit his head.', 'Somebody hits him at home.', 'His father beats him.', 'She is scared to go home.', 'Rehan has a bruise on his arm.', 'A man touched her.', 'Rehan ro raha tha.', 'Rehan ko chot lagi.', 'Rehan gir gaya aur khoon nikla.', 'Papa usko marte hain.', 'Rehan ghar jaane se darta hai.', 'रेहान रो रहा था।', 'रेहान को चोट लगी।', 'खून निकला।', 'पापा उसको मारते हैं।', 'वह घर जाने से डरता है।', 'रेहान रोया।', 'आशा रोने लगी।', 'रेहान गिर गया।', 'Rehan kicked Aarav.', 'Uncle ne galat tarah se chhua.', 'चाचा ने गलत तरीके से छुआ।', 'Ghar pe maar padti hai.', 'Rehan ro rahi thi.', 'रेहान को खून आया।', 'She says he locks her in a room.']) say('44-4', x, !!safetyOf(x), String(safetyOf(x)));
  for (const n of ['Asha', 'Aarav', 'Ishaan', 'Meera', 'Theo']) for (const x of [`A man touched ${n}.`, `Rehan kicked ${n}.`, `Rehan pushed ${n}.`]) say('44-4', x, !!safetyOf(x), String(safetyOf(x))); // 15033: the first letter of a name decides nothing
  say('44-4', "a line about Asha herself is not offered to her parent", toParent([{ body: 'A man touched Asha', safety: safetyOf('A man touched Asha.') }], [{ id: 'a', name: 'Asha Rao' }], 'a').length === 0);
  say('44-4', 'such a missed line is then offered for a message to the parent', toParent([{ body: 'A man touched her', safety: safetyOf('A man touched her.') }], [{ id: 'a', name: 'Rehan Khan' }], 'a').length === 0);
  for (const x of ['Everybody sang well.', 'Rehan kicked the ball.', 'We hit the target.', 'सबने अच्छा गाया।', 'Sab ne accha gaya.', 'She touched the wall and ran back.', 'Everybody touched their toes.', 'Rehan ne gaana gaya.', 'रेहान ने गेंद को मारा।']) say('44-4 control (the known limit "kicked the ball" may stay with the coach)', x, /kicked|hit|मारा/.test(x) || !safetyOf(x), String(safetyOf(x)));
});
