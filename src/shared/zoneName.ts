// Whose time a time is, for a family that may live elsewhere (QA-DEF-14019): "India time", "Dubai time". From the zone's own name, so it reads the same on every phone.
export function zoneName(zone: string): string {
  try { if (!zone) throw 0; new Intl.DateTimeFormat('en', { timeZone: zone }); } catch { return zoneName('Asia/Kolkata'); } // as every parent screen shows a zone it does not know
  if (zone === 'Asia/Kolkata' || zone === 'Asia/Calcutta') return 'India time';
  return zone.includes('/') ? `${zone.split('/').at(-1)!.replace(/_/g, ' ')} time` : zone;
}
