// Lane "look": Make it yours (V6-SCR-09), Library (V6-SCR-31) and the saved look. See src/v6/shell/README.md.
import { appConfig } from '../../config';
import type { LaneModule } from '../shell/lane';
import { Library } from './Library';
import { Personalise } from './Personalise';
import { looks } from './saved';
import { startRoute } from './service';

export const lookStore = looks.store;
export const lane: LaneModule = { screens: { personalise: Personalise, library: Library }, lookStore, start: async () => startRoute(appConfig.environment, globalThis.location?.search) };
