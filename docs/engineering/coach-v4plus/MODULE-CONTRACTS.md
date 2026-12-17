# Module contracts: the 32 capability modules, how they talk, who owns what

Status: AI-drafted 13 Dec 2026, not separately approved (engineering lead role). It closes the gaps between the founder's notes ([03 modular architecture](../../product/coach-v4plus/sources/03-modular-architecture-experience-engine.md), [04 32 logical modules](../../product/coach-v4plus/sources/04-32-logical-modules.md)) and the V4+ engineering docs. It extends [MODULE-MAP.md](MODULE-MAP.md) (the one-line summary per module) and [ARCHITECTURE.md](ARCHITECTURE.md) (layers, data model, algorithms); where they differ, this file and the code win and the difference is listed in section 7.

Checked against `v4plus/development` @ ee8f6cb2 by reading the folders and files named below. Words used for status:
- **Exists**: the file or function is in the repository today (path given).
- **New (W*n*)**: planned in [BUILD-PLAN.md](BUILD-PLAN.md) wave *n*; not built. Names are the target, not code.
- **Later**: not in any V4+ wave yet.

Every interface below is written in TypeScript-like form. "Exists" signatures are copied from the code. "New" signatures are the contract a builder must meet (and test) when the wave starts. Requirement IDs refer to [03-MODULE-SPECS.md](../../product/coach-v4plus/03-MODULE-SPECS.md).

## 1. How to read a module section
Each module has the same seven fields, as the founder asked: (1) purpose and scope; (2) information owned (authoritative data and tables); (3) interface: inputs accepted and outputs returned; (4) consumers; (5) existing V4 and V4+ code that belongs to it (real paths); (6) how it is developed and tested on its own (test folder, fixtures, contract tests); (7) V4+ requirement IDs and build wave.

**Owner of a requirement** (14 Dec 2026): field 7 may list an ID under more than one module (the owner and contributors, for example a module that supplies data). The owner is the module in the `module_no` column of [REQUIREMENTS-REGISTER.csv](../../product/coach-v4plus/REQUIREMENTS-REGISTER.csv); that module's field 7 must list the ID, and a contributor marks its listing "contributes; owner N". `npm run check:v4plus-register` fails when the register's module does not list the ID here.

Shared fixtures for V4+ tests: `tests/v4plus/fixtures.ts` (Ananya drawing, Neha phonetics, Arjun gymnastics, Blank). Shared fakes: `tests/support/fakeSupabase.ts` (service tests without a network) and `tests/support/supabaseDatabase.ts` (PGlite database tests). V4 module tests sit flat in `tests/*.test.ts` and `tests/component/*.test.tsx`.

A **contract test** is a test that imports only the module's `index.ts` and checks the documented inputs, outputs, defaults and failure results. It must not import any private file of the module. It is the test a consuming module's builder relies on. New contract tests live in `tests/v4plus/contracts/<module>.contract.test.ts` (folder New, W2; see BUILD-PLAN W2.11).

---

## 2. The 32 modules

### A. Core coaching and operations

#### 1. Coach Profile
1. **Purpose and scope**: who the coach is professionally: name, expertise, qualifications, preferences. Not authentication (module 29) and not visual style (module 17).
2. **Owns**: `provider_profiles` (V4 verified profile), `provider_documents`, `provider_decisions`; `coach_persona` (V4+, candidate `supabase/candidates/202612131800_coach_persona.sql`, not applied to `parentplus-dev`). `coach_persona` is the one source for persona (16.01).
3. **Interface**
```ts
// Exists (src/persona/index.ts)
derivePersona(input: PersonaInput): Persona   // PersonaInput = { profileName?, activityText?, batches, role?, hasStaff?, overrides? }
// Exists (src/provider/service.ts): loadProfile, saveProfile, submitProfile, loadVerifiedProviders (V4 verification flow)
// New (W2.6, src/persona/service.ts)
loadPersona(client: ReadClient, userId: string): Promise<{ persona: Persona | null; error?: string }>
savePersona(client: RpcLike, overrides: PersonaOverrides): Promise<{ ok: true } | { ok: false; error: string }>
resetPersona(client: RpcLike, field: keyof PersonaOverrides): Promise<{ ok: boolean }>
```
4. **Consumers**: Theme & Persona (17), Context (16), Curriculum (10, classification input), Public Profile (21), Creative & Asset (22).
5. **Code**: `src/provider/*` (V4 profile and verification), `src/persona/derive.ts`, `src/persona/index.ts` (V4+), `src/onboarding/*` (first-run profile).
6. **Test alone**: `tests/v4plus/persona.test.ts`, `tests/v4plus/coach-persona-db.test.ts` (PGlite, owner-only RLS); V4 `tests/provider*.test.ts`. Contract test New: `persona.contract.test.ts` (derive is pure; overrides win; provenance set for every field).
7. **Requirements · wave**: 1.01, 1.05–1.07, 1.10, 16.01 · W0 (derive, done), W2 (service, settings).

#### 2. Workspace & Academy
1. **Purpose and scope**: the workspace a coach works in: an independent coach's own academy, or an academy with owner, staff and assistants. Decides "who belongs where"; not what each role may do (module 29 holds the rules).
2. **Owns**: `academies`, `academy_staff`, `academy_assistants`, `academy_assistant_invites`, `academy_assistant_batches`, `academy_payment_settings`, `owner_notices`.
3. **Interface**
```ts
// Exists: src/auth/membership.ts loadStaffAcademy; src/staff/staffBatches.ts staffRole, loadStaffBatches, batchNames;
//         src/staff/roles.ts ROLES, CAPABILITIES, can(role, capability), canGrant, sees
// New (W3, 16.10 entitlements)
entitlementsFor(role: 'owner' | 'admin' | 'coach' | 'assistant'): { identityAssets: boolean; teachingStudio: boolean; publishPage: boolean }
```
4. **Consumers**: every module (permissions), Coach Profile (coach type from role, D-V4P-14), Public Profile (owner publishes), Experience Composer (academy-coach cards).
5. **Code**: `src/staff/*`, `src/auth/membership.ts`, `src/onboarding/*`.
6. **Test alone**: V4 `tests/staff*.test.ts` and staff RLS DB tests; New `entitlements` unit test in W3.
7. **Requirements · wave**: 1.05, 16.10 · V4 built; entitlements W3.

#### 3. Batch Management
1. **Purpose and scope**: create, name, configure, archive and restore batches (capacity, venue notes). Creating a batch is Pipeline A's primary operation.
2. **Owns**: `batches`, `batch_venue_notes`, `batch_announcements` (posting is module 30).
3. **Interface**
```ts
// Exists: src/roster/service.ts saveBatch, archiveBatch, restoreBatch, addBatchStudents; DB guard candidate `supabase/candidates/202612061400_batch_name_guard.sql`
// New (W2.3 wiring): emit after a successful save, never before
bus.emit({ type: 'BatchCreated', batchId })            // ExperienceEvent, src/experience/events.ts (exists)
// New (W4, 15.08): batchTemplate(pack: PackCode): { name: string; minutes: number; days: string[] }
```
4. **Consumers**: Scheduling (4), Curriculum (10, recommended course for the batch), Insights (24), Public Profile (21, published batch labels), Experience (19, via `BatchCreated`).
5. **Code**: `src/roster/service.ts`, `src/roster/RosterScreen.tsx`, `src/onboarding/*`, `src/quickstart/*`.
6. **Test alone**: V4 `tests/coach-batch-names-p121.test.ts`, `tests/batch-name-guard-db.test.ts`, `tests/classes-coach-batches.test.ts`.
7. **Requirements · wave**: 6.10 (batch draft from an opportunity), 15.08 · V4 built; templates W4.

#### 4. Scheduling
1. **Purpose and scope**: recurring classes, individual sessions, cancellations, reschedules, make-ups and holidays. Teaching (11) may read sessions but never writes them (MODULE-MAP rule 4).
2. **Owns**: `class_sessions`, `class_reschedules`, `makeup_slots`, `makeup_offers`, `makeup_requests`, `academy_holidays`.
3. **Interface**
```ts
// Exists: src/classes/service.ts loadClasses, saveClass, cancelClass, loadScheduleOverview; src/classes/repeat.ts planRepeats, createRepeats;
//         src/holidays/rules.ts loadHolidays, addHoliday, checkHoliday; src/classes/model.ts types Batch, ClassSession
// Exists (V4+ read helper, src/teaching/index.ts)
nextSession<T extends Pick<ClassSession, 'starts_at' | 'status'>>(sessions: T[], now: Date): T | null
// Exists (W4, lane L6; pure, src/classes/replacementSlots.ts and previewChange.ts; import the files directly, V4 folder)
replacementSlots(input: { batches; sessions; now; timezone; holidays? }, cancelledSessionId: string): ReplacementSlot[]
  // up to 3 { batchId, date, from, to, starts_at, ends_at, label, note: 'for your approval' }: same week, same time and length, no overlap, no holiday, not past (4.07)
previewChange(input: ScheduleInput & { holidays? }, change: ScheduleChange): SchedulePreview
  // change: move_batch (toTime and/or fromWeekday→toWeekday), add_day (weekday, time?, minutes?), remove_day; returns before/after weekly classes and hours,
  // per-day counts, overlaps grouped by batch pair (before, after, new), saved: false, note "Preview only. Nothing changes until you save."; or { ok: false, error } for an unknown batch or change, an empty move, a bad day, time or length (10–240 min) (4.10)
```
4. **Consumers**: Insights (24), Session Planning (11), Context (16), Public Profile (21, supplies the live structured timings for 8.13; owner Public Profile 21), Attendance (6).
5. **Code**: `src/classes/*`, `src/holidays/*`, `src/today/myWeek.ts`.
6. **Test alone**: V4 `tests/classes*.test.ts`, `tests/classes-database.test.ts`, `tests/class-reminders.test.ts`; V4+ `tests/v4plus/next-session.test.ts`, `replacement-slots.test.ts`, `scenario-preview.test.ts` (W4).
7. **Requirements · wave**: 4.07, 4.10, 11.01 (next session), 15.05, 15.07 · V4 built; 11.01 W0; 4.07/4.10 W4.

#### 5. Student Management
1. **Purpose and scope**: student records, enrolments, pauses, contacts and safety cards. A roster change is the trigger for re-checking every published text (prototype "roster re-check").
2. **Owns**: `students`, `enrolments`, `enrolment_pauses`, `student_contacts`, `student_safety_cards`, `student_safety_notes`.
3. **Interface**
```ts
// Exists: src/roster/service.ts loadRoster, saveStudent, archiveStudent, restoreStudent, endEnrolment, pauseEnrolment, resumeEnrolment
// New (W2.11 event, W3 use): bus.emit({ type: 'RosterChanged', batchId?: string })  // ids only, never names
// New (W3): learnerNameTokens(roster: { first: string; last?: string }[]): string[]   // feeds the publish validator (module 21)
```
4. **Consumers**: Attendance (6), Feedback (14), Parent Relationships (9), Context (16, student count), Public Profile (21, validator name list).
5. **Code**: `src/roster/*`, `src/safety/*`, `src/onboarding/ScanRosterScreen.tsx`.
6. **Test alone**: V4 roster and safety tests in `tests/`.
7. **Requirements · wave**: 3.12 (feed changes when students are added), 15.01 · V4 built; event W2.

