import React from 'react';
import { QuickStart } from './QuickStart';
import { shouldOfferQuickStart, type Deps } from './plan';

export type GateState = { kind: 'loading' } | { kind: 'failed' } | { kind: 'done' } | { kind: 'ready'; students: number; batches: number };
export function GateBody({ state, deps, onReady }: { state: GateState; deps: Deps; onReady: (classId: string) => void }) {
  if (state.kind !== 'ready') return null;
  return shouldOfferQuickStart({ loading: false, error: false, students: state.students, batches: state.batches }) ? <QuickStart deps={deps} onReady={onReady} /> : null;
}
