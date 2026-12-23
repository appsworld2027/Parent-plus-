// Lane "classes": V6-SCR-16 to 24. Add a screen here and the app shows it; see src/v6/shell/README.md.
import type { LaneModule } from '../shell/lane';
import { AttendanceScreen } from './AttendanceScreen';
import { ChangeScreen, ClassesScreen } from './ClassesScreen';
import { ClassScreen } from './ClassScreen';
import { IdeasScreen, PlanScreen, PrepScreen, RoadmapScreen, TryScreen } from './TeachScreens';

export const lane: LaneModule = { screens: { classes: ClassesScreen, class: ClassScreen, cancel: ChangeScreen, attendance: AttendanceScreen, plan: PlanScreen, prep: PrepScreen, try: TryScreen, ideas: IdeasScreen, roadmap: RoadmapScreen } };
