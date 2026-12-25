// A coach removed while the app is open (QA-DEF-13349): a screen that could not load asks the coach's role in the open academy.
// If the server clearly says they are not its coach any more, the workspace is read again, instead of asking them to check the line.
import React, { useCallback, useEffect, useRef } from 'react';
import { createLibrary } from '../../library';
import { myRole } from '../../staff/roleService';
import { useFeedback } from '../../ui/ActionFeedback';
import { FailureCheck } from '../../ui/v6/states';
import type { RpcLike } from './service';

/** When each removal was last acted on: a second one, later, counts again, and a muddled server cannot make the app reload for ever. */
const acted = new Map<string, number>();
const AGAIN_MS = 60_000;
type Props = { academy: string; name: string; user: string; client: RpcLike | null; reload: () => void };
export function RemovalWatch({ academy, name, user, client, reload, children }: React.PropsWithChildren<Props>) {
  const { show } = useFeedback();
  // `reload` and `show` are new at every redraw of the app; a new check would be asked again by every screen on its error.
  const latest = useRef({ academy, name, reload, show }); latest.current = { academy, name, reload, show };
  const here = useRef(true);
  useEffect(() => { here.current = true; return () => { here.current = false; }; }, []);
  const check = useCallback(() => {
    void myRole(client as never, academy).then(r => {
      const now = latest.current;
      // No answer, or one about an academy that is no longer the open one: nothing is done.
      if (!r.ok || !here.current || now.academy !== academy || r.role === 'coach') return;
      const who = `${user}:${academy}`;
      if (Date.now() - (acted.get(who) ?? -AGAIN_MS) < AGAIN_MS) return;
      acted.set(who, Date.now());
      // Said here because a coach with another academy lands there without seeing the "access ended" page.
      if (r.role === null && now.name) now.show({ kind: 'info', title: '', message: createLibrary({ subject: 'drawing', subjectName: '' }).text('a_invite.access-ended', { academy: now.name }), source: 'v6-removed' });
      now.reload();
    });
  }, [academy, user, client]);
  return <FailureCheck.Provider value={check}>{children}</FailureCheck.Provider>;
}
