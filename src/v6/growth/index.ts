// Lane "growth": the V6 screens this lane has finished. Add a screen here and the app shows it; see src/v6/shell/README.md.
import type { LaneModule } from '../shell/lane';
import { Academy } from './Academy';
import { Glance } from './Glance';
import { Growth } from './Growth';
import { Observe } from './Observe';
import { Opps } from './Opps';
import { Sim } from './Sim';

export const lane: LaneModule = { screens: { academy: Academy, growth: Growth, glance: Glance, observe: Observe, sim: Sim, opps: Opps } };
