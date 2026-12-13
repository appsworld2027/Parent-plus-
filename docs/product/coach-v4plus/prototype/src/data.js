/* ===== CONTENT LAYER · Course & Curriculum Engine packs (module 10) =====
   Mirrors src/curriculum/packs: one data pack per profession; the engine and screens never change per subject. */
const NOW = new Date('2026-12-14T09:00:00+05:30'); // Monday 14 Dec 2026, 9:00 AM IST (fixed demo clock)
const PACKS = {
 drawing:{subject:'Drawing',color:'#f5c6a2',mood:'Creative · Peach · Artistic',prop:'brush',art:0,slogan:['Little strokes.','Big imagination.'],hi:['छोटे स्ट्रोक।','बड़ी कल्पना।'],
  topic:'Shapes to characters',month:'A month of creativity awaits.',roadmapName:'Creative discovery',weeks:['Discover shapes and lines','Explore colour and expression','Create characters and stories','Bring it all together'],
  stages:['Shape warm-up','Build a character','Give it a feeling','Gallery walk'],material:'A4 paper, pencils, crayons',dims:['Confidence','Line control','Colour use','Imagination','Focus'],
  ideas:[['One circle, five creations',5,'Draw one circle. Invite learners to turn it into a sun, a face, a ball, a cookie and a planet.','Allow three circles instead of five.','Add a story that links all five.'],['Squiggle surprise',5,'Draw a random squiggle on each sheet; learners turn it into an animal or object, then swap and guess.','Give a simple, open squiggle.','Add a background.'],['Mirror halves',10,'Fold the sheet; draw half a butterfly; learners complete the matching half.','Use a heart shape.','Draw half a face.']],
  extra:[['Weekend watercolour workshop','A short weekend format'],['Festive art programme','Four weeks around a festival'],['Parent–child painting session','A shared family experience']],seasonal:[[4,5,'Summer art camp'],[10,11,'Festive art club']],advanced:'Advanced sketching course',oneToOne:'Individual portfolio guidance',
  specs:['General drawing','Watercolour','Sketching & shading','Cartooning','Mandala art','Clay & craft'],physical:false,online:true,learn:'Shapes, lines, colour and telling stories through pictures, step by step.',bring:'A pencil, an eraser and a box of crayons.'},
 phonetics:{subject:'Phonetics',color:'#cdbbeb',mood:'Playful · Lavender · Expressive',prop:'letters',art:1,slogan:['Little sounds.','Big discoveries.'],hi:['छोटी आवाज़ें।','बड़ी खोजें।'],
  topic:'Listen. Discover. Say.',month:'A month of sound adventures awaits.',roadmapName:'Sound adventures',weeks:['Listen and discover sounds','Letter sounds and shapes','Blend sounds into words','Bring it all together'],
  stages:['Sound warm-up','Picture sounds','Word play','Recall circle'],material:'Picture cards, letter cards, familiar objects',dims:['Sound recognition','Blending','Listening','Confidence','Participation'],
  ideas:[['Sound detective',5,'Say a sound; learners find the picture that starts with it. Then a learner gives the sound.','Use only two sounds.','Listen for the end sound instead.'],['Robot words',5,'Say a word sound by sound like a robot; learners say the whole word.','Two-sound words.','Four-sound words.'],['Mystery sound bag',5,'A learner feels an object in a cloth bag, names it and says its first sound.','Show the object first.','Say the last sound too.']],
  extra:[['Sound discovery workshop','A playful weekend format'],['School-readiness programme','Two weeks before term'],['Storytelling through sounds','Stories with sound effects']],seasonal:[[4,5,'Summer reading-readiness camp'],[3,3,'Before-school sound starter']],advanced:'Early reading enrichment',oneToOne:'Individual pronunciation practice',
  specs:['General phonics','Jolly Phonics','Synthetic phonics','Blending','Pronunciation','Sight words'],physical:false,online:true,learn:'Hearing and saying sounds, linking sounds to letters and blending them into words.',bring:'Nothing special. A small notebook helps older children.'},
 gymnastics:{subject:'Gymnastics',color:'#aedfc8',mood:'Energetic · Mint · Athletic',prop:'beam',art:2,slogan:['Small moves.','Big confidence.'],hi:['छोटे कदम।','बड़ा आत्मविश्वास।'],
  topic:'Find your balance',month:'A month of movement awaits.',roadmapName:'Movement fundamentals',weeks:['Body awareness and balance','Rolling and landing safely','Strength and control','Bring it all together'],
  stages:['Safe warm-up','Floor-level balance shapes','Supervised practice stations','Cool down'],material:'Clear floor, suitable mats, coach supervision',dims:['Balance','Body control','Strength','Coordination','Confidence'],
  ideas:[['Balance explorer',5,'Call a body-part count (two feet, one foot and one hand). Learners make a floor-level shape and hold for five counts while you watch each child.','Use wide, two-point balances.','Hold with eyes closed for three counts, coach close by (ages 6+).'],['Shape statues',5,'Learners move freely; on the signal they freeze in a named shape.','Show the shape first.','Hold the shape on one foot.'],['Traffic lights',5,'Green: jog. Amber: walk. Red: freeze in a shape.','Only green and red.','Purple: balance on one foot.']],
  extra:[['Movement fundamentals workshop','A supervised weekend format'],['Holiday movement camp','Two weeks in the holidays'],['Parent–child movement session','Families move together']],seasonal:[[4,5,'Summer movement camp'],[12,1,'Winter holiday movement camp']],advanced:'Intermediate skills programme',oneToOne:'Individual technique session',
  specs:['General gymnastics','Artistic gymnastics','Rhythmic gymnastics','Pre-school gym','Trampoline'],physical:true,online:false,learn:'Balance, body control, strength and safe movement, at each child’s own pace under supervision.',bring:'Comfortable clothes, a water bottle, hair tied back.'},
 football:{subject:'Football',color:'#f2d58a',mood:'Energetic · Gold · Team spirit',prop:'ball',art:3,slogan:['Every touch.','A little better.'],hi:['हर टच।','थोड़ा बेहतर।'],
  topic:'Ball control and teamwork',month:'Four weeks. A stronger team.',roadmapName:'Football fundamentals',weeks:['Ball familiarity','Passing with purpose','Movement and space','Small games and review'],
  stages:['Dynamic warm-up','Ball control','Small-group practice','Reflect and cool down'],material:'Suitable balls, cones, a safe open space',dims:['Ball control','Coordination','Teamwork','Confidence','Listening'],
  ideas:[['The cone challenge',10,'Set out suitable cones; learners dribble through at their own pace, keeping the ball close.','Walk the ball through.','Use the weaker foot.'],['Pass and move',10,'In pairs, pass and then move to a new cone.','Stand still while passing.','One-touch passes.'],['Traffic-light dribble',5,'Dribble on green, slow on amber, stop the ball on red.','Hands-free walking first.','Add a turn on red.']],
  extra:[['Skills workshop','A weekend skills format'],['Trial session','A first taste for new players'],['Holiday football club','Games in the holidays']],seasonal:[[4,5,'Summer football camp'],[10,10,'Festive tournament day']],advanced:'Advanced skills squad',oneToOne:'Individual technique session',
  specs:['Grassroots football','Goalkeeping','Futsal','Girls’ football'],physical:true,online:false,learn:'Ball control, passing, movement and teamwork in safe, small-sided games.',bring:'Sports shoes, water bottle, comfortable clothes.'},
 dance:{subject:'Dance',color:'#f1b9c7',mood:'Expressive · Rose · Rhythmic',prop:'ribbon',slogan:['Little steps.','Big expression.'],hi:['छोटे कदम।','बड़ी अभिव्यक्ति।'],
  topic:'Movement and expression',month:'A month from rhythm to routine.',roadmapName:'Rhythm to routine',weeks:['Feel the beat','Moves and shapes','Expression and story','Our little routine'],
  stages:['Rhythm warm-up','Learn a sequence','Express a feeling','Cool down and share'],material:'Open floor, a music player',dims:['Rhythm','Coordination','Expression','Confidence','Memory'],
  ideas:[['Rhythm and freeze',5,'Move to the beat; freeze in a shape when the music stops.','Clap the beat first.','Freeze in a partner shape.'],['Mirror dance',5,'Pairs mirror each other’s slow moves.','Coach leads everyone.','Add a level change.']],
  extra:[['Festive dance workshop','A short celebration format'],['Parent–child dance session','Move together'],['Holiday routine club','Learn one routine']],seasonal:[[10,11,'Festive dance club']],advanced:'Performance group',oneToOne:'Individual technique session',
  specs:['Classical (Bharatanatyam)','Kathak','Bollywood','Contemporary','Folk'],physical:true,online:true,learn:'Rhythm, movement, expression and a short routine.',bring:'Comfortable clothes and water.'},
 music:{subject:'Music',color:'#3abeff',mood:'Elegant · Blue · Melodic',prop:'note',slogan:['Little notes.','Big melodies.'],hi:['छोटे सुर।','बड़ी धुन।'],
  topic:'Listening and rhythm',month:'A month of musical foundations.',roadmapName:'Musical foundations',weeks:['Listen and feel','Rhythm patterns','Notes and pitch','Play it together'],
  stages:['Listening warm-up','Rhythm patterns','Play and explore','Share a piece'],material:'Instrument, a simple rhythm card',dims:['Listening','Rhythm','Pitch','Focus','Confidence'],
  ideas:[['Rhythm echo',5,'Clap a short rhythm; learners echo it back.','Two-beat patterns.','Add a rest beat.'],['Loud and soft',5,'Play a phrase loud then soft; learners show it with hands.','Only loud and soft.','Add getting louder.']],
  extra:[['Weekend music circle','A short group format'],['Holiday band club','Play together'],['Parent–child music time','Families make music']],seasonal:[[4,5,'Summer music camp']],advanced:'Grade preparation programme',oneToOne:'Individual lessons',
  specs:['Keyboard','Guitar','Hindustani vocals','Carnatic vocals','Tabla'],physical:false,online:true,learn:'Listening, rhythm, pitch and playing simple pieces.',bring:'The instrument if you have one; otherwise ask the coach.'},
 chess:{subject:'Chess',color:'#3abeff',mood:'Intelligent · Blue · Focused',prop:'pawn',slogan:['One move.','Many possibilities.'],hi:['एक चाल।','कई संभावनाएँ।'],
  topic:'Tactical patterns',month:'A month of thinking ahead.',roadmapName:'Thinking ahead',weeks:['Pieces and moves','Simple tactics','Plans and openings','Play and review'],
  stages:['Puzzle warm-up','One tactic','Practice positions','Play and review'],material:'Boards, sets, puzzle cards',dims:['Calculation','Patience','Pattern recognition','Sportsmanship'],
  ideas:[['Find the best move',5,'Show one puzzle position; learners find the best move together.','Show two choices.','Find two good moves.'],['Pawn wars',10,'Play with pawns only to learn planning.','Fewer pawns.','Add a knight.']],
  extra:[['Weekend puzzle club','A short format'],['Holiday tournament day','Friendly games'],['Parent–child chess evening','Play together']],seasonal:[[4,5,'Summer chess camp']],advanced:'Tournament preparation',oneToOne:'Individual game review',
  specs:['Beginner chess','Openings','Endgames','Tournament play'],physical:false,online:true,learn:'How pieces move, simple tactics and thinking ahead.',bring:'A notebook. Boards are provided.'},
 maths:{subject:'Mathematics',color:'#f2d58a',mood:'Curious · Gold · Logical',prop:'numbers',slogan:['Little numbers.','Big ideas.'],hi:['छोटी संख्याएँ।','बड़े विचार।'],
  topic:'Visual number concepts',month:'A month of mathematical discovery.',roadmapName:'Mathematical discovery',weeks:['Number sense','Patterns','Shapes and space','Puzzles together'],
  stages:['Number warm-up','See it visually','Practise with objects','Explain your thinking'],material:'Counters, number cards, paper',dims:['Number sense','Reasoning','Explaining','Confidence'],
  ideas:[['Number detective',5,'Hide a number; learners ask yes/no questions to find it.','Numbers 1–10.','Numbers 1–100.'],['Pattern builders',10,'Build a repeating pattern with objects; others continue it.','Two-part patterns.','Growing patterns.']],
  extra:[['Puzzle weekend','A short format'],['Holiday maths club','Games with numbers'],['Parent–child puzzle time','Solve together']],seasonal:[[4,5,'Summer maths camp']],advanced:'Olympiad preparation',oneToOne:'Individual concept support',
  specs:['Vedic maths','Abacus','School maths','Mental maths'],physical:false,online:true,learn:'Number sense, patterns and explaining thinking.',bring:'A notebook and pencil.'},
 storytelling:{subject:'Storytelling',color:'#cdbbeb',mood:'Imaginative · Lavender · Warm',prop:'book',slogan:['Little stories.','Big worlds.'],hi:['छोटी कहानियाँ।','बड़ी दुनिया।'],
  topic:'Character and expression',month:'A month of story adventures.',roadmapName:'Story adventures',weeks:['Characters','Settings','Problems and solutions','Tell your story'],
  stages:['Story warm-up','Meet a character','Act it out','Tell and listen'],material:'Picture prompts, simple props',dims:['Vocabulary','Expression','Listening','Imagination','Confidence'],
  ideas:[['Finish the story',5,'Start a story; each learner adds one sentence.','Coach gives choices.','Add a twist.'],['Story stones',10,'Pick three picture cards and connect them in a story.','Two cards.','Four cards.']],
  extra:[['Weekend story circle','A short format'],['Holiday drama club','Act out stories'],['Parent–child story time','Read together']],seasonal:[[4,5,'Summer story camp']],advanced:'Public speaking group',oneToOne:'Individual reading support',
  specs:['Storytelling','Drama','Public speaking','Creative writing'],physical:false,online:true,learn:'Telling stories with confidence, new words and expression.',bring:'Nothing special.'},
 yoga:{subject:'Yoga',color:'#aedfc8',mood:'Calm · Mint · Mindful',prop:'lotus',slogan:['Little breaths.','Big calm.'],hi:['छोटी साँसें।','बड़ा सुकून।'],
  topic:'Breathing and awareness',month:'A month of mindful foundations.',roadmapName:'Mindful foundations',weeks:['Breathing','Animal poses','Balance poses','Calm routine'],
  stages:['Breathing warm-up','Gentle poses','Supervised balance','Relaxation'],material:'Mats, quiet space',dims:['Breathing','Balance','Focus','Calm'],
  ideas:[['Mindful movement',5,'Move slowly like an animal; pause and breathe.','Seated version.','Add a balance pose.'],['Balloon breath',5,'Breathe in like filling a balloon; out slowly.','Three breaths.','Count to five.']],
  extra:[['Weekend calm session','A short format'],['Parent–child yoga','Breathe together'],['Holiday mindfulness club','Calm routines']],seasonal:[[6,6,'International Yoga Day session']],advanced:'Advanced practice group',oneToOne:'Individual practice session',
  specs:['Kids yoga','Hatha','Mindfulness'],physical:true,online:true,learn:'Breathing, gentle poses, balance and calm.',bring:'A mat if you have one, comfortable clothes.'},
 handwriting:{subject:'Handwriting',color:'#3abeff',mood:'Focused · Blue · Neat',prop:'pencil',slogan:['Little lines.','Beautiful letters.'],hi:['छोटी रेखाएँ।','सुंदर अक्षर।'],
  topic:'Letter formation',month:'A month of writing development.',roadmapName:'Writing development',weeks:['Patterns','Letter families','Joining','Neat writing'],
  stages:['Hand warm-up','Pattern play','Letter practice','Show your best line'],material:'Lined paper, pencils',dims:['Letter formation','Pencil grip','Spacing','Focus'],
  ideas:[['Pattern play',5,'Trace waves, loops and zigzags before letters.','Big patterns.','Small patterns.'],['Rainbow letters',5,'Trace one letter in three colours.','Dotted letter.','A short word.']],
  extra:[['Weekend writing workshop','A short format'],['Holiday cursive club','Learn joining'],['Parent–child writing time','Practise together']],seasonal:[[4,5,'Summer handwriting camp']],advanced:'Calligraphy basics',oneToOne:'Individual support',
  specs:['Print','Cursive','Calligraphy'],physical:false,online:true,learn:'Comfortable grip, letter shapes, spacing and neat writing.',bring:'Pencils and a lined notebook.'},
 tuition:{subject:'Academic tuition',color:'#3abeff',mood:'Professional · Sky · Clear',prop:'book',slogan:['Little steps.','Big understanding.'],hi:['छोटे कदम।','गहरी समझ।'],
  topic:'Subject revision',month:'A month of progressive learning.',roadmapName:'Progressive learning',weeks:['Revise basics','New concept','Practice','Review and check'],
  stages:['Recall warm-up','Explain the concept','Guided practice','Check understanding'],material:'Notebook, textbook',dims:['Understanding','Practice','Confidence','Focus'],
  ideas:[['Concept challenge',10,'Give one question; learners explain the concept in their own words.','Offer two choices.','Ask for an example.'],['Teach it back',5,'A learner explains today’s idea to the group.','Explain to a partner.','Use a real-life example.']],
  extra:[['Exam revision weekend','A short format'],['Holiday catch-up','Two weeks of practice'],['Study skills session','Learn how to learn']],seasonal:[[2,3,'Exam revision programme']],advanced:'Olympiad preparation',oneToOne:'Individual doubt sessions',
  specs:['Maths','Science','English','Hindi','Social studies'],physical:false,online:true,learn:'Step-by-step understanding, practice and revision.',bring:'School books and a notebook.'},
};
const PACK_ORDER=['drawing','phonetics','gymnastics','football','dance','music','chess','maths','storytelling','yoga','handwriting','tuition'];
const KEYWORDS={drawing:['drawing','draw','art','sketch','paint','painting','colouring','doodle','clay','craft','chitrakala','watercolour'],phonetics:['phonics','phonetics','sounds','letter','reading','alphabet','abc'],gymnastics:['gym','gymnastics','tumble','tumbling','cartwheel','acrobatics','handstand'],football:['football','soccer','futsal','goalkeeping'],dance:['dance','kathak','bharatanatyam','bollywood','folk','contemporary'],music:['music','keyboard','guitar','vocals','tabla','piano','singing'],chess:['chess'],maths:['maths','math','abacus','vedic','numbers'],storytelling:['story','storytelling','drama','speaking'],yoga:['yoga','mindfulness','meditation'],handwriting:['handwriting','cursive','calligraphy'],tuition:['tuition','science','english','school','homework','revision']};
const NOT_A_SUBJECT=['martial arts','language arts','art of living','brain gym'];

