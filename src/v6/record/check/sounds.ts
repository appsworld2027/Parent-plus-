// The sounds of this coach on this phone, as Save and Recordings use them: lane D's store (src/v6/record/store), which rejects what it could not keep.
import { useMemo } from 'react';
import { usePhone } from '../store/usePhone';
import { soundsOf, type SoundStore } from './save';

export function useSounds(): SoundStore { const phone = usePhone(); return useMemo(() => soundsOf(phone), [phone]); }
