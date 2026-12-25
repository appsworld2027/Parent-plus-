// The voice service may answer in Hindi letters. Only the words that say when a class is are turned into the ones the week reader knows; a class name stays as it was written.
const WORDS: Record<string, string> = {
  सोमवार: 'Monday', मंगलवार: 'Tuesday', मंगल: 'Tuesday', बुधवार: 'Wednesday', बुध: 'Wednesday', गुरुवार: 'Thursday', गुरूवार: 'Thursday', बृहस्पतिवार: 'Thursday', वीरवार: 'Thursday', शुक्रवार: 'Friday', शनिवार: 'Saturday', रविवार: 'Sunday', इतवार: 'Sunday',
  मंडे: 'Monday', ट्यूसडे: 'Tuesday', ट्यूजडे: 'Tuesday', वेडनेसडे: 'Wednesday', वेडनसडे: 'Wednesday', थर्सडे: 'Thursday', फ्राइडे: 'Friday', फ्रायडे: 'Friday', सैटरडे: 'Saturday', सेटरडे: 'Saturday', संडे: 'Sunday',
  एक: 'ek', दो: 'do', तीन: 'teen', चार: 'char', पांच: 'panch', पाँच: 'panch', छह: 'chhe', छः: 'chhe', छे: 'chhe', सात: 'saat', आठ: 'aath', नौ: 'nau', दस: 'das', ग्यारह: 'gyarah', बारह: 'barah',
  सुबह: 'subah', सवेरे: 'savere', दोपहर: 'dopahar', शाम: 'shaam', रात: 'raat', बजे: 'baje', एएम: 'am', पीएम: 'pm', से: 'se', तक: 'tak', टू: 'to', को: 'ko',
  क्लास: 'class', कक्षा: 'class',
  और: 'and', एंड: 'and', तथा: 'and', फिर: 'phir', लेकिन: 'but', रोज: 'roz', रोजाना: 'roz', छोडकर: 'chhodkar', छुट्टी: 'chhutti', बंद: 'band', नहीं: 'nahin',
};
export const hindiLetters = (text: string): string => /[\u0900-\u097F]/.test(text)
  ? text.normalize('NFC').replace(/[\u0966-\u096F]/g, d => String(d.charCodeAt(0) - 0x0966)).replace(/[\u0964\u0965]/g, '. ').replace(/हर\s+(?:दिन|रोज\u093C?)/g, 'roz')
    .replace(/[\u0900-\u097F]+/g, word => WORDS[word.replace(/\u093C/g, '')] ?? word) : text;
