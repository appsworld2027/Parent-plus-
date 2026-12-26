// Lane "identity": the coach's page, card, QR code, WhatsApp kit, brochure, poster, kit and sharing (V6-SCR-32 to 39, 55, 56). See src/v6/shell/README.md.
import type { LaneModule } from '../shell/lane';
import { Brochure } from './Brochure';
import { Card } from './Card';
import { Kit } from './Kit';
import { PageScreen } from './PageScreen';
import { PageShare } from './PageShare';
import { Published } from './Published';
import { Poster } from './Poster';
import { Qr } from './Qr';
import { ShareScreen } from './ShareScreen';
import { Whatsapp } from './Whatsapp';

export const lane: LaneModule = { screens: { page: PageScreen, kit: Kit, card: Card, qr: Qr, wa: Whatsapp, brochure: Brochure, creative: Poster, share: ShareScreen, published: Published, pubshare: PageShare } };
