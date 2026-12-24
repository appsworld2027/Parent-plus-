// Lane "growth": the V6 screens this lane has finished. Add a screen here and the app shows it; see src/v6/shell/README.md.
import type { LaneModule } from '../shell/lane';
import { Academy } from './Academy';
import { Fees } from './Fees';
import { Menu } from './Menu';
import { Notif } from './Notif';
import { Settings } from './Settings';
import { Glance } from './Glance';
import { Growth } from './Growth';
import { Observe } from './Observe';
import { Opps } from './Opps';
import { ownersOnly } from './OwnersOnly';
import { Sim } from './Sim';

export const lane: LaneModule = { screens: { menu: Menu, academy: Academy, fees: Fees, settings: Settings, notif: Notif, growth: ownersOnly(Growth, 'common.growth'), glance: ownersOnly(Glance, 'common.at-a-glance'), observe: Observe, sim: ownersOnly(Sim, 'sim.growth-simulator'), opps: ownersOnly(Opps, 'opps.expansion-opportunities') } };
