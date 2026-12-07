import { useEffect, useState } from 'react';
import { loadTodayHeader, type TodayHeaderData } from './todayTilesService';

// Fees and next class for Today. Cleared at once whenever the academy (or visibility) changes, so one
// academy's figures are never shown under another; a late answer for an old academy is ignored.
export function useTodayHeader(academyId: string | undefined, timezone: string, active: boolean, load: typeof loadTodayHeader = loadTodayHeader, reloadKey = 0): TodayHeaderData | null {
  const [header, setHeader] = useState<TodayHeaderData | null>(null);
  useEffect(() => {
    setHeader(null);
    if (!active || !academyId) return;
    let live = true;
    const month = new Intl.DateTimeFormat('en-CA', { timeZone: timezone, year: 'numeric', month: '2-digit' }).format(new Date()).slice(0, 7);
    load(academyId, timezone, month).then(h => { if (live) setHeader(h); }).catch(() => { if (live) setHeader({ invoices: null, next: null, nextFailed: true, attendance: null }); });
    return () => { live = false; };
  }, [active, academyId, reloadKey]); // reloadKey: QA-DEF-3303, refresh after "I cannot teach today". eslint-disable-line react-hooks/exhaustive-deps
  return header;
}
