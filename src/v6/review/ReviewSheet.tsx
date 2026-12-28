// The class review (V6.6-CHG-36), opened with `useShell().review(ask)`. Lane E builds it; so far it is its empty frame.
import React from 'react';
import { useLook } from '../../ui/v6/look';
import { CaptureSheet } from '../record/parts';
import type { ReviewSheetProps } from '../shell/sheets';

export function ReviewSheet({ onClose }: ReviewSheetProps) { return <CaptureSheet size="half" step={0} title={useLook().t('rev.review-class')} testID="v6-review-sheet" onClose={onClose} />; }