#### 6. Attendance
1. **Purpose and scope**: marking, correcting and summarising attendance per session.
2. **Owns**: `attendance`, `attendance_history`.
3. **Interface**
```ts
// Exists: src/classes/service.ts loadAttendance, saveAttendance, correctAttendance, loadAttendanceHistory; src/today/attendancePatterns.ts
// Exists (V4+ consumer type, src/experience/types.ts): OperationalItem { kind: 'attendance_unmarked'; count }
// New (W2.6): unmarkedCount(sessions: ClassSession[], marks: AttendanceRow[], now: Date): number  // feeds Context.operational
```
4. **Consumers**: Insights (24, 5.08 later), Progress (15), Context (16, urgent card), Reports.
5. **Code**: `src/classes/attendanceRules.ts`, `src/classes/AttendanceCorrection.tsx`, `src/today/attendancePatterns.ts`, `src/staff/AssistantAttendance.tsx`.
6. **Test alone**: V4 `tests/attendance*.test.ts`, attendance RLS DB tests.
7. **Requirements · wave**: 3.14 (urgent), 15.02, 15.04 · V4 built; urgent wiring W2.

#### 7. Fees & Payments
1. **Purpose and scope**: fee plans, invoices, UPI links, claims, receipts, reminders. V4+ never computes fees for public text; the simulator (25) uses the coach's own assumptions.
2. **Owns**: `fee_plan_versions`, `fee_invoices`, `fee_payments`, `fee_payment_claims`, `fee_payment_reversals`, `fee_credit_notes`, `fee_invoice_disputes`, `fee_reminders`.
3. **Interface**
```ts
// Exists: src/fees/service.ts loadFeeContext, listInvoices, loadOverdueInvoices; src/fees/moneyService.ts setFeePlan, claimPaid, confirmClaim, ...
// Consumed by V4+ as a count only: OperationalItem { kind: 'fee_overdue'; count }  (exists in src/experience/types.ts)
```
4. **Consumers**: Context (16, urgent), Insights (5.08 later), Parent Plus.
5. **Code**: `src/fees/*`, `src/today/overdueFees.ts`.
6. **Test alone**: V4 fee tests in `tests/`.
7. **Requirements · wave**: 3.14 (fee overdue urgent), 5.08 (contributes overdue counts; owner Insights 24) · V4 built; V4+ reads counts only (W2).

#### 8. Trial & Admissions
1. **Purpose and scope**: enquiries from the public page, trial classes, seat offers, waitlist, admission into a batch. V4+ reuses it for enquiries (D-V4P-09).
2. **Owns**: `visitor_requests`, `trial_requests`.
3. **Interface**
```ts
// Exists (src/visitors/rules.ts): checkVisitorV4, submitVisitorV4, loadPageBatches, markSeen, moveToTrials
// Exists (src/trials/rules.ts, seats.ts): decideTrial, offerTrialSeat, proposeTrialTime, enrolTrialChild, seatsFree, sweepTrials
// Exists (RPC, anon): submit_visitor_request_v2(token, batch, ...) · get_shared_page_batches(token)
// New (W3.8, lane L10, src/visitors/rules.ts, additive): checkEnquiryConsent(consented, coachName) · preferredPick(batches, id) · pageRequests(rows, page) (25 per page) · inboxSummary(rows, unanswered)
// UI (flag personalisedSpace): VisitorForm props v4plus, coachName, preferredBatch (consent line 10.09, preselected batch 10.10); VisitorRequestsCard props v4plus, unansweredQuestions (10.11)
```
4. **Consumers**: Public Profile (21, express interest), Content & Knowledge (31, contact questions route here), Context (16, new-enquiry urgent item, New).
5. **Code**: `src/visitors/*`, `src/trials/*`.
6. **Test alone**: V4 visitor and trial tests in `tests/`; migrations `202612061530_visitor_v4.sql`, `202612070300_trial_p116.sql`.
7. **Requirements · wave**: 10.09–10.11, 10.13 · V4 built; wiring W3.8.

#### 9. Parent Relationships
1. **Purpose and scope**: invite, claim, approve and end the connection between a guardian and **one child** of a coach. Per-child connection is the rule: a parent sees only the child they are linked to.
2. **Owns**: `parent_coach_links` (one row per `student_id` and `parent_user_id`), `parent_connection_requests`, `parent_families`, `family_children`.
3. **Interface**
```ts
// Exists (src/roster/familiesService.ts): loadFamilies, disconnectFamily, notifyConnected, loadDeliveredUpdates
// Exists (RPC): issue_parent_link_invite, preview_parent_link, claim_parent_link, review_parent_connection_request, disconnect_parent_link
// Exists contract: src/contracts/updateDelivery.ts (how an approved update is delivered in-app)
```
4. **Consumers**: Feedback (14, delivery only to a connected child), Parent Engagement (28), Progress (15).
5. **Code**: `src/roster/families.ts`, `src/roster/familiesService.ts`, `src/roster/ParentLinkCard.tsx`, `src/parent/*`.
6. **Test alone**: V4 parent link and connection tests in `tests/`.
7. **Requirements · wave**: 10.13, 14.04 (contributes per-child delivery; owner Feedback 14), 14.08 · V4 built.

### B. Learning and teaching

#### 10. Course & Curriculum Engine
1. **Purpose and scope**: knowledge about each discipline: courses, learning objectives, skill progression, recommended sequence, observation vocabulary and programme text, **versioned**. It does not know which app calls it. It does not store which batch follows which curriculum (that assignment is stored by module 11 with its version).
2. **Owns**: expertise packs as typed, versioned data in code (`src/curriculum/packs/*.ts`, `ExpertisePack.version`); no table. Pack review metadata (`review.reviewer`, `review.safetyChecked`).
3. **Interface**
```ts
// Exists (src/curriculum/index.ts)
getPack(code: PackCode): ExpertisePack                      // unknown → general
classifyExpertise(text: string): Classification             // { code, specialisation?, score }
packGuardErrors(pack: ExpertisePack): string[]; textGuardError(text: string): string | null
claimError(text: string): string | null; CLAIMS: RegExp          // shared honest-copy claim list (src/curriculum/claims.ts, owner lane L6, 14 Dec): any count of people (digits, words, Roman numerals, quantifiers; ages excepted) and demand, praise, rating, urgency or result claims
PACKS: Record<PackCode, ExpertisePack>; LAUNCH_PACKS: PackCode[]
// Exists (W2.11, src/curriculum/resolve.ts, exported from index.ts): the founder's input/output contract
type CurriculumRequest = { discipline: PackCode; specialisation?: string; ageBand?: AgeBand; level?: Level; minutes?: number; perWeek?: number };
type CurriculumResult = {
  pack: PackCode; curriculumVersion: number; variantId: string; title: string;   // variantId = the roadmap variant chosen
  objectives: string[]; progression: string[];               // skill progression, easy to hard
  sequence: { week: number; theme: string; templateIds: string[] }[];   // recommended sequence (roadmap variant)
  vocabulary: string[];                                      // observation dimensions (14.01)
  programme: string;                                         // approved programme description text
  missing: ('ageBand' | 'level' | 'minutes' | 'perWeek')[];  // what would refine it; never forces a form
};
resolveCurriculum(req: CurriculumRequest): CurriculumResult  // pure; same input → same output
// New (W5.1, src/curriculum/registry.ts, loader.ts; lane L7): the nine later packs load lazily. The launch packs, `general`, the
// manifests and the safety rules stay in the first bundle (D-V4P-L7-05). No app path calls loadPack yet (preload: L1/L3 follow-up).
PACK_MANIFESTS: Record<AnyPackCode, PackManifest>           // code, label, physical, keywords, specialisations (classifier input)
PACK_LOADERS: Record<AnyPackCode, () => Promise<AnyPack>>   // code → dynamic import('./packs/<code>')
loadPack(code: unknown): Promise<AnyPack>                   // fetched once per session, frozen; unknown or non-string code, failed or timed-out fetch,
                                                            // wrong code, malformed or too-small pack, or a guard failure → general
packStructureErrors(pack): string[]                         // structure, minimum content, every roadmap week serves each of its age bands
loadPackResult(code: string): Promise<{ pack; fellBack: 'unknown'|'load-failed'|'code-mismatch'|'guard-failed'|null; errors: string[] }>
peekPack(code: string): AnyPack | undefined                 // already loaded this session (sync)
// Strictest rule wins: physical if the manifest or the pack says so; the supervision, age-band and equipment guard then applies.
// New (W5, src/curriculum/packs/safety.ts): prototype SAFETY table; at load packSafetyErrors(pack) must be empty.
gateActivity(code, text, { specialisation?, youngestAge?, equipment? }): { allowed; minAge; requires; rules; alternative?; reason? }
SAFE_PRE_EQUIPMENT = ['open floor space', 'mats']                // fixed pre-gate kit, fail closed; never a pack's smallest kit
withinSafePre(equipment): boolean; preGateTemplates(pack); preGateActivities(pack)   // what may show before age and equipment are known
// Consumers to wire (L1 Today, L2 studios, L4 planner and Try This, after this PR): use these exports, not local copies.
// Since the W5 wiring step PackCode lists all thirteen codes; everything above is exported from src/curriculum/index.ts.
// getPack(code) stays synchronous: a bundled pack, else a later pack already loaded this session, else general. classifyExpertise
// reads the manifests, so later subjects are recognised before their content is fetched. Consumers preload with loadPack.
```
4. **Consumers ("Who can use this engine", founder table)**

| Consuming module | What it receives from Curriculum | Through | Status |
|---|---|---|---|
| Batch Management (3) | Recommended course and curriculum for a new batch | `resolveCurriculum` | New W2 |
| Session Planning (11) | Learning objectives and templates for upcoming classes | `getPack` today; `resolveCurriculum` from W2 | Exists (planner, roadmap) |
| Assessment (13) | Relevant skills and evaluation criteria | `resolveCurriculum().progression` | Later |
| Feedback (14) | Discipline-specific learning vocabulary | `ExpertisePack.observationDimensions` | Exists as data; chips W4 |
| Progress & Development (15, "Child Progress") | Expected learning progression | `resolveCurriculum().progression` | Later |
| Public Profile (21, "Public Coaching Page") | Approved programme description | `programme`, after coach approval | New W3 |
| Creative & Asset (22, "Brochure Generator") | Approved curriculum highlights (approved roadmap themes) | approved teaching path, not the live pack | New W3 |
| Parent Plus (28) | What the child could learn | approved teaching path (`get_parent_teaching_paths`) | Exists (V4 path), themes W2.7 |
| Discovery & Matching (26) | Course suitability criteria | `resolveCurriculum` (age band, level) | Later |

**Curriculum versioning rule**: every pack carries `version`. Plans and roadmaps record the version they were built from (`SessionPlan.curriculumVersion`, `MonthRoadmap.curriculumVersion`, both exist). Once the coach approves an assignment (a roadmap approved as a teaching path version, or an approved session plan), that assignment **keeps its version** even when the pack improves. The coach sees "An update to this curriculum is available" and the new version applies only when the coach accepts it (accepting creates a new teaching path version; parents keep seeing the last approved version until then). Never change an ongoing teaching programme silently. Persistence of the accepted version is New (W2.7 stores `curriculum_version` with the approved path; contract test in W2.11).

