// FB16-S5 A4 (founder 16 Dec 2026): no session expiry. Native keeps the refresh token in SecureStore with auto-refresh.
// Web test builds keep the session across reloads and tabs; production web keeps the hardened per-tab session until launch review.
// Anything that is not clearly a test build fails closed to per tab.
export type WebSessionScope = 'persistent' | 'tab';
export function webSessionScope(environment: 'development' | 'test' | 'production'): WebSessionScope {
  return environment === 'development' || environment === 'test' ? 'persistent' : 'tab';
}
