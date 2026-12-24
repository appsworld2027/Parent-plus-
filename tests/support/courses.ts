// Every course file, also of a course that is held and therefore not part of the app (src/curriculum/packs/held.ts). For tests of the content itself.
import { HELD_LOADERS } from '../../src/curriculum/packs/held';
import { PACK_LOADERS, type PackLoaders } from '../../src/curriculum/registry';
export const COURSE_FILES: PackLoaders = { ...PACK_LOADERS, ...HELD_LOADERS };
