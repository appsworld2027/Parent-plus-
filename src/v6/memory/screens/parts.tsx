// What only the memory screens share; the pieces other screens draw too are in ../parts.
import React from 'react';
import { useAuth } from '../../../auth/AuthProvider';
import { useLook } from '../../../ui/v6/look';
import { EmptyCard } from '../../../ui/v6/states';
import { useShell } from '../../shell/context';
import { dayName, dayShort, type Moment } from '../parts';

export const useZone = () => useAuth().academy?.timezone ?? 'Asia/Kolkata';
/** "Wed, 16 Dec", and "16 Dec" where V6 has no room. */
export const useDay = () => { const zone = useZone(); return { zone, long: (at: string) => dayName(at, zone), short: (at: string) => dayShort(at, zone) }; };
/** A moment opens the recording it came from, else its class review. A staff coach's recordings are their own (V6-R-85). */
export const useOpenMoment = () => { const shell = useShell(); return ({ day, note }: Moment) => (note.capture && note.mine ? shell.go('rec1', { capture: note.capture }) : shell.go('crec', { session: day.session })); };
export function NothingYet({ title, message }: { title: string; message: string }) { const { t } = useLook(), shell = useShell(); return <EmptyCard title={title} message={message} action={t('chist.review-a-class')} onPress={() => shell.review()} />; }
