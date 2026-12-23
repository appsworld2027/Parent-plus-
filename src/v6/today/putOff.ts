// Welcome backs put off since the app was opened, each for one coach in one academy. Forgotten when the app closes.
export function createPutOff() {
  const kept = new Set<string>(), key = (user: string, academy: string) => `${user}|${academy}`;
  return { add: (user: string, academy: string) => { kept.add(key(user, academy)); }, has: (user: string, academy: string) => kept.has(key(user, academy)) };
}
