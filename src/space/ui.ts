// Space module: UI-only public entry (the studios). src/space/index.ts stays React-free for engines and services.
// Mounting and navigation (open:studio) belong to the Today lane (L1); every screen sits behind SpaceGate.
export { SpaceGate } from './StudioParts';
export { PlanStudio } from './PlanStudio';
export type { PlanStudioProps, StudioBatch } from './PlanStudio';
export { TryThisScreen } from './TryThisScreen';
export type { TryThisScreenProps } from './TryThisScreen';
export { NO_ROADMAP_FOR_AGE, RoadmapStudio, REMOVED_PLAN, UNSAFE_PLAN } from './RoadmapStudio';
export type { RoadmapStudioProps } from './RoadmapStudio';
export { InsightsScreen } from './InsightsScreen';
// W2.6 wiring: the same screens with storage through lane L3's services (injected client).
export { PlanStudioLive, RoadmapStudioLive, SavedIdeasScreen, TryThisLive } from './StudioLive';
export type { SavedPage, StudioClient } from './StudioLive';
