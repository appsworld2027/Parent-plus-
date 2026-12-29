// The founder's yes of 29 Dec 2026: a coach stays signed in on their own phone after the page is closed. Native keeps the refresh token in SecureStore with auto-refresh.
// On the web the sign-in lies in the browser's local storage, in production too, until sign-out, until the server ends it, or until nobody used it for 30 days (keptSignIn.ts).
// Coach and Parent are one app with one sign-in, so this holds for both. The automated test environment keeps one per tab, which the locked login specs expect; anything unknown fails closed to per tab.
export type WebSessionScope = 'persistent' | 'tab';
/** EXPO_PUBLIC_WEB_PERSIST_SESSION=on lets a test or preview build (APP_ENV 'test') keep it too. Production needs no setting and has no switch: turned back, it would leave a sign-in behind that no sign-out reaches. */
export function webSessionScope(environment: 'development' | 'test' | 'production', persistFlag?: string): WebSessionScope {
  if (environment === 'production' || environment === 'development') return 'persistent';
  return environment === 'test' && persistFlag === 'on' ? 'persistent' : 'tab';
}
/** The note that a password reset is not finished. It lies where the sign-in lies (deviceStorage.ts), so that a closed page never opens the workspace without the new password (RC-03). */
export const RESET_DUE_KEY = 'parentplus.recovery.pending.v1';
