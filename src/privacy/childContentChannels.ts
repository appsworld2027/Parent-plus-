// Founder decision (4 Dec 2026): child reports and child content are shared inside the app only, never by WhatsApp or push text.
// Screens use this flag so the outside-app share paths stay in the code but are not offered. Kept false; builders remain for in-app use.
export function childContentOutsideAppAllowed(): boolean {
  return false;
}
