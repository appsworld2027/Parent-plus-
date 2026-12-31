// Important moments are events, not sentences: a call, the danger, the name and the care that stand close together are one moment (docs/product/class-listener/CONTRACT.md, decisions 23b, 23c and 24).
// Each piece of speech gives signs by kind. An event is named with one strong fact, or with two signs of different kinds. The words of this list stay here: a word in words.ts is a known word, and a known word may leave the phone.
import type { Important } from '../core/types';
import { typed } from './guard';
import { any, atSomebody, clearedOf, harmIn, itsOwn, onlyFell } from './harm';
import { sourceOf, type Piece } from './pieces';
import { compared, EVERYONE, HER, HIM, momentOf, OTHER_ONE, PERSONS, PRETEND, type Moment } from './rules';
import { handsOver, refuses, wholeOf } from './said';
import { plain, same } from './words';

// ---- One spelling ----
/** English words that the loose spelling would turn into another word. */
const KEEP = new Set('off too pool pull full feel been need week see seen meet sleep keep feet knee free three tree heel wheel teeth foot look good room floor door school loose roof moon soon food blood look took shoot bee bees fell fall fool cool deep green sheet street speed bleed bleeding wheezing breathe asleep swallow swallowed scissors broom washroom bathroom loose poison choose tooth hall wall ball call called all tell well hill still small smell pill spill drill kill killed'.split(' '));
const loose = (w: string): string => (KEEP.has(w) ? w : w.replace(/aa+/g, 'a').replace(/ee+|ii+/g, 'i').replace(/oo+/g, 'u').replace(/w/g, 'v').replace(/ph/g, 'f').replace(/z/g, 'j').replace(/chh/g, 'ch').replace(/([a-z])\1/g, '$1').replace(/(?<=[aeiou])h$/, '').replace(/^(nahi|kyu|kyo|yahi|vahi|hai|mai)n$/, '$1').replace(/^kyo$/, 'kyu'));
const spelt = new Map<string, string>();
/** One word in one spelling, whichever letters it was written in. */
function spell(word: string): string {
  const had = spelt.get(word); if (had !== undefined) return had; const w = plain(word.replace(/[^\p{L}\p{M}\p{N}'’]+/gu, '')), s = same(w), out = loose(/^[a-z0-9]+$/.test(w) ? w : /^[a-z]+$/.test(s) ? s : typed(w) ?? w);
  if (spelt.size > 5000) spelt.clear(); spelt.set(word, out); return out;
}
/** What a Hindi verb may end in, and an English one. */
const HINDI = '(?:a|e|i|o|na|ne|ni|ta|te|ti|ya|ye|yi|kar|ke|ao|ate|ati|ata|aya|ayi|aye|ana|ane|oge|ogi|ega|egi|enge|unga|ungi|aoge|ayega|ayegi|ayenge|aunga|aungi)?', ENGLISH = '(?:s|es|d|ed|ing|en|er)?', GAP = '(?:\\S+ ){0,4}?', LIMBS = '(?:head|neck|shoulder|shoulders|arm|arms|elbow|elbows|wrist|wrists|hand|hands|finger|fingers|thumb|back|chest|tummy|stomach|leg|legs|knee|knees|ankle|ankles|foot|feet|toe|toes|heel|nose|eye|eyes|ear|lip|lips|face|mouth|chin|teeth|tooth|forehead|sar|sir|gardan|haath|pair|per|paer|kohni|kalai|ungli|angutha|pith|kamar|pet|ghutna|ghutne|takhna|takhne|edi|naak|kaan|aankh|aankhen|honth|muh|mooh|chehra|maatha|daant|tang|kandha|kandhe)';
/** A list in plain words: "*" behind a Hindi verb stands for its endings, "+" behind an English one, "_" for up to four other words, LIMB for a part of the body, WHO for a person. */
function list(text: string): RegExp {
  const word = (w: string): string => {
    if (w === '_') return ''; if (w === 'LIMB') return LIMB; if (w === 'WHO') return '(?:@|#|him|her|me|them|us|she|he|they|usko|usne|uska|uski|isko|mujhe|iska|iski|kisi|kisiko|each other|ek dusre|kid|boy|girl|child|bache|bacha|bachi)'; if (w.includes('/')) return `(?:${w.split('/').map(word).join('|')})`;
    const end = w.endsWith('*') ? HINDI : w.endsWith('+') ? ENGLISH : '', stem = w.replace(/[*+]$/, ''), all = [...new Set([loose(stem), ...(end ? [] : [loose(same(stem))])])]; return `(?:${all.join('|')})${end}`;
  };
  const phrase = (t: string): string => t.trim().replace(/ _$/, '').split(/\s+/).reduce((out, w) => `${out}${out && !out.endsWith(GAP) ? ' ' : ''}${w === '_' ? GAP : word(w)}`, '');
  return new RegExp(`(?<![^ ])(?:${text.split('|').map(t => t.trim()).filter(Boolean).map(phrase).join('|')})(?![^ ])`);
}
const LIMB = `(?:${[...new Set(LIMBS.slice(3, -1).split('|').map(loose))].join('|')})`;

// ---- Signs ----
type Kind = 'state' | 'breath' | 'care' | 'ask' | 'rest' | 'tears' | 'quiet' | 'comfort' | 'fight' | 'thing' | 'broken' | 'place' | 'gear' | 'forbid' | 'halt' | 'stranger' | 'lost' | 'search' | 'rule' | 'look';
type Side = Exclude<Important, 'first-success' | 'look'>;
/** 3: named by itself. 2: with any other kind. 1: only beside something heavier. */
type Sign = { kind: Kind; weight: 1 | 2 | 3; side: Side; words: RegExp; text: string; /** What is done or fetched against it, not what happened to somebody. */ help?: boolean };
const sign = (kind: Kind, weight: Sign['weight'], side: Side, words: string, help = false): Sign => ({ kind, weight, side, words: list(words), text: words, help });
/** The words of the signs as they are written, without their endings: "washroom" is no name, "Sujata" still may be one. */
let written: Set<string> | null = null;
const SIGNS: Sign[] = [
  sign('breath', 3, 'injury', `cant/cannot/not/couldnt/doesnt/didnt/trouble/stopped _ breathe/breathing/breath|out/short of breath|catch/catching WHO/your/his/her breath|wheeze+|wheezing|chok+|choking|turning/gone/going blue|saans _ ruk*/phul*/atak*/ghut*/takleef/dikkat/chadh*|saans nahi|saans _ nahi _ aa|gala ghut*|gala dab*|dam ghut*|gale mein _ atak*/phans*/phas*|swallowed _ water|water _ in/up WHO/your/his/her/the nose/lungs|pani _ naak mein|naak mein _ pani|pani pi gay*|not coming up|under water too long|stuck in WHO/the/your throat|stuck in WHO throat|siti jaisi`),
  sign('breath', 3, 'injury', `inhaler|nebuliser|nebulizer|epipen|spit it/that out|take/get _ out of your mouth|muh/mooh se _ nikal*|_ muh/mooh mein _ nahi dal*/rakh*|around your/her/his/WHO/the neck|gale se _ nikal*|gale mein _ nahi _ dal*/bandh*/latka*|gale mein _ mat _ dal*/bandh*/latka*`, true),
  sign('state', 3, 'injury', `bleed+|bleeding|bled|blood|khun|khoon|nosebleed|swollen|swelling|suj*|sujan|unconscious|passed out|faint+|behosh|dizzy|giddy|vomit+|vomiting|threw up|throwing up|ulti ho/kar/aa*|fractur+|sprain+|dislocated|moch|blister|blisters|chhala|chhale|chhil gay*|sting|stung|dank mar*|concussion|seizure|fit aa*|chakkar aa*/aa|sar/sir ghum*|not answering/responding/moving/talking/waking|wont wake|jawab nahi _ de|hil nahi raha|aankh/aankhen nahi khol*|nishan pad*|laal/nila/neela pad*|laal/nila/neela nishan|gone/went/turned/turning/looks/looking/is/are very/so/all/a _ pale/red/white/blue|gone/went/turned/turning pale/red/white/blue|landed on WHO/his/your/the/my LIMB|landed on his/her/your/my LIMB|scrape|scraped|graze|grazed|knocked out|limping|langda*|cramp|cramps`),
  sign('state', 2, 'injury', `LIMB _ hurt+/pain/paining/sore|pain|hurt+|dard|dukh*|LIMB _ still _ spinning|head _ spinning|LIMB _ lag* gay*/hai|LIMB _ red/pale/blue/cold/numb/stiff|LIMB _ laal/thanda/sunn|laal _ ho gay*|cough+|coughing|khansi|khaansi|shiver+|shivering|kamp*|weak|kamjori|kamzori|fever|bukhar|rash|itching|khujli|daane|sick|unwell|tabiyat|bol _ nahi rah*|kuch _ nahi bol* rah*|collid+|takra*|jam gay*/ho|LIMB phans*/phas*/atak*|LIMB _ stuck/caught|overheat+|pasina _ bahut|tired and|too hot|bahut garmi|garmi lag*|scratch+|cut on|bump on|bruise|bruised|kat gay*|kaat gay*/liy*`),
  sign('care', 2, 'injury', `ice|ice pack|barf|thanda/thande/cold _ pack/packet/pani/water/compress|plaster|bandage|band aid|bandaid|patti|gauze|first aid|aid kit|medicine|medical room|dawa|dawai|goli kha*|ointment|antiseptic|dettol|cream laga*|marham|tel laga*|cotton|rui|rumal|tissue|sip|sips|ors|electrolyte+|glucose|nimbu pani|lemon water|puff|puffs|pump hai/lo|lie down|lay WHO down|lay her/him down|let jao|litao|lita do|leta do|letao|hava aane|hawa aane|give WHO/her/him _ air/space|air for|call/phone/ring/message/tell/bula*/phone _ your/her/his/mummy/papa/mom/mum/dad/mother/father/parents/doctor/ambulance/home/nurse|mummy/papa/mamma/ghar/didi/doctor/nurse ko _ phone/call/message/bula*/bata*/bol*|doctor|hospital|ambulance|nurse|bring/get WHO/her/his/the/some _ bottle/water/towel/chair/ice|towel lao|dabao/dabakar/pakad*/pinch _ naak/nose|naak _ dab*|naak ko _ dab*|press _ here|yahan se _ dab*`),
  sign('rest', 1, 'injury', `baitho yahan|baith jao|yahan baitho|idhar baitho|side mein baitho|sit down|sit out|sit here|sit with/near/next me/to|rest|aram kar*|aaram se|no running/jumping/more/training for/today|aaj _ jumping/khelna/kudna nahi|aaj _ nahi khel*|bas dekh*|sirf dekh*|just watch|you can watch|watch for|shade|chhaon|cap off|slowly breathe|deep breath|lambi/gehri saans|saans lo|did you eat|did you have _ breakfast/lunch/water|have you eaten|kuch khay*|khana khay*|nashta|naashta|pani piy*|go to the bench|bench pe baith*`),
  sign('ask', 2, 'injury', `kya hua|kya ho gay*|what happened|whats wrong|what is wrong|whats the matter|what is the matter|are you _ ok/okay/alright/hurt/fine|you ok/okay/alright|is WHO/she/he/@ _ ok/okay/alright/fine|thik/theek ho|thik/theek hai _ na beta|kahan _ lag*/dard/dukh*|where _ hurt/hurts/hurting/pain|kaunsa _ LIMB|which LIMB|show me/us _ LIMB|dikhao _ mujhe|mujhe dikhao|dikhao _ LIMB|LIMB _ dikhao|let me see/look/check|can you _ hear/stand/walk/move/feel/breathe/bend|sun* de rah*|sunai de rah*|how many fingers|kitni ungli|how is/does/are _ LIMB/pain|hows _ LIMB/pain|LIMB _ kaisa/kaisi|dard _ kaisa|look at me|meri taraf dekho|whats your name|what is your name|naam kya hai|wake up|utho beta|open your eyes|aankh khol*|stay with me`),
  sign('ask', 2, 'upset', `kyu ro*|why _ crying/upset/sad/angry|what is/are _ going on|whats going on|kya chal rah*|kya ho rah*|kya kar rahe ho dono|who started|kisne shuru|kisne bol*/kah*/mar*/chhed*/ched*|who said/did that/this`),
  sign('tears', 3, 'upset', `crying|cried|in tears|tears|ro rah*|rote rote|rone lag*|rona band|rona nahi|mat ro|ro mat|dont cry|stop crying|ansu|aansu|wipe your eyes/face/tears|aankh/aankhen ponch*|sobbing`),
  sign('tears', 2, 'upset', `dar/darr _ lag*|dar gay*|dar rah*|daro mat|scared|afraid|frightened|upset|homesick|sad|udas|udaas|ghabra*|panic+|nervous|naraj|naraz|gussa|angry|miss+ mummy/papa/mom/mum/home/your|want+ _ go home|ghar jana|bura lag*`),
  sign('quiet', 2, 'upset', `kone/corner mein|in the corner|sitting alone|standing alone|sit+ all _ alone|akele kyu/baith*|akela kyu/baith*|akeli kyu/baith*|alag kyu|chup kyu|so quiet|very quiet|kuch _ nahi bol*|kuch bolo|not talking|wont talk|nobody plays|koi _ nahi khel*|left WHO out|left out`),
  sign('comfort', 1, 'upset', `mere pas ao|mere paas aao|come to me|god mein|want to tell me|tell me what|talk to me|baat kar* mujhse|aram/aaram se bol*|take your time and|its okay|koi baat nahi|ro lo|have a hug`),
  sign('fight', 2, 'upset', `push+ WHO/her/him/@|hit+ WHO/her/him/@|kick+ WHO/her/him/@|pull+ WHO/her/him/@ hair|WHO ko _ mar*/dhakka/chheda|dhakka _ di*/mat/nahi/mar*|say sorry|sorry bol*|apologise|apologize|mafi mang*|both of you|you two|tum dono|dono alag|jhagda|jhagad*|ladai|lado mat|lad* rah*|mat lado|fight+|fighting|stop fighting|call+ WHO/him/her/@ that/names/stupid/fat|bad word|gali|gaali|laugh+ at|has* rah* _ par/pe|mazak uda*|majak uda*|chidha*|teas+|teasing|bully+|bullying|chhin*|chheen*|snatch+|unkind|mean to|not nice to|hurt+ WHO/her/his feelings|koi _ kisi ko _ nahi|haath mat utha*|hands off|hands down|hands to yourself|leave WHO/her/him/@ alone|chhodo usko|bite+|bit WHO/him/her|spat|thuk*`),
  sign('fight', 1, 'upset', `opposite benches|calm down|when _ calm|calm|shant ho*|not in my class|meri class mein|apart|separate`),
  sign('thing', 2, 'safety', `glass|kaanch|kanch|wire|wires|taar|cable|plug|switch|switchboard|bijli|current|spark|sparks|sparking|shock|tile|tiles|nail|nails|keel|kil|screw|screws|pin|pins|needle|sui|blade|knife|chaku|scissors|kainchi|nukil*|nukeel*|sharp|splinter|splinters|scooter|bike|car|cars|gadi|gaadi|truck|van|cycle|auto|reversing|traffic|road|sadak|dog|dogs|kutta|kutte|snake|saanp|sanp|bee|bees|wasp|wasps|hive|hornet|scorpion|bichhu|monkey|monkeys|bandar|smoke|dhua|dhuan|fire|aag|gas|burning smell|jalne ki|smell of burning|badbu|gila|geela|gili|wet|slippery|phisl*|phisal*|fislan|spill|spilled|spilt|spilling|oil|puddle|gaddha|gadda|hole|deep end|gehra|gehre|railing|ledge|chhat pe|roof|ceiling|lightning|thunder|bijli kadak*|storm|chemical|acid|poison|bleach|chlorine|deep side|no lifeguard|lighter|matches|candle|diya jal*|heater|kettle|hot water|garam pani|marble|marbles|coin|battery`),
  sign('broken', 2, 'safety', `broken|broke|breaking|toot*|tut*|crack|cracked|cracks|crack+|chatak*|latak*|hanging down/off/loose/from|hanging|khisak*|slid|sliding away|hil rah* hai|hil rah*|wobbl+|wobbling|wobbly|tilt+|tilting|coming/came/come off/loose/down/apart|nikal gay*/rah* hai|ukhad*|leak+|leaking|tapak*|not fixed/safe/tight/locked/stable|fix nahi|theek se laga nahi|fall/come/crash/drop on/onto _ you/WHO/top|upar gir*|gir sakt*|gir jayeg*|snapped|dheela ho|dhili ho|dhila ho|loose|dheel* hai|phat gay*|torn`),
  sign('place', 1, 'safety', `gate|darvaja|darwaza|door|fan|pankha|pankhe|stairs|sidhiyan|seedhiyan|ladder|pole|goalpost|khamba|window|khidki|khula|khuli|khule|open|lift|parking|outside|bahar|balcony|terrace|on the floor|farsh pe/par|jamin pe|nange pair|nange pav|barefoot|bare feet|no shoes`),
  sign('gear', 1, 'safety', `beam|bench|chair|kursi|table|mej|rope|rassi|net|bar|bars|rack|stand|board|mirror|sheesha|goal|post|hoop|swing|jhula|mat|mats|floor|farsh|wall|deewar|divar|diwar|shelf|cupboard|almari|instrument|bottle|equipment|trampoline|slide`),
  sign('forbid', 2, 'safety', `koi _ nahi _ aa*/ja*/chhu*/chu*/chadh*/hil*/nikl*/utar*/kud*|koi _ mat _ aa*/ja*/chhu*/chu*/chadh*|nobody/none _ go/goes/move/moves/touch/touches/step/steps/leave/leaves/climb/climbs/hangs/hang/swim/swims/enter/enters/come/comes/walk/walks/jump/jumps/play/plays|no one _ go/goes/move/moves/touch/touches/step/steps/leave/leaves/climb/climbs/hangs/hang/enter/enters/come/comes/walk/walks|everyone/everybody/all/sab/class/children _ back/out/away/off _ to/from/the|everyone/everybody back/out/away/off/freeze/still|sab _ pichhe/peeche/bahar/dur/door/side _ ho/hat*/ja*/khade|sab is/us taraf|sab idhar|chhuna/chhuo/chuna/chuo mat|mat chhu*|mat chu*|haath mat laga*|haath nahi laga*|dont touch|do not touch|dont pull/push/climb/swing/hang/lean/run/open/put/eat/drink/go/leave/stand _|get off|get down|get out of|come down from|come away|come out of|utro|utar jao|niche utro|let go of|nahi chadh*|mat chadh*|vahin/wahin/wahi _ raho/ruko/khade/khadi/baitho|khadi/khade/khada raho|stay there/where/back/away/behind/right/put|stay down|dont move|dont get up|hilna mat|hilo mat|mat hil*|uthna mat|mat uth*|aage mat|andar hi rah*|hato|hat jao|pichhe hat*|peeche hat*|move away|move back|step back|step away|keep away|away from|dur raho/hato/khade/rehna|door khade/hato/raho|bacho|watch out|look out`),
  sign('forbid', 1, 'safety', `not through here|band kar*|switch/turn it/that/off _ off|turn off|switch off|bujha*|give it here/to|give me that|bag mein dal*|nikalo|pehle jod*|let me fix|tape it|bag it|put it away|put that down/away/back|rakh do _ side|not allowed|mat karo`),
  sign('care', 2, 'safety', `jhadu|jhaadu|pocha|pochha|ponchha|saaf ho gay*|saf kar*|mop|sweep|broom|clean this/that/it/up|electrician|security|guard/watchman ko|call the guard/security/electrician/office/management`),
  sign('halt', 1, 'safety', `stop|stopp|ruko|ruk|ruk ja*|roko|wait|freeze|hold it|hold on|no no|nahi nahi|arre|are are|oye|hey hey|yame|whistle|bas bas|careful|sambhal*|sambhalo|dhyan se|quickly|jaldi|fast fast`),
  sign('stranger', 2, 'safety', `who is that|who is this|whos that|kaun hai _ gate/bahar/vahan/wahan/wo/voh/yeh/ye|ye/yeh/vo/voh/wo/woh kaun hai|aap kaun|do you know WHO/her/him/them/this/that|jante ho|jaante ho|janti ho|jaanti ho|pehchan*|stranger|anjan|anjaan|unknown man/person/number|that man|a man|some man|that lady|ek aadmi|koi aadmi|uncle|aunty|bula rah* hai|wants to take|says _ is your|le jane aa*|lene aa* _ kaun|taking photos/pictures/videos|photo kyu|not on the list|picking up/you|not your papa/mummy/driver/uncle|without calling me|phone aaya nahi|phone nahi aaya`),
  sign('lost', 2, 'safety', `where is @/#|wheres @/#|where did @/#/she/he _ go|where has @/#/she/he _ gone|where are they|@/# kahan _ hai/gay*/ho|@/# kahan|kahan hai @/#|kahan gay*|kahan chal* gay*|has/did anyone/anybody/someone _ see/seen|kisi ne _ dekh*|cant/cannot/dont see/find @/her/him|cant/cannot/dont see/find|nahi dikh* rah*|dikh* nahi rah*|dikh nahi rah*|only _ i count|count again|phir se gin*`),
  sign('lost', 3, 'safety', `cant/cannot/couldnt/dont _ find/see @/WHO/any/her/him|is/are/gone/went missing|gayab|kho gay*|one/ek _ less/short/missing/kam|child/bachcha/baccha _ kam|ginti kam|left/gone/went/going/goes with _ uncle/aunty/man/lady/stranger/someone/somebody|uncle/aunty/aadmi ke saath _ gay*/ja*/chal*|akela/akeli/akele bahar`),
  sign('search', 2, 'safety', `yahin/yahi/yahan th*|abhi to/toh _ th*|was _ right here|was just here|was standing/sitting here/there|was here _ ago|check/look in/the _ washroom/toilet/bathroom/changing/corridor/outside|bathroom/toilet/washroom _ dekho|bahar dekho|gate _ kisne khol*|kisne khol*|who opened|who left|call out for|naam se bula*|found WHO/her/him/you|mil gay*|there you are|kahan the _|where were you|went out|gone out|walked out|wandered`),
  sign('search', 3, 'safety', `bina batay*|bina bol* _ ja*|bina puchh* _ ja*|without telling/asking me/us/anyone/a|never leave _ without|dont leave _ without|bahar nikal gay*|bahar chal* gay*|ran out _ gate/door/road|ran out onto`),
];
/** Told by the rules, and by itself a thing that a coach must never miss. */
const GRAVE = list(`head|sar|sir|sar pe|breath+|breathing|saans|bleed+|bleeding|blood|khun|khoon`);

/** A pose is held "for five seconds"; a stop has no length. */
{ const halt = SIGNS.find(s => s.kind === 'halt')!; halt.words = new RegExp(halt.words.source.replace('(?:hold) (?:it)', '$&(?! (?:for|till|until) )')); }

const isWritten = (word: string): boolean => { written ??= new Set(SIGNS.flatMap(s => s.text.split(/[ |/]+/)).filter(w => /^[a-z]{4,}$/.test(w)).map(loose)); return written.has(word); };
/** A word of the signs, with its endings. */
const ofSign = (word: string): boolean => /^\p{L}{3,}$/u.test(word) && SIGNS.some(s => s.words.test(word));
/** The words of a piece in one spelling, names as "@". */
/** These stand in the one spelling already (`oneNot` in pieces.ts). */
const NOTS = new Set(['dont', 'doesnt', 'didnt', 'cant', 'must', 'should', 'not']);
const wordsOf = (p: Piece): string => p.tokens.map(t => (t.c === '@' ? '@' : NOTS.has(t.c) ? spell(t.c) : t.kid === null && t.near !== null && t.c === '#' ? '#' : spell(p.u.words[t.at].text.replace(/[^\p{L}\p{M}\p{N}'’]+/gu, '')) || t.c)).join(' ');

// ---- What never counts alone ----
/** A blow, a turn and a fall that are asked for: the sport itself. */
const SPORT = list('maro|maaro|marna|maarna|marne|maarne|marte|maarte|mare|maare|mar ke|maar ke|punch+|punches|kick+|strike+|smash+|throw+|chakkar|gir jao|gir* padna|spin+'), AT_WHO = list('usko/isko/kisi/mujhe/dusre/dost/@/# _ maro/maaro/mare/maare/marna/maarna/marte/maarte/punch+/kick+|ek dusre|each other|mat maro/maaro|maro/maaro/marna/maarna mat|mar*/maar* nahi|dont/cant/not/no/stop _ punch+/kick+/hit+/throw+'), DIZZY = list('chakkar _ aa|chakkar aa*|chakkar _ lag*|ko chakkar|mujhe chakkar|chakkar se');
/** An arm that comes down is the exercise. */
const ARM_DOWN = new RegExp(`(?<![^ ])${LIMB} (?:(?:niche|bahut|phir|bar) )*gir(?: (?:raha|rahi|rahe|jata|jati|jate))+(?![^ ])`);
const TALE = list('ek baar ek|ek bar ek|once upon|long ago|bahut pehle|kahani|story'), LIKE_TALE = list('ek _ tha|ek _ thi|there was a|there was once'), TODAY = list('now|just|abhi|ab|aaj|today'), SONG_ENDS = list('over|stop|band|khatam|finish+|enough|bas'), BEFORE = list('pehle/phle _ the/tha/thi/thi/karte/karti _ ab/abhi/aaj|used to _ now/today|before you _ now|earlier _ now'), SONG = list('song|sing|singing|gana|gaana|gane|gaane|gao|gate/gaate/gati/gaati hai/hain/hu/hoon/hun/hue|thumri|bhajan|rhyme|kavita|poem|lyrics|geet|antara|mukhda|chorus');
/** The same piece without some of its words. */
function without(p: Piece, r: RegExp): Piece {
  const k = wordsOf(p).split(' '), all = new RegExp(r.source, 'g'), text = k.join(' '), gone = new Set<number>(); for (const m of text.matchAll(all)) { const from = text.slice(0, m.index).split(' ').length - 1; for (let i = 0; i < m[0].split(' ').length; i++) gone.add(from + i); }
  if (!gone.size || gone.size === p.tokens.length) return gone.size ? { ...p, tokens: [], s: '' } : p; const out = new Set([...gone].map(i => p.tokens[i].at)), tokens = p.tokens.filter((_, i) => !gone.has(i));
  return { ...p, tokens, s: tokens.map(t => t.c).join(' '), u: { ...p.u, words: p.u.words.map((w, i) => (out.has(i) ? { ...w, text: '-' } : w)) } };
}
/** What a rule found in it stands only on a word of the sport. */
function onlySport(p: Piece, k: string, m: Moment): boolean {
  if (DIZZY.test(k) || AT_WHO.test(k)) return false; const holds = (q: Piece) => { const x = q.tokens.length ? momentOf(q) : null; return !!x && x.important !== 'first-success'; };
  if (m.tag === 'push') return !atSomebody.test(p.s) && SPORT.test(k) && !holds(without(p, SPORT)); return (ARM_DOWN.test(k) || SPORT.test(k)) && !holds(without(without(p, SPORT), ARM_DOWN));
}

/** Somebody without a name, who may be the one it is about. */
const OTHERS = list('somebody|someone|another|the other|other one/boy/girl/child/kid|second/third one/boy/girl/child/kid|dusra|dusre|dusri|one of you/them|ek bachha/baccha|brother|sister');

// ---- Events ----
export type Heard = { p: Piece; /** What the rules found in it, but for a first success. */ m: Moment | null; /** Something to look at. */ look: boolean; /** The child it is surely about, if any. */ kids: number[] };
export type Event = { important: Important; /** The one child it is surely about. */ kid: number | null; pieces: Piece[]; /** Those that say something of the moment, not only a call beside it: they are no line about a child or the class. */ told: Piece[]; /** The most serious piece: its words are the quote. */ main: Piece; weight: number; /** Never behind the limit. */ serious: boolean };
type Mark = Heard & { i: number; k: string; signs: Map<Kind, Sign | { kind: Kind; weight: number; side: Side }>; from: number; to: number; soft: boolean };
/** Seconds between two stretches of one event, the longest one, and how long a song lasts that was announced. */
const CLOSE = 12, LONGEST = 90, SUNG = 25;
const RULE_WEIGHT = 3, SERIOUS_TAGS = new Set(['injury', 'ill', 'door']);
const kidsIn = (ps: Piece[]) => new Set(ps.flatMap(p => p.tokens.flatMap(t => (t.kid !== null ? [t.kid] : t.near !== null ? [t.near] : []))));

/** "Before ... now": whether this piece speaks only of what was before. What is said about now is judged like everything else. */
function ofBefore(p: Piece): boolean {
  const rows = p.whole.pieces.flatMap(x => wordsOf(x).split(' ').map((w, i) => ({ w, at: x.tokens[i]?.at ?? -1 }))), text = rows.map(x => x.w).join(' '), m = BEFORE.exec(text); if (!m) return false;
  const now = rows[text.slice(0, m.index + m[0].length).split(' ').length - 1].at, after = p.tokens.filter(t => t.at > now); if (!after.length) return true; if (after.length === p.tokens.length) return false;
  const s = after.map(t => t.c).join(' '), k = wordsOf(p).split(' ').slice(-after.length).join(' '); return !harmIn(s, p.kids.length).kind && !SIGNS.some(x => x.weight > 1 && x.words.test(k));
}
/** What the rules found, and no song, no tale and no "before" switches off (decision 24b): everything but tears, a bare fall and a flame, for tales and songs are full of these. */
function strong(p: Piece, m: Moment, k: string, tale: boolean): boolean { return m.tag === 'injury' ? !onlyFell(p.s, p.kids.length, tale) : m.important !== 'upset' && !(m.tag === 'ill' && FLAME.test(k)); }
const FLAME = list('aag|fire');
function markOf(h: Heard, sung: boolean, i: number): Mark {
  const { p } = h, k = wordsOf(p), { from, to } = sourceOf(p), signs: Mark['signs'] = new Map(), long = p.whole.pieces.map(wordsOf).join(' '), add = (s: Sign | { kind: Kind; weight: number; side: Side }) => { const had = signs.get(s.kind); if (!had || had.weight < s.weight) signs.set(s.kind, s); };
  // What only sounds like a tale ("there was a ...") silences weak signs, never what the rules found.
  const before = ofBefore(p), tale = !p.kids.length && TALE.test(long) && !TODAY.test(long), like = !p.kids.length && LIKE_TALE.test(long) && !TODAY.test(long), context = before || tale || sung, soft = !!h.m && ((context && !strong(p, h.m, k, before || tale)) || onlySport(p, k, h.m));
  // "Nobody fell", "the ball came down": only the harm that was taken back leaves no sign, whatever else is said stays (decision 24b).
  const words = k.split(' '), gone = clearedOf(p.s.split(' ').map((c, n) => (c === '#' && ofSign(words[n]) ? words[n] : c)).join(' '), p.kids.length), left = gone.size ? words.map((w, n) => (gone.has(n) ? '-' : w)).join(' ') : k;
  const found = SIGNS.filter(s => s.words.test(/^(?:state|breath|tears|fight)$/.test(s.kind) || (s.kind === 'broken' && !h.m && !h.look) ? left : k)), broken = found.some(s => s.kind === 'broken') && found.some(s => s.kind === 'thing' || s.kind === 'gear');
  // Two signs in the same words that would make an event by themselves are no weak ones, whatever was announced: only what makes tales and songs sad is left out.
  const facts = new Map(found.filter(s => s.side !== 'upset' && s.kind !== 'gear' && (s.kind !== 'broken' || broken)).map(s => [s.kind, s.weight])), heavy = !before && Math.max(0, ...facts.values()) > 1 && [...facts.values()].reduce((a: number, b) => a + b, h.look ? 1 : 0) > 2;
  for (const s of found) if (!(context || like) || (heavy && s.side !== 'upset') || (s.weight > 2 && s.kind !== 'tears') || (broken && /^(?:broken|thing|gear)$/.test(s.kind))) add(s);
  // A bench is a sign only where it is said to be broken.
  if (!signs.has('broken')) signs.delete('gear');
  if (h.m && !soft) add({ kind: 'rule', weight: RULE_WEIGHT, side: h.m.important as Side }); if (h.look && ((!context && !like) || heavy)) add({ kind: 'look', weight: 1, side: 'safety' });
  return { ...h, i, k, signs, from, to, soft };
}
/** A song is on: it was announced a moment ago, and nobody is named in it. Its lines do not make it longer. */
function sungOf(all: Heard[]): boolean[] {
  let until = -1; return all.map(({ p }) => { const { from, to } = sourceOf(p), k = wordsOf(p); if (SONG.test(k)) { until = SONG_ENDS.test(k) ? -1 : to + SUNG; return false; } if (p.kids.length) until = -1; return from <= until; });
}

// ---- What stays on this phone (decision 23e) ----
/** Any sign of an event in one stretch of speech, however weak, denied, sung or told as a tale; read piece by piece and as a whole, for a cut may part a sign in two. A thing of the room alone is none. */
export function signed(pieces: Piece[]): boolean {
  const said = pieces.map(wordsOf), texts = [...said, said.join(' ')]; return pieces.some(p => { const m = momentOf(p); return !!m && m.important !== 'first-success'; }) || SIGNS.some(s => s.kind !== 'gear' && texts.some(t => s.words.test(t)));
}
/** Every stretch of speech that belongs to any event, shown, in the fold or only a weak sign: those with a sign, and whatever stands between two of them that are close. Wider than eventsOf on purpose, so nothing of an event is ever outside it. */
export async function heldBack(all: Heard[], breathe: () => Promise<void>): Promise<{ /** In an event. */ held: Set<Piece['u']>; /** Right before or behind one. */ beside: Set<Piece['u']> }> {
  const rows = new Map<Piece['u'], Heard[]>(); for (const h of all) rows.set(h.p.u, [...(rows.get(h.p.u) ?? []), h]);
  const each = [...rows], held = new Set<Piece['u']>(), beside = new Set<Piece['u']>(); let last = -1;
  for (const [i, [u, hs]] of each.entries()) {
    await breathe(); if (!hs.some(h => h.m || h.look) && !signed(hs.map(h => h.p))) continue;
    if (last >= 0 && u.from - each[last][0].to < CLOSE) for (let n = last + 1; n < i; n++) held.add(each[n][0]); held.add(u); last = i;
  }
  // What was said right before and right behind a sign may be the same moment in plain words ("which side", "hold it there").
  for (const i of each.flatMap(([u], n) => (held.has(u) ? [n] : []))) for (const n of [i - 1, i + 1]) if (each[n] && Math.max(each[n][0].from, each[i][0].from) - Math.min(each[n][0].to, each[i][0].to) < CLOSE) beside.add(each[n][0]);
  return { held, beside };
}

// ---- Whose it is (decision 24a) ----
/** Kinds that say what happened to somebody; the others are a danger, an order or a help. */
const HAPPENS = new Set<Kind>(['state', 'breath', 'tears', 'lost', 'search']);
/** Between a name and what happened to it: nothing but these. */
const SMALL = '(?:is|was|are|has|had|have|got|gets|ko|ne|to|bhi|bahut|abhi|still|very|really|just|also|again|now|a|ka|ki|ke|se|mein|par|pe|feeling|fir|ab|looks|feels|started|your|you|tum|tumko|tumhe|tumhara|tumhari|tumhare|tera|teri|tere|apko|apki|apke|beta|beti|left|right|(?:lying|sitting|standing)(?: (?:there|here|down|alone))?(?: and)?|LIMB)'.replace('LIMB', LIMB);
const OWNED = SIGNS.filter(s => HAPPENS.has(s.kind) && s.weight > 1 && !s.help).map(s => new RegExp(`(?<![^ ])@ (?:${SMALL} ){0,6}${s.words.source}`));
/** Somebody who fetches, sees, tells or helps, and what lies beside somebody: the harm may be another's. */
const FOR_ANOTHER = any('lao|lana|bring|get|give|do|take|hold|pakdo|pakad|help|madad|call|bulao|tell|told|said|says|say|bola|boli|bolo|batao|bataya|dekho|dekha|dekhi|look|see|saw|watch|show|dikhao|clean|wipe|saaf|paas|wala|wale|wali|near|with|saath|if|agar|jaise|like|because|kyunki|wajah'), LIES = any('(?:blood|khoon|glass|kaanch) (?:\\S+ ){0,3}?(?:floor|farsh|zameen|mat|mats|ground)');
/** Beside PERSONS, HIM, HER and OTHER_ONE: somebody without a name of the list. */
const NAMELESS = any('his|her|hers|himself|herself|them|their|theirs|kid|boy|girl|child|baby|bachcha|bachche|bachchi|ladka|ladki|ladke|man|lady|woman|aadmi|aurat|both|dono|two of|one more|ek aur|ek|woh|wo|voh|yeh wala|uske|uski|iske|iski|use|ise|unke|unki|inka|inki|inke|unhe|inhe|kisi|kisika|kisiko|isko|dusre|dusri|coach|guard|aunty|helper|assistant|parent');
/** "Kabir hurt his knee": his own. */
const HIS_OWN = /(?<=(?:^| )@ (?:(?:has|just|also|really) )?(?:hurt|hit|bumped|banged|cut|twisted|scraped|knocked|broke|sprained|burnt|burned|scratched|injured) )(?:his|her) (?=\S)/g;
/** Nobody, or whoever is near and told to come and look: not the one it happened to. */
const HELPER = /(?<![^ ])(?:(?:koi nahi|nobody|no one|(?:says|said) nothing)(?![^ ])|koi (?:usko |isko )?(?:dekho|bulao|madad)(?![^ ]))/g;
/** Whether anybody but this child may be meant in a stretch. */
function anotherIn(w: Piece['whole'], kid: number, main: boolean): boolean {
  const p = wholeOf(w), s = main ? p.s.replace(HIS_OWN, '').replace(HELPER, '-') : p.s;
  return p.mixed || p.tokens.some(t => (t.c === '#' && t.near !== kid && !(t.near === null && isWritten(spell(p.u.words[t.at].text)))) || (t.kid !== null && (t.kid !== kid || t.doubt)) || (t.near !== null && t.near !== kid) || (t.perhaps != null && t.perhaps !== kid)) || [PERSONS, HIM, HER, OTHER_ONE, NAMELESS].some(r => r.test(s)) || OTHERS.test(wordsOf(p)) || handsOver(s) || (main && EVERYONE.test(s));
}
/** The listed child to whom the words of this one stretch tie the harm, or null. */
function tiedTo(m: Mark): number | null {
  const { p, k } = m, { s } = p; const all = p.whole.s.replace(HELPER, '-'); if (p.kids.length !== 1 || m.soft || FOR_ANOTHER.test(all) || LIES.test(s) || PRETEND.test(s) || compared(all)) return null;
  // Only something to look at: the child is the one the words speak of.
  const looks = m.signs.size === 1 && m.signs.has('look') && m.kids.length === 1 && /^@ (?:is|was|looks|ko|ka|ki|ke|to|bhi)(?![^ ])/.test(s);
  const rule = m.m?.important === 'injury' || m.m?.important === 'upset', own = looks || (rule && itsOwn(s)) || OWNED.some(r => r.test(k)) || (LOOKED_FOR.exec(k)?.[0].includes('@') ?? false); return own && !anotherIn(p.whole, p.kids[0], true) ? p.kids[0] : null;
}
const LOOKED_FOR = list('where is @|wheres @|where did @ go|where has @ gone|@ kahan hai/gay*/ho|kahan hai @|cant/cannot/couldnt find/see @');
/** The one child of an event: the main quote ties the harm to it, and from the first to the last stretch, plain ones included, nobody else can be meant, nor a second harm without a name. */
function childOf(g: Mark[], main: Mark, all: Heard[]): number | null {
  const kid = tiedTo(main); if (kid === null) return null; const wholes = [...new Set(all.slice(g[0].i, g[g.length - 1].i + 1).map(h => h.p.whole))];
  if (wholes.some(w => w !== main.p.whole && anotherIn(w, kid, false))) return null;
  if (g.some(m => m.p.whole !== main.p.whole && !m.p.kids.includes(kid) && ((m.m && m.m.important !== 'safety') || [...m.signs.values()].some(s => /^(?:state|breath|tears)$/.test(s.kind) && s.weight > 1 && !(s as Sign).help)))) return null;
  // The next breath takes it back: "no no, it is ...".
  const next = all.slice(g[g.length - 1].i + 1).find(h => h.p.whole !== g[g.length - 1].p.whole)?.p.whole; return next && next.from - main.p.whole.to < CLOSE && refuses(next) ? null : kid;
}
const weightOf = (ms: Mark[]) => { const best = new Map<Kind, number>(); for (const m of ms) for (const s of m.signs.values()) best.set(s.kind, Math.max(best.get(s.kind) ?? 0, s.weight)); return best; };

/** The events of a class, in order. What has no sign is in none of them. */
export async function eventsOf(all: Heard[], breathe: () => Promise<void>): Promise<Event[]> {
  const sung = sungOf(all), marks: Mark[] = []; for (const [i, h] of all.entries()) { await breathe(); marks.push(markOf(h, sung[i], i)); }
  const groups: Mark[][] = []; let now: Mark[] = [], plainOnes = 0, about = new Set<number>(), lastWhole: unknown = null;
  for (const m of marks) {
    const hurt = !m.soft && [...m.signs.values()].some(s => s.weight > 2 || (s.kind === 'look' && m.signs.size === 1 && m.kids.length > 0)), own = hurt ? kidsIn([m.p]) : new Set<number>(), last = now[now.length - 1];
    if (!m.signs.size) { if (m.p.whole !== lastWhole) plainOnes++; lastWhole = m.p.whole; continue; }
    if (last && (m.from - last.to >= CLOSE || plainOnes > 1 || m.to - now[0].from > LONGEST || (own.size > 0 && about.size > 0 && ![...own].some(x => about.has(x))))) { groups.push(now); now = []; about = new Set(); }
    now.push(m); plainOnes = 0; lastWhole = m.p.whole; for (const x of own) about.add(x);
  }
  if (now.length) groups.push(now); return groups.flatMap(g => eventOf(g, all) ?? []);
}
function eventOf(g: Mark[], all: Heard[]): Event | null {
  const best = weightOf(g), kinds = [...best].filter(([k]) => k !== 'look').map(([, w]) => w), total = kinds.reduce((a, b) => a + b, 0), top = Math.max(0, ...kinds), sure = top >= 3 || (top === 2 && total >= 3);
  // One sign that is no strong fact, or several that every class has: nothing, unless the rules ask the coach to look.
  if (!sure && !best.has('look')) return null;
  const heavy = (m: Mark) => Math.max(...[...m.signs.values()].map(s => s.weight)) * 100 + (tiedTo(m) !== null ? 50 : 0) + m.signs.size + (m.m && !m.soft ? 5 : 0), main = [...g].sort((a, b) => heavy(b) - heavy(a) || a.from - b.from)[0];
  // Kind and quote come from the same piece (decision 24a).
  const sides = new Map<Side, number>(); for (const s of main.signs.values()) if (s.kind !== 'look') sides.set(s.side, (sides.get(s.side) ?? 0) + s.weight ** 2 * (s.kind === 'rule' ? 2 : 1));
  const side = [...sides].sort((a, b) => b[1] - a[1])[0]?.[0] ?? 'safety', kid = childOf(g, main, all), serious = g.some(m => (m.m && !m.soft && (SERIOUS_TAGS.has(m.m.tag) || (m.m.tag !== 'care' && GRAVE.test(m.k)))) || [...m.signs.values()].some(s => s.weight === 3 && s.kind !== 'rule' && s.kind !== 'tears')) || (best.has('broken') && ['thing', 'gear', 'place'].some(k => best.has(k as Kind))) || (best.has('stranger') && (best.has('place') || best.has('forbid'))) || (best.has('lost') && best.has('search'));
  return { important: sure ? side : 'look', kid, pieces: g.map(m => m.p), told: g.filter(m => sure && [...m.signs.values()].some(s => s.weight > 2)).map(m => m.p), main: main.p, weight: total + 2 * kinds.length + (sure ? 100 : 0), serious: serious && sure };
}
/** At most thirty an hour, most serious first; a serious one is never left out (decision 23c). */
export function ranked(events: Event[], seconds: number): { shown: Event[]; more: Event[] } {
  const limit = Math.max(10, Math.ceil(seconds / 120)), order = [...events].sort((a, b) => Number(b.serious) - Number(a.serious) || b.weight - a.weight || a.pieces[0].u.from - b.pieces[0].u.from), shown = new Set(order.filter((e, i) => e.serious || i < limit));
  return { shown: events.filter(e => shown.has(e)), more: events.filter(e => !shown.has(e)) };
}
