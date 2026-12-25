// The week's days and times in the library's words.
import type { Library } from '../../library';
import { isHourLong, timeRange } from './clash';
import { timeLabel, type ClassRow } from './week';

export const dayText = (lib: Library, day: string) => lib.text(`classes.${day.toLowerCase()}` as never);
/** What was understood, an end the coach said and the place included, so the coach can check it. */
export const heardText = (lib: Library, r: ClassRow) => `${r.days.map(d => dayText(lib, d)).join(' · ')} · ${isHourLong(r) ? timeLabel(r.start) : timeRange(r.start, r.end)}${r.place ? ` · ${r.place}` : ''}`;
export const rowText = (lib: Library, r: ClassRow) => `${r.days.map(d => dayText(lib, d)).join(' · ')} · ${timeLabel(r.start)}`;
