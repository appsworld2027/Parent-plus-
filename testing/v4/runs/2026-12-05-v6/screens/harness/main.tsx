// Screenshot harness (author-side evidence). Renders the REAL components with a fake in-memory client and fictional data. Not shipped.
import React from 'react';
import { createRoot } from 'react-dom/client';
import { StaffRolesCard } from '../../../../../../src/staff/StaffRolesCard';
import { RentalEndField } from '../../../../../../src/provider/RentalEndField';
import { WeekView } from '../../../../../../src/today/MyWeekCard';
import { rentalWarningLines } from '../../../../../../src/provider/weekWarningProvider';
const q = new URLSearchParams(location.search), view = q.get('view') ?? 'staff', role = q.get('role') ?? 'owner';
const staff = [{ id: 's1', email: 'dev@creative.test', role: 'admin', granted_at: '2026-11-01T00:00:00Z', batches: [] }, { id: 's2', email: 'arjun@creative.test', role: 'coach', granted_at: '2026-11-02T00:00:00Z', batches: [{ id: 'b2', name: 'Clay Club' }] }];
const client = { rpc: async (n: string) => ({ data: n === 'list_staff' ? staff : null, error: null }) } as any;
const batches = async () => [{ id: 'b1', name: 'Art Basics' }, { id: 'b2', name: 'Clay Club' }, { id: 'b3', name: 'Craft Lab' }];
const week = { days: [{ date: '2026-12-07', items: [{ id: 'w1', academy: 'The Creative Room', batch: 'Clay Club', date: '2026-12-07', time: '16:00', cancelled: false, clash: false }] }], failed: [], empty: false, message: '' };
const lines = rentalWarningLines([{ batch: 'Art Basics', rent_ends_on: '2026-12-20' }, { batch: 'Craft Lab', rent_ends_on: '2026-12-01' }], '2026-12-05');
const Page = () => view === 'staff' ? <StaffRolesCard role={role} academy="a1" client={client} loadBatches={batches} />
  : view === 'rental' ? <RentalEndField batch="b1" initial="2026-12-20" today="2026-12-05" client={client} />
  : <><WeekView week={week} onRetry={() => {}} />{lines.map(l => <div key={l.text} role="note" style={{ color: '#f1b9c7', font: '13px sans-serif', padding: 8 }}>{l.text}</div>)}</>;
createRoot(document.getElementById('root')!).render(<div style={{ background: '#0c1722', padding: 12, minHeight: '100vh' }}><Page /></div>);
