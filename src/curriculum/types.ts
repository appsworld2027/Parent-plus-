// Course & Curriculum Engine contracts (docs/product/coach-v4plus/04-EXPERTISE-PACKS.md). Content only; no IO.
// W0 launch packs + fallback, and the nine later packs (W5; loaded lazily through registry.ts / loader.ts).
export type PackCode = 'drawing' | 'phonetics' | 'gymnastics' | 'general'
  | 'football' | 'dance' | 'music' | 'chess' | 'maths' | 'storytelling' | 'yoga' | 'handwriting' | 'tuition'
  | 'skating' | 'martial_arts';
export type AccentKey = 'peach' | 'lavender' | 'mint' | 'gold' | 'rose' | 'sky';
export type AgeBand = '3-5' | '6-8' | '9-12' | '13+';
export type Level = 'beginner' | 'intermediate' | 'advanced';
export type StageKind = 'warmup' | 'main' | 'explore' | 'close';

export type Stage = { kind: StageKind; title: string; weight: number; steps: string[] };
export type SessionTemplate = {
  id: string; title: string; objective: string; stages: Stage[]; materials: string[];
  observe: string[]; ageBands: AgeBand[]; levels: Level[]; equipment: string[];
};
export type Activity = {
  id: string; title: string; minutes: number; objective: string; preparation: string[]; steps: string[];
  easier: string; harder: string; ageBands: AgeBand[]; equipment: string[]; supervised: boolean;
};
export type RoadmapWeek = { theme: string; templateIds: string[] };
export type Roadmap = { id: string; title: string; ageBands: AgeBand[]; levels?: Level[]; weeks: RoadmapWeek[] };
export type Opportunities = {
  weekend: string[]; oneToOne: string; short: string[]; seasonal: { months: number[]; idea: string }[];
  advanced: string; onlineAllowed: boolean; complementary: string[];
};
export type ExpertisePack = {
  code: PackCode; version: number; label: string;
  keywords: string[]; specialisations: Record<string, string[]>; physical: boolean;
  theme: { accent: AccentKey; mood: string[] }; avatarProps: string[];
  copy: { headlines: [string, string][]; roadmapTitle: string; monthTheme: string };
  sessionTemplates: SessionTemplate[]; activities: Activity[]; roadmaps: Roadmap[];
  observationDimensions: string[];
  faqDefaults: { learn: string; bring: string };
  opportunities: Opportunities;
  welcomeKit: { bring: string[]; howClassesRun: string };
  // reviewRequired (QA #484 M2, D-V4P-L7-10): a qualified human coach must review this pack before G+1 (advisory until then).
  review: { reviewer: string; date: string; safetyChecked: boolean; reviewRequired?: boolean };
};
export type Classification = { code: PackCode; specialisation?: string; score: number };
