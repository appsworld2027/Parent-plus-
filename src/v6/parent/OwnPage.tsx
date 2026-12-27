// The coach's preview of the three parent screens (routes par_open, par_faq, par_enq). Nothing can be sent from here.
import React, { useEffect, useState } from 'react';
import { Stage } from '../../ui/v6/kit';
import { useLook } from '../../ui/v6/look';
import { EmptyCard, ErrorCard, Loading } from '../../ui/v6/states';
import { seen, useReturned } from '../shell/seen';
import { Page } from '../shell/Frame';
import type { V6Screen } from '../shell/lane';
import { loadOwnPage } from './data';
import type { ParentPage } from './page';
import { AskPage, CoachLooks, EnquirePage, OwnPreview } from './Screens';

function Themed({ children }: React.PropsWithChildren) { const { c } = useLook(); return <Stage glow={c.glow} base={c.base}>{children}</Stage>; }
function withOwn(Screen: React.ComponentType<{ page: ParentPage; message?: string }>, bar = false): V6Screen {
  return function OwnPage({ params }) {
    const { t } = useLook(), [state, setState] = useState<ParentPage | null | 'loading' | 'error'>('loading'), [again, setAgain] = useState(0), ready = !!state && typeof state === 'object', returned = useReturned();
    useEffect(() => { let live = true; setState(s => (s && typeof s === 'object' ? s : 'loading')); seen.read('own page', loadOwnPage).then(p => { if (live) setState(p); }).catch(() => { if (live) setState('error'); }); return () => { live = false; }; }, [again, returned]);
    if (ready) return <CoachLooks page={state as ParentPage}><Themed><Screen page={state as ParentPage} message={params.message} /></Themed></CoachLooks>;
    return <Page title={t(bar ? 'par_open.parent-view' : 'page.your-coaching-page')} sub={bar ? t('par_open.parent-view-sub') : undefined}>{state === 'loading' ? <Loading /> : state === 'error' ? <ErrorCard onRetry={() => setAgain(n => n + 1)} /> : <EmptyCard icon="🌐" title={t('par_open.no-page-title')} message={t('par_open.no-page')} />}</Page>;
  };
}
export const OwnOpen = withOwn(OwnPreview, true), OwnAsk = withOwn(AskPage), OwnEnquire = withOwn(EnquirePage);
