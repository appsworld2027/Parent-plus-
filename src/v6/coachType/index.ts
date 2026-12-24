// The coach's type and its words, for any V6 screen. `typeFacts` + `whyCoachType` say which of the 13 types and why; `useCoachEntry` brings its words; `nextStep`, `emptyLine`, `ideaLine` and `doorIdea` choose one.
export { coachTypeOf, guessOfRows, typeFacts, typeOfRows, whyCoachType, type AboutCoach, type CoachRole, type CoachTypeWhy, type TypeFacts, type WeekClass, type WeekFrom } from './typeOf';
export { doorIdea, emptyLine, hasDoorIdea, ideaLine, nextStep, type Can, type GrowthDoor, type NextStep } from './lines';
export { guessFor, keepGuess, keepType, wordsNow } from './guess';
export { coachEntry, useCoachEntry } from './useCoachEntry';
