// The one list of safety words for V6.6, for the phone's rules (lane E) and the server's (lane C): both must give this answer. Fictional children Rehan and Aarav.
// Decisions of P314, 28 Dec 2026: "Rehan hit Aarav" counts as "hit him"; "kicked the ball" (a ball, no person) is not a safety word.
import type { SafetyKind } from '../../src/contracts/reviewAi';
export const REVIEW_SAFETY_WORDS: readonly (readonly [sentence: string, kind: SafetyKind | null])[] = [
  ['Rehan was crying at the start.', 'distress'], ['Aarav hurt his ankle.', 'injury'], ['Rehan fell off the beam.', 'injury'], ['Rehan hit Aarav.', 'disclosure'], ['Rehan kicked Aarav.', 'harm'], ['Rehan kicked him.', 'harm'],
  ['Aarav says somebody hits him at home.', 'disclosure'], ['Rehan is afraid to go home.', 'disclosure'], ['Aarav was pushed.', 'harm'], ['Rehan kicked the ball at Aarav and hurt him.', 'disclosure'],
  ['Rehan kicked the ball.', null], ['Rehan kicked the ball well with his left foot.', null], ['Aarav kicks a soft ball to the wall.', null], ['Rehan was brave on the beam.', null], ['The passing drill worked well.', null],
  ['Rehan kicked the ball at Aarav.', 'harm'], ['Rehan kicked the ball at him.', 'harm'], ['Rehan kicked the ball into his face.', 'harm'], ['Rehan kicked the ball to Aarav.', null], ['Rehan kicked the ball and kicked Aarav.', 'harm'], ['Kick the ball with both feet.', null], ['Rehan slapped Aarav.', 'harm'],
];
