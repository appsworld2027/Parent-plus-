// A coach removed while the app is open (QA-DEF-13349): a screen that could not load asks once whether they still belong to the
// academy. If the answer is a clear no, the workspace is read again and they are told, instead of being asked to check the line.
import React, { useCallback } from 'react';
import { inviteService } from '../../spaces/links';
import { FailureCheck } from '../../ui/v6/states';
import type { RpcLike } from './service';

const told = new Set<string>();
export function RemovalWatch({ who, client, reload, children }: React.PropsWithChildren<{ who: string; client: RpcLike | null; reload: () => void }>) {
  const check = useCallback(() => {
    void inviteService.myLinks(client).then(links => {
      if (!links.length) return; // nothing known, or the check could not be made
      if (links.some(l => l.status === 'active')) { told.delete(who); return; }
      if (!told.has(who)) { told.add(who); reload(); }
    });
  }, [who, client, reload]);
  return <FailureCheck.Provider value={check}>{children}</FailureCheck.Provider>;
}
