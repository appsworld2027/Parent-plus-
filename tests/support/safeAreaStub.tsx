import React, { createContext } from 'react';
// The real package needs a phone or a bundler. Tests see no notch: src/ui/v6/kit.tsx then uses V6's own 28.8.
export const SafeAreaInsetsContext = createContext<{ top: number; bottom: number; left: number; right: number } | null>(null);
export const SafeAreaProvider = ({ children }: React.PropsWithChildren) => <>{children}</>;
export const SafeAreaView = ({ children }: React.PropsWithChildren) => <div>{children}</div>;
export const useSafeAreaInsets = () => ({ top: 0, bottom: 0, left: 0, right: 0 });
