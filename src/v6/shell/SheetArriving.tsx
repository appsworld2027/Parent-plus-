// Stands in the place of a sheet whose part is still on its way, or could not come.
import React from 'react';
import { ErrorCard, Loading } from '../../ui/v6/states';
import { CaptureSheet } from '../record/parts';
import type { SheetProps } from './sheets';

export function SheetArriving({ screen, retry }: { screen: SheetProps<unknown>; retry?: () => void }) {
  return <CaptureSheet size="half" onClose={screen.onClose}>{retry ? <ErrorCard part onRetry={retry} /> : <Loading />}</CaptureSheet>;
}
