/** Over the caption of a shared picture: "Ananya · Little Artists · Colour table", without what is not known or was left out. */
export const pictureLine = (...parts: (string | null | undefined)[]) => parts.filter(p => p?.trim()).join(' · ');
