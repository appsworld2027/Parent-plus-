// The children on a photographed list, line by line (QA-DEF-15000). A name is never guessed out of a line with anything else in it; such a line is counted, so that the coach hears of it.
import { namesFromLines } from '../../onboarding/model';

const ORDINAL = /^\s*[0-9०-९]+[.)-]?\s*/u, AGE = /[\s,(–-]+[0-9०-९]{1,2}\s*(?:y|yrs?|years?)?\.?\s*\)?\s*$/iu;
/** "Class 5" is a heading, not a child of five. */
const HEADING = /^(?:class|batch|group|grade|std|standard|section|level|page|roll|room|week|day|age|total|date|no)\b/iu;
export function namesInList(lines: readonly string[]): { names: string[]; /** Lines with words in them that were not read as a name. */ leftOut: number } {
  const names: string[] = []; let leftOut = 0;
  for (const line of lines) {
    const said = line.replace(ORDINAL, '').trim(), heading = HEADING.test(said) && /[0-9०-९]/u.test(said), name = heading ? undefined : namesFromLines([said.replace(AGE, '')])[0]?.name;
    if (name) names.push(name); else if (!heading && /\p{L}/u.test(said) && /[0-9०-९:@=]/u.test(said)) leftOut++;
  }
  return { names, leftOut };
}
