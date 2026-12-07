import { useEffect, useState } from 'react';

// Unknown means online: only a platform that clearly says "offline" turns the offline note on.
export function isOnline(nav: { onLine?: boolean } | undefined): boolean { return nav?.onLine !== false; }

export function useOnline(): boolean {
  const nav = typeof navigator === 'undefined' ? undefined : navigator;
  const [online, setOnline] = useState(isOnline(nav));
  useEffect(() => {
    if (typeof window === 'undefined' || !window.addEventListener) return;
    const sync = () => setOnline(isOnline(typeof navigator === 'undefined' ? undefined : navigator));
    window.addEventListener('online', sync); window.addEventListener('offline', sync);
    return () => { window.removeEventListener('online', sync); window.removeEventListener('offline', sync); };
  }, []);
  return online;
}
