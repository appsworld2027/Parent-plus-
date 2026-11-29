import React from 'react';
import { QuickStart } from './QuickStart';
import { pendingStore, shouldOfferQuickStart, type Deps } from './plan';

export type GateState = { kind: 'loading' } | { kind: 'failed' } | { kind: 'done' } | { kind: 'ready'; students: number; batches: number };
export function GateBody({ state, deps, onReady, storeKey }: { state: GateState; deps: Deps; onReady: (classId: string) => void; storeKey?: string }) {
  if (state.kind !== 'ready') return null;
  const unfinished = !!storeKey && !!pendingStore.get(storeKey);
  return unfinished || shouldOfferQuickStart({ loading: false, error: false, students: state.students, batches: state.batches }) ? <QuickStart deps={deps} onReady={onReady} storeKey={storeKey} /> : null;
}
