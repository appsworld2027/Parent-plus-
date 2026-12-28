// Phone app: the eight Welcome pictures (about 300 KB) travel inside the app, so the first screen needs neither the network nor the website.
// The bundler needs each address written out. tests/v6-screens.test.ts fails when one is not the library's current picture.
import type { ImageSourcePropType } from 'react-native';
export const INSIDE_THE_APP: Readonly<Record<string, ImageSourcePropType | undefined>> = {
  'character/drawing-female': require('../../public/library/character-drawing-female.fb17f68f2a.jpg'),
  'screen/today': require('../../public/library/screen-today.6c8ad9e6c1.jpg'),
  'character/phonetics-female': require('../../public/library/character-phonetics-female.f79927163e.jpg'),
  'screen/attendance': require('../../public/library/screen-attendance.3453119ae6.jpg'),
  'character/gymnastics-male': require('../../public/library/character-gymnastics-male.9a9ce9220d.jpg'),
  'screen/feedback': require('../../public/library/screen-feedback.c6ec8207bf.jpg'),
  'character/football-male': require('../../public/library/character-football-male.deb0b9e810.jpg'),
  'screen/fees': require('../../public/library/screen-fees.b7876edf32.jpg'),
};
