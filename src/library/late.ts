// All words of the app: shared wording first, then one file per lane so two lanes never edit the same file. The first import of every part that belongs to the app itself (src/start/parts.ts), so its words are here before its screens.
import shared from './data/copy/app.en.json';
import shellCopy from './data/copy/lanes/shell.en.json';
import lookCopy from './data/copy/lanes/look.en.json';
import weekCopy from './data/copy/lanes/week.en.json';
import invitedCopy from './data/copy/lanes/invited.en.json';
import todayCopy from './data/copy/lanes/today.en.json';
import classesCopy from './data/copy/lanes/classes.en.json';
import studentsCopy from './data/copy/lanes/students.en.json';
import identityCopy from './data/copy/lanes/identity.en.json';
import growthCopy from './data/copy/lanes/growth.en.json';
import parentCopy from './data/copy/lanes/parent.en.json';
import moreACopy from './data/copy/lanes/more-a.en.json';
import moreBCopy from './data/copy/lanes/more-b.en.json';
import outboxCopy from './data/copy/lanes/outbox.en.json';
import helpCopy from './data/copy/lanes/help.en.json';
import recordCopy from './data/copy/lanes/record.en.json';
import checkCopy from './data/copy/lanes/check.en.json';
import reviewCopy from './data/copy/lanes/review.en.json';
import pictureCopy from './data/copy/lanes/picture.en.json';
import historyCopy from './data/copy/lanes/history.en.json';
import { words } from '../library/arrived'; // by this name: a test of a single screen gives './arrived' all words (tests/support/allWords.ts)

Object.assign(words, shared, shellCopy, lookCopy, weekCopy, invitedCopy, todayCopy, classesCopy, studentsCopy, identityCopy, growthCopy, parentCopy, moreACopy, moreBCopy, outboxCopy, helpCopy, recordCopy, checkCopy, reviewCopy, pictureCopy, historyCopy);
