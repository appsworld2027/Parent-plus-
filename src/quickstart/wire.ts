import type { Deps } from './plan';
import type { BatchDraft, StudentDraft } from '../roster/model';
import type { ClassDraft } from '../classes/model';
// Adapts the quick start steps to the existing roster and class services (injected so tests need no database).
export type Services = {
  saveBatch: (academy: string, d: BatchDraft) => Promise<void>;
  saveStudent: (academy: string, d: StudentDraft) => Promise<void>;
  saveClass: (academy: string, d: ClassDraft, timezone: string) => Promise<void>;
};
export function todayInZone(timezone: string, now = new Date()): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: timezone, year: 'numeric', month: '2-digit', day: '2-digit' }).format(now);
}
export function buildQuickStartDeps(academy: string, timezone: string, svc: Services, today: () => string): Deps {
  return {
    saveBatch: (id, name) => svc.saveBatch(academy, { id, name, room: '', fee: '' }),
    saveChild: (id, name, batchId) => svc.saveStudent(academy, { id, name, age: '', guardian: '', email: '', phone: '', batches: [batchId] }),
    saveClass: (id, batch, startTime, endTime) => { const day = today(); return svc.saveClass(academy, { id, batch, startDate: day, startTime, endDate: day, endTime, room: '', status: 'scheduled' }, timezone); },
  };
}
