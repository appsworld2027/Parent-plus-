/** Over the caption of a shared picture: coach, class and activity, without what is not known or was left out. */
export const pictureLine = (...parts: (string | null | undefined)[]) => parts.filter(p => p?.trim()).join(' · ');
