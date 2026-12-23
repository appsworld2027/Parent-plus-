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
import { Sim } from './Sim';

export const lane: LaneModule = { screens: { menu: Menu, academy: Academy, fees: Fees, settings: Settings, notif: Notif, growth: Growth, glance: Glance, observe: Observe, sim: Sim, opps: Opps } };
