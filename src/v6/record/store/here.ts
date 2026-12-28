// The one store of this phone. Signing in and out use this file alone, so that no screen comes with them.
import { browserShelf } from './browser';
import { phoneStore } from './store';

export const onThisPhone = phoneStore(browserShelf());
