// FB16 UX onboarding: phone with an ISD code chosen from the device region (India +91 default). Web cannot read the SIM, so the country is
// prefilled from the browser locale and the number comes from the platform's autofill (autocomplete tel-national). Pure.
export type Isd = { iso: string; dial: string; label: string };
export const ISD_OPTIONS: Isd[] = [
  { iso: 'IN', dial: '+91', label: 'India' }, { iso: 'US', dial: '+1', label: 'United States' }, { iso: 'GB', dial: '+44', label: 'United Kingdom' },
  { iso: 'AE', dial: '+971', label: 'UAE' }, { iso: 'SG', dial: '+65', label: 'Singapore' }, { iso: 'AU', dial: '+61', label: 'Australia' },
  { iso: 'CA', dial: '+1', label: 'Canada' }, { iso: 'NZ', dial: '+64', label: 'New Zealand' }, { iso: 'SA', dial: '+966', label: 'Saudi Arabia' },
  { iso: 'QA', dial: '+974', label: 'Qatar' }, { iso: 'KW', dial: '+965', label: 'Kuwait' }, { iso: 'OM', dial: '+968', label: 'Oman' },
  { iso: 'BH', dial: '+973', label: 'Bahrain' }, { iso: 'MY', dial: '+60', label: 'Malaysia' }, { iso: 'NP', dial: '+977', label: 'Nepal' },
  { iso: 'LK', dial: '+94', label: 'Sri Lanka' }, { iso: 'BD', dial: '+880', label: 'Bangladesh' },
];
export const DEFAULT_ISO = 'IN';
export function isoFromLocale(locale?: string | null): string {
  const m = /[-_]([A-Za-z]{2})(?:$|[-_])/.exec(locale ?? '');
  const iso = m?.[1]?.toUpperCase();
  return iso && ISD_OPTIONS.some(o => o.iso === iso) ? iso : DEFAULT_ISO;
}
// ONB R11: the country follows the device. An Indian time zone wins over the browser language (many phones in India report en-US), then the language country, then India.
const IN_ZONES = new Set(['Asia/Kolkata', 'Asia/Calcutta']);
export function isoFromTimeZone(tz?: string | null): string | null { return tz && IN_ZONES.has(tz) ? 'IN' : null; }
export function deviceIso(): string {
  let zone: string | null = null;
  try { zone = isoFromTimeZone(Intl.DateTimeFormat().resolvedOptions().timeZone); } catch { /* no Intl: use the language */ }
  if (zone) return zone;
  const nav = (globalThis as { navigator?: { language?: string; languages?: readonly string[] } }).navigator;
  for (const l of [...(nav?.languages ?? []), nav?.language]) { const iso = isoFromLocale(l); if (iso !== DEFAULT_ISO || /[-_]IN\b/i.test(l ?? '')) return iso; }
  return DEFAULT_ISO;
}
export const isdFor = (iso: string): Isd => ISD_OPTIONS.find(o => o.iso === iso) ?? ISD_OPTIONS[0];
export type PhoneResult = { ok: true; value: { e164: string; national10: string | null } | null } | { ok: false; error: string };
// Optional: empty is fine. India needs exactly 10 digits (a leading 0 or +91 pasted by autofill is removed); elsewhere 6 to 12 digits.
export function validatePhone(iso: string, raw: string): PhoneResult {
  const isd = isdFor(iso);
  let digits = raw.replace(/\D/g, '');
  if (!digits) return { ok: true, value: null };
  const dial = isd.dial.slice(1);
  if (raw.trim().startsWith('+') && digits.startsWith(dial)) digits = digits.slice(dial.length);
  else if (isd.iso === 'IN' && /^91\d{10}$/.test(digits)) digits = digits.slice(2);
  digits = digits.replace(/^0+(?=\d)/, '');
  if (isd.iso === 'IN') return /^[6-9]\d{9}$/.test(digits) ? { ok: true, value: { e164: `+91${digits}`, national10: digits } } : { ok: false, error: 'Enter a 10-digit mobile number, or leave it blank.' };
  return /^\d{6,12}$/.test(digits) ? { ok: true, value: { e164: `${isd.dial}${digits}`, national10: null } } : { ok: false, error: 'Enter your mobile number without the country code, or leave it blank.' };
}
