import React, { useEffect, useMemo, useState } from 'react';
import { loadRoster, saveBatch, saveStudent } from '../roster/service';
import { saveClass } from '../classes/service';
import { GateBody, type GateState } from './GateBody';
import { buildQuickStartDeps, todayInZone } from './wire';
import { useShowsOwnerSetup } from '../today/ownerSetup';

// Loads the roster once. A failed load shows nothing (never a form over data we could not see).
export function QuickStartGate({ academy, timezone, onReady }: { academy: string; timezone: string; onReady: (classId: string) => void }) {
  const [state, setState] = useState<GateState>({ kind: 'loading' });
  useEffect(() => {
    let active = true; setState({ kind: 'loading' });
    loadRoster(academy).then(r => { if (active) setState({ kind: 'ready', students: r.students.length, batches: r.batches.length }); }).catch(() => { if (active) setState({ kind: 'failed' }); });
    return () => { active = false; };
  }, [academy]);
  const ownerSetup = useShowsOwnerSetup(); // QA-PC-003: Coach-role staff do not get the owner's "Start with one class" on Today
  const deps = useMemo(() => buildQuickStartDeps(academy, timezone, { saveBatch, saveStudent, saveClass }, () => todayInZone(timezone)), [academy, timezone]);
  if (!ownerSetup) return null;
  return <GateBody state={state} deps={deps} storeKey={academy} onReady={id => { setState({ kind: 'done' }); onReady(id); }} />;
}
