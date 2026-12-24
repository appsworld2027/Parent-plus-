// A drawn checkbox, radio or tab answers Space as the browser's own does (QA-DEF-2203). React Native Web gives it only Enter. On a phone nothing is added.
import { Platform } from 'react-native';

type Key = { key?: string; nativeEvent?: { key?: string }; preventDefault?: () => void };
export const spaceSelects = (select: () => void, disabled = false): object => Platform.OS !== 'web' ? {} : { onKeyDown: (e: Key) => {
  const key = e.nativeEvent?.key ?? e.key; if (key !== ' ' && key !== 'Spacebar') return;
  e.preventDefault?.(); if (!disabled) select();
} };