5. **Code**: `src/curriculum/{types,classify,guards,hash,index,registry,loader}.ts`, `src/curriculum/packs/{drawing,phonetics,gymnastics,general}.ts`, later packs (W5) `src/curriculum/packs/{football,dance,music,chess,maths,storytelling,yoga,handwriting,tuition,skating,martial_arts}.ts`, manifests `src/curriculum/packs/manifests.ts`. Related V4: `src/teachingpath/skills.ts` (skill checklist templates).
6. **Test alone**: `tests/v4plus/expertise-packs.test.ts` (guards, minimum content), `tests/v4plus/expertise-packs-later.test.ts` (nine later packs, review checklist), `tests/v4plus/pack-loader.test.ts` (W5.1 lazy loading, fallbacks, strictest rule), `tests/v4plus/pack-safety.test.ts` (materials within equipment, prototype safety rules), `tests/v4plus/expertise-classifier.test.ts`; New `curriculum.contract.test.ts` (inputs optional except discipline; `missing` lists absent inputs; version present; no other V4+ module imported, already enforced by `module-boundaries.test.ts`).
7. **Requirements · wave**: 1.02–1.04, 14.01, 16.02, 16.12 · W0 (done); contract W2; 9 more packs W5.

#### 11. Session Planning Engine
1. **Purpose and scope**: the next-class plan and the four-week roadmap for a batch, from the curriculum and the real schedule. Stores the coach's approved choices.
2. **Owns**: `session_plans` (New W2.6, migration 1820), `batch_teaching_paths` (V4; approved path versions, parent view).
3. **Interface**
```ts
// Exists (src/teaching/index.ts)
buildPlan(input: PlanInput): SessionPlan        // PlanInput = { pack, minutes, ageBand?, level?, equipment?, roadmapWeek?, recentTemplateIds?, ... }
// G+1 safety gate (lane L4): physical packs never fall back on age or equipment; buildPlan throws "Supervise closely: …" when nothing fits
safePlan(input: PlanInput): { plan: SessionPlan | null; gated: boolean; alternative?: string; reason?: string }
safeTryThis(input: TryThisInput & { equipment?: string[] }): { idea: Activity | null; gated: boolean; alternative?: string; reason?: string }
fitsGate(pack, { ageBand?, equipment? }, item): boolean; SAFE_PRE_KIT = ['open floor space', 'mats']   // L7's SAFE_PRE_EQUIPMENT replaces it
editStage(plan, index, patch): SessionPlan; reusePlan(plan, targetPack, batchId): SessionPlan | null; addActivityToPlan(plan, idea, pack): SessionPlan
buildRoadmap(input: RoadmapInput): MonthRoadmap // { batchId, pack, variantId, curriculumVersion, title, weeks[] with real sessions }
editRoadmap(roadmap, edit: RoadmapEdit, pack?): MonthRoadmap; planForRoadmapSession(roadmap, sessionId, pack): SessionPlan | null
// Exists (V4, src/teachingpath/path.ts, sync.ts): saveDraft, approvePath, parentView, sharePath, loadCoachPath; RPC publish_teaching_path
// New (W2.6, W2.7)
savePlan(client: RpcLike, plan: SessionPlan, status: 'draft' | 'approved'): Promise<{ ok: boolean; version?: number; error?: string }>
approveRoadmap(client: RpcLike, roadmap: MonthRoadmap): Promise<{ ok: boolean; pathVersion?: number; error?: string }>  // emits RoadmapApproved
// Exists (W4, src/teaching/continuity.ts, exported from index.ts): continuity, pure
nextSuggestion(input: { pack; minutes; roadmap?; sessionId?; lastApproved?; ageBand?; level?; equipment?; batchId? }): { plan: SessionPlan; follows: { roadmapWeek: number | null; after: string | null } }  // 11.12
continueRoadmap(input: { previous: MonthRoadmap; taughtSessionIds: string[]; pack; sessions; now; timezone; ageBand?; level? }): MonthRoadmap & { continuedFrom: { variantId; completedWeeks } }  // 13.09; keeps the approved curriculum version
```
4. **Consumers**: Experience Composer (19, next-class and roadmap cards), Feedback (14, observation areas first), Parent Engagement (28, approved themes only), Creative (22, brochure themes).
5. **Code**: `src/teaching/{nextSession,planner,roadmap,continuity}.ts`, `src/teachingpath/*`, `src/classshare/plan.ts`.
6. **Test alone**: `tests/v4plus/planner.test.ts`, `roadmap.test.ts`, `next-session.test.ts`, `w1-review.test.ts`, `continuity.test.ts` (W4); New `teaching.contract.test.ts`; DB test for `session_plans` (PGlite) in W2.6.
7. **Requirements · wave**: 11.01–11.12, 13.01–13.10 · W0–W1 engines (done), W2 UI and storage, W4 continuity (11.12, 13.09).

#### 12. Activity & Resource Library
1. **Purpose and scope**: activities, exercises and techniques; one "Try this" idea a day; the coach's saved and dismissed ideas. Physical safety gate applies to every activity (P12).
2. **Owns**: activity content (in packs, module 10 data); `coach_saved_items` (New W2.6, migration 1810) for saved/tried/useful/not relevant.
3. **Interface**
```ts
// Exists (src/teaching/index.ts)
pickTryThis(input: TryThisInput): Activity | null   // { pack, coachId, date, history, maxMinutes?, ageBand? }; deterministic per coach and date
markIdea(history: IdeaHistory, id: string, state: IdeaState, date: string): IdeaHistory; savedIdeas(history): string[]
// New (W2.6): loadIdeaHistory(client, userId): Promise<IdeaHistory>; saveIdeaState(client, id, state): Promise<{ ok: boolean }>
```
4. **Consumers**: Experience Composer (19), Session Planning (11, "add to plan"), Recommendation (18).
5. **Code**: `src/teaching/tryThis.ts`, activity content in `src/curriculum/packs/*`.
6. **Test alone**: `tests/v4plus/try-this.test.ts`; New contract test covers safety (no gated activity before age and equipment).
7. **Requirements · wave**: 12.01–12.08 · W1 (done), W2 UI and saved items.

#### 13. Assessment Engine
1. **Purpose and scope**: discipline-specific evaluation frameworks and rubrics. No V4+ requirement asks for scores; the V4 skills checklist is the only existing piece.
2. **Owns**: rubric content (Later); V4 skill ticks live in the teaching path store.
3. **Interface**
```ts
// Exists (src/teachingpath/skills.ts): SKILL_TEMPLATES, skillsForSubject(subject), tickSkill, tickedSkills, homeIdeas
// Later: rubricFor(req: CurriculumRequest): { skill: string; levels: string[] }[]
```
4. **Consumers**: Feedback (14), Progress (15).
5. **Code**: `src/teachingpath/skills.ts`, `src/teachingpath/SkillsChecklist.tsx`.
6. **Test alone**: V4 teaching path tests in `tests/`.
7. **Requirements · wave**: none in V4+ (15.09 forbids completion scores) · Later.

#### 14. Feedback Engine
1. **Purpose and scope**: observations, voice and typed drafts, per-child approval, publication inside Parent Plus only (A8). Nothing reaches a parent without the coach's approval of that child's text.
2. **Owns**: `observations`, `observation_versions`, `observation_recipients`, `voice_notes`, `voice_drafts`, `voice_draft_items`, `parent_feedback_handoffs`, `feedback_reactions`.
3. **Interface**
```ts
// Exists: src/observations/service.ts saveObservation, listObservations; src/voice/service.ts requestVoiceDraft, requestTypedDraft, loadPendingDrafts;
//         src/learning/feedbackContext.ts; RPC save_observation, queue_parent_feedback; Edge Function supabase/functions/voice-draft
// New (W4, 14.02–14.03)
feedbackChips(pack: ExpertisePack, approvedPlan?: SessionPlan): string[]   // plan's "observe" areas first
// New event (W2.11 type, W4 use): { type: 'FeedbackApproved'; observationId: string; studentId: string }
```
4. **Consumers**: Parent Relationships (9, delivery), Progress (15), Parent Engagement (28), Context (16, "feedback to review" urgent).
5. **Code**: `src/observations/*`, `src/voice/*`, `src/learning/feedbackContext.ts`, `src/parent/ChildFeedbackList.tsx`.
6. **Test alone**: V4 voice and observation tests (`tests/`), Edge Function tests; New `feedback-chips.test.ts` (W4).
7. **Requirements · wave**: 14.01–14.08, 15.03 · V4 built; chips and home practice W4.

#### 15. Progress & Development Engine
1. **Purpose and scope**: what was learnt over time: monthly reports, child cards, portfolio, milestones from real events only (no completion scores).
2. **Owns**: `child_cards`, `class_media`, `coach_media_consent_events`.
3. **Interface**
```ts
// Exists: src/reports/reportService.ts loadReport; src/reports/childCard.ts draftCard, approveCard, cardStatus, parentCardText;
//         src/class-media/service.ts, portfolio.ts
// Exists (W4, 5.07, 15.09; code in Insights, src/insights/milestones.ts): milestones(input) → { key, title, reachedOn }[]  // real events only, see module 24
```
4. **Consumers**: Parent Engagement (28), Experience (19, "progress" card for established coaches, prototype).
5. **Code**: `src/reports/*`, `src/class-media/*`.
6. **Test alone**: V4 `tests/child-card*.test.ts`, `tests/class-media.test.ts`.
7. **Requirements · wave**: 5.07, 14.07, 15.06, 15.09 · V4 built; milestones W4.

### C. Personalisation and experience

#### 16. Context Engine
1. **Purpose and scope**: one `CoachContext` describing the coach now: profession, coach model, lifecycle, next session, operational counts, behaviour, preferences, each with provenance (declared, observed, inferred). Pure; never reads the database itself.
2. **Owns**: nothing persistent. Behaviour inputs are stored by modules 12 and 19 (`coach_saved_items`, dismissals in `coach_persona.prefs`, New W2.6).
3. **Interface**
```ts
// Exists (src/experience/index.ts)
buildContext(input: ContextInput): CoachContext
// ContextInput = { coachId, persona, now, timezone, batches, sessions, holidays, studentCount, behaviour, operational, page: 'none'|'draft'|'shared',
//   declaredCoachType?: unknown }   // W2.14 adapter input (coach_persona.prefs.coachType) until src/persona exposes it (L3)
lifecycleOf({ sessions, now, lastSeenAt? }): 'new' | 'active' | 'established' | 'returning'
// W2.12/W2.14 (L1, 14 Dec): CoachContext also carries optional coachVariant, classNow, endedToday
coachVariantOf(persona, declared): CoachVariant   // src/experience/context.ts; 'independent' | 'home_tutor' | 'part_time' | 'academy_owner' | 'academy_coach'
// home_tutor and part_time only as declared variants of independent; academy types from the membership; anything else → derived type
// New (W2.6): a loader that gathers ContextInput from services and records which sources failed in ctx.degraded
loadContextInput(clients: Clients, coachId: string, now: Date): Promise<ContextInput>
```
4. **Consumers**: Recommendation (18), Experience Composer (19), Journey Orchestrator (20).
5. **Code**: `src/experience/context.ts`, `src/experience/types.ts`.
6. **Test alone**: `tests/v4plus/today-discovery.test.ts`; `tests/v4plus/lifecycle-matrix.test.ts` (coach types, lifecycle 55/56 and 13/14-day edges); New `experience.contract.test.ts` (same input → same context; a failing source adds to `degraded`, never throws).
7. **Requirements · wave**: 3.11, 3.12, 1.08 (observed behaviour) · W1 (done), loader W2.

