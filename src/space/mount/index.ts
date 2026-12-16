// L13 mount lane: wiring of finished V4+ screens into the V4 app, all behind the shared personalisedSpace flag.
export { SpaceFlagProvider, useSpaceFlag } from './SpaceFlag';
export type { SpaceFlagState } from './SpaceFlag';
export { PERSONAL_STYLE_SUBTITLE, PERSONAL_STYLE_TITLE, PersonaSettingsEntry, PersonaSettingsGate, PersonaSettingsHost } from './PersonaSettingsMount';
export { SpaceTodayTop } from './TodayMount';
export { todayActionTarget } from './actionTarget';
export type { TodayTarget } from './actionTarget';
export { StudioHost, studioRouteFor } from './StudioMount';
export type { StudioData, StudioDeps, StudioRoute } from './StudioMount';
export { studioDepsFor } from './service';
export { AssetHost, SHARE_SUBTITLE, SHARE_TITLE, SpaceShareEntry } from './AssetMount';
export type { AssetData } from './AssetMount';
export { assetLoaderFor, toAssetSnapshot } from './service';
export { FAQ_SUBTITLE, FAQ_TITLE, FaqHost, SpaceFaqEntry } from './FaqMount';
export { REMINDERS_SUBTITLE, REMINDERS_TITLE, RemindersHost, SpaceRemindersEntry } from './RemindersMount';
export { SpaceReminderNotice, reminderInputFor } from './ReminderNoticeMount';
export type { ReminderInput } from './ReminderNoticeMount';
export { SpaceTimeEntry, TIME_TITLE } from './ScheduleChangeMount';
export { BatchTemplatePicker, templateLine } from './BatchTemplatePicker';
