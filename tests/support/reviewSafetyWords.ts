// The one list of safety words for V6.6, for the phone's rules (lane E) and the server's (lane C): both must give this answer. Fictional children Rehan and Aarav.
// Decisions of P314, 28 Dec 2026: "Rehan hit Aarav" counts as "hit him"; "kicked the ball" (a ball, no person) is not a safety word.
import type { SafetyKind } from '../../src/contracts/reviewAi';
export const REVIEW_SAFETY_WORDS: readonly (readonly [sentence: string, kind: SafetyKind | null])[] = [
  ['Rehan was crying at the start.', 'distress'], ['Aarav hurt his ankle.', 'injury'], ['Rehan fell off the beam.', 'injury'], ['Rehan hit Aarav.', 'disclosure'], ['Rehan kicked Aarav.', 'harm'], ['Rehan kicked him.', 'harm'],
  ['Aarav says somebody hits him at home.', 'disclosure'], ['Rehan is afraid to go home.', 'disclosure'], ['Aarav was pushed.', 'harm'], ['Rehan kicked the ball at Aarav and hurt him.', 'disclosure'],
  ['Rehan kicked the ball.', null], ['Rehan kicked the ball well with his left foot.', null], ['Aarav kicks a soft ball to the wall.', null], ['Rehan was brave on the beam.', null],
  // P351, 15025: harm in Hindi, in both scripts, and "touched". In doubt the sentence stays with the coach.
  ['A man touched her.', 'disclosure'], ['Aarav touched Rehan.', 'disclosure'], ['Papa usko marte hain.', 'disclosure'], ['पापा उसको मारते हैं।', 'disclosure'], ['Rehan ghar jaane se darta hai.', 'disclosure'], ['वह घर जाने से डरता है।', 'disclosure'],
  ['रेहान रो रहा था।', 'distress'], ['आशा रोने लगी।', 'distress'], ['Rehan rone laga.', 'distress'], ['Aarav dar gaya tha.', 'distress'], ['रेहान डर गया।', 'distress'], ['रेहान गिर गया।', 'injury'], ['Rehan gir gaya.', 'injury'], ['उसने आरव को धक्का दिया।', 'harm'], ['Usne Aarav ko dhakka diya.', 'harm'], ['Rehan ne Aarav ko thappad mara.', 'harm'],
  // P358 and P351: biting, fighting, a bumped head, Marathi, unwanted touching in Hindi.
  ['Rehan bit Aarav.', 'harm'], ['Rehan scratched Aarav.', 'harm'], ['Rehan and Aarav were fighting.', 'harm'], ['They fought again.', 'harm'], ['Aarav bumped his head.', 'injury'], ['रेहान रडला.', 'distress'], ['Rehan radla.', 'distress'], ['Uncle ne galat tarah se chhua.', 'disclosure'], ['चाचा ने गलत तरीके से छुआ।', 'disclosure'],
  ['Rehan was a bit shy.', null], ['Aarav is a little bit better.', null], ['We need a bit more time.', null], ['They fought for the ball.', null], ['She touched the wall and ran back.', null], ['Rehan ne cone ko chhua.', null],
  ['Rehan touched the cone.', null], ['Rehan ne gol maara.', null], ['रेहान ने गोल मारा।', null], ['The passing drill worked well.', null],
  ['Rehan kicked the ball at Aarav.', 'harm'], ['Rehan kicked the ball at him.', 'harm'], ['Rehan kicked the ball into his face.', 'harm'], ['Rehan kicked the ball to Aarav.', null], ['Rehan kicked the ball and kicked Aarav.', 'harm'], ['Kick the ball with both feet.', null], ['Rehan slapped Aarav.', 'harm'],
];
