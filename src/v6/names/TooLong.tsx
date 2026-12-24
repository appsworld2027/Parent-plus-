// "This message is 12 over the limit of 2,000 characters." Said before anything can be saved, under the message it is about.
import React from 'react';
import { tooLongBy, tooManyLetters } from '../../shared/noteLimit';
import { useLook } from '../../ui/v6/look';
import { Banner } from '../../ui/v6/parts';

export function TooLong({ text }: { text: string }) { const { t } = useLook(), count = tooManyLetters(text); return count ? <Banner>{t('review.too-long', tooLongBy(count))}</Banner> : null; }
