// Cross-lane contract (V6.6, lane B): the shape of every table row and database function of class review, class memory, recordings and shared pictures.
// The design, the reasons, the errors and the locks are in docs/engineering/DATABASE_CHANGES.md, "28 Dec 2026 (Coach Plus V6.6)". Types, limits and two small key makers; no reads and no writes.
// Every id is made on the phone (a uuid), so the same save sent twice changes nothing. Every time is an ISO time in UTC.

export const NOTE_SECTIONS = ['class', 'student', 'next'] as const;
export type NoteSection = (typeof NOTE_SECTIONS)[number];
/** Where a line came from (V6-R-80). wrote: "You wrote". added: "You added", a line put in while checking. moment: the coach's own words written or spoken with Record. */
export const NOTE_SOURCES = ['said', 'wrote', 'added', 'tapped', 'moment', 'ai_saw', 'ai_heard', 'ai_idea'] as const;
export type NoteSource = (typeof NOTE_SOURCES)[number];
/** The safety kinds of supabase/functions/voice-draft/splitByChild.ts (SAFETY_FLAGS). Such a line is never an idea and never offered for a parent. */
export const SAFETY_KINDS = ['injury', 'distress', 'harm', 'disclosure'] as const;
export type SafetyKind = (typeof SAFETY_KINDS)[number];
/** up: going well. work: needs practice. */
export type SkillValue = 'up' | 'work';
export type ReviewMode = 'voice' | 'file' | 'write' | 'taps';
export type Aim = 'yes' | 'part' | 'no';
export type Pace = 'short' | 'right' | 'long';
/** text: written, no recording. file: a PDF or a sound file. A chosen picture is `photo`, a chosen video is `video`. */
export type CaptureMode = 'audio' | 'video' | 'photo' | 'file' | 'text';
/** me: My teaching. keep: Others, linked to nothing. review: the sound of a class review that stays on the phone; the row says only that it is there. */
export type CapturePurpose = 'class' | 'student' | 'me' | 'keep' | 'review';
export type AiKind = 'words' | 'sort' | 'moment';

/** What the database refuses beyond. Lengths are in characters. */
export const CLASS_REVIEW_LIMITS = {
  body: 500, quote: 500, title: 80, words: 3000, points: 7, students: 30, caption: 140, theme: 60, topic: 200, lesson: 120, activityName: 160, activityKey: 160, skill: 60,
  skillsPerLine: 8, linesPerRequest: 200, reflectionsPerRequest: 30, linesPerReview: 400, removedPerRequest: 400, /** Kept in whole seconds: parts are cut off, 12.9 is 12. */ seconds: 36_000, courseWeek: 60, courseMonth: 60,
  /** Rows of one read. */ page: 200, defaultPage: 20,
  /** The shared picture, a JPEG drawn again on the phone. */ pictureBytes: 5_242_880, pictureLongestSide: 1080,
} as const;
/** For one coach in 24 hours. Claude's default, not separately approved. */
export const AI_USES_A_DAY: Record<AiKind, number> = { words: 20, sort: 20, moment: 10 };

// ---- What the phone sends -------------------------------------------------------------------------------------------------------------------------
/** One line for the class, a child or the next class. `student` is there when, and only when, `section` is student. Both activity fields, or neither. `worked` only on a class line that has an activity. */
export type NoteLineIn = {
  id: string; section: NoteSection; student?: string | null; activity_key?: string | null; activity_name?: string | null; worked?: boolean | null;
  body: string; source: NoteSource; /** The exact words behind the line, as said. */ quote?: string | null; at_seconds?: number | null; edited?: boolean; safety?: SafetyKind | null;
};
/** A skill of a student line of the same request. `pack` is the course code; `skill` a word of `knownSkills`. */
export type NoteSkillIn = { note: string; pack: string; skill: string; value: SkillValue };
/** A line for My teaching. */
export type ReflectionIn = { id: string; body: string; theme?: string | null; source: NoteSource; quote?: string | null; at_seconds?: number | null };
/** topic, course, course_month, course_week and lesson are kept from the first save and never change afterwards. `course_month`: 1 is the first approved month of the class, as `class_lessons` lists them.
 *  `removed`: lines and My teaching lines the coach took out, also of moments that were waiting. A waiting line that is not named here joins the review as it is. */
