// A coach removed while the app is open (QA-DEF-13349): a screen that could not load asks the coach's role in the open academy.
// If the server clearly says they are not its coach any more, the workspace is read again, instead of asking them to check the line.
import React, { useCallback, useRef } from 'react';
import { myRole } from '../../staff/roleService';
import { FailureCheck } from '../../ui/v6/states';
import type { RpcLike } from './service';

const told = new Set<string>();
export function RemovalWatch({ academy, user, client, reload, children }: React.PropsWithChildren<{ academy: string; user: string; client: RpcLike | null; reload: () => void }>) {
  // `reload` is a new function at every redraw of the app; a new check would be asked again by every screen on its error.
  const latest = useRef(reload); latest.current = reload;
  const check = useCallback(() => {
    void myRole(client as never, academy).then(r => {
      if (!r.ok) return; // the check could not be made
      const who = `${user}:${academy}`;
      if (r.role === 'coach') { told.delete(who); return; }
      if (!told.has(who)) { told.add(who); latest.current(); }
    });
  }, [academy, user, client]);
  return <FailureCheck.Provider value={check}>{children}</FailureCheck.Provider>;
}
