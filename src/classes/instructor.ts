// Instructor naming (P5-5). A class may override the batch's instructor; blank means "use the batch's".
export const INSTRUCTOR_MAX = 100;
type Named = { instructor?: string | null };
export const instructorFor = (session: Named | undefined, batch: Named | undefined): string => session?.instructor?.trim() || batch?.instructor?.trim() || '';
export const instructorProblem = (value: string): string | null => value.trim().length > INSTRUCTOR_MAX ? `Use up to ${INSTRUCTOR_MAX} characters for the instructor.` : null;
export const instructorLine = (name: string): string | null => name ? `Instructor: ${name}` : null;