export type ClassReviewIn = {
  id: string; session: string; mode: ReviewMode; seconds?: number | null; aim?: Aim | null; pace?: Pace | null;
  topic?: string | null; course?: string | null; course_month?: number | null; course_week?: number | null; lesson?: string | null; removed?: string[];
};
/** A key point of a recording, for its own page. Points of a class or child also go along as lines; those of Others are only here. What was said in a video as a whole is never sent, only the short words behind a point. */
export type CapturePoint = { body: string; source: NoteSource; quote?: string | null; at_seconds?: number | null };
/** `session` empty: linked to no class; then no lines, but My teaching lines may go along. purpose me: reflections, and with a class lines for the next class. purpose keep: no session, no student, no lines. purpose review: a session and nothing else.
 *  `students`: needed for purpose student. The children it is about and, for a photo or video, every child who can be seen in it. Each of those needs a parent's yes. */
export type CaptureIn = {
  id: string; academy: string; session?: string | null; students?: string[]; mode: CaptureMode; purpose: CapturePurpose; title: string; words?: string | null; points?: CapturePoint[]; seconds?: number | null;
  activity_key?: string | null; activity_name?: string | null; has_sound?: boolean; from_file?: boolean; /** The words were written with AI and checked by the coach. */ with_ai?: boolean;
};

// ---- The functions: name, arguments, answer -------------------------------------------------------------------------------------------------------
export type ClassReviewFunctions = {
  /** p_expected_revision: 0 for the first save, else the HIGHEST revision this phone was told, by any answer or read. A repeat of a save answers with the revision of then, which can be lower than the one a moment saved since has given it. */
  save_class_review: { in: { p_review: ClassReviewIn; p_lines: NoteLineIn[]; p_skills: NoteSkillIn[]; p_reflections: ReflectionIn[]; p_expected_revision: number }; out: { id: string; revision: number; saved_at: string; /** Waiting lines that joined. */ joined: number } };
  save_capture: { in: { p_capture: CaptureIn; p_lines: NoteLineIn[]; p_skills: NoteSkillIn[]; p_reflections: ReflectionIn[] }; out: { id: string; state: 'joined' | 'waiting' | 'alone'; review: string | null; revision: number | null } };
  /** Title, words and "the sound is still on my phone". null leaves a field as it is. The lines are changed in the review. p_expected_revision: the one the phone last read; null does not ask, for "Remove the sound". */
  change_capture: { in: { p_capture: string; p_title: string | null; p_words: string | null; p_has_sound: boolean | null; p_expected_revision: number | null }; out: { id: string; revision: number } };
  /** Deleting an id the server does not know is not an error, and a save of that id that arrives later is refused with `deleted`. `pictures`: shared pictures of moments of this class. They stay with the parent until they are taken back. */
  delete_class_review: { in: { p_review: string }; out: { id: string; pictures: number } };
  delete_capture: { in: { p_capture: string }; out: { id: string } };
  /** p_name: the title as it is on that day. */
  set_activity_done: { in: { p_session: string; p_activity: string; p_name: string; p_done: boolean }; out: boolean };
  /** One row for each class date and coach, newest first. p_batch null: every class. A class that another was joined into also gives the dates of the old one. p_before: the starts_at of the last row; classes that start at the same moment always come together. */
  class_memory: { in: { p_academy: string; p_batch: string | null; p_before: string | null; p_limit: number }; out: ClassMemoryRow[] };
  /** The lines about one child, newest class first. Same paging. */
  student_memory: { in: { p_academy: string; p_student: string; p_before: string | null; p_limit: number }; out: StudentMemoryRow[] };
  /** Only the caller's own lines, whoever asks. p_before: `at` of the last row. */
  my_teaching: { in: { p_academy: string; p_before: string | null; p_limit: number }; out: MyTeachingRow[] };
  /** The list Recordings: only the caller's own, newest first. p_before: `created_at` of the last row. */
  my_captures: { in: { p_academy: string; p_before: string | null; p_limit: number }; out: CaptureOut[] };
  /** Which parents agreed to what, for the children of a class date, or without a class for all children the caller teaches. */
  class_media_agreements: { in: { p_academy: string; p_session: string | null }; out: MediaAgreementRow[] };
  /** The parent's five answers in one save. The older parent_media_permission stays for older apps and leaves AI at no. */
  parent_media_choices: { in: { p_link: string; p_photos: boolean; p_videos: boolean; p_sharing: boolean; p_ai_notes: boolean }; out: null };
  get_parent_media_choices: { in: Record<string, never>; out: ParentMediaChoicesRow[] };
  /** Step 1 of a shared picture, after save_capture: the place to upload the JPEG to (bucket CLASS_PICTURE_BUCKET, no overwrite). p_student null: no child can be seen, it goes to the whole class. */
  prepare_moment_picture: { in: { p_capture: string; p_media: string; p_student: string | null; p_bytes: number }; out: string };
  /** Step 2, after the upload. p_request becomes the id of the share. `parents`: how many families can see it now. */
  share_moment_picture: { in: { p_request: string; p_capture: string; p_media: string; p_student: string | null; p_caption: string }; out: { id: string; observation: string; parents: number; shared_at: string } };
  withdraw_moment_picture: { in: { p_share: string }; out: { id: string; withdrawn_at: string } };
};
export const CLASS_PICTURE_BUCKET = 'parentplus-class-media';
/** For Edge Functions only, with the service key. */
export type ClassReviewServerFunctions = {
  /** Every child of the academy, also archived ones, with every written spelling of their name: to hide the names before an AI is asked. Never sent back to a phone. */
  ai_child_names: { in: { p_academy: string }; out: { id: string; names: string[] }[] };
  /** Counts one use. Refuses with 42501 (hint `access`) a person who is neither the owner nor active staff of that academy, with P0409 (hint `limit`) at the limit of the day. Before the AI service. */
  reserve_ai_use: { in: { p_academy: string; p_user: string; p_kind: AiKind }; out: null };
  /** Paths of shared pictures to delete now, oldest first, at most p_max. */
  moment_pictures_to_delete: { in: { p_max: number }; out: string[] };
  /** Only after storage said the file is gone. */
  moment_picture_deleted: { in: { p_path: string }; out: null };
};

