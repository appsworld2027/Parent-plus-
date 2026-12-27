import React from 'react';
import { Btn } from '../../ui/v6/kit';

/** V6-XSC-05 On Sign in, for an address that is not confirmed yet. Its words count the seconds until the next e-mail may go (src/auth/flows.ts). */
export function ResendButton(p: { title: string; disabled: boolean; onPress: () => void }) { return <Btn {...p} style={{ marginTop: 12 }} />; }
