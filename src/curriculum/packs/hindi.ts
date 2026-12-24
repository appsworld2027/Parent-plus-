// Hindi course v1. AI-drafted 23 Dec 2026, content review pending with a Hindi teacher (not separately approved).
// Listening and speaking lead; reading and writing in Devanagari follow. Works for children who do and do not speak Hindi at home.
import type { ExpertisePack } from '../types';
import { activity } from './build';
import { CHILD, course, lesson, MIDDLE, YOUNG, type CourseExtras } from './lesson';
import { PACK_MANIFESTS } from './manifests';

const base: ExpertisePack = {
  ...PACK_MANIFESTS.hindi, version: 2,
  theme: { accent: 'lavender', mood: ['Warm', 'Lavender', 'Lyrical'] },
  avatarProps: ['book', 'letter-card', 'pencil'],
  copy: {
    headlines: [['अ से अनार।', 'A world of words.'], ['सुनो, बोलो।', 'Listen, then speak.'], ['Little matras.', 'Big meanings.']],
    roadmapTitle: 'A month of Hindi awaits.', monthTheme: 'words',
  },
  sessionTemplates: [
    lesson('hi-namaste', 'नमस्ते! Meet and greet', 'Greet, say your name and ask how someone is, in Hindi.', YOUNG, {
      warm: ['नमस्ते walk', 'Walk about. When the clapping stops, fold your hands and say नमस्ते.'],
      main: ['Three lines', 'Say with actions: मेरा नाम मीना है। आपका नाम क्या है? आप कैसे हैं?', 'Repeat together, then one by one with a toy.', 'Show when to use आप (respect) and when तुम (friends).'],
      practise: ['Guests at home', 'Play host and guest: आइए, बैठिए, पानी लीजिए, धन्यवाद।'],
      close: ['फिर मिलेंगे', 'Wave and say फिर मिलेंगे to each person.'],
      easier: 'Say only नमस्ते and your name.', harder: 'Add where you live: मैं पुणे में रहता हूँ / रहती हूँ।',
    }, ['a soft toy', 'a cup and a mat for the guest game'], ['speaking', 'listening', 'joining in']),
    lesson('hi-swar', 'स्वर: the vowels', 'Hear, say and recognise the vowels अ to औ, a few at a time.', CHILD, {
      warm: ['Open mouth, long sound', 'Say अ short and आ long. Stretch your arms for the long one.'],
      main: ['Pairs of sounds', 'Teach two pairs a class: अ आ, इ ई, उ ऊ, ए ऐ, ओ औ. Add ऋ at the end.', 'Give each a picture word: अनार, आम, इमली, ईख, उल्लू, ऊन, एड़ी, ऐनक, ओखली, औज़ार, and ऋषि for ऋ.', 'Trace each letter in the air, then on a slate.'],
      practise: ['Sound corners', 'Put two vowels in two corners. Say a word and walk to the vowel it begins with.', 'Ages 9 and over: make your own list of words from home, one for each vowel, and mark them short or long.'],
      close: ['One I know', 'Find a vowel on the chart, say it and give a word.'],
      easier: 'Work with अ and आ only.', harder: 'Sort words by short and long sound: इमली, ईख.',
    }, ['vowel cards', 'picture cards', 'slate or paper'], ['letters and sounds', 'listening']),
    lesson('hi-vyanjan', 'व्यंजन: letter groups', 'Learn consonants in groups by shape and link each to its sound.', CHILD, {
      warm: ['Hand on throat', 'Say क and ग. Feel which one buzzes.'],
      main: ['Shape families', 'Go by shape families: first व ब क, then प ष फ, then ग म न भ, then ट ठ ढ द.', 'Teach one family a class. Say the sound, trace, then write with the headline last.', 'Give each a picture word: वन, बतख, कमल, पतंग, षट्कोण, फल, गमला, मछली, नल, भालू, टमाटर, ठेला, ढोल, दवात.'],
      practise: ['Pick the pair', 'Lay out cards that are easy to mix up: ब and व, भ and म, फ and प. Say one, and point.'],
      close: ['Letter on my hand', 'Trace a letter on the back of your own hand. Others guess it.'],
      easier: 'Match each letter to a picture without writing.', harder: 'Find today’s letters in an old Hindi newspaper.',
    }, ['letter cards', 'ruled notebook', 'pencil'], ['letters and sounds', 'writing', 'focus']),
    lesson('hi-vyanjan-two', 'व्यंजन: the other letters', 'Meet the remaining consonants and sort them by sound.', CHILD, {
      warm: ['Tongue walk', 'Say त, then ट. Where does the tongue touch: the teeth or the roof of the mouth?'],
      main: ['The next families', 'One family a class: र स ख श, then त ल, च ज, घ ध छ, य थ, then ड with ड़ ढ़, then ह झ.', 'Picture words: रथ, सेब, खरगोश, शहद, तोता, लड्डू, चम्मच, जहाज़, घर, धनुष, छाता, यात्री, थाली, डमरू, सड़क, हाथी, झंडा.', 'ङ, ञ and ण hardly ever begin a word. Show them on the chart, and ण in बाण.'],
      practise: ['Same or not?', 'Say two sounds: ध and द, थ and त, ख and क. Hold a hand to your mouth: which one blows air?'],
      close: ['Fill the chart', 'Colour today’s letters on a chart of all the consonants. How many are left?'],
      easier: 'Take two letters a class.', harder: 'Write one new word for each letter of the family.',
    }, ['consonant chart', 'letter cards', 'crayons', 'notebook'], ['letters and sounds', 'listening', 'writing']),
    lesson('hi-two-letter', 'Words without matra', 'Join letters to read and write short words such as घर and कमल.', CHILD, {
      warm: ['Slow, then fast', 'Say घ … र slowly, then together: घर.'],
      main: ['Build words', 'Use only letters the class has met. After व ब क प ष फ ग म न ट: वन, मन, कब, नट, then नमक, बटन, गगन.', 'After र ल ज स घ ड़: घर, जल, फल, नल, बस, then कमल, मटर, सड़क.', 'Draw one headline over the whole word to show that it belongs together.'],
      practise: ['Word to picture', 'Read a word, walk to its picture and use it: यह वन है।'],
      close: ['Read three', 'Read three words to someone, pointing under each letter.'],
      easier: 'Stay with two-letter words you can touch or see.', harder: 'Read a line: अब घर चल।',
    }, ['letter cards', 'word cards', 'pictures'], ['reading', 'letters and sounds', 'writing']),
    lesson('hi-matra-aa-i', 'मात्रा: आ, इ, ई', 'Read and write words with the first three matras and hear the change in sound.', MIDDLE, {
      warm: ['Stretch the sound', 'Say कल, then काल. Which one is longer?'],
      main: ['Add one sign', 'One matra a class. First only ा: का, माला, राजा, नाक, बाल.', 'Second class only ि: कि, दिन, सिर, किताब. It stands before the letter but is spoken after it.', 'Third class only ी: की, नदी, पानी. Then compare दिन and दीन.'],
      practise: ['Change the word', 'Put a matra card on a word and read the new one: जल to जाल, बल to बाल.'],
      close: ['Dictation of three', 'Write three words you hear, then check them with the card.'],
      easier: 'Work with ा only.', harder: 'Write a line with all three: माली दिन भर पानी लाया।',
    }, ['letter and matra cards', 'ruled notebook'], ['reading', 'writing', 'letters and sounds']),
    lesson('hi-matra-rest', 'मात्रा: उ, ऊ, ए, ऐ, ओ, औ', 'Tell the remaining matras apart by ear and by eye.', MIDDLE, {
      warm: ['Short or long?', 'Say सुन and सूरज. Show a small or a wide gap with your hands.'],
      main: ['Below and above', 'One matra a class, over two or three weeks. ु: कुल, सुन, पुल, गुड़. ू: फूल, झूला, सूरज, आलू.', 'े: खेल, पेड़, केला, मेला. ै: पैसा, बैल, मैना, थैला. ो: मोर, रोटी, घोड़ा, टोपी. ौ: पौधा, नौका, चौकी, मौसम.', 'Learn the special shapes रु and रू: रुपया, रूमाल.', 'Read all the words of the day, then find one more in a book.'],
      practise: ['Matra hospital', 'Read words with a wrong matra, such as फुल for फूल. Mend them.'],
      close: ['Say why', 'Choose one word and explain how you know which matra it takes.'],
      easier: 'Sort word cards into two boxes, े and ै.', harder: 'Write a four-line rhyme and circle every matra.',
    }, ['matra cards', 'word list', 'notebook'], ['reading', 'writing', 'letters and sounds'], ['beginner', 'intermediate']),
    lesson('hi-describe', 'लड़का, लड़की: words that agree', 'Match describing words and verbs to masculine and feminine nouns.', MIDDLE, {
      warm: ['बड़ा or बड़ी?', 'Hold up things: बड़ा डिब्बा, बड़ी किताब. Learners finish the phrase.'],
      main: ['Two baskets', 'Sort nouns by मेरा and मेरी: मेरा घर, मेरा कमरा; मेरी गाड़ी, मेरी किताब.', 'Change the describing word: काला घोड़ा, काली गाय; छोटे बच्चे.', 'Change the verb: लड़का खेलता है। लड़की खेलती है।'],
      practise: ['Describe and guess', 'Describe an object in three lines without its name. Others guess.'],
      close: ['Mend a line', 'Correct one line together: मेरा किताब नई है becomes मेरी किताब नई है।'],
      easier: 'Use only बड़ा and बड़ी with real objects.', harder: 'Describe a scene with many people: लड़के खेल रहे हैं।',
    }, ['objects from the room', 'two baskets', 'word cards'], ['speaking', 'sentences', 'listening'], ['beginner', 'intermediate']),
    lesson('hi-story', 'सुनो कहानी: listen and tell', 'Understand a short Hindi story and tell it again in order.', CHILD, {
      warm: ['Sounds first', 'Make the sounds of the story: the sparrow चीं-चीं, the leaves सर-सर.'],
      main: ['Tell and pause', 'Tell slowly: एक चिड़िया थी। उसे भूख लगी थी। वह चावल का एक दाना खोजने निकली। वह पेड़ के पास गई। "पेड़, पेड़, मेरा दाना देखा?" पेड़ बोला, "नहीं, आगे देखो।"', 'वह गाय के पास गई। "गाय, गाय, मेरा दाना देखा?" गाय बोली, "नहीं, आगे देखो।" फिर वह चींटी के पास गई। "चींटी, चींटी, मेरा दाना देखा?"', 'चींटी बोली, "हाँ, यह रहा! पर मुझे भी भूख लगी है।" चिड़िया ने दाने के दो टुकड़े किए। दोनों ने मिलकर खाया।', 'Pause and ask: अब क्या होगा?', 'Tell it again. Learners join the line that repeats.'],
      practise: ['Three pictures', 'Put three pictures in order and tell it with पहले, फिर, अंत में.'],
      close: ['My favourite part', 'Say मुझे … अच्छा लगा or अच्छी लगी: मुझे पेड़ अच्छा लगा। मुझे चिड़िया अच्छी लगी।'],
      easier: 'Act the story while the coach speaks.', harder: 'Change the ending and tell it to someone new.',
    }, ['three simple drawings', 'a puppet or toy'], ['listening', 'speaking', 'joining in']),
    lesson('hi-everyday', 'बाज़ार में: at the market', 'Ask, answer and bargain politely, with numbers in Hindi.', CHILD, {
      warm: ['Count and clap', 'Count एक to दस with claps, then back again.'],
      main: ['Useful lines', 'Practise: आलू कितने के हैं? दस रुपये के। एक किलो दीजिए। थोड़ा कम कीजिए।', 'Set up a stall with real vegetables.', 'Take turns to buy and to sell.'],
      practise: ['Shopping list', 'Listen to a list of three things, buy them and say what you bought.'],
      close: ['Count the money', 'Count the paper money together in Hindi.'],
      easier: 'Point and say यह दीजिए।', harder: 'Use bigger numbers and give change.',
    }, ['vegetables or pictures', 'paper money', 'a bag'], ['speaking', 'listening', 'sentences']),
    lesson('hi-write-para', 'मेरा दिन: write a paragraph', 'Plan and write five clear sentences about one topic.', ['9-12'], {
      warm: ['Word web', 'Write सुबह in the middle and add every word it brings to mind.'],
      main: ['Plan, say, write', 'Choose three things to tell. Say your sentences aloud before writing.', 'Join them with पहले, उसके बाद, इसलिए.', 'End each sentence with a full stop, the पूर्ण विराम (।).'],
      practise: ['Read and mend', 'Read it aloud slowly. Check matras, the headline and agreement.'],
      close: ['Share a line', 'Read your best line to the group.'],
      easier: 'Fill the gaps in a five-line frame.', harder: 'Write it as a letter to a grandparent, with a proper greeting and closing.',
    }, ['notebook', 'pencil or pen'], ['writing', 'sentences', 'focus'], ['intermediate']),
    lesson('hi-half-letters', 'संयुक्त अक्षर: joined letters', 'Read and write words with half letters, चंद्रबिंदु and अनुस्वार.', ['9-12'], {
      warm: ['Hear the double', 'Say पता and पत्ता. Where does the voice hold?'],
      main: ['Half and whole', 'Show how a letter loses its bar (ग्यारह, प्यास, बच्चा) or its hook (मक्खी).', 'Look at र in three places: प्रकाश, सूर्य, ट्रक.', 'Compare हँसना with हंस: one sound goes through the nose with the vowel, the other is a full nasal sound.'],
      practise: ['Word hunt', 'Find ten joined letters in a story page and read them aloud.'],
      close: ['Tricky three', 'Choose three hard words and make one line that uses them.'],
      easier: 'Work with double letters only: बच्चा, पत्ता.', harder: 'Take a word apart: विद्यालय is वि + द् + या + ल + य.',
    }, ['word cards', 'a Hindi story page', 'notebook'], ['reading', 'writing', 'letters and sounds'], ['intermediate']),
    lesson('hi-kavita', 'कविता पाठ: say a poem', 'Speak a short poem with rhythm, clear words and feeling.', CHILD, {
      warm: ['Tongue games', 'Say slowly, then faster: कच्चा पापड़, पक्का पापड़।'],
      main: ['Learn by ear', 'Use this poem or one from the school book: बादल आए, पानी लाए, मेंढक ने भी गीत सुनाए। छप-छप करते बच्चे आए, रंग-बिरंगे छाते लाए।', 'Say it line by line with actions.', 'Mark where to pause and which word to stress.'],
      practise: ['Say it with a mood', 'Say it softly, then like a storm. Which one suits the poem?'],
      close: ['Little stage', 'Stand, look up, say the poem and take a bow.'],
      easier: 'Learn two lines with actions.', harder: 'Add two lines of your own that rhyme.',
    }, ['a short poem on a chart'], ['speaking', 'joining in', 'listening']),
  ],
  activities: [
    activity('hi-a-touch', 'छुओ! Touch it', 5, 'Understand simple instructions.', ['Clear floor space.'], ['Call: नाक छुओ, दरवाज़ा छुओ, लाल चीज़ छुओ।', 'Learners do it and say the word.', 'A learner becomes the caller.'], 'Name only parts of the body.', 'Join two: पहले सिर, फिर घुटने छुओ।', YOUNG),
    activity('hi-a-clap-letter', 'Clap for the sound', 5, 'Hear a chosen sound in words.', ['Choose one sound, such as म.'], ['Say words slowly: मटर, गाजर, मोर, आम.', 'Clap if you hear म anywhere in the word.'], 'Listen only at the start of the word.', 'Say where it was: beginning, middle or end.', CHILD),
    activity('hi-a-family', 'मेरा परिवार', 10, 'Name family members and say one thing about them.', ['Paper and crayons. Families come in many shapes; everyone draws who lives with them or who they love.'], ['Draw your people.', 'Point and say: ये मेरी नानी हैं। वे कहानी सुनाती हैं।', 'Use हैं to show respect to elders.'], 'Say only the names: माँ, दादा, बहन.', 'Explain चाचा, मामा, बुआ and मौसी with a family tree.', CHILD),
    activity('hi-a-opposites', 'उल्टा बोलो', 5, 'Learn pairs of opposites.', ['No materials.'], ['The coach says a word with an action, learners say and show the opposite.', 'Use ऊपर and नीचे, बड़ा and छोटा, गरम and ठंडा, आगे and पीछे.'], 'Use three pairs with actions.', 'Use both words in one sentence.', CHILD),
    activity('hi-a-colour-song', 'रंगों की टोकरी', 5, 'Name colours in Hindi.', ['Cloth or paper in लाल, पीला, नीला, हरा, काला and सफ़ेद.'], ['Pull out a colour and name it.', 'Find something of the same colour and say यह पीला केला है।'], 'Use three colours.', 'Match the ending: पीला केला, पीली साड़ी.', YOUNG),
    activity('hi-a-fishing', 'मछली पकड़ो', 10, 'Recognise letters quickly.', ['Write letters on large paper fish and spread them on the floor.'], ['Say a sound. A learner picks the fish, says the sound and gives a word.', 'Put the fish back if it was the wrong one, and listen again.'], 'Use five fish.', 'Catch the fish that build a word.', YOUNG),
    activity('hi-a-rangoli-letter', 'Letters in rava', 5, 'Trace a letter before writing it.', ['A flat tray with a thin layer of rava. The coach stays near so it is not eaten.'], ['Trace अ or क with one finger, saying its sound.', 'Shake the tray gently and trace again.', 'Draw the headline last.'], 'Trace over a card first.', 'Write a two-letter word.', YOUNG, ['tray', 'rava'], true),
    activity('hi-a-word-ladder', 'शब्द सीढ़ी', 10, 'Change one letter to make a new word.', ['Paper and pencil.'], ['Start with नल. Change one letter: नल, फल, पल, पर.', 'Say what each word means before the next step.'], 'Change only the first letter: नल, फल, जल, कल.', 'Change a matra each time.', MIDDLE),
    activity('hi-a-antakshari', 'शब्द अंताक्षरी', 10, 'Recall words by their last sound.', ['Sit in a circle or face to face.'], ['Say a word: कमल. The next word begins with ल: लड्डू.', 'If the last letter carries a matra, use only the letter. If a word ends in ड़, ढ़ or ण, say another word.', 'Stuck? Ask for a hint in Hindi: मदद कीजिए।'], 'Use picture cards as hints.', 'Use only names of things in a kitchen or a garden.', MIDDLE),
    activity('hi-a-weather', 'आज का मौसम', 5, 'Describe the weather.', ['Look out of the window together.'], ['Ask: आज मौसम कैसा है?', 'Answer: आज धूप है। बादल हैं। बारिश हो रही है।', 'Add what you wear today.'], 'Choose between धूप and बारिश.', 'Say what the weather was yesterday.', CHILD),
    activity('hi-a-kal', 'कल, आज, कल', 10, 'Use one word for yesterday and tomorrow.', ['Three spots on the floor: yesterday, today, tomorrow.'], ['Stand on a spot and make a sentence.', 'कल मैं बाज़ार गया था। आज मैं घर पर हूँ। कल मैं स्कूल जाऊँगा।', 'Notice that the verb tells you which कल it is. Girls say गई थी and जाऊँगी.'], 'Use only आज with an action.', 'The others guess the spot from the sentence.', MIDDLE),
    activity('hi-a-riddle', 'बूझो तो जानें', 5, 'Listen for clues.', ['Make up four easy riddles.'], ['Say: मैं गोल हूँ। मैं रात में दिखता हूँ। मैं कौन हूँ? The answer is चाँद.', 'Learners make one about something in the room.'], 'Show three pictures to choose from.', 'Make a riddle with three clues, the hardest first.', CHILD),
    activity('hi-a-kitchen', 'रसोई के शब्द', 10, 'Learn words from the kitchen.', ['Safe kitchen things: कटोरी, चम्मच, बेलन, थाली.'], ['Name each and say what it is for: बेलन से रोटी बेलते हैं।', 'Hide one under a cloth. What is missing?'], 'Use two things.', 'Explain how to make नींबू पानी in order.', CHILD),
    activity('hi-a-matra-swap', 'मात्रा बदलो', 5, 'See how a matra changes meaning.', ['Word cards and loose matra cards.'], ['Read बल (strength) and बाल (hair), then कल (yesterday or tomorrow) and कला (art), then पिता (father) and पीता (drinks).', 'Learners make one pair of their own.'], 'Use pictures for both words.', 'Put both words into one sentence.', MIDDLE),
    activity('hi-a-muhavara', 'मुहावरा दिखाओ', 10, 'Understand a common saying.', ['Two sayings: नौ दो ग्यारह होना (to run away) and आँखें खुलना (to realise the truth).'], ['Draw what the words say, then what they really mean.', 'Tell a small moment when you could use it.'], 'Match the saying to one of two pictures.', 'Tell a short story that ends with the saying.', ['9-12']),
    activity('hi-a-describe-me', 'मैं कौन हूँ?', 5, 'Ask questions to find an animal.', ['Animal cards.'], ['One learner holds up a card without looking at it. The others can see it.', 'That learner asks: क्या मैं उड़ता हूँ? क्या मैं दूध देती हूँ?', 'The others, or the coach, answer हाँ or नहीं.'], 'Let the others give clues.', 'Ask at most six questions.', MIDDLE),
    activity('hi-a-newspaper', 'अख़बार में खोजो', 10, 'Find known letters and words in real print.', ['Old Hindi newspaper and a crayon.'], ['Circle every है you find in one column.', 'Read one headline together, letter by letter.'], 'Find one letter in the large headlines.', 'Write the headline again in easier words.', MIDDLE),
    activity('hi-a-dictation-run', 'दौड़ता श्रुतलेख', 10, 'Read, remember and write.', ['Stick a short sentence on a far wall. Clear the path so nobody trips.'], ['Walk to the wall, read a part, come back and write it.', 'Go as often as you need.', 'Check matras against the wall.'], 'Use three words.', 'One learner reads and another writes, by listening alone.', MIDDLE),
    activity('hi-a-puppet-talk', 'कठपुतली की बातें', 10, 'Make a short dialogue.', ['Two puppets or socks.'], ['Decide who they are: a crow कौआ and a squirrel गिलहरी.', 'They meet, ask three questions and solve a small problem.', 'Say goodbye politely.'], 'The coach plays one puppet.', 'One puppet speaks with आप, the other with तुम. Why?', CHILD),
    activity('hi-a-letter-hands', 'Fix the headline', 5, 'Write letters that sit well on the line.', ['Four-line notebook.'], ['Write a word without its headline, then draw it in one stroke.', 'Compare भ and म, ध and घ: where does the headline break?'], 'Trace the coach’s word.', 'Write a line and draw every headline at the end.', MIDDLE),
    activity('hi-a-week', 'सोमवार से रविवार', 5, 'Say the days in order.', ['Seven day cards.'], ['Say the days with a clap on each.', 'Mix the cards and put them in order.', 'Say one thing you do on a day: शनिवार को मैं खेलता हूँ or खेलती हूँ।'], 'Learn आज and the name of today.', 'Say the days backwards from रविवार.', CHILD),
  ],
  roadmaps: [
    { id: 'hi-month-1', title: 'सुनो और बोलो', ageBands: YOUNG, weeks: [
      { theme: 'Meet and greet', templateIds: ['hi-namaste'] }, { theme: 'Vowels and their words', templateIds: ['hi-swar'] },
      { theme: 'Stories and poems', templateIds: ['hi-story', 'hi-kavita'] }, { theme: 'First consonants', templateIds: ['hi-vyanjan', 'hi-everyday'] }] },
    { id: 'hi-month-2', title: 'अक्षर से शब्द', ageBands: MIDDLE, weeks: [
      { theme: 'The vowels', templateIds: ['hi-swar'] }, { theme: 'First letter families', templateIds: ['hi-vyanjan'] },
      { theme: 'More letter families', templateIds: ['hi-vyanjan-two'] }, { theme: 'The last families, first words', templateIds: ['hi-vyanjan-two', 'hi-two-letter'] }] },
    { id: 'hi-month-4', title: 'मात्रा से वाक्य', ageBands: MIDDLE, weeks: [
      { theme: 'Words without matra', templateIds: ['hi-two-letter', 'hi-everyday'] }, { theme: 'The first matras', templateIds: ['hi-matra-aa-i'] },
      { theme: 'More matras', templateIds: ['hi-matra-rest'] }, { theme: 'Matras in sentences', templateIds: ['hi-matra-rest', 'hi-describe', 'hi-story'] }] },
    { id: 'hi-month-3', title: 'पढ़ो और लिखो', ageBands: ['9-12'], levels: ['intermediate'], weeks: [
      { theme: 'Joined letters', templateIds: ['hi-half-letters', 'hi-matra-rest'] }, { theme: 'Words that agree', templateIds: ['hi-describe'] },
      { theme: 'Write a paragraph', templateIds: ['hi-write-para'] }, { theme: 'Say it on stage', templateIds: ['hi-kavita', 'hi-story'] }] },
  ],
  observationDimensions: ['listening', 'speaking', 'letters and sounds', 'reading', 'writing', 'sentences'],
  faqDefaults: { learn: 'Understanding and speaking Hindi, letters, matras, reading and writing, step by step from sounds to paragraphs.', bring: 'A ruled notebook and a pencil. The school Hindi book helps for older children.' },
  opportunities: {
    weekend: ['Hindi story morning', 'Poem and rhyme workshop'], oneToOne: 'One-to-one reading and matra practice',
    short: ['Two-week matra course', 'Four-week spoken Hindi course'],
    seasonal: [{ months: [9], idea: 'Hindi Diwas poem and story week' }, { months: [4, 5], idea: 'Summer Hindi reading camp' }],
    advanced: 'Paragraph and letter writing', onlineAllowed: true, complementary: ['Storytelling', 'Handwriting'],
  },
  welcomeKit: { bring: ['A ruled notebook', 'A pencil and an eraser'], howClassesRun: 'Each class begins with listening and speaking, teaches a few letters, words or sentences, uses them in a game, and ends with everyone saying one new line.' },
  review: { reviewer: 'AI-drafted; pending Hindi-teacher review', date: '2026-12-23', safetyChecked: true },
};
// 'joining in' and 'focus' are noticed in single lessons; the course as a whole is observed on the six areas above.
const extras: CourseExtras = {
  feedbackWords: {
    listening: ['Understands instructions in Hindi', 'Catches new words in a story', 'Next: listen for the last word too'],
    speaking: ['Answers in Hindi', 'Speaks in full sentences', 'Next: use आप with elders'],
    'letters and sounds': ['Links letters to their sounds', 'Hears short and long vowels', 'Next: tell ब and व apart'],
    reading: ['Joins letters into words', 'Reads matras without stopping', 'Next: read the whole word, then the next'],
    writing: ['Letters sit well on the line', 'Puts matras in the right place', 'Next: draw one steady headline'],
    sentences: ['Matches का, की and के well', 'Joins ideas with और or क्योंकि', 'Next: match the verb to the person'],
  },
  parentQuestions: [
    { q: 'We do not speak Hindi at home. Can my child still learn?', a: 'Yes. We begin with listening and everyday lines, and use pictures and actions so that meaning is clear.' },
    { q: 'My child speaks Hindi but cannot read it. Where do you begin?', a: 'With the sounds the child already knows. We link them to letters, then to short words, then to matras.' },
    { q: 'Why does my child mix up small and big इ, ई?', a: 'It is very common. The difference is in the length of the sound, so we train the ear before the spelling.' },
    { q: 'Do you follow the school book?', a: 'We can use its lessons for practice. Tell the coach which chapter the school is on.' },
    { q: 'What can we do at home?', a: 'Read signs and packets together, tell a short story at bedtime, and let the child reply in any mix of languages.' },
  ],
  tips: [
    ['Ear before eye', 'Let a child say and hear a word many times before reading it.', 'new first'],
    ['Look-alikes side by side', 'Show that ब has a line inside its bowl and व does not. Say and trace each one before you mix the cards.', 'first steady'],
    ['Use the kitchen', 'Names of vegetables and vessels are the easiest first words.', 'new first steady'],
    ['Ask what is spoken at home', 'A child who hears Hindi each day and one who does not need different first lessons.', 'new'],
    ['Pick ten everyday words', 'Words like पानी, घर and दूध give you pictures, sounds and first sentences.', 'new'],
    ['Two tables, one story', 'Tell it once. One table draws and names, the other writes three sentences.', 'growing'],
    ['Letter cards for each group', 'Mark the cards a group knows and keep them in its own envelope.', 'growing'],
  ],
  homeTasks: [
    ['3-5 6-8', 'speaking', 'Name five vegetables in Hindi with someone at home.'],
    ['3-5 6-8 9-12', 'listening', 'Hear a Hindi song and catch three words you know.'],
    ['3-5 6-8', 'letters and sounds', 'Find three things that start with the sound क.'],
    ['3-5 6-8 9-12', 'sentences, speaking', 'Say "मुझे आम पसंद है", then say it with सेब and पपीता.'],
    ['3-5 6-8', 'writing, letters and sounds', 'Trace अ with a finger on your palm, five times.'],
    ['3-5 6-8', 'reading', 'Look at a Hindi book together and find a letter you know.'],
    ['6-8 9-12', 'reading', 'Read two Hindi signs or packets at home.'],
    ['6-8 9-12', 'writing', 'Write your name in Hindi, big and slow.'],
    ['6-8 9-12', 'letters and sounds', 'Say ब and व aloud, then find a word for each.'],
    ['6-8 9-12', 'speaking, listening', 'Ask someone in Hindi how their day was.'],
    ['9-12', 'writing, sentences', 'Write three Hindi sentences about your day.'],
  ],
  growthIdeas: [
    ['Hindi Diwas week', 'Poems, a story and a word game in the second week of September.'],
    ['Matra clinic', 'A short course for children who read letters but slip on matras.'],
    ['Spoken Hindi for new families', 'Everyday lines for families who have moved from another state.'],
  ],
  specialisationsOf: {
    'spoken hindi': ['hi-namaste', 'hi-everyday', 'hi-describe', 'hi-a-kal', 'hi-a-weather'],
    'hindi reading': ['hi-two-letter', 'hi-matra-aa-i', 'hi-matra-rest', 'hi-a-matra-swap'],
    'hindi writing': ['hi-write-para', 'hi-half-letters', 'hi-a-letter-hands', 'hi-a-dictation-run'],
    'hindi stories and poems': ['hi-story', 'hi-kavita', 'hi-a-riddle'],
  },
};
export const hindi = course('hi', base, extras);