#### 17. Theme & Persona Engine
1. **Purpose and scope**: the five theme layers (V4 foundation, discipline theme, persona artwork, contextual content, coach preferences), avatars and hero copy. Changes accent, illustration and words only, inside V4 tokens (P9). Avatar presentation never changes theme or content.
2. **Owns**: theme registry and avatar library (code); the coach's choices in `coach_persona` (`theme_key`, `avatar`, `overrides`).
3. **Interface**
```ts
// Exists (src/identity/index.ts)
themeFor(persona: { themeKey: AccentKey; avatar?: unknown } | null): CoachTheme; themePreview(saved, shown?): ThemePreview
heroCopy(input: HeroInput): HeroCopy; illustrationKey(pack: PackCode, slot: IllustrationSlot): string; contrastRatio(a, b): number
// W2.1 (L1, 14 Dec), UI entry src/identity/avatars (index.tsx; React) over pure src/identity/avatars/parts.ts:
<Avatar style={unknown} prop={string} accent={string} size={number} skin?={SkinTone} plain?={boolean} />   // unknown style → neutral
<ActivityArt prop={string} accent={string} size={number} plain?={boolean} />
avatarArt({ style, prop, accent, skin? }): AvatarArt; activityArt({ prop, accent }); avatarPropFor(pack, prop?): string
AVATAR_STYLES = ['neutral','female','male']; AVATAR_STYLE_LABELS.neutral = 'Not set (neutral)'; PROP_SHAPES (every launch-pack prop)
// New (W2.2): <CoachThemeProvider theme={CoachTheme}> React context wrapper
```
4. **Consumers**: Experience Composer (19), Public Profile (21), Creative & Asset (22), studios (`src/space`).
5. **Code**: `src/identity/theme.ts`, `src/identity/copy.ts`, `src/ui/prototypeTheme.ts` (layer 1, V4).
6. **Test alone**: `tests/v4plus/theme.test.ts` (WCAG AA contrast for every theme); `tests/v4plus/avatars.test.ts` and `tests/component/v4plus-today-avatar.test.tsx` (W2.1; style changes only the hair layer, never theme or feed); New `identity.contract.test.ts`.
7. **Requirements · wave**: 2.01–2.10, 1.09 · W1 (engine, done), W2 (avatars, provider, settings).

#### 18. Recommendation Engine
1. **Purpose and scope**: scores and filters what is relevant: eligibility, relevance, priority, frequency, dismissals and daily rotation. Deterministic (hash of coach and date, never randomness).
2. **Owns**: ranking rules (code); dismissal state (stored with behaviour, New W2.6).
3. **Interface**
```ts
// Exists (src/experience/index.ts)
decide(ctx: CoachContext, registry: CardDefinition[]): { cards: ExperienceCard[]; skipped: { type: CardType; error: string }[] }
dismissCard(behaviour: Behaviour, card: CardType, mode: 'not_now' | 'fewer', now: Date): Behaviour   // 7 or 30 days
```
4. **Consumers**: Experience Composer (19); Activity Library (12) for idea order (W4, 1.08).
5. **Code**: `src/experience/decide.ts`, `src/curriculum/hash.ts` (`fnv1a`).
6. **Test alone**: `tests/v4plus/today-discovery.test.ts`; New contract test (a card whose `eligible` throws is skipped, others render).
7. **Requirements · wave**: 16.03, 3.10, 3.11, 3.13, 1.08 · W1 (done); preference learning W4.

#### 19. Experience Composer
1. **Purpose and scope**: decides which registered cards appear on Today, in what order, with which theme and hero. Returns data; the app renders only registered card types (no executable UI from a server). Urgent operational items always sit above the hero (P11, 3.14).
2. **Owns**: the card registry (`CARD_REGISTRY`, code) and `ApprovedAction` closed list.
3. **Interface**
```ts
// Exists (src/experience/index.ts)
composeFeed(ctx: CoachContext, registry?: CardDefinition[]): Feed   // Feed = { theme, primary, hero, stage: StageHero, urgent: UrgentCard[], sections: ExperienceCard[], skipped }
stageHero(ctx, urgent): StageHero   // kind: welcome | studentsOnly | default | classTime | classComplete | welcomeBack (W2.12)
CARD_REGISTRY: CardDefinition[]; APPROVED_ACTIONS: readonly string[]
type ExperienceCard = { id; type: CardType; version; priority; title; description?; artworkKey?; action?: ApprovedAction; contextRef?; expiresAt? }
// W2.2 (L1, 14 Dec), UI entry src/experience/ui.ts (React; index.ts stays React-free):
<TodayFeed feed={Feed} onAction={(a: ApprovedAction) => void} onDismiss?={(t: CardType) => void} onUrgent?={(k: OperationalKind) => void} art?={ArtRenderer} plain?={boolean} />
// CARD_VIEWS renders each registered CardType; any other type is dropped. ApprovedAction adds open:students, open:feedback.
```
4. **Consumers**: `src/today/TodayTop.tsx` (`PersonalSpaceTop`, mounted in `App.tsx` behind the flag, W2.3), studios in `src/space`.
5. **Code**: `src/experience/{compose,registry,decide,types}.ts`.
6. **Test alone**: `tests/v4plus/today-discovery.test.ts`; `tests/component/v4plus-today-hero.test.tsx` and `tests/component/v4plus-today-mount.test.tsx` (W2.2, W2.3); `tests/v4plus/lifecycle-matrix.test.ts` (section 6, W2.12).
7. **Requirements · wave**: 3.01–3.14, 16.04 · W1 engine (done), W2 UI.

#### 20. Journey Orchestrator
1. **Purpose and scope**: multi-step journeys across modules: first meaningful value (Pipeline A), onboarding entry points, "welcome back" for a returning coach. Coordinates; owns no business rules of the modules it calls.
2. **Owns**: celebration shown-once state (`behaviour.celebratedAt`, stored with persona prefs, New W2.6).
3. **Interface**
```ts
// Exists: src/quickstart/plan.ts runQuickStart, nextPlan (V4 first-run); src/experience/events.ts createEventBus
// New (W2.11, src/experience/pipelines.ts)
runFirstValue(deps: FirstValueDeps, batchId: string): Promise<{ stages: { name: string; ok: boolean; error?: string }[] }>
// stages: buildContext → resolveTheme → plan + tryThis + insights + pageDraft (concurrent) → composeFeed; never fails the batch save
```
4. **Consumers**: Today (via `BatchCreated` listener), onboarding screens.
5. **Code**: `src/quickstart/*`, `src/onboarding/*`, `src/experience/events.ts`.
6. **Test alone**: New `tests/v4plus/pipeline-first-value.test.ts` (W2.11): a failing optional stage leaves the others and the batch intact; running twice gives the same result.
7. **Requirements · wave**: 3.01, 3.02 · W2.

### D. Identity and growth

#### 21. Public Profile Engine
1. **Purpose and scope**: the coach's page: draft, validation, publish, unpublish and the guest view. Parents read only the **published snapshot** (section 5).
2. **Owns**: `coach_pages` (V4: page fields, `status` off/shared, random `token`), V4+ draft columns `slug`, `experience`, `qualifications`, `philosophy`, `teaching_modes`, `programmes`, `contact_channels`, `photo_path` (W3.1, candidate 202612141829, NOT APPLIED), `batches.show_on_page` and `page_seats`, the matching snapshot columns, `public_coach_page_v2(token or slug)` (W3.1).
3. **Interface**
```ts
// Exists (src/coachpage/service.ts): loadMyPage, savePage, publishPage, unpublishPage, loadSharedPage, sharedUrl
// Exists (src/coachpage/page.ts): validatePage, publishBlockers, publicView, looksLikeContact, shareMessage
// Exists (RPC): save_coach_page, publish_coach_page, unpublish_coach_page, get_my_coach_page; anon: get_shared_coach_page(token)
// New (W2.8): draftFromPersona(persona: Persona, pack: ExpertisePack): PageValues   // prefill, never invented facts
// New (W3.0): publish(client): Promise<{ ok: true; version: number } | { ok: false; fieldErrors: Record<string, string> }>  // all-or-nothing
// New (W3.0): validatePublic(text: string, ctx: { learnerTokens: string[]; coachIdentity: string }): string | null  // one validator, every public field
// W3.1 (src/coachpage/pageV2.ts): slugError(slug, roster), validatePageV2(v2, roster, v1?) → { field: message }, flattenV2, pageSections, refFromPath, pageHead
// W3.1 (src/coachpage/service.ts): savePageV2, setBatchOnPage(batch, show, seats), setPagePhoto(path, noChildren), uploadPagePhoto(stripped, noChildren), photoUrl(path) (signed), loadPublicPageV2(ref)
// W3.1 (src/coachpage/pageV2.ts): slugNamesLearner(slug, roster) (fused and look-alike names; server coach_private.slug_names_learner)
// W3.1 (RPC): save_coach_page_v2(jsonb), set_batch_on_page(uuid, boolean, int), set_coach_page_photo(text, boolean); anon: public_coach_page_v2(token or slug) (no token in the payload),
//   get_page_batches_by_ref, submit_visitor_request_by_ref, submit_visitor_request_v2_by_ref, coach_photo_published
```
4. **Consumers**: guests (public page), Content & Knowledge (31, FAQ answers from published fields), Creative (22), Sharing (23), Trial & Admissions (8).
5. **Code**: `src/coachpage/*`, `src/provider/listing.ts`, `src/provider/ListingScreen.tsx`.
6. **Test alone**: V4 `tests/coach-page.test.ts`, `tests/coach-page-database.test.ts`, `tests/coach-page-text-screening-candidate.test.ts`; New `coach-page-v4plus.test.ts`, `coach-page-v4plus-db.test.ts` (exact returned key set for anon).
7. **Requirements · wave**: 8.01–8.14, 10.01–10.03, 10.12, 16.07–16.09 · draft prefill W2.8; publish snapshot and v2 page W3.

