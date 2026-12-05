// V4 S-37: counts for the check-in card. A dismissed pair (child, batch, latest missed class) stays hidden; a newer absence changes the key and brings it back.
import { dismissKey, type Checkin } from './streakRules';
export const checkinCardStatus = (rows: Checkin[], dismissed: string[]) => {
  const hidden = rows.filter(r => dismissed.includes(dismissKey(r))).length;
  return { shown: rows.length - hidden, hidden };
};
