// Founder decision (4 Dec 2026): child reports and child content are shared inside the app only, never by WhatsApp or push text.
// Policy constant, not a runtime switch: the outside-app share controls were removed from the screens (tests/component/WhatsAppGate*.test.tsx guard that). Text builders remain for in-app use. Do not wire this to re-enable sharing without a founder decision.
export function childContentOutsideAppAllowed(): boolean {
  return false;
}
