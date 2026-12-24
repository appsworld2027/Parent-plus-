// Phone app: the eight Welcome pictures (about 300 KB) travel inside the app, so the first screen needs neither the network nor the website.
// The bundler needs each address written out. tests/v6-screens.test.ts fails when one is not the library's current picture.
import type { ImageSourcePropType } from 'react-native';
export const INSIDE_THE_APP: Readonly<Record<string, ImageSourcePropType | undefined>> = {
  'character/drawing-female': require('../../public/library/character-drawing-female.fb17f68f2a.jpg'),
  'screen/today': require('../../public/library/screen-today.37b947a808.jpg'),
  'character/phonetics-female': require('../../public/library/character-phonetics-female.f79927163e.jpg'),
  'screen/attendance': require('../../public/library/screen-attendance.2042fb844b.jpg'),
  'character/gymnastics-male': require('../../public/library/character-gymnastics-male.9a9ce9220d.jpg'),
  'screen/feedback': require('../../public/library/screen-feedback.5ea533c0c2.jpg'),
  'character/football-male': require('../../public/library/character-football-male.deb0b9e810.jpg'),
  'screen/fees': require('../../public/library/screen-fees.f4cc4ff1de.jpg'),
};
