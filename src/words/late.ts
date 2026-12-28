// All words of the app: shared wording first, then one file per lane so two lanes never edit the same file. The first import of every part that belongs to the app itself (src/start/parts.ts), so its words are here before its screens.
import shared from '../library/data/copy/app.en.json';
import shellCopy from '../library/data/copy/lanes/shell.en.json';
import lookCopy from '../library/data/copy/lanes/look.en.json';
import weekCopy from '../library/data/copy/lanes/week.en.json';
import invitedCopy from '../library/data/copy/lanes/invited.en.json';
import todayCopy from '../library/data/copy/lanes/today.en.json';
import classesCopy from '../library/data/copy/lanes/classes.en.json';
import studentsCopy from '../library/data/copy/lanes/students.en.json';
import identityCopy from '../library/data/copy/lanes/identity.en.json';
import growthCopy from '../library/data/copy/lanes/growth.en.json';
import parentCopy from '../library/data/copy/lanes/parent.en.json';
import moreACopy from '../library/data/copy/lanes/more-a.en.json';
import moreBCopy from '../library/data/copy/lanes/more-b.en.json';
import outboxCopy from '../library/data/copy/lanes/outbox.en.json';
import helpCopy from '../library/data/copy/lanes/help.en.json';
import recordCopy from '../library/data/copy/lanes/record.en.json';
import checkCopy from '../library/data/copy/lanes/check.en.json';
import reviewCopy from '../library/data/copy/lanes/review.en.json';
import pictureCopy from '../library/data/copy/lanes/picture.en.json';
import historyCopy from '../library/data/copy/lanes/history.en.json';
import { words } from './here';

Object.assign(words, shared, shellCopy, lookCopy, weekCopy, invitedCopy, todayCopy, classesCopy, studentsCopy, identityCopy, growthCopy, parentCopy, moreACopy, moreBCopy, outboxCopy, helpCopy, recordCopy, checkCopy, reviewCopy, pictureCopy, historyCopy);
