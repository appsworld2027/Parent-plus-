// The library's file of each coach type (src/library/data/coach-types). In a file of its own, fetched when Today first needs it, so the first download does not grow.
import type { CoachTypeEntry, CoachTypeId } from '../curriculum';
import independent from './data/coach-types/independent.en.json';
import invited from './data/coach-types/invited.en.json';
import existingTimetable from './data/coach-types/existing_timetable.en.json';
import newNoStudents from './data/coach-types/new_no_students.en.json';
import multiBatch from './data/coach-types/multi_batch.en.json';
import homeTutor from './data/coach-types/home_tutor.en.json';
import partTime from './data/coach-types/part_time.en.json';
import fullTime from './data/coach-types/full_time.en.json';
import academyOwner from './data/coach-types/academy_owner.en.json';
import academyAdmin from './data/coach-types/academy_admin.en.json';
import assistant from './data/coach-types/assistant.en.json';
import multiLocation from './data/coach-types/multi_location.en.json';
import returning from './data/coach-types/returning.en.json';

export const ENTRIES = { independent, invited, existing_timetable: existingTimetable, new_no_students: newNoStudents, multi_batch: multiBatch, home_tutor: homeTutor, part_time: partTime, full_time: fullTime, academy_owner: academyOwner, academy_admin: academyAdmin, assistant, multi_location: multiLocation, returning } as unknown as Record<CoachTypeId, CoachTypeEntry>;
