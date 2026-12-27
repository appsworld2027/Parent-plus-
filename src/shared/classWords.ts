// What a visitor without an account may read as the name of a class (P125, 24 Dec 2026, provisional; V6-R-26, A8): only a name made of these words, numbers and times. Everything else reads "Class group", so
// no spelling of a child's name can get through. The coach's own screens keep the name. Same list in the database: supabase/candidates/202612231997_v6_names_and_class_words.sql, made from this file
// A name of class words is still hidden when one of them is part of a child's name (classNameForGuests in childNames.ts).
// (WRITE_CLASS_WORDS=1 npx vitest run tests/v6-names-2-db.test.ts); a test fails when they differ.
// Never add a word that is also a child's name: Mini, Rhythm, Melody, Kala, Sandhya, Usha, Sangeet, Nritya, Chitrakala, Surya, Yog, Jolly, Summer, Winter, Clay, Urban, Vedic, Min, शाम, नवीन, योग, नृत्य, चित्रकला, May, April and June are left out on purpose; PAIRS has the ones that are safe beside one certain word.
const words = (s: string) => s.split(/\s+/).filter(Boolean);
export const CLASS_WORDS: readonly string[] = [...new Set([
  // what it is, and small words
  ...words('class classes batch batches group groups section club team squad camp workshop course lesson lessons session sessions program programme studio academy online home and the for of with to in at on my our your'),
  // level
  ...words('beginner beginners basic basics starter starters foundation intermediate advanced level levels ii iii iv vi vii viii ix xi xii stage grade grades std standard term new regular special trial demo first second third fourth fifth exam exams board cbse icse igcse ib ssc competition practice'),
  // time and day
  ...words('morning mornings afternoon afternoons evening evenings night noon early late am pm daily weekly weekend weekends weekday weekdays holiday holidays day days hour hours mins minutes one two three four five six seven eight nine ten'),
  ...words('monday mondays tuesday tuesdays wednesday wednesdays thursday thursdays friday fridays saturday saturdays sunday sundays mon tue tues wed thu thur thurs fri sat sun'),
  // age and who
  ...words('age ages aged u year years yr yrs old kid kids child children toddler toddlers preschool preschoolers pre school nursery kg lkg ukg kindergarten primary middle high teen teens teenagers adult adults girls boys women men ladies parents family mixed all junior juniors senior seniors under above plus little tiny young big small'),
  ...words('artists painters dancers singers musicians players footballers gymnasts skaters swimmers readers writers speakers learners students explorers makers creators champs champions stars'),
  ...words('red blue green yellow orange purple white black'),
  // subjects and courses of the library (a test reads them from there)
  ...words('art arts craft crafts drawing painting sketching colouring coloring shading pencil cartoon cartoons cartooning mandala modelling modeling pottery portrait portraits perspective outdoor watercolour watercolor acrylic poster colour color water folk warli madhubani paper origami folding best out from waste thread weaving embroidery sewing calligraphy brush lettering broad pen devanagari'),
  ...words('phonetics phonics sounds sound actions synthetic blending blends blend pronunciation diction sight word words reading writing spoken english speaking public elocution conversation interview preparation hindi matra stories story poems marathi gujarati tamil telugu kannada malayalam bengali punjabi urdu sanskrit french german spanish language languages creative storytelling drama theatre theater puppetry puppets'),
  ...words('gymnastics gym artistic rhythmic trampoline toddler dance dancing bharatanatyam bharatnatyam kathak hip hop hiphop bollywood ballet freestyle contemporary garba dandiya yoga pranayama breathing mindfulness meditation hatha'),
  ...words('music carnatic hindustani piano keyboard guitar tabla western vocal vocals singing song songs performance chess tactics puzzles openings endgames endgame maths math abacus mental arithmetic olympiad'),
  ...words('draw sketch doodle doodling illustration crayon crayons letter letters abc alphabet spelling readiness phonetic tumbling cartwheel cartwheels acrobatics acrobatic gymnastic handstand handstands flexibility balance beam somersault soccer striker choreography zumba musical violin flute ukulele drums checkmate grandmaster tumble general mathematics numeracy ganit telling time storytime asana asanas namaskar penmanship skills hand tuitions tutoring tutor coaching subjects skate skater kickboxing kick boxing mma jiu jitsu jujitsu bjj paint painter varnamala dancer singer swimmer cricketer shuttlecock lawn hoops'),
  ...words('handwriting cursive joined print script tuition science physics chemistry biology homework help support social studies history geography evs environmental'),
  ...words('football futsal goalkeeping goalkeeper keeper training grassroots skating roller quad inline skates rollerblading martial karate taekwondo kwon do judo kung fu kungfu self defence defense'),
  ...words('swimming swim learn confidence safety strokes stroke development cricket batting batsman bowling bowler fielding wicketkeeping wicketkeeper wicket keeping badminton singles doubles tennis table match play basketball handling dribbling shooting sports sport fitness'),
  // Hindi and Marathi
  ...words('कक्षा वर्ग बैच समूह गट की का के और व सुबह दोपहर सकाळ दुपार सायंकाळ सकाळचा सकाळची दुपारचा दुपारची सोमवार मंगलवार मंगळवार बुधवार गुरुवार गुरूवार शुक्रवार शनिवार रविवार बच्चे बच्चों मुले मुलांचा मुलांची गणित योगासन हिंदी हिन्दी मराठी अंग्रेजी इंग्रजी शतरंज नया नई छोटे बड़े'),
])];
/** Two words that are a course or a camp together, though the first alone is also a name. Same list in the database. */
export const CLASS_PAIRS: readonly string[] = ['clay modelling', 'clay modeling', 'vedic maths', 'vedic math', 'jolly phonics', 'urban sketching', 'summer camp', 'summer camps', 'winter camp', 'winter camps', 'tae kwon'];
const KNOWN = new Set(CLASS_WORDS), PAIRS = new Set(CLASS_PAIRS);
const SPACE = '\\t\\n\\v\\f\\r \\u0085\\u00A0\\u1680\\u2000-\\u200A\\u2028\\u2029\\u202F\\u205F\\u3000', BREAKS = new RegExp(`[${SPACE}\\-–—/&+,.:;()|"!#*·•]+`, 'u'), OF = new RegExp(`['’]s?(?=[${SPACE}]|$)`, 'gu');
const NUMBER = /^(?:[0-9]{1,2}(?:am|pm|st|nd|rd|th|yrs?|years?|mins?|[abcd])?|20[0-9]{2}|[ul][0-9]{1,2})$/;
/** Every word is a class word, a number, an age or a time; one letter for "Batch A". An unknown sign or letter hides the name. */
export function plainClassName(name: string): boolean {
  const parts = name.normalize('NFC').toLowerCase().replace(OF, '').split(BREAKS).filter(Boolean);
  let letters = 0; if (!parts.length) return false;
  for (let i = 0; i < parts.length; i++) {
    if (i + 1 < parts.length && PAIRS.has(`${parts[i]} ${parts[i + 1]}`)) i++;
    else if (/^[abcd]$/.test(parts[i])) { if (++letters > 1) return false; }
    else if (!KNOWN.has(parts[i]) && !NUMBER.test(parts[i])) return false;
  }
  return true;
}