// ---- What a read answers --------------------------------------------------------------------------------------------------------------------------
export type SkillOut = { pack: string; skill: string; value: SkillValue };
export type NoteLineOut = {
  id: string; section: NoteSection; student: string | null; student_name: string | null; activity_key: string | null; activity_name: string | null; worked: boolean | null; body: string; source: NoteSource;
  quote: string | null; at_seconds: number | null; edited: boolean; safety: SafetyKind | null; capture: string | null; created_at: string; skills: SkillOut[];
};
export type ReflectionOut = { id: string; body: string; theme: string | null; source: NoteSource; quote: string | null; at_seconds: number | null; capture: string | null; created_at: string };
export type ClassReviewOut = { id: string; revision: number; mode: ReviewMode; seconds: number | null; aim: Aim | null; pace: Pace | null; topic: string | null; course: string | null; course_month: number | null; course_week: number | null; lesson: string | null; saved_at: string };
/** review null: not reviewed yet, only moments, or only ticked activities (`notes` and `reflections` empty). `reflections` holds something only in the caller's own rows. */
export type ClassMemoryRow = {
  session_id: string; batch_id: string; class_name: string; starts_at: string; ends_at: string; cancelled: boolean; coach_id: string | null; coach_name: string | null; mine: boolean;
  review: ClassReviewOut | null; notes: NoteLineOut[]; reflections: ReflectionOut[]; done: { key: string; name: string }[];
};
/** `quote` holds the words as they were said, also a classmate's name: a child's page shows it only through the app's name rule, with the children the academy has at that moment (V6-R-84, V6-GAP-22). */
export type StudentMemoryRow = {
  note_id: string; session_id: string; batch_id: string; class_name: string; starts_at: string; coach_id: string | null; coach_name: string | null; mine: boolean; reviewed: boolean;
  activity_key: string | null; activity_name: string | null; body: string; source: NoteSource; quote: string | null; at_seconds: number | null; edited: boolean; safety: SafetyKind | null; capture_id: string | null; created_at: string; skills: SkillOut[];
};
/** `at`: the start of the class, or the day it was written when there is no class. */
export type MyTeachingRow = ReflectionOut & { at: string; session_id: string | null; batch_id: string | null; class_name: string | null; reviewed: boolean };
/** No path, address or file name. `share`: the picture of this recording that is with a parent now. */
export type CaptureOut = {
  id: string; revision: number; session_id: string | null; batch_id: string | null; class_name: string | null; starts_at: string | null; students: { id: string; name: string }[]; mode: CaptureMode; purpose: CapturePurpose; title: string; words: string; points: CapturePoint[]; seconds: number | null;
  activity_key: string | null; activity_name: string | null; has_sound: boolean; from_file: boolean; /** "Written with AI, checked by you", else "Your words". */ with_ai: boolean; share: string | null; created_at: string;
};
export type MediaAgreementRow = { student_id: string; photos: boolean; videos: boolean; sharing: boolean; ai_notes: boolean };
export type ParentMediaChoicesRow = { link_id: string; allow_photos: boolean; allow_videos: boolean; allow_parent_sharing: boolean; allow_ai_notes: boolean; source: string; recorded_at: string };

