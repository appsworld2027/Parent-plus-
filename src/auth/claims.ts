/** What the login service wrote into the key; null for a key that cannot be read. Never a proof: only the service checks a key. */
export function claims(session: { access_token?: string }): { sub?: unknown; session_id?: unknown; amr?: unknown; iat?: unknown } | null {
  try { return JSON.parse(atob(session.access_token!.split('.')[1].replace(/-/g, '+').replace(/_/g, '/'))); } catch { return null; }
}
