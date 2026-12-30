// Lane C builds tab e here. Until then the page says so.
import type { Tab } from '../tab.ts';
export const feedbackTab: Tab = { id: 'feedback', name: 'AI feedback', mount: host => { host.textContent = 'Not built yet.'; } };