// ---- Rows of the tables that the app may read directly, under row security: ticks, shared pictures and the export ------------ ---------------------
export type ActivityTickRow = { session_id: string; activity_key: string; activity_name: string; coach_id: string; academy_id: string; batch_id: string; done_at: string };
/** student_id null: the whole class. */
export type MomentShareRow = {
  id: string; academy_id: string; batch_id: string; session_id: string; coach_id: string | null; capture_id: string | null; student_id: string | null; media_id: string | null; observation_id: string | null;
  activity_name: string | null; caption: string; from_video: boolean; shared_at: string; withdrawn_at: string | null; file_deleted_at: string | null;
};
/** For a parent, in `snapshot.moment` of their feed row. The caption is `snapshot.note`, the picture the one id in `snapshot.media_ids`. activity and class_name are empty, or neutral, where they would name another child. */
export type SharedPictureCard = { share: string; activity: string | null; class_name: string; class_at: string; coach_name: string | null };
/** For the coach's export (src/account/rules.ts): table and stable order. Each has academy_id, and row security leaves out what the caller may not read. A server without them answers 42P01 or PGRST205: nothing to export. */
export const CLASS_REVIEW_EXPORT = {
  class_reviews: ['id'], class_notes: ['id'], class_note_skills: ['note_id', 'skill'], class_activity_ticks: ['session_id', 'activity_key', 'coach_id'], coach_reflections: ['id'], captures: ['id'], capture_students: ['capture_id', 'student_id'], moment_shares: ['id'],
} as const;

// ---- Refusals -------------------------------------------------------------------------------------------------------------------------------------
/** `code` and `hint` of the error. The texts are for logs; the screens use their own words.
 *  changed: another phone saved first, read again and show the newer one. deleted: it was deleted meanwhile. different: this id was used for something else. shared: take the picture back first.
 *  child: a child who had not joined the class by that date, or in a photo or video was not in it on that date (202612281070) (`details` holds the id). agreement: a parent has not agreed (`details` holds the id, where the caller may know it). form, limit: the request itself is wrong.
 *  one_child: in a photo or video only the one child who can be seen may be shared, or nobody; more than one, or another one than the recording names, is refused. cancelled: no picture of a cancelled class.
 *  not_connected: no parent of this child, or of this class, is connected; nothing was uploaded or sent. For the coach: "No parent of (child) is connected to Parent Plus yet. Connect them first, then share." For a class: "No parent of this class is connected yet." upload: the picture did not arrive. owner: only the academy's owner shares pictures. empty: nothing to keep.
 *  A caption that names a child is refused by the older name check, without a hint: 22023, or P0409 when it asks whether a word is a name, as for every message to a parent. */
export const CLASS_REVIEW_HINTS = ['changed', 'deleted', 'different', 'shared', 'child', 'one_child', 'cancelled', 'agreement', 'form', 'limit', 'not_connected', 'upload', 'owner', 'empty', 'access'] as const;
export type ClassReviewHint = (typeof CLASS_REVIEW_HINTS)[number];
export const CLASS_REVIEW_CODES: Record<ClassReviewHint, '42501' | '22023' | 'P0409'> = {
  changed: 'P0409', deleted: 'P0409', different: 'P0409', shared: 'P0409', child: '22023', one_child: '22023', cancelled: 'P0409', agreement: '42501', form: '22023', limit: '22023', not_connected: 'P0409', upload: 'P0409', owner: '42501', empty: '22023', access: '42501',
};

// ---- activity_key ---------------------------------------------------------------------------------------------------------------------------------
/** What `activity_key` may look like; the database checks the same form. */
export const ACTIVITY_KEY = /^(lib:[a-z_]{2,40}:[a-z0-9-]{1,60}:[0-9]{1,2}|own:[^\s\p{Cc}](?:[^\p{Cc}]{0,118}[^\s\p{Cc}])?)$/u;
/** A stage of a library lesson. It has no id of its own: course, lesson and its place, 0 first. */
export const libraryActivityKey = (course: string, template: string, place: number): string => `lib:${course}:${template}:${place}`;
/** One the coach typed: "Beam walk", " beam  walk. " and "BEAM WALK" are one. null when nothing is left of it. */
export function ownActivityKey(name: string): string | null {
  const clean = [...name.normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{M}\p{N}]+/gu, ' ').trim()].slice(0, 120).join('').trim();
  return clean ? `own:${clean}` : null;
}
