import { useMemo } from 'react';
import { useAuth } from '../../../auth/AuthProvider';
import { onThisPhone } from './here';
import type { OnePhone } from './store';

/** The signed-in coach's own part of the store. */
export function usePhone(): OnePhone { const user = useAuth().session?.user.id ?? ''; return useMemo(() => onThisPhone.of(user), [user]); }
