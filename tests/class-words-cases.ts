// What a guest may read as the name of a class. Fictional. Used for the app and for the database.
export const GUEST_CLASS_NAMES: [string, boolean][] = [
  ...['Beginners', 'Intermediate', 'Advanced', 'Weekend batch', 'Little Stars', 'Batch A', 'Level 2', 'Mon & Wed 5pm', 'Drawing (5-7 yrs)', 'Kids’ yoga', 'U-12 football', 'Morning batch 7:30 am', 'Class 3 maths', 'Hip-hop, teens', 'Spoken English', 'Summer camp 2027', 'सोमवार की कक्षा', 'शनिवार वर्ग', 'BEGINNERS', '4 to 7'].map((n): [string, boolean] => [n, true]),
  ...['Aditi class', 'अदितीचा वर्ग', 'ऋषीला', 'അരുണിന്റെ', 'जोया', 'Anne-Marie', 'Maryann group', 'Sairam batch', 'Mini class', 'May batch', 'June camp', 'शाम की कक्षा', 'नवीन वर्ग', 'Rhythm class', 'A B C', 'A J class', 'K class', 'Class 98765', 'Kabir’s', 'K.a.b.i.r', 'Beg1nners', 'Клуб', '', ' - ', '🎨', 'Beginners 🎨', 'Ka\u200bbir'].map((n): [string, boolean] => [n, false]),
];
