import { deviceStorage } from '../../deviceStorage';
import { createForms } from './formStore';
export type { Written } from './formStore';
export const feedbackForms = createForms(deviceStorage);
export const { keep, written, forget } = feedbackForms;
