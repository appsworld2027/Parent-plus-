// Whether a picture for a parent has not gone yet: told by inMemory.ts, asked before signing out. Apart, so that signing in and out loads nothing else of the picture.
let waits = false;
export const tellPictureWaits = (is: boolean) => { waits = is; };
export const pictureWaits = () => waits;
