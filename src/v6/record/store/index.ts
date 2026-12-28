// What stays on this phone (10-V6.6-CHANGES section 5, V6-R-77): the sound a coach kept (or a PDF or sound file they chose, V6-GAP-27) for 30 days, and one unfinished draft of each sheet for 24 hours. Import from '../store' or '../record/store' only.
//
//   import { usePhone } from '../record/store/usePhone';   the hook has a file of its own: it brings the sign-in and React Native, which a plain test cannot read.
//   const phone = usePhone();                          this coach's own part of it. Everything below answers for this coach only.
//   await phone.keep(id, blob, seconds, name?)         puts a sound or PDF there for 30 days. `id`: the id of the recording. Throws PhoneError when it is NOT kept: say so, never "saved".
//   await phone.sound(id)                              { blob, seconds, name, until } or null: it is not on this phone (another phone, 30 days over, or the browser cleared it). Never throws.
//   await phone.kept()                                 the list, without the sounds: [{ id, seconds, name, type, bytes, until }]. Never throws.
//   await phone.can()                                  false: this phone's store does not answer, so say "can't open it here" and not "it is on another phone".
//   await phone.remove(id)                             "Remove the sound", "Delete". Throws when it is still there.
//   await phone.saveDraft('record' | 'review', data, [{ id, blob, seconds }])     words (anything JSON can hold) and sounds, never a picture. 24 hours from when it was begun. A sound that is there already in the same length is not written again. Throws PhoneError.
//   await phone.draft<T>('record' | 'review')          { data, sounds, at } or null.  phone.dropDraft(...) after Save and Discard. To keep the sound of a draft: keep() first, then dropDraft().
//                                                      A last argument, when it was begun, for a draft that moves to another place: it keeps its own 24 hours, the older time wins, and one that is over throws.
//                                                      A coach with two academies: `review ${academy}`, `record ${academy}` is one draft for each. The plain name is another draft.
//   PhoneError.why: 'full' no space left · 'blocked' this browser keeps nothing (private window, the phone's app) · 'kind' a video, a photo or anything else that may not stay (a chosen sound without a type: give the Blob its type first) · 'signed-out' the coach left meanwhile · 'failed'.
//
// Sign-out, another coach, 24 hours and 30 days are done for you (signOut.ts of the outbox, tidy.ts). An iPhone may clear it earlier: words on a screen are "on this phone only", never "safe for 30 days". For tests: `phoneStore(memoryShelf())`.
export { DAY_MS, KEPT_MS, PhoneError, UNFINISHED_MS, mayStay, phoneStore, type Draft, type DraftSheet, type KeptSound, type OnePhone, type PhoneRow, type PhoneSound, type Shelf } from './store';
export { memoryShelf } from './memory';
export { onThisPhone } from './here';