#### 22. Creative & Asset Engine
1. **Purpose and scope**: visiting card, WhatsApp picture, group icon, welcome image, brochure, welcome kit, poster, Status creative, page QR. Generated on the device from the published snapshot (D-V4P-08); no child data, no member counts; illustrations only (D-V4P-13).
2. **Owns**: SVG templates (code); `sourceVersion` on generated assets to detect stale ones (16.08). Nothing persistent.
3. **Interface**
```ts
// Built (W3.4/W3.5, lane L9, src/creative/index.ts, React-free). AssetSnapshot = the published snapshot fields an asset may print
// (status, version, url, coachName, activity, area, ageGroup, about, timings[], groupName?, feeText?, roadmapThemes? (approved only), bring?, howClassesRun?); module 21 maps onto it.
renderAsset(kind: AssetKind, snap: AssetSnapshot | null, theme: CoachTheme, ctx?: { learnerTokens?: string[] }): RenderResult
//   { ok: true; asset: { kind, svg, width, height, sourceVersion, hasQr, texts } } | { ok: false; reason: 'not_published' | 'missing_name' | 'unsafe_text'; field? }
isStale(asset: { sourceVersion: number }, snap: AssetSnapshot | null): boolean    // 9.14 "Update available"; unpublished = stale
TEMPLATES, templateFor(kind), ASSET_KINDS                                          // 16.05 template library
qrMatrix(url: string): boolean[][]; pageQr(snap, style, theme, size?); qrSvg(matrix, style, theme, size); qrColours(style, theme)  // 9.09, 9.10 (consumed by Sharing 23)
encodePng(w, h, rgba): Uint8Array; matrixToRgba(matrix, opts); qrPng(url, style, theme, scale?): Uint8Array                       // pure-JS PNG
// Coach photo (D-V4P-13, w3-creative-3): preparePhoto(bytes): { ok: true; photo: { bytes, mime, ext, width, height, displayWidth, displayHeight, orientation } }
//   | { ok: false; reason: 'unsupported' | 'too_large' | 'corrupt' } (allow-list rebuild: no EXIF/GPS/XMP/comments anywhere; ICC kept; <= 2 MB);
//   uploadBytes(photo) adds an orientation-only EXIF; photoPath(folder, photo, photoId) → '<photo_folder>/<photoId>.<ext>' | null (folder = get_my_coach_page.photo_folder, never the user id); canSavePhoto(photo, noChildren);
//   AssetSnapshot.photo = { ...photo, noChildren } → card, DP, poster, brochure (JPEG), drawn upright with alt text.
// UI entry src/creative/ui.ts (React): AssetStudio and CoachPhotoPicker (behind personalisedSpace; savePhoto = #488 uploadPagePhoto(photo, noChildren)), exportPng(svg, size): Promise<{ ok: true; blob } | { ok: false; reason }>, saveFile
// Built (W3.6): brochurePdf(snap, theme, ctx?, edits?: { headline?, intro?, closing? }) and welcomeKitPdf(snap, theme, ctx?): PdfResult
//   { ok: true; pdf: Uint8Array; pages; texts } | RenderFailure (edits pass the same guard). Pure-JS PDF 1.4, A4, Helvetica/WinAnsi (₹ → "Rs").
// TEMPLATES now lists image (svg) and document (pdf) templates; IMAGE_TEMPLATES = the six SVG ones.
```
4. **Consumers**: Sharing (23), studios (`src/space`).
5. **Code**: `src/creative/` (`types.ts`, `qr.ts`, `png.ts`, `pdf.ts`, `photo.ts`, `helvetica.ts`, `theme.ts`, `guard.ts`, `layout.ts`, `assets.ts`, `index.ts`, `AssetStudio.tsx`, `CoachPhotoPicker.tsx`, `ui.ts`). Libraries: `qrcode` (MIT, encoding only). Related: `src/coachpage/validate.ts` (`validatePublic`, `learnerTokens`, `crossFieldContact`, the shared W3.0 validator, reused by `guard.ts`), `src/coachpage/page.ts` `shareMessage`.
6. **Test alone**: `tests/v4plus/creative-assets.test.ts` (sizes, no child name, no count, circle-safe DP, contrast >= 4.5:1 on every theme, guards on every string, staleness), `tests/v4plus/creative-qr.test.ts` (decode round trip with `jsqr`, quiet zone, branded contrast), `tests/v4plus/creative-png.test.ts` (PNG round trip), `tests/v4plus/creative-pdf.test.ts` (PDF structure and xref, A4, page count, text, guard on edits), `tests/component/v4plus-creative-studio.test.tsx` (studio, flag off, empty state, Update available).
7. **Requirements · wave**: 9.01–9.08, 9.11, 9.14, 16.05, 16.06, 16.08 · W3.

#### 23. Sharing Engine
1. **Purpose and scope**: links, QR codes, share messages, download and system share. Child reports are never shared outside the app (A8).
2. **Owns**: nothing persistent.
3. **Interface**
```ts
// Exists: src/outbound/familyWhatsapp.ts whatsappLink, whatsappNumber; src/privacy/childContentChannels.ts childContentOutsideAppAllowed
// New (W3.4, lane L9): qrMatrix(url: string): boolean[][]
// Built (W3.7, lane L10, src/sharing/index.ts, React-free): SHARE_FORMATS, FORMAT_LABELS; shareText(snap: ShareSnapshot, format, lang, learnerNames): { ok: true; text } | { ok: false; reason }
//   shareGuard(text, url, learnerNames, coachName?): string | null (the shared validator `validatePublic` from src/coachpage/index.ts, page link removed first) · shareAllowed(kind: 'public' | 'child-report'): boolean (child-report always false, A8; no wa.me builder outside src/outbound, V4 R-G2 allow-list)
//   runShare(caps, payload): share sheet → download → { ok: false, retry: true, copyLink } · copyLink(caps, url) · sharingEntitlements(role) (16.10) · sharingTeaser(ent, published) (3.08) · assetFor(format) (adapter to module 22, TODO L9)
// UI entry src/sharing/ui.ts: SharingStudio({ prefs, role, snapshot, learnerNames, caps? }) behind personalisedSpace
```
4. **Consumers**: Creative (22), Public Profile (21).
5. **Code**: `src/sharing/*` (W3.7, lane L10), `src/outbound/*`, `src/privacy/childContentChannels.ts`.
6. **Test alone**: V4 `tests/child-content-channels.test.ts`; contract `tests/v4plus/sharing-contract.test.ts`; `tests/v4plus/sharing-messages.test.ts`, `sharing-actions.test.ts`, `sharing-entitlements.test.ts`, `tests/component/v4plus-sharing-studio.test.tsx`; New `tests/v4plus/qr.test.ts` (decode round trip with `jsqr`, lane L9).
7. **Requirements · wave**: 9.09, 9.10, 9.12, 9.13; 3.08, 9.11, 16.10 (contributes; owners 19, 22, 29) · W3.

