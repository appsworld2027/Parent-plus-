// ONB W1: the one shared FieldError now lives in src/ui/FieldError.tsx. This wrapper keeps the old import path and call shape
// (message only; announced as an alert, as before) for the wizard, which W3 owns.
import React, { useId } from 'react';
import { FieldError as SharedFieldError } from '../ui/FieldError';
export { fieldA11y, FIELD_ERROR_TEXT, FIELD_ERROR_BG } from '../ui/FieldError';
export function FieldError({ message, id }: { message?: string | null; id?: string }) {
  const auto = useId();
  return <SharedFieldError id={id ?? `err-${auto.replace(/:/g, '')}`} message={message} announce />;
}