/* Personal profile: who the coach is and how they teach (module 1 Coach Profile, module 17 Theme & Persona) */
const STYLES={
 Playful:{tone:'Let’s make it fun',verb:'Play',sub:'Games first, learning follows.',plan:'a game'},
 Structured:{tone:'Clear steps, steady progress',verb:'Build',sub:'One objective, checked at the end.',plan:'an objective check'},
 Calm:{tone:'Gentle and unhurried',verb:'Explore',sub:'Space to notice and breathe.',plan:'a quiet reflection'},
 Energetic:{tone:'Big energy, small steps',verb:'Move',sub:'Keep everyone moving and involved.',plan:'a quick challenge'}};
const COACH_TYPES=['Independent tutor','Home tutor','Part-time coach','Academy owner','Academy coach'];
const AGES=['3–5 years','5–7 years','6–8 years','8–12 years','13+ years','Mixed ages'];
const MODES=['At my home','At the learner’s home','Studio or venue','Online','Hybrid'];
const SKINS={Light:['#f1cfae','#c99273'],Medium:['#eac099','#a96646'],Deep:['#b98260','#6e4029']};

const PERSONAS=[
 {name:'Ananya',pack:'drawing',spec:'Watercolour',role:'Independent tutor',gender:'female',skin:'Medium',style:'Playful',age:'5–7 years',mode:'At my home',lang:'en'},
 {name:'Neha',pack:'phonetics',spec:'Jolly Phonics',role:'Part-time coach',gender:'female',skin:'Light',style:'Structured',age:'3–5 years',mode:'Hybrid',lang:'en'},
 {name:'Arjun',pack:'gymnastics',spec:'Artistic gymnastics',role:'Academy coach',gender:'male',skin:'Medium',style:'Energetic',age:'6–8 years',mode:'Studio or venue',lang:'en'},
 {name:'Rahul',pack:'football',spec:'Grassroots football',role:'Academy owner',gender:'male',skin:'Deep',style:'Energetic',age:'8–12 years',mode:'Studio or venue',lang:'en'},
 {name:'Meera',pack:'dance',spec:'Kathak',role:'Home tutor',gender:'female',skin:'Deep',style:'Calm',age:'8–12 years',mode:'At the learner’s home',lang:'hi'},
 {name:'Sam',pack:'chess',spec:'Beginner chess',role:'Independent tutor',gender:'neutral',skin:'Light',style:'Structured',age:'Mixed ages',mode:'Online',lang:'en'}];

/* Product principles shown in the guardrails panel (PRD section 2) */
const PRINCIPLES=['Value before effort','Personalisation from day one','Professional pride, not sales','No fabricated information','Coach ownership','Parent accessibility','Privacy by design','No mandatory commercial setup','No redundant data entry','Consistent V4 design','Free for coaches','Cost-efficient intelligence'];
const BANNED=/\b(marketing|sales|funnel|lead generation|high demand|in-demand|guaranteed?|certified|top[- ]rated|students love|limited seats|hurry)\b/i;
const CONTACT=/@|www\.|https?:|\d(?:[\s\-.]{0,2}\d){9,}/i;
const HOLIDAYS=[['2026-12-25','Christmas'],['2027-01-26','Republic Day'],['2027-03-04','Holi']];
