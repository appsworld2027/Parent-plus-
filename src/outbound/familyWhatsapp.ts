// WhatsApp hand-off to ONE family, only for the uses R-G2 allows: fee reminder or receipt, trial reply, visitor reply, invite.
// Child content (feedback, progress, photos, safety) never goes through here; it is delivered inside Parent Plus.
// Only explicit international numbers become WhatsApp recipients. No provider call, delivery claim or student/contact data is stored.
export function whatsappNumber(value: string): string | null {
  const clean = value.trim().replace(/[\s().-]/g, '');
  return /^\+[1-9]\d{7,14}$/.test(clean) ? clean.slice(1) : null;
}
export function whatsappLink(phone: string, message: string): string | null {
  const number = whatsappNumber(phone);
  if (!number || !message.trim() || message.length > 10000) return null;
  return `https://wa.me/${number}?text=${encodeURIComponent(message)}`; // R-G2 fee reminder, trial reply, invite only
}
// With several guardians, use the first number that can really become a WhatsApp link.
export const firstWhatsappPhone = (phones: (string | null | undefined)[]): string | null => phones.find(p => !!p && whatsappNumber(p) !== null) ?? null;
