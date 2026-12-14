// In-app typed event bus (ARCHITECTURE.md section 14). Invalidates cached context; no new infrastructure.
// Payloads carry ids and version numbers only, never names or text (MODULE-CONTRACTS.md section 3.2).
export const EVENT_TYPES = ['BatchCreated', 'SessionTaught', 'PagePublished', 'PersonaChanged',
  'RosterChanged', 'RoadmapApproved', 'PlanApproved', 'FeedbackApproved', 'CurriculumUpdateAccepted'] as const;
export type ExperienceEvent =
  | { type: 'BatchCreated'; batchId: string }
  | { type: 'SessionTaught'; sessionId: string; batchId: string }
  | { type: 'PagePublished' }
  | { type: 'PersonaChanged' }
  // W2.11 contract types (producers: 5 Student Management, 11 Session Planning, 14 Feedback).
  | { type: 'RosterChanged'; batchId?: string }
  | { type: 'RoadmapApproved'; batchId: string; curriculumVersion: number; pathVersion: number }
  | { type: 'PlanApproved'; sessionId: string; version: number }
  | { type: 'FeedbackApproved'; observationId: string; studentId: string }
  | { type: 'CurriculumUpdateAccepted'; batchId: string; from: number; to: number };
type Of<T extends ExperienceEvent['type']> = Extract<ExperienceEvent, { type: T }>;

export function createEventBus() {
  const listeners = new Map<string, Set<(e: ExperienceEvent) => void>>();
  return {
    on<T extends ExperienceEvent['type']>(type: T, fn: (e: Of<T>) => void): () => void {
      const set = listeners.get(type) ?? new Set(); listeners.set(type, set);
      const h = fn as (e: ExperienceEvent) => void; set.add(h);
      return () => { set.delete(h); };
    },
    // Each listener runs alone: one failure never stops the others or the sender.
    emit(event: ExperienceEvent): { delivered: number; failed: number } {
      if (!(EVENT_TYPES as readonly string[]).includes(event.type)) throw new Error(`Unknown event "${String((event as { type: unknown }).type)}".`);
      let delivered = 0, failed = 0;
      for (const fn of listeners.get(event.type) ?? []) { try { fn(event); delivered++; } catch { failed++; } }
      return { delivered, failed };
    },
  };
}
export type EventBus = ReturnType<typeof createEventBus>;