#### 24. Insights Engine
1. **Purpose and scope**: facts from the real schedule: weekly pattern, observations (back to back, monthly variation, holiday conflicts), coaching at a glance. Never calls free time "availability" or invents demand (P4).
2. **Owns**: nothing persistent (derived on demand).
3. **Interface**
```ts
// Exists (src/insights/index.ts)
weeklySlots(input: ScheduleInput): Slot[]                    // ScheduleInput = { batches, sessions, now, timezone }
scheduleObservations(input: ObservationInput): Observation[] // + holidays, batchExpertise?
coachingGlance(input: ScheduleInput): Glance                 // weeklySessions, weeklyHours, monthlyAverageSessions, annualHours, byBatch
// Exists (W4, lane L6)
milestones(input: { sessions; parentConnections: { connected_at }[]; now; timezone? }): { key; title; reachedOn }[]   // real events only: first class, 10/25/50/100/250/500 classes taught (completed, not future), first parent connected; no scores (5.07, 15.09)
dataInsights(input: { now; attendance: { date; present; marked }[]; enrolments: { starts_on; ends_on }[]; fees: { due_on; paid }[] }): { insights; waiting; issues }   // each kind only after 28 days of its data; aggregate counts only; present clamped to marked and flagged in issues (5.08)
timeSavedEstimate(input: { minutesPerClass; weeklyClasses }): { label: 'your estimate'; minutesPerClass; weeklyClasses; weeklyHours; monthlyHours; adjusted; text }   // the coach's own inputs only; caps 30 min / 200 classes named in adjusted (5.09)
```
4. **Consumers**: Context (16), Experience (19, glance and insight cards), Growth (25: `weeklySlots` for `freeWindows`, `coachingGlance` for the simulator's current setup; no new Insights export was needed in W4).
5. **Code**: `src/insights/{pattern,schedule,glance,milestones,dataInsights,estimator}.ts`; V4 `src/today/myWeek.ts`, `src/classes/weekClash.ts`.
6. **Test alone**: `tests/v4plus/schedule-insights.test.ts`, `glance.test.ts`, `w0-followups.test.ts`, `progressive-dashboard.test.ts` (W4).
7. **Requirements · wave**: 4.01–4.06, 4.08, 4.09, 4.11, 5.01–5.09 · W0 (done), UI W2, 5.07–5.09 W4. 4.07 and 4.10 are shown here but owned by Scheduling (4), which provides `replacementSlots` and `previewChange`.

#### 25. Growth Engine
1. **Purpose and scope**: optional opportunities and an illustrative simulator. Never on the first screen above class work; always "to consider" (P7, D-V4P-10). Every idea names its evidence from the coach's own data; free time is "Free in Coach Plus (you may be busy)", never availability or demand (P4).
2. **Owns**: saved scenarios in `growth_scenarios` (owner-only, max 20 per coach, save or delete only; candidate `supabase/candidates/202612141850_growth_scenarios.sql`, applied on parentplus-dev 14 Dec 2026 as 20261214061720; D-V4P-L6-03 chose this table over `coach_saved_items` kind `scenario`).
3. **Interface**
```ts
// Exists (W4, src/possibilities/index.ts); pure unless marked service
freeWindows(input: ScheduleInput): FreeWindow[]              // { day, from, to, minutes, weekend }: 60+ min blocks 07:00–20:00 with no class (6.01)
opportunities(pack: ExpertisePack, windows: FreeWindow[], opts?: { month?: number; ageBand?: AgeBand; equipment?: string[] }): Opportunity[]
  // Opportunity = { id, kind, title, note, evidence, label: 'to consider', draft: { name, programmeWeeks, minutes } | null } (6.02–6.09); no month → no seasonal ideas
trialConcept(pack, opts?): TrialConcept                      // { available: true, … } 30 min (45 physical) from the first template in roadmap order that the shared curriculum gate allows (preGateTemplates / gateActivity); gated → warm-up, observation, "Supervise closely"; nothing fits → { available: false, reason: NO_SAFE_TRIAL }; never throws (6.05)
onlineNotSuggested(pack): string | null                      // why online is not suggested (6.08)
toBatchDraft(opportunity, opts?: { typicalMinutes?: number }): { name; minutes; programmeWeeks; saved: false }   // pre-fill only; throws for the trial (6.10)
simulate(input: { batches; studentsPerBatch; feePerMonth; weeklyMinutesPerBatch? }): SimResult
  // { batches, studentsPerBatch, feePerMonth (clamped), adjusted, enrolments, monthly, annual, monthlyHours, perHour | null, plusOneBatch | null, label: 'illustrative', footer } (7.01–7.06)
compareFees(input, fees: number[]): { rows: { fee; monthly; annual; adjusted }[]; ignored: number }   // first three fees, clamps named (7.03)
formatINR(n: number): string                                  // ₹5,40,000; non-finite → ₹—; never '-₹0' (7.04)
copyClaimError(text, facts): string | null                    // honest-copy guard on title, note and evidence: a number only when a fact with the same unit backs it ("07:00", "30 minutes", "2-week", "₹1500") or it is descriptive (ages, grades, 2D/3D, 5+); no non-Latin digits; shared claim list (module 10 `claimError`); an idea that fails is never shown
packCopyErrors(pack): string[]                                // build-time pack lint: names each pack string the guard would drop (run over every pack in tests)
currentSetup({ schedule: ScheduleInput; learnersByBatch? }): { assumptions; source: Record<key, 'your data' | 'assumption'>; note }   // 7.07
SIM_LIMITS, SIM_FOOTER, SIM_DEFAULTS, FREE_WINDOW_LABEL, SAFETY_NOTE
// Service (src/possibilities/service.ts): saveScenario(client, scenario, fees?), listScenarios(client), deleteScenario(client, id) → { ok, error? } (7.08)
// UI entry (src/possibilities/ui.ts, lane L4b; React, behind personalisedSpace via `enabled`; no rules, no IO except the scenario service)
GrowthStudio({ enabled, pack, schedule, theme, month?, ageBand?, equipment?, typicalMinutes?, onTurnIntoBatch(draft), onOpenSimulator() })   // 6.01–6.10
OpportunityCard({ opportunity, theme, trial?, typicalMinutes?, onTurnIntoBatch })   FreeWindows({ windows, theme })
Simulator({ enabled, setup: CurrentSetup, theme, client?: ScenarioClient | null })   // 7.01–7.08; no client → no save control
```
4. **Consumers**: Experience (19, possibilities teaser), studios; Batch Management (3) receives the 6.10 draft through the existing add-batch form. Reads Insights (24, `weeklySlots`, `coachingGlance`), Curriculum (10, packs) and Session Planning (11, `buildPlan` for the trial).
5. **Code**: `src/possibilities/{types,freeWindows,opportunities,simulator,service,index}.ts`; UI `src/possibilities/{ui.ts,GrowthStudio,OpportunityCard,FreeWindows,Simulator,Parts}.tsx` (L4b); candidate `supabase/candidates/202612141850_growth_scenarios.sql`.
6. **Test alone**: `tests/v4plus/possibilities-claims.test.ts` (guard, claim list, pack lint), `tests/v4plus/possibilities-free-windows.test.ts`, `possibilities-opportunities.test.ts`, `possibilities-simulator.test.ts`, `possibilities-scenarios-service.test.ts`, DB `possibilities-scenarios-db.test.ts` (PGlite), contract `possibilities-contract.test.ts` (imports only `index.ts`); perf cases in `perf-budget.test.ts`. UI: `tests/component/v4plus-growth-studio.test.tsx`, `v4plus-growth-simulator.test.tsx`.
7. **Requirements · wave**: 6.01–6.10, 7.01–7.08 · W4 (engines, service and UI built; reachable once the `open:possibilities` route mounts the screens, D-V4P-L4b-01).

### E. Parent-facing

#### 26. Discovery & Matching
1. **Purpose and scope**: help parents find suitable courses and coaches. Public listing of coaches is out of scope here; a coach's own published page is indexable by search (`index,follow`, D-V4P-03 decided 14 Dec 2026), drafts never.
2. **Owns**: nothing yet. V4 `provider_listings` is the verified-listing record, not a search index.
3. **Interface**: Later. Would consume `resolveCurriculum` (suitability) and published snapshots only.
4. **Consumers**: Parent Plus (Later).
5. **Code**: `src/provider/listing.ts` (V4 listing, not discovery).
6. **Test alone**: Later.
7. **Requirements · wave**: none · Later (needs a founder decision).

#### 27. Child Development Profile
1. **Purpose and scope**: parent-managed interests, needs and development context of a child.
2. **Owns**: Later. Today the nearest V4 records are `family_children` and `student_safety_cards` (coach side).
3. **Interface**: Later.
4. **Consumers**: Parent Engagement (28), Discovery (26).
5. **Code**: none.
6. **Test alone**: Later.
7. **Requirements · wave**: none · Later.

#### 28. Parent Engagement
1. **Purpose and scope**: what a connected parent sees and does in Parent Plus: approved feedback for their child, approved roadmap themes, home practice ideas, announcements.
2. **Owns**: `family_events`, `family_moments`, `family_todos`, `family_messages`, `family_thread_*`, `parent_signals`, `announcement_deliveries` (read side).
3. **Interface**
```ts
// Exists: src/parent/service.ts loadParentData; src/parent/timeline.ts, feedbackJourney.ts; src/teachingpath/sync.ts loadParentPaths, pathsForChild
// Exists (RPC, authenticated parent): get_parent_teaching_paths, get_parent_attendance_sessions, get_parent_announcements, react_to_feedback
// New (W4, 14.05): homePractice(plan: SessionPlan): string | null   // sent in-app only
```
4. **Consumers**: parents in Parent Plus.
5. **Code**: `src/parent/*`.
6. **Test alone**: V4 parent tests in `tests/` and `tests/component/`.
7. **Requirements · wave**: 13.10, 14.05, 14.08 · V4 built; V4+ additions W2.7 (themes) and W4.

### F. Shared platform

#### 29. Identity & Access
1. **Purpose and scope**: sign-in, sessions, roles and permission checks; enforcement in the database (RLS, SECURITY DEFINER whitelists), not only in the UI.
2. **Owns**: `auth.users` (Supabase), `profiles`, `account_requests`, `account_closure_requests`; RLS policies on every table.
3. **Interface**
```ts
// Exists: src/auth/AuthProvider.tsx, client.ts, flows.ts, role.ts (appRole, canOpenTab), rules.ts; src/staff/roles.ts can(role, capability)
```
4. **Consumers**: every module.
5. **Code**: `src/auth/*`, `src/account/*`, Supabase migrations.
6. **Test alone**: V4 `tests/auth*.test.ts`, RLS DB tests; V4+ DB tests assert owner-only and anon-denied (`tests/v4plus/coach-persona-db.test.ts`).
7. **Requirements · wave**: 16.09, 16.10 · V4 built; every V4+ table adds its RLS test in its wave.

#### 30. Communication
1. **Purpose and scope**: in-app messages, announcements, push (content-free), reminders.
2. **Owns**: `family_messages`, `batch_announcements`, `announcement_deliveries`, `broadcast_log`, `push_subscriptions`, `push_settings`.
3. **Interface**
```ts
// Exists: src/messages/announcementService.ts sendBatchAnnouncement, loadAudience; src/contracts/notificationPayload.ts; src/classes/classReminder.ts
// Exists (Edge Function): supabase/functions/notify-batch
```
4. **Consumers**: Feedback (14, delivery notice), Scheduling (reminders, cancellations), Parent Engagement (28).
5. **Code**: `src/messages/*`, `src/contracts/*`, `src/parent/push*.ts`.
6. **Test alone**: V4 announcement and push tests in `tests/`.
7. **Requirements · wave**: 14.06, 15.05, 15.07 · V4 built.

#### 31. Content & Knowledge
1. **Purpose and scope**: FAQ intents and answers, templates, lightweight query matching for the public page. Answers only from published fields; unknown → "I don't have that information – ask the coach". No LLM (D-V4P-05).
2. **Owns**: `coach_faq`, `coach_faq_published`, `coach_faq_removals` (candidate 202612141840, NOT APPLIED); intent tables (code).
3. **Interface**
```ts
// Exists (W3.3 slice 1, src/faq/index.ts; 16 intents, FAQ_INTENTS)
matchIntent(question: string): Intent | null              // whole words; typo distance 1 on unknown words of 5+ letters; Hinglish
answer(intent: Intent | null, facts: FaqFacts): FaqAnswer // { text; route?: 'expressInterest' | 'askCoach'; missing } from published facts only
ask(question: string, facts: FaqFacts): FaqAnswer          // matchIntent then answer
fromSharedPage(row: SharedPageRow): FaqFacts               // facts from get_shared_coach_page (whitelisted fields; null = not published)
DEFAULT_CHIPS: readonly { intent: Intent; label: string }[] // 10.04, six chips
// Exists (src/faq/ui.ts, React): FaqChips({ facts, onRoute?, showQuestionBox?, enabled? })  // behind personalisedSpace
fromSharedPage(row, publishedAnswers?): FaqFacts          // + published custom answers from get_shared_coach_faq (10.08)
// W3.3 slice 2 (10.08): draftErrors(answers) (page validator, on device); service loadMyFaq, saveFaq(client, answers, publish), loadSharedFaq(client, token)
// UI (src/faq/ui.ts): FaqEditor({ client, defaultBring?, onTryFaq?, enabled? })  // behind personalisedSpace
// RPCs (candidate 1840, NOT APPLIED): get_my_coach_faq, save_coach_faq(jsonb), publish_coach_faq, anon get_shared_coach_faq(token)
```
4. **Consumers**: Public Profile (21, guest FAQ chips), Trial & Admissions (8).
5. **Code**: `src/faq/` (`match.ts`, `compose.ts`, `types.ts`, `index.ts`; UI entry `ui.ts` → `FaqChips.tsx`); listed in the boundary test with UI entry `faq/ui`.
6. **Test alone**: `tests/v4plus/faq.test.ts` (30+ phrasings per intent, 10.04–10.07), `tests/component/v4plus-faq-chips.test.tsx`; `tests/v4plus/faq-db.test.ts`, `tests/component/v4plus-faq-editor.test.tsx` (10.08).
7. **Requirements · wave**: 10.04–10.08 · W3.

#### 32. Product Analytics
1. **Purpose and scope**: privacy-safe product events (activation, discovery, useful actions, retention): event name, coach id, pack, card. Never child data or page text.
2. **Owns**: event list and payload rules (`src/analytics`, W5); event store (no table yet; sink injected); page counters `coach_page_daily_stats` (10.14; one row per coach per day; owner-only; candidate 202612141875, NOT APPLIED). V4 `src/diagnostics.ts` records diagnostics, not product events.
3. **Interface**
```ts
// Exists: src/diagnostics.ts createDiagnostics, diagnostics
// Exists (W5, src/analytics/index.ts, lane L4): payload exactly { event, coachId, pack?, card? }, primitives read once; closed
// own-key values; coachId is personal data (UUID only); track never throws; at most maxInFlight (4) sends pending
toPayload(e): ProductPayload | null; createTracker({ send, batchSize?, sampleRate?, maxQueue?, maxInFlight? }): { track(e): void; flush(): void; stats() }
countEvents(events): Partial<Record<ProductEvent, number>>   // counts only, for founders' metrics
// Exists (10.14, src/analytics/index.ts, lane L4b): pageStats(rows: PageDayRow[], { today, days? }): { visible, days, views, requests, topQuestions, lines }
//   rows = the coach's own coach_page_daily_stats; visible only with ≥ 1 real event; unknown question keys become "Other questions"; no identity in or out
// loadPageStats(client, today) → { ok, stats }   (owner-only read; error → not shown)
// Server (candidate 202612141875, NOT APPLIED): record_page_event(token, 'view' | 'question', intent?) for guests on a PUBLISHED page only;
//   requests counted by trigger on visitor_requests (never by a guest call)
```
4. **Consumers**: founders' metrics (PRD section 8).
5. **Code**: `src/diagnostics.ts`; `src/analytics/{events,pageStats,service,index}.ts` (16.11 events, 10.14 page aggregates); candidate `supabase/candidates/202612141875_page_daily_stats.sql`.
6. **Test alone**: New analytics test (payload key set is exactly the four allowed keys); `tests/v4plus/page-aggregates.test.ts`, DB `page-aggregates-db.test.ts` (PGlite).
7. **Requirements · wave**: 16.11, 10.14 · W5.

---

## 3. Communication catalogue
The founder's four mechanisms. Rule: inside the app, modules call each other's `index.ts` functions directly (no network call between two internal modules). Across app boundaries (Coach Plus, Parent Plus, public page) the only door is the database: RLS-protected tables and SECURITY DEFINER functions (RPCs). Our "API" therefore means a Supabase RPC or an RLS-protected read, not a REST server; the REST-style names in the prototype's Architecture lens (for example `GET /coach/next-class`) are labels for these calls.

### 3.1 Service interfaces (immediate answers, internal calls)
| Caller | Calls | Purpose | Status |
|---|---|---|---|
| Teaching (11) | `getPack`, `PACKS` (10) | templates, roadmaps, versions | Exists |
| Teaching (11) | `resolveCurriculum` (10) | objectives and `missing` | New W2 |
| Experience context (16) | `derivePersona` (1), `coachingGlance`, `scheduleObservations` (24), `nextSession`, `pickTryThis` (11, 12), `themeFor`, `heroCopy` (17) | build `CoachContext` | Exists |
| Composer (19) | `decide` (18) with `CARD_REGISTRY` | ranked cards | Exists |
| Public Profile (21) | `validatePage`, `looksLikeContact` (its own `src/coachpage/page.ts`) | screen page text | Exists |
| Public Profile (21) | `textGuardError` (10) for V4+ page fields | banned words, fabrication, contact | New W2.8 |
| Feedback (14) | `ExpertisePack.observationDimensions` (10), approved plan (11) | chips | New W4 |
| Growth (25) | `weeklySlots` (24) | free windows | New W4 |

### 3.2 Events (when several modules react)
Today the event bus is in-app and typed (`src/experience/events.ts`): a listener failure never stops the sender or other listeners. Events invalidate cached context and start optional enrichment. They are not durable: the durable record is always the database row written by the primary operation. Payloads carry ids only (no names, no text), so an event can never leak child content.

| Event | Payload | Producer | Consumers | Status |
|---|---|---|---|---|
| `BatchCreated` | `{ batchId }` | Batch Management (3) after a saved batch | Journey Orchestrator (20, Pipeline A), Context (16), Insights (24), Public Profile (21, page draft) | Exists (type); emit W2 |
| `SessionTaught` | `{ sessionId, batchId }` | Attendance (6) after a saved register | Context (lifecycle), Feedback (14, chips), Teaching (11, continuity) | Exists (type); emit W2 |
| `PagePublished` | `{}` | Public Profile (21) | Creative (22, stale assets), Sharing (23), Context | Exists (type); emit W3 |
| `PersonaChanged` | `{}` | Coach Profile (1), Theme (17) | Context, Composer (19), Creative (22, update available) | Exists (type); emit W2 |
| `RosterChanged` | `{ batchId?: string }` | Student Management (5) | Public Profile (21, re-check published text against learner names), Context | Exists (type, W2.11); emit by producer |
| `RoadmapApproved` | `{ batchId, curriculumVersion, pathVersion }` | Session Planning (11) | Parent Engagement (28), Creative (22, brochure themes), Public Profile (21) | Exists (type, W2.11); emit by producer |
| `PlanApproved` | `{ sessionId, version }` | Session Planning (11) | Feedback (14), Context | Exists (type, W2.11); emit by producer |
| `FeedbackApproved` | `{ observationId, studentId }` | Feedback (14) | Parent Relationships (9, in-app delivery), Progress (15) | Exists (type, W2.11); use W4 |
| `CurriculumUpdateAccepted` | `{ batchId, from: number, to: number }` | Session Planning (11) | Parent Engagement (28), Creative (22) | Exists (type, W2.11); emit by producer |
| `EnquiryReceived` | `{ requestId }` | Trial & Admissions (8) (server row; app learns on read) | Context (urgent card) | New W3 |
| `SessionCancelled` | `{ sessionId, batchId }` | Scheduling (4) | Insights (24), Teaching (11) | Later |

### 3.3 External APIs and RPCs (across application boundaries)
| Boundary | Who may call | Real functions (Exists) | New in V4+ |
|---|---|---|---|
| Coach Plus → backend | signed-in coach or staff; RLS and checks inside each SECURITY DEFINER function | `save_coach_page`, `publish_coach_page`, `unpublish_coach_page`, `get_my_coach_page`, `publish_teaching_path`, `get_coach_teaching_path`, `save_class_session`, `save_class_attendance`, `save_observation`, `queue_parent_feedback`, `decide_trial_request`, `offer_trial_seat`, `move_visitor_request_to_trials`, `issue_parent_link_invite`; Edge Functions `voice-draft`, `notify-batch`, `scan-roster` | owner-only `coach_persona`, `coach_saved_items`, `session_plans` (W2.6), `coach_faq` writes (W3.3) |
| Parent Plus → backend | signed-in guardian; only the child linked in `parent_coach_links` | `claim_parent_link`, `get_parent_coach_connections`, `get_parent_teaching_paths`, `get_parent_attendance_sessions`, `get_parent_announcements`, `list_parent_fee_invoices`, `react_to_feedback` | none planned before W4 |
| Public page → backend | anyone with the unlisted token (anon) | `get_shared_coach_page(token)`, `get_shared_page_batches(token)`, `submit_visitor_request_v2(...)` | `public_coach_page_v2(token)` (W3.1): whitelisted published fields, batch day/time strings, FAQ answers; nothing else (DB test asserts the exact key set) |

### 3.4 Pipelines (several modules in sequence)
Common rules: the primary operation commits first and never waits for enrichment; each optional stage has its own `try` and its own fallback; stages that do not depend on each other run concurrently; a retried stage must give the same result (idempotent) and must not create duplicates; anything persisted carries a version so a stale write is detected.

| Pipeline | Stages | Failure isolation | Idempotency and retries |
|---|---|---|---|
| A First meaningful value | 1 batch saved (3) → 2 `BatchCreated` → 3 build context (16) → 4 resolve theme (17) → 5 next-class plan (11), Try This (12), glance and observations (24), page draft (21), concurrently → 6 compose Today (19) | Step 1 is the only required step. Steps 3–6 run after the save; any failure is recorded in `ctx.degraded` or `feed.skipped` and Today still renders (ARCHITECTURE section 10) | Pure stages: re-running gives the same output. Page draft: one `coach_pages` row per coach (primary key `user_id`), so a retry updates, never duplicates. Celebration stored once (`celebratedAt`) |
| B Coaching identity | profile + approved fields → validate every public field (one validator) → page draft, card, DP, group icon, brochure, QR → coach approves → publish snapshot → export and share | Validation failure publishes nothing and shows the error on the field. An asset render failure shows retry and "Copy link" (9.13); the page stays published | One page per coach; publish replaces the snapshot and increments its version; assets carry `sourceVersion` and show "Update available" when stale. Previously shared images do not update; the app says so |
| Session preparation | context → eligible templates and activities (safety gate) → plan → coach approves | No plan → "Add your class days" or the general pack; plan save failure keeps the draft on the device ("Saved on this phone") | Approving again creates a new version; the same plan approved twice is one version (compare content) |
| Monthly roadmap | profession → age and level → curriculum version → real sessions in 28 days → plans → approve as teaching path | Missing age or level → general variant plus `missing`; parents keep the last approved version | Approved roadmap keeps its `curriculumVersion` until the coach accepts an update; publish via existing `publish_teaching_path` rules (TP-05..07) |
| Student feedback | coach observation (voice or typed) → structured draft → per-child review → approve → in-app delivery | Draft failure → "Draft failed" screen with typed fallback (V4); nothing sent without approval; a child with no connected parent gets nothing ("Connect a parent first") | V4 draft and delivery rules (`voice_drafts`, `observation_versions`); one delivery per approved version |
| Schedule intelligence | recurrence rules → sessions in window → weekly pattern → observations | Sessions unavailable → "Your schedule will appear here shortly" | Pure; recomputed on `BatchCreated`, `SessionCancelled` |
| Insights | real operational data → metrics → plain explanation | A missing source hides that metric only; never estimated | Pure |
| Parent enquiry | guest question → recognised intent → approved (published) fields → answer, or "ask the coach"; express interest → visitor request | Unknown intent → honest fallback; contact questions → Express interest | `visitor_requests` de-duplication (migration `202612061410_visitor_request_dedupe.sql`) |
| Personalisation refresh | profile, roster or activity change (event) → context update → recomposition | Each card fails alone (`feed.skipped`) | Deterministic composer: same context → same feed |

---

## 4. Standard module folder and import rules
The founder's internal structure, adapted to this repository. We keep `src/<module>/` (no `modules/` or `apps/` reshuffle of working V4 code, ARCHITECTURE section 11). Small modules skip folders they do not need.

| Founder folder | Our place in `src/<module>/` | Example that exists |
|---|---|---|
| `contracts/` | `types.ts` (types and closed unions) | `src/curriculum/types.ts`, `src/experience/types.ts` |
| `domain/` | pure rule files, one concern per file | `src/teaching/planner.ts`, `src/insights/pattern.ts` |
| `services/` | `service.ts` (Supabase reads and RPCs; mapping only) | `src/coachpage/service.ts` (V4); V4+ services New W2.6 |
| `repositories/` | inside `service.ts` (one module, one owner of its tables) | `src/roster/service.ts` |
| `content/` | `packs/` or `content/` | `src/curriculum/packs/*.ts` |
| `adapters/` | `*Adapter.ts` or an Edge Function for an external provider | `src/outbound/familyWhatsapp.ts`; `supabase/functions/voice-draft` |
| `tests/` | `tests/v4plus/` (V4+) or flat `tests/` (V4); component tests in `tests/component/` (V4+ in `tests/component/v4plus/`, New) | `tests/v4plus/planner.test.ts` |
| `index.ts` | `index.ts`, the only public interface | `src/teaching/index.ts` |
| hooks and components | `use*.ts` and `*.tsx` inside the module | `src/coachpage/CoachPageCard.tsx` |

**Import rules**
1. Another module imports only `src/<module>/index.ts` or `src/<module>/types.ts`.
2. Domain (non-UI, non-service) files import no Supabase, no React and read no clock or randomness (`now` is passed in).
3. `src/curriculum` imports no other V4+ module.
4. Teaching may read Scheduling types and pure helpers; it never writes schedules.
5. Business rules never live in hooks or components; hooks load data and hold UI state only.
6. Presentation components never query the database; they call a service through a hook.

**What `tests/v4plus/module-boundaries.test.ts` enforces** (W2.13, 14 Dec, lane L4): every `src/` folder must be on its V4 list or its V4+ list (a new folder fails the test until it is listed); rule 1 for imports into a V4+ module from **any** `src/` file, V4 files included (`index.ts`, `types.ts`, or a registered UI entry: `experience/ui.ts`, `identity/avatars/index.tsx`, each for its own module only); rule 2 for V4+ non-UI, non-service files (UI entries exempt); rule 3; rule 6 (no Supabase client import in V4+ `*.tsx` or in a UI entry of any extension); `curriculum`, `persona`, `insights`, `teaching` exist with an `index.ts`. Imports are parsed in single and double quotes, `export … from`, side-effect `import '…'` and `import()`. A self-check in the same file proves the parser and resolver. Rules 4 and 5 stay review items (a test cannot tell a business rule from UI state).

**Building blocks mapped to folders**
| Building block (founder) | Role | Our concrete place |
|---|---|---|
| Hooks | help UI consume module capabilities | `src/<module>/use*.ts` (V4+ hooks New in W2) |
| Wrappers | theme, permissions, error handling | `src/auth/AuthGate.tsx`, `src/ErrorBoundary.tsx`, `src/space` flag gate; `CoachThemeProvider` New W2 |
| Services | module functions for other modules | `src/<module>/index.ts` exports (pure) and `service.ts` (data) |
| APIs | capabilities across application boundaries | Supabase RPCs and RLS tables in `supabase/migrations`, `supabase/candidates`; Edge Functions in `supabase/functions` |
| Pipelines | coordinate several modules | `src/experience/pipelines.ts` (`runFirstValue`, Pipeline A, W2.11); V4 `src/quickstart/plan.ts` |
| Events | inform interested modules | `src/experience/events.ts` |
| Repositories | access to a module's authoritative data | `service.ts` per module |
| Adapters | external providers | Edge Functions (`voice-draft`), `src/outbound` |
| Contracts | what modules may exchange | `types.ts` per module; cross-app payloads in `src/contracts` |
| Components | visual building blocks | `*.tsx` in the module; shared UI in `src/ui` |

---

## 5. Data ownership and the public/private boundary

### 5.1 One source of truth per entity
| Data entity (founder) | Responsible module | Real tables or source | Status |
|---|---|---|---|
| Coach profile | 1 Coach Profile | `provider_profiles`; persona `coach_persona` | Exists; persona candidate not applied |
| Workspace and role membership | 2 Workspace & Academy | `academies`, `academy_staff`, `academy_assistants` | Exists |
| Coaching discipline | 10 Curriculum | packs in `src/curriculum/packs` (code, versioned) | Exists |
| Batches and recurring schedules | 3, 4 | `batches`, `class_sessions` (repeats created as sessions) | Exists |
| Individual class sessions | 4 Scheduling | `class_sessions`, `class_reschedules` | Exists |
| Student enrolments | 5 Student Management | `students`, `enrolments`, `enrolment_pauses` | Exists |
| Attendance records | 6 Attendance | `attendance`, `attendance_history` | Exists |
| Fees and payments | 7 Fees | `fee_*` tables | Exists |
| Feedback records | 14 Feedback | `observations`, `observation_versions`, `observation_recipients` | Exists |
| Activity and lesson templates | 10 / 12 | pack content; approved plans `session_plans` | content Exists; table New W2.6 |
| Persona and theme preferences | 17 Theme & Persona | `coach_persona` (`theme_key`, `avatar`, `prefs`, `overrides`) | candidate |
| Experience-card definitions | 19 Composer | `CARD_REGISTRY` (code) | Exists |
| Public profile publication | 21 Public Profile | `coach_pages` + published snapshot | live row Exists; snapshot New W3.0 |
| Generated assets and versions | 22 Creative | generated on device; `sourceVersion` from the snapshot | New W3 |
| Derived insights | 24 Insights | none (computed) | Exists |
| Product usage events | 32 Analytics | none yet | New W5 |

The same schedule is never stored twice: Today, the page, insights and assets all read `class_sessions` (or the published snapshot for parents).

### 5.2 Publish-snapshot rule (learned in the prototype, nine review rounds)
1. **Parent surfaces read only published or approved records.** Public page, FAQ, enquiry form, Parent Plus, welcome kit, brochure, card, QR and share messages read the published snapshot, approved teaching path versions and approved per-child feedback. They never read the coach's draft or live profile. (Prototype: `Domain.record(s)` and the static renderer check in `qa/regress.mjs`.)
2. **Only validated actions create or change a published record**: publish, roadmap approval, feedback approval, and the roster re-check. Each runs the one validator over every public text field. If any field fails, nothing is published and the error shows on that field.
3. **Roster changes re-check published text.** When learners are added, published fields that now name a learner are removed and listed for the coach.
4. **Structured timings are live**; free text waits for republish (8.13 decision). W3.1: `coach_private.page_timings` reads upcoming scheduled classes (next 14 days) of batches ticked "show on page"; labels pass the validator or read "Class group"; seats only when the coach entered them; never an enrolment or child count. Field keys for v2 errors and removals: `experience`, `qualifications`, `philosophy`, `slug`, `programmes.<i>.name`, `programmes.<i>.outcomes.<j>`.
5. **Per-child parent connection**: a parent sees only the child linked to them (`parent_coach_links.student_id`); feedback for a child with no connected parent is not sent.
6. **Approval is the publish step for roadmap content**; a later subject or specialisation change needs approval again before parents see new themes.
7. **Server-side checks are required in the build.** The prototype validator is pattern-based; its known bypasses are listed in [prototype README "Validator limits"](../../product/coach-v4plus/prototype/README.md) and become database or Edge Function checks in W3 (on save, before anything reaches a parent).

Where the V4 code stands: `coach_pages` has one live row; `save_coach_page` updates it even while the page is shared, so guests see an edit as soon as it is saved (it is screened by the table's check constraints, `coach_private.page_text_ok`). BUILD-PLAN W3.0 adds the published snapshot (candidates 202612141825 to 202612141827, NOT APPLIED until the orchestrator applies them): guests read `coach_page_snapshots` only, `publish_coach_page` runs `coach_private.public_text_error` over every field (client mirror `src/coachpage/validate.ts`, one case table `tests/v4plus/coachpage-cases.ts`), roster changes re-check the published copy, and `public_coach_page_v2` (W3.1) must read the snapshot too. Teaching paths (`publish_teaching_path`) and feedback (`queue_parent_feedback`, per-child approval) already follow the rule.

---

## 6. Lifecycle × card matrix (W2 and W3 acceptance reference)
Confirmed: [01-PRD.md](../../product/coach-v4plus/01-PRD.md) section 5 has the stage table (8 product stages, profile created to mature). The prototype uses 13 demo stages (`docs/product/coach-v4plus/prototype/src/shell.js`, `stages`). The orders below were **measured**, not written by hand: the prototype's own `Experience.decide()` was run in headless Chrome for every stage and four coach types on 13 Dec 2026. Score = base priority + relevance; higher first. Urgent items render above the hero.

Persona: Ananya (independent tutor, drawing, Playful). Lifecycle is what the prototype's context returns.

| # | Stage | Lifecycle | Above hero | Hero | Cards in order (score) |
|---|---|---|---|---|---|
| 1 | New · discovery | new | — | "Make it yours, Ananya." | fixed starter cards: Create your first batch · Bring your students · Your own coaching page (registry not used before a batch) |
| 2 | Profile & style | new | — | same as 1 | same as 1 |
| 3 | First batch created | new | — | pack headline + "Your classes are ready"; one-time celebration "Look what you've set up" | nextClass 590 · tryThis 500 · roadmap teaser 475 · students 450 · page 430 · glance 370 · schedule 345 |
| 4 | Students only | new | — | "4 little journeys." | fixed: Meet your students · Make a parent's day · Try a little feedback · Ready to plan classes? |
| 5 | Students + batches | new | — | pack headline | nextClass 590 · tryThis 500 · roadmap teaser 475 · page 430 · students 420 · glance 370 · schedule 345 |
| 6 | Batch + course only | new | — | pack headline | nextClass 590 · tryThis 500 · roadmap 450 · students 450 · page 430 · glance 370 · schedule 345 |
| 7 | Course confirmed | new | — | pack headline | nextClass 590 · tryThis 500 · roadmap 450 · page 430 · students 420 · glance 370 · schedule 345 |
| 8 | Class in progress | active | — | "It's class time." + Continue class + Quick observations | nextClass 590 · tryThis 500 · roadmap 450 · page 430 · students 420 · glance 370 · schedule 345 · possibilities 235 |
| 9 | Class completed | active | urgent 1100 "Mark today's attendance" | "A little progress today." | as 8 |
| 10 | Feedback review | active | urgent 1100 "Feedback waiting for your review" | "A little progress today." | as 8 |
| 11 | Page published · enquiry | active | urgent 1100 "A parent is interested" | pack headline | nextClass 590 · tryThis 500 · roadmap 450 · students 420 · share 400 · page 390 · glance 370 · schedule 345 · possibilities 235 |
| 12 | Returning · active | established | — | pack headline, style tone | nextClass 590 · progress 510 · tryThis 500 · roadmap 450 · students 420 · share 400 · page 390 · glance 370 · schedule 345 · possibilities 235 |
| 13 | Returning · inactive | returning | — | "Welcome back, Ananya." | welcomeBack 1000 · nextClass 590 · tryThis 500 · roadmap 450 · page 430 · students 420 · glance 370 · schedule 345 · possibilities 235 |

**Coach-type differences (same stages)**
| Coach type | Difference |
|---|---|
| Academy coach (Arjun) | no `page` and no `share` card (the academy owner publishes, 16.10); Try This 480 (not Playful); stages 1–2 show no registry card |
| Academy owner (Rahul) | adds `team` 385 ("Your academy team") from stage 3; `possibilities` scores 270 (owners see it higher) |
| Home tutor (Meera) | adds `travel` 540 ("Travel time between homes") directly after next class from stage 3 |

**Why each card appears (the rule a W2/W3 test must prove)**
| Card | Appears when | Why (principle) |
|---|---|---|
| urgent | attendance unmarked after class, feedback to review, or a new enquiry | operations first (P11, 3.14) |
| welcomeBack | lifecycle returning | return with something useful, no guilt |
| nextClass | at least one batch | primary teaching action (3.04) |
| travel | home tutor with a batch | home tutors travel between learners |
| progress | lifecycle established | only real shared progress, never invented |
| tryThis | a batch, or past "new" | one useful idea a day, dismissable (M12) |
| roadmap | a batch; teaser until a course is confirmed | curiosity first, then the confirmed path (3.06) |
| students | a batch or students | optional enrichment after value |
| page | not an academy coach; higher while unpublished | private draft first (3.07) |
| share | published and not an academy coach | sharing makes sense only after publishing |
| team | academy owner with a batch | owners manage staff and identity (16.10) |
| glance, schedule | a batch | facts from the real schedule (M4, M5) |
| possibilities | after "new" or 3+ opened cards | optional growth, never before value (P7, 3.10) |

**What the code has today** (`src/experience/registry.ts`, `compose.ts`; L1 14 Dec): `welcomeBack`, `celebration`, `nextClass`, `travel` (home tutor), `progress` (established), `tryThis`, `roadmap`, `addStudents` (no students) / `students` (some), `page` (not academy coach), `team` (academy owner), `glance`, `insight` (max 2, schedule observations), `identity` and `possibilities` (hidden until built); fixed `starter` cards before the first batch; stage heroes (welcome, students only, pack, class time, class complete, welcome back); part-time keeps next class plus four cards. Urgent items come from `composeFeed` (`attendance_unmarked`, `update_held`, `fee_overdue`). Scores differ from the prototype's but are spaced so the ORDER matches this matrix whatever the daily rotation (`tests/v4plus/lifecycle-matrix.test.ts`, one case per row plus coach types). Deliberate differences: D-V4P-L1-01..06 in `05-DECISIONS.md` (glance and schedule observations stay separate; rows 6/7 use the order of 3/5 until W2.7 tells the composer a course is confirmed; "Make a parent's day" waits for the welcome card). W3 owns `share` and the enquiry item.

---

## 7. Where the existing code differs from the founder's notes or earlier docs
1. **Publish snapshot**: V4 `coach_pages` has no draft/published split (section 5.2). New in BUILD-PLAN W3.0 (privacy-critical, first W3 task).
2. **APIs**: no REST layer exists; boundaries are Supabase RPCs and RLS. The founder's `GET /coach/next-class` is a label, mapped in section 3.3.
3. **Events**: the bus has 4 event types, in-app only; `RosterChanged`, `RoadmapApproved`, `FeedbackApproved`, `PlanApproved`, `CurriculumUpdateAccepted` do not exist yet (W2.11).
4. **Coach types**: code has 3 (`independent`, `academy_owner`, `academy_employed`, matching the founder's "coaching model"); the prototype shows 5 (adds part-time coach and home tutor as variants of independent). BUILD-PLAN W2.14 stores part-time and home tutor as a declared `prefs.coachType` value under `independent` in `coach_persona.prefs` (candidate 1800; no new column), provisional.
5. **Lifecycle**: resolved 13 Dec. ARCHITECTURE section 12 now states the code's rule (`lifecycleOf`: active until 56 days after the first class taught, then established; returning after 14 days unused); BUILD-PLAN W2.14 and W2.12 test it.
6. **Card types**: registry and prototype differ (section 6).
7. **Packs**: 4 in code, 12 in the prototype; nine more arrive in W5.
8. **MODULE-MAP paths**: `src/identity/theme` and `src/identity/avatars` are a file and a planned folder; `src/identity/qr.ts`, `src/experience/pipelines.ts`, `src/possibilities`, `src/faq` do not exist yet (all New).
9. **Boundary test**: covers a fixed list of folders only (section 4).
