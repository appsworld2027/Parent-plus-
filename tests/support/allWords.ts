// A test opens one screen without the part it comes with, and that part brings the words (src/library/late.ts). So in tests the library starts with all of them; what comes when in the real app is held by tests/first-words.test.ts.
import '../../src/library/late';
export { words } from '../../src/library/arrived';
