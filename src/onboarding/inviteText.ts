// FB19 C09: pick the academy invite out of whatever the coach pasted (a whole WhatsApp message, a link, or the bare token). Pure.
// The link carries only a random token (see src/spaces/links.ts); nothing else in the message is kept.
import { COACH_INVITE_PARAM } from '../spaces/links';
const URL_RE = new RegExp(`https?:\\/\\/[^\\s]*[?&]${COACH_INVITE_PARAM}=([0-9a-fA-F]{64})(?![0-9a-fA-F])[^\\s]*`);
const PARAM_RE = new RegExp(`${COACH_INVITE_PARAM}=([0-9a-fA-F]{64})(?![0-9a-fA-F])`);
const TOKEN_RE = /(?<![0-9a-zA-Z])([0-9a-fA-F]{64})(?![0-9a-zA-Z])/;
export function extractInviteLink(raw: string): { token: string; text: string } | null {
  const url = URL_RE.exec(raw); if (url) return { token: url[1].toLowerCase(), text: url[0].replace(/[).,;!?]+$/, '') };
  const param = PARAM_RE.exec(raw); if (param) return { token: param[1].toLowerCase(), text: `?${COACH_INVITE_PARAM}=${param[1].toLowerCase()}` };
  const bare = TOKEN_RE.exec(raw); if (bare) return { token: bare[1].toLowerCase(), text: bare[1].toLowerCase() };
  return null;
}
