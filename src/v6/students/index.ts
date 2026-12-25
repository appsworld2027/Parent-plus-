// Lane "students": the V6 screens this lane has finished. Add a screen here and the app shows it; see src/v6/shell/README.md.
import type { LaneModule } from '../shell/lane';
import { AddStudentsScreen } from './AddStudentsScreen';
import { FeedbackScreen } from './FeedbackScreen';
import { ParentUpdateScreen } from './ParentUpdateScreen';
import { ReviewScreen } from './ReviewScreen';
import { SentScreen } from './SentScreen';
import { StudentScreen } from './StudentScreen';
import { StudentsScreen } from './StudentsScreen';

export const lane: LaneModule = { screens: { students: StudentsScreen, addstudents: AddStudentsScreen, student: StudentScreen, feedback: FeedbackScreen, review: ReviewScreen, sent: SentScreen, par_update: ParentUpdateScreen } };
