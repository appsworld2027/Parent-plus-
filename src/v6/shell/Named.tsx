// A V6.6 screen that is not built yet: its frame and its name, nothing invented. Its lane puts the real one in its own index.ts and never touches this.
import React from 'react';
import { useLook } from '../../ui/v6/look';
import { SCREEN_TITLES } from '../../ui/v6/titles';
import { Page } from './Frame';
import { useShell } from './context';

export function Named() { const { t } = useLook(), title = SCREEN_TITLES[`v6-${useShell().route}`]; return <Page title={title && t(title)} />; }
