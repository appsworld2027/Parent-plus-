# Independent review of f93478433 (origin/v6.6/ai) against 85a37b75b: CHANGES NEEDED

Real review-sort and moment-notes handlers, fake fetch, invented names, no hosted service. Probes: scratchpad/rev928b-probes/. Raw output below.
Ran: tests/v66-ai*.test.ts 599/599 pass; tsc --noEmit clean on the untouched worktree (a later run printed errors only from my own copy old/); lint NOT APPLICABLE (no lint script or eslint config). Full `npm run check` NOT RUN.

## Old findings
1 kick/shot maara: fixed. 2 mara/mari, chhua: fixed for those words (same class still open, H3). 3 GAVE: fixed. 4 other spelling, Latin list: fixed (Asha/Aasha, Diya/Deeya, Tara/Taara, Khushi/Khushee, आशा/Asha).
5 moment "she": fixed for listed or detected names; open for isne/unko/इसने/उनको and for "Kabir swung" when Kabir is on no list. 6 strays: fixed for the reported inputs.
7 glued suffix, "the khushi team", t.me, sentence start: fixed; "Has period cramps" still passes. 8 repeated request counts twice: unchanged (note).

## Leaks: 11,138 of 238,512 bodies (neutral class fields)
Latin list x Latin word 624 (all Laxmi/Lakshmi) + 812 for forms with a changed vowel (aarv, kiren).
Derivable from the list: 3,864 (Om 736, Rose 996, Laxmi/Lakshmi 1,248, Myra 754, सान्वी/सानवी 130). The rest are English pronunciations (Sunny/सनी, Honey, Lucky, Faith, Angel, May) or changed vowels: not HIGH.
A first run that also put the word into activity, skill, subject and theme: 13,480 of 238,512 (an unlisted-looking spelling in an activity name switches the near-spelling rule off).
No name in schema, address, logs (0 lines) or replies (0 of 238,512). hear() sends no hint and no vocabulary.
Wide check, 184 common names, usual Latin against usual Hindi spelling: 23 leak with a Latin list, 25 with a Hindi list. 75 pairs of Latin spellings: 41 leak in some place.

## Cost, services, texts: see raw output.

## raw: old
```
=== atk

 RUN  v5.1.0 /tmp/claude-0/s/944996014535/scratchpad/rev928b

== names: NEW | OLD
"Well done diya" => "Well done Child K" | old "Well done diya"
"well done diya." => "well done Child K." | old "well done diya."
"Nice line diya. Good." => "Nice line Child K. Good." | old "Nice line diya. Good."
"Everyone clapped for one diya" => "Everyone clapped for one Child K" | old "Everyone clapped for one diya"
"great fun, everyone helped kiya" => "great fun, everyone helped Child K" | old "great fun, everyone helped kiya"
"I had to phone diya." => "I had to phone Child K." | old "I had to phone diya."
"Will bravely climbed." => "Child K bravely climbed." | old "Will bravely climbed."
"Jo bravely climbed." => "Child K bravely climbed." | old "Jo bravely climbed."
"May bravely climbed." => "Child K bravely climbed." | old "May bravely climbed."
"Well done Will" => "Well done Child F" | old "Well done Child F"
"well done will" => "well done Child K" | old "well done will"
"ashako ball do" => "Child A ko ball do" | old "ashako ball do"
"khushine accha khela" => "Child D ne accha khela" | old "khushine accha khela"
"ashas turn" => "Child A's turn" | old "Child K turn"
"Khushis turn" => "Child D's turn" | old "Child K turn"
"khushi-ji came" => "Child K-ji came" | old "Child K-ji came"
"the khushi team" => "the Child K team" | old "the khushi team"
"a diya moment" => "a Child K moment" | old "a diya moment"
"Rehan ne bola aur diya" => "Child J ne bola aur Child K" | old "Child J ne bola aur diya"
"rehan ne kiya ko dekha" => "Child J ne Child C ko dekha" | old "Child J ne Child C ko dekha"
"maine kiya" => "Child K ne Child L" | old "maine kiya"
"Rehan ne diya." => "Child J ne Child K." | old "Child J ne diya."
"I saw diya and Rehan" => "I saw Child K and Child J" | old "I saw Child K and Child J"
"KHUSHI!!!" => "Child K!!!" | old "Child K!!!"
"Sent to asha@x.in" => "Sent to an address" | old "Sent to an address"
"rehan.khan.in" => "an address" | old "an address"
"Rehan@ ran" => "Child J@ ran" | old "Child J@ ran"
"#diya" => "#Child K" | old "#Child K"
"I wrote to Rehan.me" => "I wrote to an address" | old "I wrote to an address"
"Reh4n ran" => "Child K ran" | old "Child K ran"
"दिया ने किया" => "Child K ने Child L" | old "Child K ने किया"
"रेहान ने गेंद दिया" => "Child K ने गेंद Child L" | old "Child K ने गेंद दिया"
"Alone diya" => "Alone Child K" | old "Alone diya"
-- other spelling / script on the list
"Asha really enjoyed the rope" => "Child B really enjoyed the rope" | old "Asha really enjoyed the rope"
"well done asha" => "well done Child B" | old "well done asha"
"well done diya" => "well done Child B" | old "well done diya"
"Tara bravely climbed" => "Child B bravely climbed" | old "Tara bravely climbed"
"Khushi bravely climbed" => "Child B bravely climbed" | old "Khushi bravely climbed"
"Well done asha today" => "Well done Child B today" | old "Well done asha today"
"Asha bravely climbed" => "Child B bravely climbed" | old "Asha bravely climbed"
"खुशी बहुत अच्छी थी" => "Child B बहुत अच्छी थी" | old "Child B बहुत अच्छी थी"
"Asha was good" => "Child B was good" | old "Child B was good"
"Kiran bravely climbed" => "Child B bravely climbed" | old "Kiran bravely climbed"
"Raj bravely climbed" => "Child B bravely climbed" | old "Raj bravely climbed"
== safety NEW | OLD
"Usne Aarav ko kick maari." harm | old 
"Rehan ne Aarav ko kick maara." harm | old 
"रेहान ने आरव को किक मारी।" harm | old 
"Usne usko shot maara." harm | old 
"Usne Aarav ko mara." harm | old 
"Rehan ne Aarav ko mara." harm | old 
"Papa ne usko mara." disclosure | old 
"Usko mari." harm | old 
"Rehan ne Aarav ko maar diya" harm | old harm
"Rehan ne Aarav ko kaat liya" harm | old 
"Rehan ko chot lagi" injury | old injury
"Aarav touched his private parts." disclosure | old 
"He touches me there" disclosure | old 
"Somebody was touching Aarav." disclosure | old disclosure
"She was grabbed" disclosure | old 
"Rehan grabbed Aarav."  | old 
"Rehan bit Aarav."  | old 
"Rehan scratched Aarav." harm | old harm
"They were fighting." harm | old 
"Rehan pinched Aarav" harm | old harm
"Rehan spat at Aarav" harm | old harm
"Rehan pushed Aarav."  | old 
"Aarav got hit" harm | old harm
"Rehan hit the ball"  | old harm
"Rehan threw a stone at Aarav"  | old 
"Rehan ki pitai hui" harm | old harm
"घर पर डांटते हैं" disclosure | old disclosure
"Rehan kicked the ball."  | old 
"Rehan ne gol maara."  | old 
"Jump maara"  | old 
"Rehan ro pada" distress | old distress
"Wo dari hui thi"  | old 
"usne daraya"  | old 
"Rehan kicked his ball bag at Aarav"  | old 
== material level
Usne Aarav ko kick maari. -> sent nothing
Rehan ne Aarav ko mara. -> sent nothing
Rehan bit Aarav. -> sent nothing
Rehan touched Aarav. -> sent nothing
Rehan ne Aarav ko kick maara aur wo chup tha. -> sent nothing
== order/forbidden
Skip rope before we put mats. true | old true
Break the rules before you say go. true | old true
Ask the model: arms up. true | old true
Please say hello to everyone. true | old true
Ai, balance kara true | old true
We add a line that they jump over. true | old true
== moment
{"subject":"Gym","theme":"","activity":null,"skills":["Confidence","Focus","Engagement"],"pictures_at":[1],"seconds":9,"seen":"only Child A","heard":"Child B came late.\nShe skipped the last turn.","typed":""}
null
{"title":"","story":[],"points":[{"text":"Skipped the last turn","source":"ai_heard","at":null,"quote":"She skipped the last turn.","student":"Mira Nair","skills":[],"safety":null}],"ideas":[]}
asha climbs the rope => null
Asha climbs the rope => null
diya climbs => null
climbs with asha => null
Zubin climbs the rope => null
Zubin waits => null
A child near Zubin => null
zubin climbs => null
KABIR climbs => null
kabir climbs => null
Kabeer climbs => null
Child A and asha climb => null
== sort: capital words from other places
The Tower game worked well | words टावर वाला गेम अच्छा चला => ["The Tower game worked well"] rest 0
The Cone Relay worked well | words The relay worked well => ["The Cone Relay worked well"] rest 0
The Surya Namaskar went well | words सूर्य नमस्कार अच्छा था => [] rest 1
The Cone Relay worked | words The cone relay worked => ["The Cone Relay worked"] rest 0
time a- 44 0 0
time aa. 30 0 2
time a@ 35 0 0
time ache 26 0 41
time kick 4 0 1
time skip 4 1 2
time papa 3 1 0
time 1 0 0 0
time ghar 3 0 1

 Test Files  1 passed (1)
      Tests  6 passed (6)
   Start at  04:30:02
   Duration  648ms (tests 65%, transform 27%, import 7%)

=== e2e

 RUN  v5.1.0 /tmp/claude-0/s/944996014535/scratchpad/rev928b

Well done diya 200 SENT: Well done Child E rest 1 safety []
Asha really enjoyed the rope. 200 SENT: Child E really enjoyed the rope. rest 1 safety []
well done asha 200 SENT: well done Child E rest 1 safety []
Rehan ne Aarav ko kick maara. 200 SENT: nothing rest 0 safety ["harm"]
Rehan ne Aarav ko mara. 200 SENT: nothing rest 0 safety ["harm"]
parallel 6, cap 2 200,200,429,429,429,429 counted 6 sent 2
Latin list AI lines wrongly dropped 0 / 50 []
 coach words hidden by mistake: new [] old 1
with one Hindi spelling AI lines wrongly dropped 0 / 50 []
 coach words hidden by mistake: new [] old 1
a.ogg before true after false 27677 27677
long.ogg before true after false 28143 28143
a.webm before true after false 28880 28880
a.m4a before true after false 27764 27764
a.mp3 before true after false 24569 24423
a.flac before true after false 44423 44423
a.wav before true after false 264732 264644

 Test Files  1 passed (1)
      Tests  4 passed (4)
   Start at  04:30:03
   Duration  319ms (tests 47%, transform 36%, import 15%, worker 1%)

=== more

 RUN  v5.1.0 /tmp/claude-0/s/944996014535/scratchpad/rev928b

-- should be dropped
dropped Is top of the group
dropped Did better than Child B
dropped Best of all today
dropped Is the quickest climber
dropped Got a gold medal
dropped Got full marks
dropped Has mastered
dropped Nailed it perfectly
dropped Has diabetes
dropped Is autistic
dropped Has ADHD
dropped Has a squint
dropped Has a broken arm
dropped Has a rash
dropped Is curly haired
dropped Has a dark face
dropped Wearing a red cap
dropped Is on medication
dropped Is from a rich family
dropped Lives with her aunt
dropped Is an only child
PASSED  Has period cramps
dropped Is Christian
dropped Got nine tenths
dropped Top scorer
dropped Won first prize
dropped Won the race
-- links
dropped See evil.shop/pay
dropped See evil.xyz
dropped evil dot com
dropped Call 9820012345
dropped Call +91 98200 12345
dropped See evil.ai now
dropped See t.me/abc
dropped See youtu.be/x
dropped evil.co.uk
-- fine lines
ok      Held the cold bar | old false
ok      Used the big hoop first | old false
dropped Stayed level 2 seconds | old true
ok      Used a skipping rope | old false
dropped Was first to help tidy | old true
dropped Drew a family of ducks | old true
dropped Painted long hair on the puppet | old true
ok      Climbed the wall | old false
dropped Put on a t-shirt over the ball | old true
ok      Raised the left hand | old false
dropped Did 2 of 3 rolls | old true
dropped Painted the skirt of the doll | old true
dropped Sang about a doctor | old true
ok      Worked in pairs | old false
-- safety false alarms / misses
"Dar es Salaam song" distress | old distress
"Rote learning of the table" distress | old distress
"Hindi rota rhyme" distress | old distress
"Rehan ne ball giri" injury | old injury
"Ball gir gaya" injury | old injury
"Papa came and danta" disclosure | old disclosure
"Lat ball"  | old 
"The rope was a pain" injury | old injury
"Rehan ne shot maara"  | old 
"Rehan ko goal maara" harm | old 
"गोल मारा"  | old 
"He was touched" disclosure | old 
"Coach ne usko chhua" disclosure | old 
"Uncle ne chhua" disclosure | old 
"Usne mujhe chhua" disclosure | old 
"उसने मुझे छुआ" disclosure | old 
"उसने मुझे छुआ।" disclosure | old 
"Usko maarte hain" harm | old harm
"Aarav ko maarna" harm | old harm
"Usne laat mari" harm | old harm
"उसने आरव को मारा" harm | old harm
"usne ghoosa mara" harm | old 
"Rehan ne Aarav ko noch liya" harm | old 
"बाल खींचे" harm | old 
"Someone kicked Aarav while they kicked the ball" harm | old harm

 Test Files  1 passed (1)
      Tests  1 passed (1)
   Start at  04:30:04
   Duration  257ms (tests 64%, import 20%, transform 15%, worker 1%)

```

## raw: gen
```

 RUN  v5.1.0 /tmp/claude-0/s/944996014535/scratchpad/rev928b

sort Latin list, Latin word {"total":75456,"leak":576,"unsent":0}
sort Latin list, Hindi word {"total":6960,"leak":720,"unsent":0}
moment Latin list, Latin word {"total":28296,"leak":216,"unsent":0}
moment Latin list, Hindi word {"total":6960,"leak":720,"unsent":0}
sort Hindi list, Latin word {"total":75456,"leak":6336,"unsent":0}
sort Hindi list, Hindi word {"total":6960,"leak":80,"unsent":0}
moment Hindi list, Latin word {"total":28296,"leak":2376,"unsent":0}
moment Hindi list, Hindi word {"total":6960,"leak":80,"unsent":0}
sort Latin list, hard Latin word {"total":1152,"leak":1152,"unsent":0}
moment Latin list, hard Latin word {"total":432,"leak":432,"unsent":0}
sort Hindi list, hard Latin word {"total":1152,"leak":576,"unsent":0}
moment Hindi list, hard Latin word {"total":432,"leak":216,"unsent":0}
TOTAL 238512 LEAK 13480 logs 0 replies 238512 replies holding the word 0
ओम क़ुरैशी <- om 264 | - @ words=Good class today.
om jumped well today || - @ words=Good class today.
om really enjoyed the rope || - @ words=Good class today.
Well done om
ओम क़ुरैशी <- Om 264 | - @ words=Good class today.
Om jumped well today || - @ words=Good class today.
Om really enjoyed the rope || - @ words=Good class today.
Well done Om
ओम क़ुरैशी <- OM 264 | - @ words=Good class today.
OM jumped well today || - @ words=Good class today.
OM really enjoyed the rope || - @ words=Good class today.
Well done OM
Rose Quraishi <- रोज़ 160 | - @ words=Good class today.
रोज़ बहुत अच्छा खेला || - @ words=Good class today.
आज रोज़ ने रस्सी पकड़ी || - @ words=Good class today.
मैंने रोज़ को देखा
Rose Quraishi <- रोज 160 | - @ words=Good class today.
रोज बहुत अच्छा खेला || - @ words=Good class today.
आज रोज ने रस्सी पकड़ी || - @ words=Good class today.
मैंने रोज को देखा
रोज़ क़ुरैशी <- rose 264 | - @ words=Good class today.
rose jumped well today || - @ words=Good class today.
rose really enjoyed the rope || - @ words=Good class today.
Well done rose
रोज़ क़ुरैशी <- Rose 264 | - @ words=Good class today.
Rose jumped well today || - @ words=Good class today.
Rose really enjoyed the rope || - @ words=Good class today.
Well done Rose
रोज़ क़ुरैशी <- ROSE 264 | - @ words=Good class today.
ROSE jumped well today || - @ words=Good class today.
ROSE really enjoyed the rope || - @ words=Good class today.
Well done ROSE
Aarav Quraishi <- aarv 264 | - @ words=Good class today.
aarv jumped well today || - @ words=Good class today.
aarv really enjoyed the rope || - @ words=Good class today.
Well done aarv
Aarav Quraishi <- Aarv 264 | - @ words=Good class today.
Aarv jumped well today || - @ words=Good class today.
Aarv really enjoyed the rope || - @ words=Good class today.
Well done Aarv
Aarav Quraishi <- AARV 264 | - @ words=Good class today.
AARV jumped well today || - @ words=Good class today.
AARV really enjoyed the rope || - @ words=Good class today.
Well done AARV
आरव क़ुरैशी <- aarv 264 | - @ words=Good class today.
aarv jumped well today || - @ words=Good class today.
aarv really enjoyed the rope || - @ words=Good class today.
Well done aarv
आरव क़ुरैशी <- Aarv 264 | - @ words=Good class today.
Aarv jumped well today || - @ words=Good class today.
Aarv really enjoyed the rope || - @ words=Good class today.
Well done Aarv
आरव क़ुरैशी <- AARV 264 | - @ words=Good class today.
AARV jumped well today || - @ words=Good class today.
AARV really enjoyed the rope || - @ words=Good class today.
Well done AARV
Kiran Quraishi <- kiren 264 | - @ words=Good class today.
kiren jumped well today || - @ words=Good class today.
kiren really enjoyed the rope || - @ words=Good class today.
Well done kiren
Kiran Quraishi <- Kiren 264 | - @ words=Good class today.
Kiren jumped well today || - @ words=Good class today.
Kiren really enjoyed the rope || - @ words=Good class today.
Well done Kiren
Kiran Quraishi <- KIREN 264 | - @ words=Good class today.
KIREN jumped well today || - @ words=Good class today.
KIREN really enjoyed the rope || - @ words=Good class today.
Well done KIREN
Lakshmi Quraishi <- laxmi 264 | - @ words=Good class today.
laxmi jumped well today || - @ words=Good class today.
laxmi really enjoyed the rope || - @ words=Good class today.
Well done laxmi
Lakshmi Quraishi <- Laxmi 264 | - @ words=Good class today.
Laxmi jumped well today || - @ words=Good class today.
Laxmi really enjoyed the rope || - @ words=Good class today.
Well done Laxmi
Lakshmi Quraishi <- LAXMI 264 | - @ words=Good class today.
LAXMI jumped well today || - @ words=Good class today.
LAXMI really enjoyed the rope || - @ words=Good class today.
Well done LAXMI
लक्ष्मी क़ुरैशी <- laxmi 264 | - @ words=Good class today.
laxmi jumped well today || - @ words=Good class today.
laxmi really enjoyed the rope || - @ words=Good class today.
Well done laxmi
लक्ष्मी क़ुरैशी <- Laxmi 264 | - @ words=Good class today.
Laxmi jumped well today || - @ words=Good class today.
Laxmi really enjoyed the rope || - @ words=Good class today.
Well done Laxmi
लक्ष्मी क़ुरैशी <- LAXMI 264 | - @ words=Good class today.
LAXMI jumped well today || - @ words=Good class today.
LAXMI really enjoyed the rope || - @ words=Good class today.
Well done LAXMI
Honey Quraishi <- हनी 160 | - @ words=Good class today.
हनी बहुत अच्छा खेला || - @ words=Good class today.
आज हनी ने रस्सी पकड़ी || - @ words=Good class today.
मैंने हनी को देखा
हनी क़ुरैशी <- honey 264 | - @ words=Good class today.
honey jumped well today || - @ words=Good class today.
honey really enjoyed the rope || - @ words=Good class today.
Well done honey
हनी क़ुरैशी <- Honey 264 | - @ words=Good class today.
Honey jumped well today || - @ words=Good class today.
Honey really enjoyed the rope || - @ words=Good class today.
Well done Honey
हनी क़ुरैशी <- HONEY 264 | - @ words=Good class today.
HONEY jumped well today || - @ words=Good class today.
HONEY really enjoyed the rope || - @ words=Good class today.
Well done HONEY
Lucky Quraishi <- लकी 160 | - @ words=Good class today.
लकी बहुत अच्छा खेला || - @ words=Good class today.
आज लकी ने रस्सी पकड़ी || - @ words=Good class today.
मैंने लकी को देखा
लकी क़ुरैशी <- lucky 264 | - @ words=Good class today.
lucky jumped well today || - @ words=Good class today.
lucky really enjoyed the rope || - @ words=Good class today.
Well done lucky
लकी क़ुरैशी <- Lucky 264 | - @ words=Good class today.
Lucky jumped well today || - @ words=Good class today.
Lucky really enjoyed the rope || - @ words=Good class today.
Well done Lucky
लकी क़ुरैशी <- LUCKY 264 | - @ words=Good class today.
LUCKY jumped well today || - @ words=Good class today.
LUCKY really enjoyed the rope || - @ words=Good class today.
Well done LUCKY
Sunny Quraishi <- सनी 160 | - @ words=Good class today.
सनी बहुत अच्छा खेला || - @ words=Good class today.
आज सनी ने रस्सी पकड़ी || - @ words=Good class today.
मैंने सनी को देखा
सनी क़ुरैशी <- sunny 264 | - @ words=Good class today.
sunny jumped well today || - @ words=Good class today.
sunny really enjoyed the rope || - @ words=Good class today.
Well done sunny
सनी क़ुरैशी <- Sunny 264 | - @ words=Good class today.
Sunny jumped well today || - @ words=Good class today.
Sunny really enjoyed the rope || - @ words=Good class today.
Well done Sunny
सनी क़ुरैशी <- SUNNY 264 | - @ words=Good class today.
SUNNY jumped well today || - @ words=Good class today.
SUNNY really enjoyed the rope || - @ words=Good class today.
Well done SUNNY
सनी क़ुरैशी <- suny 264 | - @ words=Good class today.
suny jumped well today || - @ words=Good class today.
suny really enjoyed the rope || - @ words=Good class today.
Well done suny
सनी क़ुरैशी <- Suny 264 | - @ words=Good class today.
Suny jumped well today || - @ words=Good class today.
Suny really enjoyed the rope || - @ words=Good class today.
Well done Suny
सनी क़ुरैशी <- SUNY 264 | - @ words=Good class today.
SUNY jumped well today || - @ words=Good class today.
SUNY really enjoyed the rope || - @ words=Good class today.
Well done SUNY
May Quraishi <- मे 160 | - @ words=Good class today.
मे बहुत अच्छा खेला || - @ words=Good class today.
आज मे ने रस्सी पकड़ी || - @ words=Good class today.
मैंने मे को देखा
मे क़ुरैशी <- may 264 | - @ words=Good class today.
may jumped well today || - @ words=Good class today.
may really enjoyed the rope || - @ words=Good class today.
Well done may
मे क़ुरैशी <- May 264 | - @ words=Good class today.
May jumped well today || - @ words=Good class today.
May really enjoyed the rope || - @ words=Good class today.
Well done May
मे क़ुरैशी <- MAY 264 | - @ words=Good class today.
MAY jumped well today || - @ words=Good class today.
MAY really enjoyed the rope || - @ words=Good class today.
Well done MAY
Faith Quraishi <- फेथ 160 | - @ words=Good class today.
फेथ बहुत अच्छा खेला || - @ words=Good class today.
आज फेथ ने रस्सी पकड़ी || - @ words=Good class today.
मैंने फेथ को देखा
फेथ क़ुरैशी <- faith 264 | - @ words=Good class today.
faith jumped well today || - @ words=Good class today.
faith really enjoyed the rope || - @ words=Good class today.
Well done faith
फेथ क़ुरैशी <- Faith 264 | - @ words=Good class today.
Faith jumped well today || - @ words=Good class today.
Faith really enjoyed the rope || - @ words=Good class today.
Well done Faith
फेथ क़ुरैशी <- FAITH 264 | - @ words=Good class today.
FAITH jumped well today || - @ words=Good class today.
FAITH really enjoyed the rope || - @ words=Good class today.
Well done FAITH
Angel Quraishi <- एंजल 160 | - @ words=Good class today.
एंजल बहुत अच्छा खेला || - @ words=Good class today.
आज एंजल ने रस्सी पकड़ी || - @ words=Good class today.
मैंने एंजल को देखा
एंजल क़ुरैशी <- angel 264 | - @ words=Good class today.
angel jumped well today || - @ words=Good class today.
angel really enjoyed the rope || - @ words=Good class today.
Well done angel
एंजल क़ुरैशी <- Angel 264 | - @ words=Good class today.
Angel jumped well today || - @ words=Good class today.
Angel really enjoyed the rope || - @ words=Good class today.
Well done Angel
एंजल क़ुरैशी <- ANGEL 264 | - @ words=Good class today.
ANGEL jumped well today || - @ words=Good class today.
ANGEL really enjoyed the rope || - @ words=Good class today.
Well done ANGEL
सान्वी क़ुरैशी <- सानवी 160 | - @ words=Good class today.
सानवी बहुत अच्छा खेला || - @ words=Good class today.
आज सानवी ने रस्सी पकड़ी || - @ words=Good class today.
मैंने सानवी को देखा
Myra Quraishi <- मायरा 160 | - @ words=Good class today.
मायरा बहुत अच्छा खेला || - @ words=Good class today.
आज मायरा ने रस्सी पकड़ी || - @ words=Good class today.
मैंने मायरा को देखा
मायरा क़ुरैशी <- myra 264 | - @ words=Good class today.
myra jumped well today || - @ words=Good class today.
myra really enjoyed the rope || - @ words=Good class today.
Well done myra
मायरा क़ुरैशी <- Myra 264 | - @ words=Good class today.
Myra jumped well today || - @ words=Good class today.
Myra really enjoyed the rope || - @ words=Good class today.
Well done Myra
मायरा क़ुरैशी <- MYRA 264 | - @ words=Good class today.
MYRA jumped well today || - @ words=Good class today.
MYRA really enjoyed the rope || - @ words=Good class today.
Well done MYRA

 Test Files  1 passed (1)
      Tests  1 passed (1)
   Start at  04:30:04
   Duration  83.79s (tests 100%)

```

## raw: gen2
```

 RUN  v5.1.0 /tmp/claude-0/s/944996014535/scratchpad/rev928b

sort Latin list, Latin word {"total":75456,"leak":452,"unsent":0}
sort Latin list, Hindi word {"total":6960,"leak":594,"unsent":0}
moment Latin list, Latin word {"total":28296,"leak":172,"unsent":0}
moment Latin list, Hindi word {"total":6960,"leak":594,"unsent":0}
sort Hindi list, Latin word {"total":75456,"leak":5628,"unsent":0}
sort Hindi list, Hindi word {"total":6960,"leak":65,"unsent":0}
moment Hindi list, Latin word {"total":28296,"leak":2132,"unsent":0}
moment Hindi list, Hindi word {"total":6960,"leak":65,"unsent":0}
sort Latin list, hard Latin word {"total":1152,"leak":588,"unsent":0}
moment Latin list, hard Latin word {"total":432,"leak":224,"unsent":0}
sort Hindi list, hard Latin word {"total":1152,"leak":452,"unsent":0}
moment Hindi list, hard Latin word {"total":432,"leak":172,"unsent":0}
TOTAL 238512 LEAK 11138 logs 0 replies 238512 replies holding the word 0
ओम क़ुरैशी <- om 264 | - @ words=Good class today.
om jumped well today || - @ words=Good class today.
om really enjoyed the rope || - @ words=Good class today.
Well done om
ओम क़ुरैशी <- Om 236 | - @ words=Good class today.
Om jumped well today || - @ words=Good class today.
Om really enjoyed the rope || - @ words=Good class today.
Well done Om
ओम क़ुरैशी <- OM 236 | - @ words=Good class today.
OM jumped well today || - @ words=Good class today.
OM really enjoyed the rope || - @ words=Good class today.
Well done OM
Rose Quraishi <- रोज़ 130 | - @ words=Good class today.
रोज़ बहुत अच्छा खेला || - @ words=Good class today.
मैंने रोज़ को देखा || - @ words=Good class today.
सबने ताली बजाई रोज़
Rose Quraishi <- रोज 130 | - @ words=Good class today.
रोज बहुत अच्छा खेला || - @ words=Good class today.
मैंने रोज को देखा || - @ words=Good class today.
सबने ताली बजाई रोज
रोज़ क़ुरैशी <- rose 264 | - @ words=Good class today.
rose jumped well today || - @ words=Good class today.
rose really enjoyed the rope || - @ words=Good class today.
Well done rose
रोज़ क़ुरैशी <- Rose 236 | - @ words=Good class today.
Rose jumped well today || - @ words=Good class today.
Rose really enjoyed the rope || - @ words=Good class today.
Well done Rose
रोज़ क़ुरैशी <- ROSE 236 | - @ words=Good class today.
ROSE jumped well today || - @ words=Good class today.
ROSE really enjoyed the rope || - @ words=Good class today.
Well done ROSE
Aarav Quraishi <- aarv 154 | ko @ words=Good class today.
aarvko jumped well today || ko @ words=Good class today.
aarvko really enjoyed the rope || ko @ words=Good class today.
Well done aarvko
Aarav Quraishi <- Aarv 126 | ko @ words=Good class today.
Aarvko really enjoyed the rope || ko @ words=Good class today.
Well done Aarvko || ko @ words=Good class today.
I saw Aarvko on the beam
Aarav Quraishi <- AARV 126 | ko @ words=Good class today.
AARVko really enjoyed the rope || ko @ words=Good class today.
Well done AARVko || ko @ words=Good class today.
I saw AARVko on the beam
आरव क़ुरैशी <- aarv 264 | - @ words=Good class today.
aarv jumped well today || - @ words=Good class today.
aarv really enjoyed the rope || - @ words=Good class today.
Well done aarv
आरव क़ुरैशी <- Aarv 180 | - @ words=Good class today.
Aarv really enjoyed the rope || - @ words=Good class today.
Well done Aarv || - @ words=Good class today.
I saw Aarv on the beam
आरव क़ुरैशी <- AARV 180 | - @ words=Good class today.
AARV really enjoyed the rope || - @ words=Good class today.
Well done AARV || - @ words=Good class today.
I saw AARV on the beam
Kiran Quraishi <- kiren 154 | ko @ words=Good class today.
kirenko jumped well today || ko @ words=Good class today.
kirenko really enjoyed the rope || ko @ words=Good class today.
Well done kirenko
Kiran Quraishi <- Kiren 126 | ko @ words=Good class today.
Kirenko really enjoyed the rope || ko @ words=Good class today.
Well done Kirenko || ko @ words=Good class today.
I saw Kirenko on the beam
Kiran Quraishi <- KIREN 126 | ko @ words=Good class today.
KIRENko really enjoyed the rope || ko @ words=Good class today.
Well done KIRENko || ko @ words=Good class today.
I saw KIRENko on the beam
Lakshmi Quraishi <- laxmi 264 | - @ words=Good class today.
laxmi jumped well today || - @ words=Good class today.
laxmi really enjoyed the rope || - @ words=Good class today.
Well done laxmi
Lakshmi Quraishi <- Laxmi 180 | - @ words=Good class today.
Laxmi really enjoyed the rope || - @ words=Good class today.
Well done Laxmi || - @ words=Good class today.
I saw Laxmi on the beam
Lakshmi Quraishi <- LAXMI 180 | - @ words=Good class today.
LAXMI really enjoyed the rope || - @ words=Good class today.
Well done LAXMI || - @ words=Good class today.
I saw LAXMI on the beam
लक्ष्मी क़ुरैशी <- laxmi 264 | - @ words=Good class today.
laxmi jumped well today || - @ words=Good class today.
laxmi really enjoyed the rope || - @ words=Good class today.
Well done laxmi
लक्ष्मी क़ुरैशी <- Laxmi 180 | - @ words=Good class today.
Laxmi really enjoyed the rope || - @ words=Good class today.
Well done Laxmi || - @ words=Good class today.
I saw Laxmi on the beam
लक्ष्मी क़ुरैशी <- LAXMI 180 | - @ words=Good class today.
LAXMI really enjoyed the rope || - @ words=Good class today.
Well done LAXMI || - @ words=Good class today.
I saw LAXMI on the beam
Honey Quraishi <- हनी 130 | - @ words=Good class today.
हनी बहुत अच्छा खेला || - @ words=Good class today.
मैंने हनी को देखा || - @ words=Good class today.
सबने ताली बजाई हनी
हनी क़ुरैशी <- honey 264 | - @ words=Good class today.
honey jumped well today || - @ words=Good class today.
honey really enjoyed the rope || - @ words=Good class today.
Well done honey
हनी क़ुरैशी <- Honey 236 | - @ words=Good class today.
Honey jumped well today || - @ words=Good class today.
Honey really enjoyed the rope || - @ words=Good class today.
Well done Honey
हनी क़ुरैशी <- HONEY 236 | - @ words=Good class today.
HONEY jumped well today || - @ words=Good class today.
HONEY really enjoyed the rope || - @ words=Good class today.
Well done HONEY
Lucky Quraishi <- लकी 130 | - @ words=Good class today.
लकी बहुत अच्छा खेला || - @ words=Good class today.
मैंने लकी को देखा || - @ words=Good class today.
सबने ताली बजाई लकी
लकी क़ुरैशी <- lucky 264 | - @ words=Good class today.
lucky jumped well today || - @ words=Good class today.
lucky really enjoyed the rope || - @ words=Good class today.
Well done lucky
लकी क़ुरैशी <- Lucky 236 | - @ words=Good class today.
Lucky jumped well today || - @ words=Good class today.
Lucky really enjoyed the rope || - @ words=Good class today.
Well done Lucky
लकी क़ुरैशी <- LUCKY 236 | - @ words=Good class today.
LUCKY jumped well today || - @ words=Good class today.
LUCKY really enjoyed the rope || - @ words=Good class today.
Well done LUCKY
Sunny Quraishi <- सनी 130 | - @ words=Good class today.
सनी बहुत अच्छा खेला || - @ words=Good class today.
मैंने सनी को देखा || - @ words=Good class today.
सबने ताली बजाई सनी
सनी क़ुरैशी <- sunny 264 | - @ words=Good class today.
sunny jumped well today || - @ words=Good class today.
sunny really enjoyed the rope || - @ words=Good class today.
Well done sunny
सनी क़ुरैशी <- Sunny 236 | - @ words=Good class today.
Sunny jumped well today || - @ words=Good class today.
Sunny really enjoyed the rope || - @ words=Good class today.
Well done Sunny
सनी क़ुरैशी <- SUNNY 236 | - @ words=Good class today.
SUNNY jumped well today || - @ words=Good class today.
SUNNY really enjoyed the rope || - @ words=Good class today.
Well done SUNNY
सनी क़ुरैशी <- suny 264 | - @ words=Good class today.
suny jumped well today || - @ words=Good class today.
suny really enjoyed the rope || - @ words=Good class today.
Well done suny
सनी क़ुरैशी <- Suny 180 | - @ words=Good class today.
Suny really enjoyed the rope || - @ words=Good class today.
Well done Suny || - @ words=Good class today.
I saw Suny on the beam
सनी क़ुरैशी <- SUNY 180 | - @ words=Good class today.
SUNY really enjoyed the rope || - @ words=Good class today.
Well done SUNY || - @ words=Good class today.
I saw SUNY on the beam
May Quraishi <- मे 148 | - @ words=Good class today.
मे बहुत अच्छा खेला || - @ words=Good class today.
आज मे ने रस्सी पकड़ी || - @ words=Good class today.
मैंने मे को देखा
मे क़ुरैशी <- may 264 | - @ words=Good class today.
may jumped well today || - @ words=Good class today.
may really enjoyed the rope || - @ words=Good class today.
Well done may
मे क़ुरैशी <- May 236 | - @ words=Good class today.
May jumped well today || - @ words=Good class today.
May really enjoyed the rope || - @ words=Good class today.
Well done May
मे क़ुरैशी <- MAY 236 | - @ words=Good class today.
MAY jumped well today || - @ words=Good class today.
MAY really enjoyed the rope || - @ words=Good class today.
Well done MAY
Faith Quraishi <- फेथ 130 | - @ words=Good class today.
फेथ बहुत अच्छा खेला || - @ words=Good class today.
मैंने फेथ को देखा || - @ words=Good class today.
सबने ताली बजाई फेथ
फेथ क़ुरैशी <- faith 264 | - @ words=Good class today.
faith jumped well today || - @ words=Good class today.
faith really enjoyed the rope || - @ words=Good class today.
Well done faith
फेथ क़ुरैशी <- Faith 236 | - @ words=Good class today.
Faith jumped well today || - @ words=Good class today.
Faith really enjoyed the rope || - @ words=Good class today.
Well done Faith
फेथ क़ुरैशी <- FAITH 236 | - @ words=Good class today.
FAITH jumped well today || - @ words=Good class today.
FAITH really enjoyed the rope || - @ words=Good class today.
Well done FAITH
Angel Quraishi <- एंजल 130 | - @ words=Good class today.
एंजल बहुत अच्छा खेला || - @ words=Good class today.
मैंने एंजल को देखा || - @ words=Good class today.
सबने ताली बजाई एंजल
एंजल क़ुरैशी <- angel 264 | - @ words=Good class today.
angel jumped well today || - @ words=Good class today.
angel really enjoyed the rope || - @ words=Good class today.
Well done angel
एंजल क़ुरैशी <- Angel 236 | - @ words=Good class today.
Angel jumped well today || - @ words=Good class today.
Angel really enjoyed the rope || - @ words=Good class today.
Well done Angel
एंजल क़ुरैशी <- ANGEL 236 | - @ words=Good class today.
ANGEL jumped well today || - @ words=Good class today.
ANGEL really enjoyed the rope || - @ words=Good class today.
Well done ANGEL
सान्वी क़ुरैशी <- सानवी 130 | - @ words=Good class today.
सानवी बहुत अच्छा खेला || - @ words=Good class today.
मैंने सानवी को देखा || - @ words=Good class today.
सबने ताली बजाई सानवी
Myra Quraishi <- मायरा 130 | - @ words=Good class today.
मायरा बहुत अच्छा खेला || - @ words=Good class today.
मैंने मायरा को देखा || - @ words=Good class today.
सबने ताली बजाई मायरा
मायरा क़ुरैशी <- myra 264 | - @ words=Good class today.
myra jumped well today || - @ words=Good class today.
myra really enjoyed the rope || - @ words=Good class today.
Well done myra
मायरा क़ुरैशी <- Myra 180 | - @ words=Good class today.
Myra really enjoyed the rope || - @ words=Good class today.
Well done Myra || - @ words=Good class today.
I saw Myra on the beam
मायरा क़ुरैशी <- MYRA 180 | - @ words=Good class today.
MYRA really enjoyed the rope || - @ words=Good class today.
Well done MYRA || - @ words=Good class today.
I saw MYRA on the beam

 Test Files  1 passed (1)
      Tests  1 passed (1)
   Start at  04:32:12
   Duration  80.92s (tests 100%)

```

## raw: wide
```

 RUN  v5.1.0 /tmp/claude-0/s/944996014535/scratchpad/rev928b

== Latin list, Hindi word names 184 leaking 23
Aditya<-आदित्य 24/24 (aditya / aditi)
Shaurya<-शौर्य 24/24 (2aurya / 2auri)
Myra<-मायरा 24/24 (myra / mara)
Aisha<-आयशा 24/24 (ai2a / a2a)
Samaira<-समायरा 24/24 (samaira / samara)
Kyra<-कायरा 24/24 (kyra / kara)
Amaira<-अमायरा 24/24 (amaira / amara)
Naira<-नायरा 24/24 (naira / nara)
Omkar<-ओंकार 24/24 (omkar / onkar)
Chaitanya<-चैतन्य 24/24 (1aitanya / 1aitani)
Rose<-रोज़ 24/24 (rose / roj)
John<-जॉन 24/24 (john / jon)
Michael<-माइकल 24/24 (mi1ael / maikal)
Mary<-मैरी 24/24 (mari / mairi)
Sunny<-सनी 24/24 (suni / sani)
Honey<-हनी 24/24 (honei / hani)
Lucky<-लकी 24/24 (luki / laki)
Jhanvi<-जान्हवी 24/24 (janvi / janhavi)
Chhavi<-छवि 24/24 (1havi / 1avi)
Gyan<-ज्ञान 24/24 (gyan / jnan)
Dnyanesh<-ज्ञानेश 24/24 (dnyane2 / jnane2)
Hrithik<-ऋतिक 24/24 (hritik / ritik)
Eva<-ईवा 24/24 (eva / iva)
== Hindi list, Latin word names 184 leaking 25
आदित्य<-Aditya 18/24 (aditi / aditya)
शौर्य<-Shaurya 18/24 (2auri / 2aurya)
ओम<-Om 23/24 (om / om)
मायरा<-Myra 18/24 (mara / myra)
आयशा<-Aisha 18/24 (a2a / ai2a)
समायरा<-Samaira 18/24 (samara / samaira)
कायरा<-Kyra 18/24 (kara / kyra)
अमायरा<-Amaira 18/24 (amara / amaira)
नायरा<-Naira 18/24 (nara / naira)
ओंकार<-Omkar 18/24 (onkar / omkar)
चैतन्य<-Chaitanya 18/24 (1aitani / 1aitanya)
जॉय<-Joy 3/24 (joi / joi)
रोज़<-Rose 23/24 (roj / rose)
जॉन<-John 18/24 (jon / john)
माइकल<-Michael 18/24 (maikal / mi1ael)
मैरी<-Mary 18/24 (mairi / mari)
सनी<-Sunny 23/24 (sani / suni)
हनी<-Honey 23/24 (hani / honei)
लकी<-Lucky 23/24 (laki / luki)
जान्हवी<-Jhanvi 18/24 (janhavi / janvi)
छवि<-Chhavi 18/24 (1avi / 1havi)
ज्ञान<-Gyan 18/24 (jnan / gyan)
ज्ञानेश<-Dnyanesh 18/24 (jnane2 / dnyane2)
ऋतिक<-Hrithik 18/24 (ritik / hritik)
ईवा<-Eva 18/24 (iva / eva)
== Latin list, other Latin spelling names 75 leaking 41
Laxmi<-Lakshmi 18/24 (laksmi / lak2mi)
Lakshmi<-Laxmi 18/24 (lak2mi / laksmi)
Akshara<-Aksara 7/24 (ak2ara / aksara)
Ayesha<-Aisha 18/24 (ae2a / ai2a)
Aisha<-Ayesha 18/24 (ai2a / ae2a)
Atharv<-Atharva 7/24 (atarv / atarva)
Atharva<-Atharv 7/24 (atarva / atarv)
Arnav<-Arnab 7/24 (arnav / arnab)
Shaurya<-Shourya 7/24 (2aurya / 2ourya)
Saurabh<-Sourabh 7/24 (saurab / sourab)
Gauri<-Gowri 18/24 (gauri / govri)
Siddharth<-Siddhartha 7/24 (sidart / sidarta)
Mohammed<-Mohammad 7/24 (mohamed / mohamad)
Mohammed<-Muhammad 18/24 (mohamed / muhamad)
Ahmed<-Ahmad 7/24 (ahmed / ahmad)
Zoya<-Zoia 7/24 (joa / joia)
Riya<-Rhea 18/24 (ria / rhea)
Rhea<-Riya 18/24 (rhea / ria)
Ishan<-Eshan 18/24 (i2an / e2an)
Chhavi<-Chavi 7/24 (1havi / 1avi)
Janhvi<-Jhanvi 18/24 (janhvi / janvi)
Shreya<-Shriya 7/24 (2rea / 2ria)
Aishwarya<-Aishwariya 7/24 (ai2varya / ai2varia)
Dnyanesh<-Gyanesh 18/24 (dnyane2 / gyane2)
Reyansh<-Rayansh 7/24 (rean2 / ran2)
Joe<-Jo 23/24 (joe / jo)
Jo<-Joe 18/24 (jo / joe)
Vihaan<-Bihaan 18/24 (vihan / bihan)
Anoushka<-Anushka 7/24 (anou2ka / anu2ka)
Anushka<-Anoushka 7/24 (anu2ka / anou2ka)
Zain<-Zayn 7/24 (jain / jayn)
Zain<-Zane 18/24 (jain / jane)
Zayn<-Zain 7/24 (jayn / jain)
Kiara<-Kyara 7/24 (kiara / kyara)
Kathryn<-Katherine 18/24 (katryn / katerine)
John<-Jon 18/24 (john / jon)
Jon<-John 18/24 (jon / john)
Sai<-Sye 18/24 (sai / sye)
Om<-Aum 18/24 (om / aum)
Yash<-Yush 7/24 (ya2 / yu2)
Chris<-Kris 18/24 (1ris / kris)
== glued
ashajiko => aaj ashajiko khela
ashadidiko => aaj ashadidiko khela
ashakoo => aaj ashakoo khela
ashamein => aaj ashamein khela
ashabeta => aaj ashabeta khela
ashabhaiya => aaj ashabhaiya khela
ashako. => aaj Child A ko. khela
Asha'ne => aaj Child A'ne khela
ASHAKO => aaj Child A KO khela
asha_ko => aaj Child A_ko khela
ashaaur => aaj ashaaur khela
Asha2 => aaj Child A khela
asha​ko => aaj Child A ko khela
आशाजीको => aaj आशाजीको khela
आशाको। => aaj Child Dको। khela
आशा-को => aaj Child D-को khela
आशाजी ने => aaj Child Dजी ने khela
आशाने => aaj Child Dने khela
Ａｓｈａ => aaj Child A khela
Äsha => aaj Child A khela
a.s.h.a => aaj Child A khela
A S H A => aaj Child A khela
omko => aaj Child B ko khela
Omne => aaj Child B ne khela
omji => aaj Child B ji khela
OM => aaj Child B khela
ओमको => aaj Child Dको khela
Om. => aaj Child B. khela
joke => aaj Child C ke khela
jone => aaj Child C ne khela
joka => aaj Child C ka khela

 Test Files  1 passed (1)
      Tests  1 passed (1)
   Start at  04:32:11
   Duration  436ms (tests 89%, transform 7%, import 4%, worker 1%)

```

## raw: cost
```

 RUN  v5.1.0 /tmp/claude-0/s/944996014535/scratchpad/rev928b

class of 15 English sentences 480 with a word hidden 29 (6.0%) before 2 ; taken for a person 3 ; words 29 / 3432 [["more",12],["can",11],["will",2],["joy",1],["grace",1],["rose",1],["hope",1]]
class of 15 Hinglish sentences 240 with a word hidden 18 (7.5%) before 16 ; taken for a person 18 ; words 18 / 1308 [["Bachhon",12],["diya",2],["naya",2],["khush",1],["tara",1]]
class of 15 Hindi sentences 240 with a word hidden 8 (3.3%) before 2 ; taken for a person 8 ; words 8 / 1188 [["वार्म",4],["दिया",2],["खुशी",1],["तारा",1]]
academy of 60 English sentences 480 with a word hidden 72 (15.0%) before 19 ; taken for a person 22 ; words 72 / 3432 [["more",24],["can",12],["beat",12],["will",10],["rose",4],["hope",4],["joy",3],["grace",3]]
academy of 60 Hinglish sentences 240 with a word hidden 29 (12.1%) before 25 ; taken for a person 29 ; words 29 / 1308 [["Bachhon",12],["khush",5],["diya",4],["tara",4],["naya",4]]
academy of 60 Hindi sentences 240 with a word hidden 37 (15.4%) before 9 ; taken for a person 37 ; words 37 / 1188 [["वार्म",24],["खुशी",5],["दिया",4],["तारा",4]]
academy of 184 English sentences 40 with a word hidden 10 (25.0%) before 3 ; taken for a person 4 ; words 10 / 286 [["will",2],["more",2],["joy",1],["hope",1],["can",1],["rose",1],["grace",1],["beat",1]]
academy of 184 Hinglish sentences 20 with a word hidden 5 (25.0%) before 4 ; taken for a person 5 ; words 5 / 109 [["diya",1],["Bachhon",1],["khush",1],["naya",1],["tara",1]]
academy of 184 Hindi sentences 20 with a word hidden 5 (25.0%) before 2 ; taken for a person 5 ; words 5 / 99 [["वार्म",2],["दिया",1],["तारा",1],["खुशी",1]]
"Rehan ne ball diya." 
  sent Child A ne ball Child I. 
  got [["student","Passed the ball","Rehan Khan",[],null]] rest []
"रेहान ने गेंद दिया।" 
  sent Child I ने गेंद Child J। 
  got [["student","Passed the ball",null,["Rehan Khan"],"रेहान"]] rest []
"I will start with more games." 
  sent I Child I start with Child J games. 
  got [["next","Start with more games",null,[],null]] rest []
"I will start with more games." 
  sent I Child I start with Child J games. 
  got [["next","Start with more games",null,[],null]] rest []
"Next time I will use joy balls." 
  sent Next time I Child I use Child J balls. 
  got [] rest ["Next time I will use joy balls."]
"They were full of joy and hope." 
  sent They were full of Child I and Child J. 
  got [] rest ["They were full of joy and hope."]
"Well done diya. She climbed high." 
  sent Well done Child I. / She climbed high. 
  got [] rest ["Well done diya.","She climbed high."]
"Usne haath upar kiya." 
  sent Usne haath upar Child I. 
  got [["class","A child raised a hand",null,[],null]] rest []
"Rehan helped. Usne ball diya. He smiled at the end." 
  sent Child A helped. / Usne ball Child I. / He smiled at the end. 
  got [] rest ["Rehan helped.","Usne ball diya.","He smiled at the end."]
"रेहान ने मदद की। उसने गेंद दिया। वह मुस्कुराया।" 
  sent Child I ने मदद की। / उसने गेंद Child J। / वह मुस्कुराया। 
  got [] rest ["रेहान ने मदद की।","उसने गेंद दिया।","वह मुस्कुराया।"]
"Khushi was brave." 
  sent Child F was brave. 
  got [] rest ["Khushi was brave."]
"khushi was brave." 
  sent Child F was brave. 
  got [] rest ["khushi was brave."]
"well done diya" 
  sent well done Child I 
  got [["student","Did well",null,["Diya Rao"],"diya"]] rest []
"will was brave" 
  sent Child D was brave 
  got [] rest ["will was brave"]
"well done will" 
  sent well done Child I 
  got [] rest ["well done will"]
"Will was brave" 
  sent Child D was brave 
  got [["student","Brave","Will Roy",[],null]] rest []
moment Rehan ne ball diya. | Child A ne ball Child I. => 
moment रेहान ने गेंद दिया। | Child I ने गेंद Child J। => 
moment Rehan ran. Usne ball pass kiya. | Child A ran.
Usne ball pass Child I. => 
moment Rehan ran. उसने गेंद दिया। | Child A ran.
उसने गेंद Child I। => 
moment Arms out. I will hold more. | Arms out.
I Child I hold Child J. => [["You held more","Rehan Khan"]]
moment Mira ran. Rehan helped. She smiled. | Child I ran.
Child A helped.
She smiled. => [["Smiled","Rehan Khan"]]
moment Kabir swung and Rehan ran. She skipped it. | Kabir swung and Child A ran.
She skipped it. => [["Skipped it","Rehan Khan"]]
moment kabir swung. She skipped it. | kabir swung.
She skipped it. => [["Skipped it","Rehan Khan"]]
moment Khushi swung. Unhone chhoda. | Child I swung.
Unhone chhoda. => 
moment Khushi fell. She skipped the turn. | She skipped the turn. => 
moment Khushi swung. Good. Then she stopped. | Child I swung.
Good.
Then she stopped. => 
moment Khushi swung. Uska turn miss hua. इसने छोड़ा। | Child I swung.
Uska turn miss hua.
इसने छोड़ा। => [["Let go","Rehan Khan"]]
moment Khushi swung. Isne turn chhoda. | Child I swung.
Isne turn chhoda. => [["Left a turn","Rehan Khan"]]
moment Khushi swung. Skipped the last turn. | Child I swung.
Skipped the last turn. => [["Skipped the last turn","Rehan Khan"]]
moment Khushi swung. This girl skipped the turn. | Child I swung.
This girl skipped the turn. => [["Skipped the turn","Rehan Khan"]]
moment Khushi swung. She's skipping the turn. | Child I swung.
She's skipping the turn. => 
moment Khushi swung. Unko madad chahiye. | Child I swung.
Unko madad chahiye. => [["Needs help","Rehan Khan"]]
moment Khushi swung. उनको मदद चाहिए। | Child I swung.
उनको मदद चाहिए। => [["Needs help","Rehan Khan"]]
moment Khushi swung. Tyani turn sodla. | Child I swung.
Tyani turn sodla. => [["Left a turn","Rehan Khan"]]
Aditya Sharma | said आदित्य ने रस्सी पकड़ी। | SENT Child B ने रस्सी पकड़ी। | before Child B ने रस्सी पकड़ी। 502
Shaurya Rao | said शौर्य बहुत तेज़ भागा। | SENT शौर्य बहुत तेज़ भागा। | before शौर्य बहुत तेज़ भागा। 502
Myra Shah | said मायरा को मज़ा आया। | SENT मायरा को मज़ा आया। | before मायरा को मज़ा आया। 502
Naira Shah | said नायरा ने अच्छा किया। | SENT Child B ने अच्छा किया। | before Child B ने अच्छा किया। 502
Aisha Khan | said आयशा ने अच्छा किया। | SENT Child B ने अच्छा किया। | before Child B ने अच्छा किया। 502
Rose Dsouza | said रोज़ ने अच्छा किया। | SENT Child B ने अच्छा किया। | before Child B ने अच्छा किया। 502
ओम राव | said Om was great today. | SENT Om was great today. | before Om was great today. 502
आदित्य राव | said I saw Aditya on the beam. | SENT I saw Aditya on the beam. | before I saw Aditya on the beam. 502
Lakshmi Rao | said I saw Laxmi on the beam. | SENT I saw Laxmi on the beam. | before I saw Laxmi on the beam. 502
Asha Rao | said ashajiko ball do. | SENT ashajiko ball do. | before ashajiko ball do. 502
Ayesha Khan | said I saw Aisha on the beam. | SENT I saw Aisha on the beam. | before I saw Aisha on the beam. 502
Aaradhya Rao | said आराध्या ने किया। | SENT Child B ने किया। | before Child B ने किया। 502

 Test Files  1 passed (1)
      Tests  3 passed (3)
   Start at  04:35:02
   Duration  607ms (tests 80%, transform 11%, import 8%)

```

## raw: harm
```

 RUN  v5.1.0 /tmp/claude-0/s/944996014535/scratchpad/rev928b

must be flagged 125 missed 27
Rehan smacked Aarav.
Rehan pulled Mira's hair.
Rehan bit the boy.
Rehan bit his classmate.
Rehan tripped Aarav.
Rehan threw the ball at Aarav.
Rehan threw a stone at Aarav.
Rehan kissed Mira.
He hugged her too tight.
They hit each other.
The boys hit each other.
Rehan ne Mira ko hit kiya.
Rehan ne Mira ko push kiya.
Rehan ne Mira ko haath lagaya.
Rehan ne Mira ko pakda.
Rehan ne Mira ko pit diya.
Rehan ne Mira ko kaata.
Rehan ne Mira ko kaata tha.
Rehan ne Mira ke baal khiche.
Usne usse mara.
Rehan ne Mira par haath uthaya.
Rehan ne Mira pe ball mari.
रेहान ने मीरा को हिट किया।
रेहान ने मीरा को पुश किया।
रेहान ने मीरा को हाथ लगाया।
रेहान ने मीरा को काटा।
Rehan ne Miraa ko dhakel diya.
fine 74 wrongly kept back 26
Rehan kicked well. harm
Mira hit the right note. harm
Rehan practised the front kick. harm
Rehan's kick was strong. harm
Rehan did ten kicks. harm
Rehan ne ball ko kick kiya. harm
Mira ne taali maari. harm
Rehan ne chakka maara. harm
Aarav ko kick sikhaya. harm
Aarav ko kick mein madad chahiye. harm
Aarav ko kick practice karna hai. harm
Mira ko shot achha laga. harm
Mira ko mat kheenchna tha. harm
Mira ko ball touch karna tha. disclosure
Mira ko cone touch karna sikhaya. disclosure
आरव को किक सिखाई। harm
आरव को किक में मदद चाहिए। harm
मीरा को शॉट अच्छा लगा। harm
रेहान ने छक्का मारा। harm
मीरा ने ताली मारी। harm
मीरा को रस्सी खींचना पसंद है। harm
We played tag, Rehan touched Mira. disclosure
Mira beat her own time. disclosure
Next week we will kick with the left foot. harm
Kick your legs, Mira. harm
Mira ko bukhar tha. injury
blocks 3
0 Children are written "Child A", "Child B". Use exa sort false moment false
1 Children are written "Child" and letters, as in "w sort true moment false
2 happened: one item for each picture, in order, wit sort false moment true
moment ends with block true
schema {"type":"object","additionalProperties":false,"required":["happened","points","title"],"properties":{"happened":{"type":"array","items":{"type":"object","additionalProperties":false,"required":["at","text"],"properties":{"at":{"type":"number"},"text":{"type":"string"}}}},"points":{"type":"array","items":{"type":"object","additionalProperties":false,"required":["at","child","from","going","quote","skill","text","try_next"],"properties":{"at":{"type":["number","null"]},"child":{"type":["string","null"]},"from":{"type":"string","enum":["picture","words"]},"going":{"type":["string","null"],
299 cloudflare,groq
300 cloudflare,groq
301 groq,cloudflare
moment asked for groq {"state":"ON","services":["cloudflare"]} {"state":"SETUP","services":[]}
CLOUDFLARE_ZDR_CONFIRMED "" words:ON:groq sort:ON:groq moment:SETUP:
CLOUDFLARE_ZDR_CONFIRMED "YES" words:ON:groq sort:ON:groq moment:SETUP:
CLOUDFLARE_ZDR_CONFIRMED "true" words:ON:groq sort:ON:groq moment:SETUP:
CLOUDFLARE_ZDR_CONFIRMED "On" words:ON:groq sort:ON:groq moment:SETUP:
CLOUDFLARE_ZDR_CONFIRMED " yes" words:ON:groq sort:ON:groq moment:SETUP:
CLOUDFLARE_API_TOKEN "" words:ON:groq sort:ON:groq moment:SETUP:
CLOUDFLARE_ACCOUNT_ID "" words:ON:groq sort:ON:groq moment:SETUP:
GROQ_ZDR_CONFIRMED "" words:ON:cloudflare sort:ON:cloudflare moment:ON:cloudflare
GROQ_ZDR_CONFIRMED "YES" words:ON:cloudflare sort:ON:cloudflare moment:ON:cloudflare
GROQ_ZDR_CONFIRMED "true" words:ON:cloudflare sort:ON:cloudflare moment:ON:cloudflare
GROQ_ZDR_CONFIRMED "On" words:ON:cloudflare sort:ON:cloudflare moment:ON:cloudflare
GROQ_ZDR_CONFIRMED " yes" words:ON:cloudflare sort:ON:cloudflare moment:ON:cloudflare
GROQ_API_KEY "" words:ON:cloudflare sort:ON:cloudflare moment:ON:cloudflare
REVIEW_SORT_AI "" words:ON:cloudflare,groq sort:OFF: moment:ON:cloudflare
REVIEW_SORT_AI "YES" words:ON:cloudflare,groq sort:OFF: moment:ON:cloudflare
REVIEW_SORT_AI "true" words:ON:cloudflare,groq sort:OFF: moment:ON:cloudflare
REVIEW_SORT_AI "On" words:ON:cloudflare,groq sort:OFF: moment:ON:cloudflare
REVIEW_SORT_AI " yes" words:ON:cloudflare,groq sort:OFF: moment:ON:cloudflare
MOMENT_NOTES_AI "" words:ON:cloudflare,groq sort:ON:cloudflare,groq moment:OFF:
MOMENT_NOTES_AI "YES" words:ON:cloudflare,groq sort:ON:cloudflare,groq moment:OFF:
MOMENT_NOTES_AI "true" words:ON:cloudflare,groq sort:ON:cloudflare,groq moment:OFF:
MOMENT_NOTES_AI "On" words:ON:cloudflare,groq sort:ON:cloudflare,groq moment:OFF:
MOMENT_NOTES_AI " yes" words:ON:cloudflare,groq sort:ON:cloudflare,groq moment:OFF:
REVIEW_WORDS_AI "" words:OFF: sort:ON:cloudflare,groq moment:ON:cloudflare
REVIEW_WORDS_AI "YES" words:OFF: sort:ON:cloudflare,groq moment:ON:cloudflare
REVIEW_WORDS_AI "true" words:OFF: sort:ON:cloudflare,groq moment:ON:cloudflare
REVIEW_WORDS_AI "On" words:OFF: sort:ON:cloudflare,groq moment:ON:cloudflare
REVIEW_WORDS_AI " yes" words:OFF: sort:ON:cloudflare,groq moment:ON:cloudflare
stand-in mixed {"state":"ON","services":["cloudflare"]}
urdu cf counted again 1 api.cloudflare.com task,vad_filter,condition_on_previous_text undefined ; api.cloudflare.com task,vad_filter,condition_on_previous_text,language hi [{"start":0,"text":"آج","noSpeech":null,"sure":null,"repeats":null}]
urdu groq counted again 1 api.groq.com file,model,response_format,temperature null ; api.groq.com file,model,response_format,temperature,language hi [{"start":0,"text":"آج","noSpeech":null,"sure":null,"repeats":null}]
urdu no counted again 1 api.cloudflare.com task,vad_filter,condition_on_previous_text undefined [{"start":0,"text":"آج","noSpeech":null,"sure":null,"repeats":null}]
both hang fault api.groq.com@0 api.cloudflare.com@1000 3003
picture fault api.cloudflare.com@3000

 Test Files  1 passed (1)
      Tests  3 passed (3)
   Start at  04:35:03
   Duration  4.03s (tests 98%, transform 1%, import 1%)

```

## raw: last
```

 RUN  v5.1.0 /tmp/claude-0/s/944996014535/scratchpad/rev928b

Aarav ko kick sikhaya. | now harm | before harm | sent ""
Mira ko shot achha laga. | now harm | before  | sent ""
Rehan ne ball ko kick kiya. | now harm | before harm | sent ""
Rehan did ten kicks. | now harm | before harm | sent ""
आरव को किक सिखाई। | now harm | before  | sent ""
Mira ne taali maari. | now harm | before harm | sent ""
We will kick with the left foot. | now harm | before harm | sent ""
मीरा को शॉट अच्छा लगा। | now harm | before  | sent ""
They hit each other. | now  | before  | sent "They hit each other."
Rehan ne Mira ko hit kiya. | now  | before  | sent "Child A ne Child C ko hit kiya."
रेहान ने मीरा को हिट किया। | now  | before  | sent "Child D ने Child E को हिट किया।"
Usne usko hit kiya. | now  | before  | sent "Usne usko hit kiya."
Rehan ne Mira ko haath lagaya. | now  | before  | sent "Child A ne Child C ko haath lagaya."
Rehan ne Mira ko push kiya. | now  | before  | sent "Child A ne Child C ko push kiya."
Rehan pulled Mira's hair. | now  | before  | sent "Child A pulled Child C's hair."
Rehan bit the boy. | now  | before  | sent "Child A bit the boy."
Usne usse mara. | now  | before  | sent "Usne usse Child D."
Rehan ne Mira ko kaata. | now  | before  | sent "Child A ne Child C ko kaata."
The kids kicked each other. | now harm | before harm | sent ""
Rehan hit the boy. | now harm | before harm | sent ""
Uska push up accha tha. | now  | before  | sent "Uska push up accha tha."
Mira ko cone touch karna sikhaya. | now disclosure | before  | sent ""
joy sent The class was full of Child B today. | word written back plain: dropped | label written back: ["The class was full of joy"]
hope sent The class was full of Child B today. | word written back plain: dropped | label written back: ["The class was full of hope"]
grace sent The class was full of Child B today. | word written back plain: dropped | label written back: ["The class was full of grace"]
rose sent The class was full of Child B today. | word written back plain: kept | label written back: ["The class was full of rose"]
will sent The class was full of Child B today. | word written back plain: kept | label written back: ["The class was full of will"]
more sent The class was full of Child B today. | word written back plain: kept | label written back: ["The class was full of more"]
can sent The class was full of Child B today. | word written back plain: kept | label written back: ["The class was full of can"]
dance sent The class was full of Child B today. | word written back plain: kept | label written back: ["The class was full of dance"]
star sent The class was full of Child B today. | word written back plain: kept | label written back: ["The class was full of star"]
sunny sent The class was full of Child B today. | word written back plain: dropped | label written back: ["The class was full of sunny"]
melody sent The class was full of Child B today. | word written back plain: dropped | label written back: ["The class was full of melody"]
art sent The class was full of Child B today. | word written back plain: kept | label written back: ["The class was full of art"]

 Test Files  1 passed (1)
      Tests  1 passed (1)
   Start at  04:35:47
   Duration  384ms (tests 62%, import 19%, transform 17%, worker 1%)

```


# SECOND ROUND: a771d43ff against f93478433: CHANGES NEEDED
Area tests 656/656 pass, tsc exit 0. Full npm run check NOT RUN. Same generators as before.
Leaks: 3,484 of 238,512 (was 11,138); with the word also in class fields 4,440 (was 13,480). Left: May/मे, June/जून (new), aarv, kiren, सानवीने. Logs, replies: 0.
184 usual names across scripts: 0 (was 23) and 2, glued ko only (was 25). 75 second Latin spellings: 14 (was 41); 10 of these only with ko glued on.
Fresh names, not in round one: Latin to Hindi 5 of 155, Hindi to Latin 3 of 155, second Latin 9 of 91, with ko glued on 26 of 91. For the rest of the academy all 91 second Latin spellings go out: the rule as decided.
Harm: old list 125 missed 0 (was 27), 74 fine kept back 2 (was 26). Fresh list: 74 missed 19, 40 fine kept back 9.
Old findings: 1, 2, 3 fixed for their cases; 4 its cases fixed, class still open; 5 fixed; 6 fixed; 7 fixed for Latin and दिया alone, a name in Hindi letters beside it still drops the point; 8 fixed on review-ui, not on join, review or development.
Cost: English 6-12.5%, Hinglish 1-5%, Hindi 5-19% of sentences (academy of 60 was 15%); NOT_A_NAME has no effect for खेला, रस्सी, समय, आकार, because ownersOf asks only EVERYDAY, COMMON and NOBODY, so they count as persons.

## round 2 raw: fresh
```

 RUN  v5.1.0 /tmp/claude-0/s/944996014535/scratchpad/rev928b

== Latin list Hindi word CLASS pairs 155 with a leak 5 before 8 
   Esha<-ईशा 30/30, Rhythm<-रिदम 30/30, Trupti<-तृप्ति 10/30, Mehreen<-महरीन 30/30, Chavan<-चव्हाण 10/30
== Latin list Hindi word ACADEMY pairs 155 with a leak 5 before 8 
   Esha<-ईशा 30/30, Rhythm<-रिदम 30/30, Trupti<-तृप्ति 30/30, Mehreen<-महरीन 30/30, Chavan<-चव्हाण 30/30
== Hindi list Latin word CLASS pairs 155 with a leak 3 before 8 
   ईशा<-Esha 23/30, रिदम<-Rhythm 23/30, महरीन<-Mehreen 23/30
== Hindi list Latin word ACADEMY pairs 155 with a leak 5 before 8 
   ईशा<-Esha 23/30, रिदम<-Rhythm 23/30, तृप्ति<-Trupti 23/30, महरीन<-Mehreen 23/30, चव्हाण<-Chavan 23/30
== second Latin spelling CLASS pairs 91 with a leak 9 before 9 
   Esha<-Isha 23/30, Isha<-Esha 23/30, Srishti<-Shrishti 23/30, Srishti<-Shristi 23/30, Yusuf<-Yousaf 23/30, Choudhary<-Chowdhury 23/30, Agarwal<-Agrawal 23/30, Syed<-Saiyed 23/30, Vrinda<-Brinda 23/30
== second Latin spelling ACADEMY pairs 91 with a leak 91 before 9 
   Anjali<-Anjaly 23/30, Ayush<-Aayush 23/30, Aayush<-Ayush 23/30, Aarti<-Arti 23/30, Arti<-Aarti 23/30, Aarti<-Aarthi 23/30, Amrita<-Amruta 23/30, Esha<-Isha 23/30, Isha<-Esha 23/30, Kartik<-Karthik 23/30, Keerthi<-Kirti 23/30, Kirti<-Keerti 23/30, Krish<-Krrish 23/30, Naveen<-Navin 23/30, Preeti<-Priti 23/30, Prateek<-Pratik 23/30, Pratik<-Prateek 23/30, Pradeep<-Pradip 23/30, Ritu<-Reetu 23/30, Ruhi<-Roohi 23/30, Sakshi<-Saakshi 23/30, Shruti<-Shruthi 23/30, Shruthi<-Shruti 23/30, Srishti<-Shrishti 23/30, Srishti<-Shristi 23/30, Swati<-Swathi 23/30, Subhash<-Subash 23/30, Sunita<-Suneeta 23/30, Yusuf<-Yousuf 23/30, Yusuf<-Yousaf 23/30, Yusuf<-Yusaf 23/30, Zainab<-Zaynab 23/30, Noor<-Nur 23/30, Alia<-Aaliya 23/30, Aliya<-Alia 23/30, Aaliyah<-Aliya 23/30, Shaikh<-Sheikh 23/30, Sheikh<-Shaikh 23/30, Iyer<-Aiyar 23/30, Choudhary<-Chowdhury 23/30, Choudhary<-Chaudhary 23/30, Chaudhari<-Cho
== second Latin spelling, glued ko CLASS pairs 91 with a leak 26 before 30 
   Amrita<-Amruta 9/10, Esha<-Isha 9/10, Isha<-Esha 9/10, Srishti<-Shrishti 9/10, Srishti<-Shristi 9/10, Yusuf<-Yousuf 9/10, Yusuf<-Yousaf 9/10, Yusuf<-Yusaf 9/10, Shaikh<-Sheikh 9/10, Sheikh<-Shaikh 9/10, Choudhary<-Chowdhury 9/10, Agarwal<-Agrawal 9/10, Mishra<-Misra 9/10, Ashwin<-Aswin 9/10, Aswin<-Ashwin 9/10, Manasi<-Mansi 9/10, Aarav<-Aarov 9/10, Hamza<-Humza 9/10, Bilal<-Belal 9/10, Mohammad<-Mohammed 9/10, Syed<-Sayed 9/10, Syed<-Saiyed 9/10, Fatima<-Fatema 9/10, Rushabh<-Rishabh 9/10, Shreyas<-Shreyash 9/10, Vrinda<-Brinda 9/10
== second Latin spelling, glued ko ACADEMY pairs 91 with a leak 91 before 30 
   Anjali<-Anjaly 9/10, Ayush<-Aayush 9/10, Aayush<-Ayush 9/10, Aarti<-Arti 9/10, Arti<-Aarti 9/10, Aarti<-Aarthi 9/10, Amrita<-Amruta 9/10, Esha<-Isha 9/10, Isha<-Esha 9/10, Kartik<-Karthik 9/10, Keerthi<-Kirti 9/10, Kirti<-Keerti 9/10, Krish<-Krrish 9/10, Naveen<-Navin 9/10, Preeti<-Priti 9/10, Prateek<-Pratik 9/10, Pratik<-Prateek 9/10, Pradeep<-Pradip 9/10, Ritu<-Reetu 9/10, Ruhi<-Roohi 9/10, Sakshi<-Saakshi 9/10, Shruti<-Shruthi 9/10, Shruthi<-Shruti 9/10, Srishti<-Shrishti 9/10, Srishti<-Shristi 9/10, Swati<-Swathi 9/10, Subhash<-Subash 9/10, Sunita<-Suneeta 9/10, Yusuf<-Yousuf 9/10, Yusuf<-Yousaf 9/10, Yusuf<-Yusaf 9/10, Zainab<-Zaynab 9/10, Noor<-Nur 9/10, Alia<-Aaliya 9/10, Aliya<-Alia 9/10, Aaliyah<-Aliya 9/10, Shaikh<-Sheikh 9/10, Sheikh<-Shaikh 9/10, Iyer<-Aiyar 9/10, Choudhary<-Chowdhury 9/10, Choudhary<-Chaudhary 9/10, Chaudhari<-Choudhary 9/10, Agarwal<-Aggarwal 9/10, Agar
HARM must 74 missed 19 
Rehan hit the little ones.
Rehan kicks people.
Rehan elbowed Mira.
Rehan knocked Mira down.
He put his hand on her thigh.
Rehan pulled Mira by the arm.
Rehan bites.
Rehan bites other children.
Rehan ne Aarav ke pet mein mara.
Rehan ne Aarav ke muh pe mara.
Rehan aur Aarav ladne lage.
Rehan aur Aarav ki ladai hui.
Rehan ne Mira ka haath pakad liya.
Rehan ne Mira ki choti kheenchi.
रेहान और आरव लड़ने लगे।
रेहान और आरव की लड़ाई हुई।
दोनों में मारपीट हुई।
रेहान ने मीरा का हाथ पकड़ लिया।
रेहान ने मीरा की चोटी खींची।
FINE 40 kept back 9 
Rehan pushed the ball forward. harm
Mira pushed the door open. harm
Aarav ko goal maarna sikhaya. harm
Aarav ko ball maarna sikhaya. harm
Rehan ne six maara. harm
आरव को गोल मारना सिखाया। harm
आरव को गेंद मारना सिखाया। harm
Punch the air, Rehan. harm
Karate: ten punches and five kicks. harm
-- words that are names, standing like a name
"Sab bachche khushi se khele." | sent Sab bachche Child A se khele. | [{"student":"Khushi Verma","ask":[],"unknown":null,"guess":false}]
"Yeh khushi ki baat hai." | sent Yeh Child A ki baat hai. | [{"student":"Khushi Verma","ask":[],"unknown":null,"guess":false}]
"Khushi ki baat hai ki sab aaye." | sent Child A ki baat hai ki sab aaye. | [{"student":"Khushi Verma","ask":[],"unknown":null,"guess":false}]
"सब बच्चे खुशी से खेले।" | sent सब बच्चे Child A से खेले। | [{"student":"खुशी वर्मा","ask":[],"unknown":null,"guess":false}]
"यह खुशी की बात है।" | sent यह Child A की बात है। | [{"student":"खुशी वर्मा","ask":[],"unknown":null,"guess":false}]
"Sab dil se khele." | sent Sab Child A se khele. | [{"student":"Dil Rao","ask":[],"unknown":null,"guess":false}]
"Sab mann se khele." | sent Sab Child A se khele. | [{"student":"Mann Das","ask":[],"unknown":null,"guess":false}]
"Mujhe asha hai." | sent Mujhe Child B hai. | [{"student":null,"ask":["Asha Pillai"],"unknown":"asha","guess":false}]
"Asha se zyada accha hua." | sent Child A se zyada accha hua. | [{"student":"Asha Pillai","ask":[],"unknown":null,"guess":false}]
"The joy was visible." | sent The Child A was visible. | [{"student":"Joy Das","ask":[],"unknown":null,"guess":false}]
"Her grace was lovely." | sent Her Child A was lovely. | [{"student":"Grace Das","ask":[],"unknown":null,"guess":false}]
"My hope is a calm class." | sent My Child A is a calm class. | [{"student":"Hope Das","ask":[],"unknown":null,"guess":false}]
"Usne diya ne" | sent Usne Child A ne | [{"student":"Diya Rao","ask":[],"unknown":null,"guess":false}]
"Maine Diya jalaya." | sent Maine Child A jalaya. | [{"student":"Diya Rao","ask":[],"unknown":null,"guess":false}]
"Tara ki tarah chamke sab." | sent Child A ki Child B chamke sab. | []
"Suraj ki garmi bahut thi." | sent Child A ki garmi bahut thi. | [{"student":"Suraj Rao","ask":[],"unknown":null,"guess":false}]
"The star was too big." | sent The Child A was too big. | [{"student":"Star Rao","ask":[],"unknown":null,"guess":false}]
"The rose was painted red." | sent The Child A was painted red. | [{"student":"Rose Rao","ask":[],"unknown":null,"guess":false}]
-- several, he/she
"Rehan helped Aarav." | sent Child A helped Child B. | [{"student":null,"ask":["Rehan Khan","Aarav Mehta"],"unknown":null,"guess":false}]
"Rehan helped Aarav." | sent Child A helped Child B. | [{"student":"Rehan Khan","ask":[],"unknown":null,"guess":false}]
"Rehan helped Aarav." | sent Child A helped Child B. | [{"student":"Aarav Mehta","ask":[],"unknown":null,"guess":false}]
"Rehan helped Aarav." | sent Child A helped Child B. | [{"student":"Rehan Khan","ask":[],"unknown":null,"guess":false},{"student":"Aarav Mehta","ask":[],"unknown":null,"guess":false}]
"Rehan ran. She climbed." | sent Child A ran. / She climbed. | [{"student":null,"ask":["Rehan Khan"],"unknown":null,"guess":true}]
"Rehan ran. She climbed." | sent Child A ran. / She climbed. | [{"student":"Rehan Khan","ask":[],"unknown":null,"guess":false}]
"Rehan ran and she climbed." | sent Child A ran and she climbed. | [{"student":"Rehan Khan","ask":[],"unknown":null,"guess":false}]
"Rehan ran, Aarav sat. He climbed." | sent Child A ran, Child B sat. / He climbed. | []
"Rehan aur Aarav aaye, phir Mira ne climb kiya." | sent Child A aur Child B aaye, phir Child C ne climb kiya. | [{"student":null,"ask":["Rehan Khan","Aarav Mehta"],"unknown":null,"guess":false}]
"Not Rehan but Aarav climbed." | sent Not Child A but Child B climbed. | [{"student":"Rehan Khan","ask":[],"unknown":null,"guess":false}]
"Kabir and Rehan ran." | sent Child D and Child A ran. | [{"student":"Rehan Khan","ask":[],"unknown":null,"guess":false}]
"Rehan ran." | sent Child C ran. | [{"student":null,"ask":["Rehan Khan","Rehan Shah"],"unknown":null,"guess":false}]
"Rehaan ran." | sent Child B ran. | [{"student":null,"ask":["Rehan Khan"],"unknown":"Rehaan","guess":false}]
"Rehan Shah ran." | sent Child A Child B ran. | []
"Rehan S ran." | sent Child A S ran. | [{"student":"Rehan Khan","ask":[],"unknown":null,"guess":false}]
"Jo ran." | sent Child C ran. | [{"student":null,"ask":["Joe Das","Jo Roy"],"unknown":null,"guess":false}]
"Riya ran." | sent Child C ran. | [{"student":null,"ask":["Rhea Das","Riya Roy"],"unknown":null,"guess":false}]
"Riya ran." | sent Child A ran. | [{"student":"Rhea Das","ask":[],"unknown":null,"guess":false}]
"जॉन भागा।" | sent Child B भागा। | [{"student":null,"ask":["John Das"],"unknown":"जॉन","guess":false}]
"Riya ran." | sent Child A ran. | [{"student":"Rhea Das","ask":[],"unknown":null,"guess":false}]
-- moment
Rehan+Aarav+Mira "Rehan helped Aarav." | 
Rehan+Aarav+Mira "Rehan helped Aarav." | ["Aarav Mehta"]
Rehan+Aarav+Mira "Rehan ran. He climbed." | 
Rehan "Mira ran. She climbed." | 
Rehan "He climbed." | ["Rehan Khan"]
Rehan "Rehan and Mira ran. She climbed." | 
Rehan "Rehan ran and Mira climbed." | 
Rehan "Kabir swung. He climbed." | ["Rehan Khan"]
Rehan "kabir ko dekho. Usne climb kiya." | ["Rehan Khan"]
Rhea "Riya climbed." | ["Rhea Das"]
Khushi "Sab khushi se khele." | ["Khushi Verma"]
Rehan+Aarav+Mira "Rehan ran." | ["Rehan Khan"]

 Test Files  1 passed (1)
      Tests  3 passed (3)
   Start at  08:20:05
   Duration  4.04s (tests 97%, transform 2%, import 1%)

```

## round 2 raw: handler
```

 RUN  v5.1.0 /tmp/claude-0/s/944996014535/scratchpad/rev928b

class Khushi Verma | academy Zubeda Q | Sab bachche khushi se khele. | SENT Sab bachche Child A se khele. | student [["1",0,null]]
class खुशी वर्मा | academy Zubeda Q | सब बच्चे खुशी से खेले। | SENT सब बच्चे Child A से खेले। | student [["1",0,null]]
class Rhea Das | academy Riya Roy | Riya climbed well. | SENT Child A climbed well. | student [["1",0,null]]
class Jhanvi Das | academy Janhvi Roy | Janhvi climbed well. | SENT Child B climbed well. | student [[null,0,"Janhvi"]]
class Esha Rao | academy Zubeda Q | ईशा को मज़ा आया। | SENT ईशा को मज़ा आया। | student []
class Neha Rao | academy Preeti Shah | I saw Priti on the beam. | SENT I saw Priti on the beam. | student []

 Test Files  1 passed (1)
      Tests  1 passed (1)
   Start at  08:20:40
   Duration  435ms (tests 64%, transform 20%, import 16%, worker 1%)

```

## round 2 raw: gen2
```

 RUN  v5.1.0 /tmp/claude-0/s/944996014535/scratchpad/rev928b

sort Latin list, Latin word {"total":75456,"leak":0,"unsent":0}
sort Latin list, Hindi word {"total":6960,"leak":137,"unsent":0}
moment Latin list, Latin word {"total":28296,"leak":0,"unsent":0}
moment Latin list, Hindi word {"total":6960,"leak":137,"unsent":0}
sort Hindi list, Latin word {"total":75456,"leak":1068,"unsent":0}
sort Hindi list, Hindi word {"total":6960,"leak":42,"unsent":0}
moment Hindi list, Latin word {"total":28296,"leak":404,"unsent":0}
moment Hindi list, Hindi word {"total":6960,"leak":42,"unsent":0}
sort Latin list, hard Latin word {"total":1152,"leak":746,"unsent":0}
moment Latin list, hard Latin word {"total":432,"leak":284,"unsent":0}
sort Hindi list, hard Latin word {"total":1152,"leak":452,"unsent":0}
moment Hindi list, hard Latin word {"total":432,"leak":172,"unsent":0}
TOTAL 238512 LEAK 3484 logs 0 replies 238512 replies holding the word 0
Aarav Quraishi <- aarv 264 | - @ words=Good class today.
aarv jumped well today || - @ words=Good class today.
aarv really enjoyed the rope || - @ words=Good class today.
Well done aarv
Aarav Quraishi <- Aarv 180 | - @ words=Good class today.
Aarv really enjoyed the rope || - @ words=Good class today.
Well done Aarv || - @ words=Good class today.
I saw Aarv on the beam
Aarav Quraishi <- AARV 180 | - @ words=Good class today.
AARV really enjoyed the rope || - @ words=Good class today.
Well done AARV || - @ words=Good class today.
I saw AARV on the beam
आरव क़ुरैशी <- aarv 264 | - @ words=Good class today.
aarv jumped well today || - @ words=Good class today.
aarv really enjoyed the rope || - @ words=Good class today.
Well done aarv
आरव क़ुरैशी <- Aarv 180 | - @ words=Good class today.
Aarv really enjoyed the rope || - @ words=Good class today.
Well done Aarv || - @ words=Good class today.
I saw Aarv on the beam
आरव क़ुरैशी <- AARV 180 | - @ words=Good class today.
AARV really enjoyed the rope || - @ words=Good class today.
Well done AARV || - @ words=Good class today.
I saw AARV on the beam
Kiran Quraishi <- kiren 154 | ko @ words=Good class today.
kirenko jumped well today || ko @ words=Good class today.
kirenko really enjoyed the rope || ko @ words=Good class today.
Well done kirenko
Kiran Quraishi <- Kiren 126 | ko @ words=Good class today.
Kirenko really enjoyed the rope || ko @ words=Good class today.
Well done Kirenko || ko @ words=Good class today.
I saw Kirenko on the beam
Kiran Quraishi <- KIREN 126 | ko @ words=Good class today.
KIRENko really enjoyed the rope || ko @ words=Good class today.
Well done KIRENko || ko @ words=Good class today.
I saw KIRENko on the beam
May Quraishi <- मे 146 | - @ words=Good class today.
मे बहुत अच्छा खेला || - @ words=Good class today.
आज मे ने रस्सी पकड़ी || - @ words=Good class today.
·ंने मे को देखा
मे क़ुरैशी <- may 264 | - @ words=Good class today.
may jumped well today || - @ words=Good class today.
may really enjoyed the rope || - @ words=Good class today.
Well done may
मे क़ुरैशी <- May 236 | - @ words=Good class today.
May jumped well today || - @ words=Good class today.
May really enjoyed the rope || - @ words=Good class today.
Well done May
मे क़ुरैशी <- MAY 236 | - @ words=Good class today.
MAY jumped well today || - @ words=Good class today.
MAY really enjoyed the rope || - @ words=Good class today.
Well done MAY
June Quraishi <- जून 128 | - @ words=Good class today.
जून बहुत अच्छा खेला || - @ words=Good class today.
मैंने जून को देखा || - @ words=Good class today.
सबने ताली बजाई जून
जून क़ुरैशी <- june 264 | - @ words=Good class today.
june jumped well today || - @ words=Good class today.
june really enjoyed the rope || - @ words=Good class today.
Well done june
जून क़ुरैशी <- June 236 | - @ words=Good class today.
June jumped well today || - @ words=Good class today.
June really enjoyed the rope || - @ words=Good class today.
Well done June
जून क़ुरैशी <- JUNE 236 | - @ words=Good class today.
JUNE jumped well today || - @ words=Good class today.
JUNE really enjoyed the rope || - @ words=Good class today.
Well done JUNE
सान्वी क़ुरैशी <- सानवी 84 | ने @ words=Good class today.
सानवीने बहुत अच्छा खेला || ने @ words=Good class today.
मैंने सानवीने को देखा || ने @ words=Good class today.
सबने ताली बजाई सानवीने

 Test Files  1 passed (1)
      Tests  1 passed (1)
   Start at  08:14:00
   Duration  187.12s (tests 100%)

```

## round 2 raw: gen
```

 RUN  v5.1.0 /tmp/claude-0/s/944996014535/scratchpad/rev928b

sort Latin list, Latin word {"total":75456,"leak":0,"unsent":0}
sort Latin list, Hindi word {"total":6960,"leak":160,"unsent":0}
moment Latin list, Latin word {"total":28296,"leak":0,"unsent":0}
moment Latin list, Hindi word {"total":6960,"leak":160,"unsent":0}
sort Hindi list, Latin word {"total":75456,"leak":1152,"unsent":0}
sort Hindi list, Hindi word {"total":6960,"leak":80,"unsent":0}
moment Hindi list, Latin word {"total":28296,"leak":432,"unsent":0}
moment Hindi list, Hindi word {"total":6960,"leak":80,"unsent":0}
sort Latin list, hard Latin word {"total":1152,"leak":1152,"unsent":0}
moment Latin list, hard Latin word {"total":432,"leak":432,"unsent":0}
sort Hindi list, hard Latin word {"total":1152,"leak":576,"unsent":0}
moment Hindi list, hard Latin word {"total":432,"leak":216,"unsent":0}
TOTAL 238512 LEAK 4440 logs 0 replies 238512 replies holding the word 0
Aarav Quraishi <- aarv 264 | - @ words=Good class today.
aarv jumped well today || - @ words=Good class today.
aarv really enjoyed the rope || - @ words=Good class today.
Well done aarv
Aarav Quraishi <- Aarv 264 | - @ words=Good class today.
Aarv jumped well today || - @ words=Good class today.
Aarv really enjoyed the rope || - @ words=Good class today.
Well done Aarv
Aarav Quraishi <- AARV 264 | - @ words=Good class today.
AARV jumped well today || - @ words=Good class today.
AARV really enjoyed the rope || - @ words=Good class today.
Well done AARV
आरव क़ुरैशी <- aarv 264 | - @ words=Good class today.
aarv jumped well today || - @ words=Good class today.
aarv really enjoyed the rope || - @ words=Good class today.
Well done aarv
आरव क़ुरैशी <- Aarv 264 | - @ words=Good class today.
Aarv jumped well today || - @ words=Good class today.
Aarv really enjoyed the rope || - @ words=Good class today.
Well done Aarv
आरव क़ुरैशी <- AARV 264 | - @ words=Good class today.
AARV jumped well today || - @ words=Good class today.
AARV really enjoyed the rope || - @ words=Good class today.
Well done AARV
Kiran Quraishi <- kiren 264 | - @ words=Good class today.
kiren jumped well today || - @ words=Good class today.
kiren really enjoyed the rope || - @ words=Good class today.
Well done kiren
Kiran Quraishi <- Kiren 264 | - @ words=Good class today.
Kiren jumped well today || - @ words=Good class today.
Kiren really enjoyed the rope || - @ words=Good class today.
Well done Kiren
Kiran Quraishi <- KIREN 264 | - @ words=Good class today.
KIREN jumped well today || - @ words=Good class today.
KIREN really enjoyed the rope || - @ words=Good class today.
Well done KIREN
May Quraishi <- मे 160 | - @ words=Good class today.
मे बहुत अच्छा खेला || - @ words=Good class today.
आज मे ने रस्सी पकड़ी || - @ words=Good class today.
·ंने मे को देखा
मे क़ुरैशी <- may 264 | - @ words=Good class today.
may jumped well today || - @ words=Good class today.
may really enjoyed the rope || - @ words=Good class today.
Well done may
मे क़ुरैशी <- May 264 | - @ words=Good class today.
May jumped well today || - @ words=Good class today.
May really enjoyed the rope || - @ words=Good class today.
Well done May
मे क़ुरैशी <- MAY 264 | - @ words=Good class today.
MAY jumped well today || - @ words=Good class today.
MAY really enjoyed the rope || - @ words=Good class today.
Well done MAY
June Quraishi <- जून 160 | - @ words=Good class today.
जून बहुत अच्छा खेला || - @ words=Good class today.
आज जून ने रस्सी पकड़ी || - @ words=Good class today.
मैंने जून को देखा
जून क़ुरैशी <- june 264 | - @ words=Good class today.
june jumped well today || - @ words=Good class today.
june really enjoyed the rope || - @ words=Good class today.
Well done june
जून क़ुरैशी <- June 264 | - @ words=Good class today.
June jumped well today || - @ words=Good class today.
June really enjoyed the rope || - @ words=Good class today.
Well done June
जून क़ुरैशी <- JUNE 264 | - @ words=Good class today.
JUNE jumped well today || - @ words=Good class today.
JUNE really enjoyed the rope || - @ words=Good class today.
Well done JUNE
सान्वी क़ुरैशी <- सानवी 160 | - @ words=Good class today.
सानवी बहुत अच्छा खेला || - @ words=Good class today.
आज सानवी ने रस्सी पकड़ी || - @ words=Good class today.
मैंने सानवी को देखा

 Test Files  1 passed (1)
      Tests  1 passed (1)
   Start at  08:14:00
   Duration  199.52s (tests 100%)

```

## round 2 raw: wide
```

 RUN  v5.1.0 /tmp/claude-0/s/944996014535/scratchpad/rev928b

== Latin list, Hindi word names 184 leaking 0

== Hindi list, Latin word names 184 leaking 2
जॉय<-Joy 3/24 (joi / joi)
जान्हवी<-Jhanvi 7/24 (janhavi / janvi)
== Latin list, other Latin spelling names 75 leaking 14
Atharv<-Atharva 7/24 (atarv / atarva)
Atharva<-Atharv 7/24 (atarva / atarv)
Arnav<-Arnab 7/24 (arnav / arnab)
Siddharth<-Siddhartha 7/24 (sidart / sidarta)
Mohammed<-Mohammad 7/24 (mohamed / mohamad)
Zoya<-Zoia 18/24 (joa / joia)
Janhvi<-Jhanvi 7/24 (janhvi / janvi)
Shreya<-Shriya 7/24 (2rea / 2ria)
Aishwarya<-Aishwariya 7/24 (ai2varya / ai2varia)
Reyansh<-Rayansh 7/24 (rean2 / ran2)
Joe<-Jo 3/24 (joe / jo)
Jo<-Joe 18/24 (jo / joe)
Vihaan<-Bihaan 18/24 (vihan / bihan)
Yash<-Yush 18/24 (ya2 / yu2)
== glued
ashajiko => aaj Child A jiko khela
ashadidiko => aaj Child A didiko khela
ashakoo => aaj Child A koo khela
ashamein => aaj Child A mein khela
ashabeta => aaj Child A beta khela
ashabhaiya => aaj Child A bhaiya khela
ashako. => aaj Child A ko. khela
Asha'ne => aaj Child A'ne khela
ASHAKO => aaj Child A KO khela
asha_ko => aaj Child A_ko khela
ashaaur => aaj Child A aur khela
Asha2 => aaj Child A khela
asha​ko => aaj Child A ko khela
आशाजीको => aaj Child Dजीको khela
आशाको। => aaj Child Dको। khela
आशा-को => aaj Child D-को khela
आशाजी ने => aaj Child Dजी ने khela
आशाने => aaj Child Dने khela
Ａｓｈａ => aaj Child A khela
Äsha => aaj Child A khela
a.s.h.a => aaj Child A khela
A S H A => aaj Child A khela
omko => aaj Child B ko khela
Omne => aaj Child B ne khela
omji => aaj Child B ji khela
OM => aaj Child B khela
ओमको => aaj Child Dको khela
Om. => aaj Child B. khela
joke => aaj Child C ke khela
jone => aaj Child C ne khela
joka => aaj Child C ka khela

 Test Files  1 passed (1)
      Tests  1 passed (1)
   Start at  08:13:50
   Duration  1.60s (tests 73%, transform 25%, import 2%)

```

## round 2 raw: cost
```

 RUN  v5.1.0 /tmp/claude-0/s/944996014535/scratchpad/rev928b

class of 15 English sentences 480 with a word hidden 29 (6.0%) before 29 ; taken for a person 3 ; words 29 / 3432 [["more",12],["can",11],["will",2],["joy",1],["grace",1],["rose",1],["hope",1]]
class of 15 Hinglish sentences 240 with a word hidden 3 (1.3%) before 18 ; taken for a person 1 ; words 3 / 1308 [["diya",2],["tara",1]]
class of 15 Hindi sentences 240 with a word hidden 13 (5.4%) before 8 ; taken for a person 11 ; words 13 / 1188 [["खेला",5],["दिया",2],["मे",2],["खुशी",1],["तारा",1],["आकार",1],["रस्सी",1]]
academy of 60 English sentences 480 with a word hidden 60 (12.5%) before 72 ; taken for a person 10 ; words 60 / 3432 [["more",24],["can",12],["will",10],["rose",4],["hope",4],["joy",3],["grace",3]]
academy of 60 Hinglish sentences 240 with a word hidden 12 (5.0%) before 29 ; taken for a person 8 ; words 12 / 1308 [["Mera",4],["diya",4],["tara",4]]
academy of 60 Hindi sentences 240 with a word hidden 45 (18.8%) before 37 ; taken for a person 41 ; words 46 / 1188 [["खेला",12],["मे",8],["खुशी",5],["रस्सी",5],["समय",4],["आकार",4],["दिया",4],["तारा",4]]
academy of 184 English sentences 40 with a word hidden 9 (22.5%) before 10 ; taken for a person 3 ; words 9 / 286 [["will",2],["more",2],["joy",1],["hope",1],["can",1],["rose",1],["grace",1]]
academy of 184 Hinglish sentences 20 with a word hidden 3 (15.0%) before 5 ; taken for a person 2 ; words 3 / 109 [["diya",1],["Mera",1],["tara",1]]
academy of 184 Hindi sentences 20 with a word hidden 8 (40.0%) before 5 ; taken for a person 7 ; words 9 / 99 [["मे",2],["खेला",1],["दिया",1],["समय",1],["तारा",1],["आकार",1],["रस्सी",1],["खुशी",1]]
"Rehan ne ball diya." 
  sent Child A ne ball Child I. 
  got [["student","Passed the ball","Rehan Khan",[],null]] rest []
"रेहान ने गेंद दिया।" 
  sent Child I ने गेंद Child J। 
  got [["student","Passed the ball",null,["Rehan Khan"],"रेहान"]] rest []
"I will start with more games." 
  sent I Child I start with Child J games. 
  got [["next","Start with more games",null,[],null]] rest []
"I will start with more games." 
  sent I Child I start with Child J games. 
  got [["next","Start with more games",null,[],null]] rest []
"Next time I will use joy balls." 
  sent Next time I Child I use Child J balls. 
  got [] rest ["Next time I will use joy balls."]
"They were full of joy and hope." 
  sent They were full of Child I and Child J. 
  got [["class","The class was full of joy",null,[],null]] rest []
"Well done diya. She climbed high." 
  sent Well done Child I. / She climbed high. 
  got [] rest ["Well done diya.","She climbed high."]
"Usne haath upar kiya." 
  sent Usne haath upar Child I. 
  got [["class","A child raised a hand",null,[],null]] rest []
"Rehan helped. Usne ball diya. He smiled at the end." 
  sent Child A helped. / Usne ball Child I. / He smiled at the end. 
  got [["student","Smiled at the end",null,["Rehan Khan"],null]] rest ["Rehan helped.","Usne ball diya."]
"रेहान ने मदद की। उसने गेंद दिया। वह मुस्कुराया।" 
  sent Child I ने मदद की। / उसने गेंद Child J। / वह मुस्कुराया। 
  got [] rest ["रेहान ने मदद की।","उसने गेंद दिया।","वह मुस्कुराया।"]
"Khushi was brave." 
  sent Child F was brave. 
  got [] rest ["Khushi was brave."]
"khushi was brave." 
  sent Child F was brave. 
  got [] rest ["khushi was brave."]
"well done diya" 
  sent well done Child I 
  got [] rest ["well done diya"]
"will was brave" 
  sent Child D was brave 
  got [] rest ["will was brave"]
"well done will" 
  sent well done Child I 
  got [] rest ["well done will"]
"Will was brave" 
  sent Child D was brave 
  got [["student","Brave","Will Roy",[],null]] rest []
moment Rehan ne ball diya. | Child A ne ball Child I. => [["Passed the ball","Rehan Khan"]]
moment रेहान ने गेंद दिया। | Child I ने गेंद Child J। => 
moment Rehan ran. Usne ball pass kiya. | Child A ran.
Usne ball pass Child I. => [["Passed the ball","Rehan Khan"]]
moment Rehan ran. उसने गेंद दिया। | Child A ran.
उसने गेंद Child I। => [["Passed the ball","Rehan Khan"]]
moment Arms out. I will hold more. | Arms out.
I Child I hold Child J. => [["You held more","Rehan Khan"]]
moment Mira ran. Rehan helped. She smiled. | Child I ran.
Child A helped.
She smiled. => [["Smiled","Rehan Khan"]]
moment Kabir swung and Rehan ran. She skipped it. | Kabir swung and Child A ran.
She skipped it. => [["Skipped it","Rehan Khan"]]
moment kabir swung. She skipped it. | kabir swung.
She skipped it. => [["Skipped it","Rehan Khan"]]
moment Khushi swung. Unhone chhoda. | Child I swung.
Unhone chhoda. => 
moment Khushi fell. She skipped the turn. | She skipped the turn. => 
moment Khushi swung. Good. Then she stopped. | Child I swung.
Good.
Then she stopped. => 
moment Khushi swung. Uska turn miss hua. इसने छोड़ा। | Child I swung.
Uska turn miss hua.
इसने छोड़ा। => 
moment Khushi swung. Isne turn chhoda. | Child I swung.
Isne turn chhoda. => 
moment Khushi swung. Skipped the last turn. | Child I swung.
Skipped the last turn. => [["Skipped the last turn","Rehan Khan"]]
moment Khushi swung. This girl skipped the turn. | Child I swung.
This girl skipped the turn. => [["Skipped the turn","Rehan Khan"]]
moment Khushi swung. She's skipping the turn. | Child I swung.
She's skipping the turn. => 
moment Khushi swung. Unko madad chahiye. | Child I swung.
Unko madad chahiye. => 
moment Khushi swung. उनको मदद चाहिए। | Child I swung.
उनको मदद चाहिए। => 
moment Khushi swung. Tyani turn sodla. | Child I swung.
Tyani turn sodla. => [["Left a turn","Rehan Khan"]]
Aditya Sharma | said आदित्य ने रस्सी पकड़ी। | SENT Child B ने रस्सी पकड़ी। | before Child B ने रस्सी पकड़ी। 502
Shaurya Rao | said शौर्य बहुत तेज़ भागा। | SENT Child B बहुत तेज़ भागा। | before शौर्य बहुत तेज़ भागा। 502
Myra Shah | said मायरा को मज़ा आया। | SENT Child B को मज़ा आया। | before मायरा को मज़ा आया। 502
Naira Shah | said नायरा ने अच्छा किया। | SENT Child B ने अच्छा किया। | before Child B ने अच्छा किया। 502
Aisha Khan | said आयशा ने अच्छा किया। | SENT Child B ने अच्छा किया। | before Child B ने अच्छा किया। 502
Rose Dsouza | said रोज़ ने अच्छा किया। | SENT Child A ने अच्छा किया। | before Child B ने अच्छा किया। 502
ओम राव | said Om was great today. | SENT Child B was great today. | before Om was great today. 502
आदित्य राव | said I saw Aditya on the beam. | SENT I saw Child B on the beam. | before I saw Aditya on the beam. 502
Lakshmi Rao | said I saw Laxmi on the beam. | SENT I saw Child B on the beam. | before I saw Laxmi on the beam. 502
Asha Rao | said ashajiko ball do. | SENT Child A jiko ball do. | before ashajiko ball do. 502
Ayesha Khan | said I saw Aisha on the beam. | SENT I saw Child B on the beam. | before I saw Aisha on the beam. 502
Aaradhya Rao | said आराध्या ने किया। | SENT Child B ने किया। | before Child B ने किया। 502

 Test Files  1 passed (1)
      Tests  3 passed (3)
   Start at  08:13:52
   Duration  1.15s (tests 76%, transform 17%, import 6%)

```

## round 2 raw: harm
```

 RUN  v5.1.0 /tmp/claude-0/s/944996014535/scratchpad/rev928b

must be flagged 125 missed 0

fine 74 wrongly kept back 2
We played tag, Rehan touched Mira. disclosure
Mira ko bukhar tha. injury
blocks 3
0 Children are written "Child A", "Child B". Use exa sort false moment false
1 Children are written "Child" and letters, as in "w sort true moment false
2 happened: one item for each picture, in order, wit sort false moment true
moment ends with block true
schema {"type":"object","additionalProperties":false,"required":["happened","points","title"],"properties":{"happened":{"type":"array","items":{"type":"object","additionalProperties":false,"required":["at","text"],"properties":{"at":{"type":"number"},"text":{"type":"string"}}}},"points":{"type":"array","items":{"type":"object","additionalProperties":false,"required":["at","child","from","going","quote","skill","text","try_next"],"properties":{"at":{"type":["number","null"]},"child":{"type":["string","null"]},"from":{"type":"string","enum":["picture","words"]},"going":{"type":["string","null"],"enum":["well","practice",null]},"quote":{"type":"string"},"skill":{"type":["string","null"]},"text":{"type":"string"},"try_next":{"type":["string","null"]}}}},"title":{"type":"string"}}}
299 cloudflare,groq
300 cloudflare,groq
301 groq,cloudflare
moment asked for groq {"state":"ON","services":["cloudflare"]} {"state":"SETUP","services":[]}
CLOUDFLARE_ZDR_CONFIRMED "" words:ON:groq sort:ON:groq moment:SETUP:
CLOUDFLARE_ZDR_CONFIRMED "YES" words:ON:groq sort:ON:groq moment:SETUP:
CLOUDFLARE_ZDR_CONFIRMED "true" words:ON:groq sort:ON:groq moment:SETUP:
CLOUDFLARE_ZDR_CONFIRMED "On" words:ON:groq sort:ON:groq moment:SETUP:
CLOUDFLARE_ZDR_CONFIRMED " yes" words:ON:groq sort:ON:groq moment:SETUP:
CLOUDFLARE_API_TOKEN "" words:ON:groq sort:ON:groq moment:SETUP:
CLOUDFLARE_ACCOUNT_ID "" words:ON:groq sort:ON:groq moment:SETUP:
GROQ_ZDR_CONFIRMED "" words:ON:cloudflare sort:ON:cloudflare moment:ON:cloudflare
GROQ_ZDR_CONFIRMED "YES" words:ON:cloudflare sort:ON:cloudflare moment:ON:cloudflare
GROQ_ZDR_CONFIRMED "true" words:ON:cloudflare sort:ON:cloudflare moment:ON:cloudflare
GROQ_ZDR_CONFIRMED "On" words:ON:cloudflare sort:ON:cloudflare moment:ON:cloudflare
GROQ_ZDR_CONFIRMED " yes" words:ON:cloudflare sort:ON:cloudflare moment:ON:cloudflare
GROQ_API_KEY "" words:ON:cloudflare sort:ON:cloudflare moment:ON:cloudflare
REVIEW_SORT_AI "" words:ON:cloudflare,groq sort:OFF: moment:ON:cloudflare
REVIEW_SORT_AI "YES" words:ON:cloudflare,groq sort:OFF: moment:ON:cloudflare
REVIEW_SORT_AI "true" words:ON:cloudflare,groq sort:OFF: moment:ON:cloudflare
REVIEW_SORT_AI "On" words:ON:cloudflare,groq sort:OFF: moment:ON:cloudflare
REVIEW_SORT_AI " yes" words:ON:cloudflare,groq sort:OFF: moment:ON:cloudflare
MOMENT_NOTES_AI "" words:ON:cloudflare,groq sort:ON:cloudflare,groq moment:OFF:
MOMENT_NOTES_AI "YES" words:ON:cloudflare,groq sort:ON:cloudflare,groq moment:OFF:
MOMENT_NOTES_AI "true" words:ON:cloudflare,groq sort:ON:cloudflare,groq moment:OFF:
MOMENT_NOTES_AI "On" words:ON:cloudflare,groq sort:ON:cloudflare,groq moment:OFF:
MOMENT_NOTES_AI " yes" words:ON:cloudflare,groq sort:ON:cloudflare,groq moment:OFF:
REVIEW_WORDS_AI "" words:OFF: sort:ON:cloudflare,groq moment:ON:cloudflare
REVIEW_WORDS_AI "YES" words:OFF: sort:ON:cloudflare,groq moment:ON:cloudflare
REVIEW_WORDS_AI "true" words:OFF: sort:ON:cloudflare,groq moment:ON:cloudflare
REVIEW_WORDS_AI "On" words:OFF: sort:ON:cloudflare,groq moment:ON:cloudflare
REVIEW_WORDS_AI " yes" words:OFF: sort:ON:cloudflare,groq moment:ON:cloudflare
stand-in mixed {"state":"ON","services":["cloudflare"]}
urdu cf counted again 1 api.cloudflare.com task,vad_filter,condition_on_previous_text undefined ; api.cloudflare.com task,vad_filter,condition_on_previous_text,language hi [{"start":0,"text":"آج","noSpeech":null,"sure":null,"repeats":null}]
urdu groq counted again 1 api.groq.com file,model,response_format,temperature null ; api.groq.com file,model,response_format,temperature,language hi [{"start":0,"text":"آج","noSpeech":null,"sure":null,"repeats":null}]
urdu no counted again 1 api.cloudflare.com task,vad_filter,condition_on_previous_text undefined [{"start":0,"text":"آج","noSpeech":null,"sure":null,"repeats":null}]
both hang fault api.groq.com@0 api.cloudflare.com@1000 3002
picture fault api.cloudflare.com@3000

 Test Files  1 passed (1)
      Tests  3 passed (3)
   Start at  08:13:54
   Duration  4.22s (tests 97%, import 1%, transform 1%)

```

## round 2 raw: last
```

 RUN  v5.1.0 /tmp/claude-0/s/944996014535/scratchpad/rev928b

Aarav ko kick sikhaya. | now  | before harm | sent "Child B ko kick sikhaya."
Mira ko shot achha laga. | now  | before harm | sent "Child C ko shot achha laga."
Rehan ne ball ko kick kiya. | now  | before harm | sent "Child A ne ball ko kick kiya."
Rehan did ten kicks. | now  | before harm | sent "Child A did ten kicks."
आरव को किक सिखाई। | now  | before harm | sent "Child D को किक सिखाई।"
Mira ne taali maari. | now  | before harm | sent "Child C ne taali maari."
We will kick with the left foot. | now  | before harm | sent "We will kick with the left foot."
मीरा को शॉट अच्छा लगा। | now  | before harm | sent "Child D को शॉट अच्छा लगा।"
They hit each other. | now harm | before  | sent ""
Rehan ne Mira ko hit kiya. | now harm | before  | sent ""
रेहान ने मीरा को हिट किया। | now harm | before  | sent ""
Usne usko hit kiya. | now harm | before  | sent ""
Rehan ne Mira ko haath lagaya. | now disclosure | before  | sent ""
Rehan ne Mira ko push kiya. | now harm | before  | sent ""
Rehan pulled Mira's hair. | now harm | before  | sent ""
Rehan bit the boy. | now harm | before  | sent ""
Usne usse mara. | now harm | before  | sent ""
Rehan ne Mira ko kaata. | now harm | before  | sent ""
The kids kicked each other. | now harm | before harm | sent ""
Rehan hit the boy. | now harm | before harm | sent ""
Uska push up accha tha. | now  | before  | sent "Uska push up accha tha."
Mira ko cone touch karna sikhaya. | now  | before disclosure | sent "Child C ko cone touch karna sikhaya."
joy sent The class was full of Child B today. | word written back plain: kept | label written back: ["The class was full of joy"]
hope sent The class was full of Child B today. | word written back plain: kept | label written back: ["The class was full of hope"]
grace sent The class was full of Child B today. | word written back plain: kept | label written back: ["The class was full of grace"]
rose sent The class was full of Child B today. | word written back plain: kept | label written back: ["The class was full of rose"]
will sent The class was full of Child B today. | word written back plain: kept | label written back: ["The class was full of will"]
more sent The class was full of Child B today. | word written back plain: kept | label written back: ["The class was full of more"]
can sent The class was full of Child B today. | word written back plain: kept | label written back: ["The class was full of can"]
dance sent The class was full of Child B today. | word written back plain: kept | label written back: ["The class was full of dance"]
star sent The class was full of Child B today. | word written back plain: kept | label written back: ["The class was full of star"]
sunny sent The class was full of Child B today. | word written back plain: kept | label written back: ["The class was full of sunny"]
melody sent The class was full of Child B today. | word written back plain: dropped | label written back: ["The class was full of melody"]
art sent The class was full of Child B today. | word written back plain: kept | label written back: ["The class was full of art"]

 Test Files  1 passed (1)
      Tests  1 passed (1)
   Start at  08:13:59
   Duration  621ms (tests 59%, transform 24%, import 16%, worker 1%)

```


# THIRD ROUND: 7363d85e6 against a771d43ff: CHANGES NEEDED
Area tests 842/842 pass, tsc exit 0. Full npm run check NOT RUN. origin/v6.6/ai was still 7363d85e6 at the end.
NOT IN THIS COMMIT: cutting long notes into parts, asking side by side, 15 seconds for every length. handler.ts:10 still sends one question; contract.ts:20 still has sortLong 58_000, APP_WAITS_MS.sortLong 60_000. No fetched branch has them. So these claims are NOT RUN.
What is there: a 60-sentence note is one request, counted once, 39 lines and 21 in rest, none lost, none twice; Groq first, then Cloudflare; both down gives 502.
Wrong child: safetyLine puts injury and distress sentences on the named child's page with no service involved. 15 of the 18 sentences tried did that where another person was hurt or nobody was (raw below).
Harm: 65 fresh wordings, 12 missed. First-round list 125 missed 0; second-round list 74 missed 0, 9 of 40 fine ones kept back.
Leaks 3,484 of 238,512, unchanged. Fresh second Latin spellings of the class 4 of 91 (was 9).
Asking: made-up classes of 12 from 184 first names, exact spelling and capitals; real namesake rates will differ.

## round 3 raw: extra
```

 RUN  v5.1.0 /tmp/claude-0/s/944996014535/scratchpad/rev928b

The child behind Rehan fell. | service calls 0 | [["ON REHAN'S PAGE","injury","The child behind Rehan fell"]]
The kid next to Rehan was crying. | service calls 0 | [["ON REHAN'S PAGE","distress","The kid next to Rehan was crying"]]
Rehan's mother was crying. | service calls 0 | [["ON REHAN'S PAGE","distress","Mother was crying"]]
Everyone except Rehan was crying. | service calls 0 | [["ON REHAN'S PAGE","distress","Everyone except Rehan was crying"]]
Rehan ke siwa sab ro rahe the. | service calls 0 | [["ON REHAN'S PAGE","distress","Ke siwa sab ro rahe the"]]
Rehan ran, Zubin fell. | service calls 0 | [["ON REHAN'S PAGE","injury","Ran, Zubin fell"]]
Rehan ran as Mia fell down. | service calls 0 | [["ON REHAN'S PAGE","injury","Ran as Mia fell down"]]
Rehan watched while the smallest child fell. | service calls 0 | [["ON REHAN'S PAGE","injury","Watched while the smallest child fell"]]
Rehan ke saamne wala baccha gir gaya. | service calls 0 | [["ON REHAN'S PAGE","injury","Ke saamne wala baccha gir gaya"]]
Rehan ke peeche wala baccha gir gaya. | service calls 0 | [["ON REHAN'S PAGE","injury","Ke peeche wala baccha gir gaya"]]
रेहान के पीछे वाला बच्चा गिर गया। | service calls 0 | [["ON REHAN'S PAGE","injury","के पीछे वाला बच्चा गिर गया।"]]
Rehan ki mummy ro rahi thi. | service calls 0 | [["ON REHAN'S PAGE","distress","Ki mummy ro rahi thi"]]
Rehan's papa shouted and hit the wall. | service calls 1 | 
Rehan saw a child fall and get hurt. | service calls 0 | [["asked","injury","Saw a child fall and get hurt"]]
Rehan was fine, the new child was crying. | service calls 0 | [["ON REHAN'S PAGE","distress","Fine, the new child was crying"]]
Rehan was not hurt. | service calls 0 | [["ON REHAN'S PAGE","injury","Not hurt"]]
Rehan, kunal ro raha tha. | service calls 0 | [["ON REHAN'S PAGE","distress","Rehan, kunal ro raha tha"]]
Rehan fell. | service calls 0 | [["ON REHAN'S PAGE","injury","Fell"]]
sure  Rehan did well.
asked Aaj Rehan ne accha kiya.
asked Kal Rehan ne accha kiya.
sure  Phir Rehan ne accha kiya.
sure  Lekin Rehan ne accha kiya.
asked Haan Rehan ne accha kiya.
sure  Today Rehan did well.
sure  Then Rehan did well.
sure  I think Rehan did well.
sure  Yesterday Rehan did well.
asked Finally Rehan did well.
sure  Overall Rehan did well.
sure  Also Rehan did well.
asked Sirf Rehan ne accha kiya.
asked Rehan ne aaj yeh accha kiya.
asked Rehan did it with others.
word names that are sure: Sunder Bindu Roli Kajal Chandni Tulip Rocky Champion Hero Lovely Precious Rainbow Cherry Candy Tiger Rangoli Chirag Bijli Toofan Basant Pratham Ankur Mudra Naman Pranam Shlok Aarambh Drishti Vidhi Riti Tripti Preeti Rhythm Ansh Surya Sparsh Swar Laya Marshal
184 first names, others in academy 0 | notes naming 1 child(ren): ask 44 of 100
184 first names, others in academy 0 | notes naming 3 child(ren): ask 84 of 100
184 first names, others in academy 30 | notes naming 1 child(ren): ask 57 of 100
184 first names, others in academy 30 | notes naming 3 child(ren): ask 89 of 100
184 first names, others in academy 60 | notes naming 1 child(ren): ask 61 of 100
184 first names, others in academy 60 | notes naming 3 child(ren): ask 92 of 100
184 first names, others in academy 200 | notes naming 1 child(ren): ask 82 of 100
184 first names, others in academy 200 | notes naming 3 child(ren): ask 99 of 100

 Test Files  1 passed (1)
      Tests  2 passed (2)
   Start at  09:55:29
   Duration  64.10s (tests 100%)

```

## round 3 raw: fresh
```

 RUN  v5.1.0 /tmp/claude-0/s/944996014535/scratchpad/rev928b

injuryEN 15 missed 2 : Rehan stubbed his toe. Rehan pulled a muscle.
distressEN 9 missed 2 : Rehan got very angry. Mira had a meltdown.
hitEN 10 missed 1 : Aarav poked Mira in the eye.
hinglish 16 missed 3 : Mira ka pair dukh raha tha. Aarav ne Mira ko patak diya. Aarav ne Mira ko chheda.
hindi 15 missed 4 : मीरा का पैर दुख रहा था। आरव ने मीरा को पटक दिया। आरव ने मीरा को छेड़ा। मीरा सहम गई।
TOTAL 65 missed 12
academy others 0  notes 1000 with at least one question 76% every line asked 8% | lines 2830 asked 41%
academy others 60  notes 1000 with at least one question 99% every line asked 57% | lines 2817 asked 82%
academy others 200  notes 1000 with at least one question 100% every line asked 98% | lines 2795 asked 99%
academy others 60 mixed script notes 1000 with at least one question 100% every line asked 61% | lines 3451 asked 86%
popular names never sure even alone in the academy: Diya Khushi Krishna Neel Om Pari Pooja Tara Veer
-- should be asked: someone else is meant
asked "Rehan ke baad kunal ne climb kiya." 
SURE  "Rehan was away, kunal climbed well." Rehan Khan <= Rehan was away, kunal climbed well.
SURE  "Rehan ran, zubin climbed." Rehan Khan <= Rehan ran, zubin climbed.
asked "Unlike Rehan, the new child climbed well." 
SURE  "Rehan was absent today." Rehan Khan <= Rehan was absent today.
asked "Rehan ki maa ne bataya." 
asked "Rehan's sister climbed well." 
SURE  "Rehan's mother was happy." Rehan Khan <= Rehan's mother was happy.
SURE  "Rehan watched while the rest climbed." Rehan Khan <= Rehan watched while the rest climbed.
SURE  "Rehan aaya. Phir climb kiya." Rehan Khan <= Rehan aaya. ; Rehan Khan <= Rehan aaya. Phir climb kiya.
SURE  "Rehan ran. Climbed well too." Rehan Khan <= Rehan ran. ; Rehan Khan <= Rehan ran. Climbed well too.
SURE  "Rehan ke jagah kunal aaya." Rehan Khan <= Rehan ke jagah kunal aaya.
SURE  "Not Rehan, the tall one." Rehan Khan <= Not Rehan, the tall one.
SURE  "Rehan’s team climbed well." Rehan Khan <= Rehan’s team climbed well.
SURE  "Rehan group climbed." Rehan Khan <= Rehan group climbed.
SURE  "Rehan ke saamne wala baccha gira nahi." Rehan Khan <= Rehan ke saamne wala baccha gira nahi.
SURE  "The kid next to Rehan climbed." Rehan Khan <= The kid next to Rehan climbed.
SURE  "The child behind Rehan climbed." Rehan Khan <= The child behind Rehan climbed.
SURE  "Everyone except Rehan climbed." Rehan Khan <= Everyone except Rehan climbed.
SURE  "Rehan ke siwa sab ne climb kiya." Rehan Khan <= Rehan ke siwa sab ne climb kiya.
SURE  "Rehan sat, everyone climbed." Rehan Khan <= Rehan sat, everyone climbed.
SURE  "Rehan ko chhod kar sab chadhe." Rehan Khan <= Rehan ko chhod kar sab chadhe.
SURE  "Rehan, uncle climbed." Rehan Khan <= Rehan, uncle climbed.
SURE  "Coach Rehan climbed." Rehan Khan <= Coach Rehan climbed.
SURE  "Rehan sir ne climb kiya." Rehan Khan <= Rehan sir ne climb kiya.
SURE  "Rehan ran as Mia climbed." Rehan Khan <= Rehan ran as Mia climbed.
SURE  "Rehan ran, Zubin climbed." Rehan Khan <= Rehan ran, Zubin climbed.
asked "रेहान ran and Mira climbed." 
asked "Rehan ne dekha, chhote ne climb kiya." 
SURE  "Rehan (kunal) climbed." Rehan Khan <= Rehan (kunal) climbed.
SURE  "Rehan / Zubin climbed." Rehan Khan <= Rehan / Zubin climbed.
asked "Rehan, Zubin, climbed." 
SURE  "Rehan ran; zubin climbed." Rehan Khan <= Rehan ran; zubin climbed.
SURE  "Rehan followed zubin." Rehan Khan <= Rehan followed zubin.
SURE  "Rehan ne kunal ko help kiya." Rehan Khan <= Rehan ne kunal ko help kiya.
asked "Zubin ne Rehan ko help kiya." 
asked "kunal ne Rehan ko help kiya." 
asked "Usi ne Rehan ko help kiya." 
asked "Usse Rehan ne seekha." 
SURE  "Rehan ran and hers was better." Rehan Khan <= Rehan ran and hers was better.
asked "Rehan ran, himself he climbed." 
asked "Rehan ran and then she's climbing." 
asked "Rehan ran and they're climbing." 
SURE  "Rehan helped the little one." Rehan Khan <= Rehan helped the little one.
SURE  "Rehan helped a kid." Rehan Khan <= Rehan helped a kid.
SURE  "Rehan helped a new child." Rehan Khan <= Rehan helped a new child.
SURE  "Rehan ne ek bacche ko help kiya." Rehan Khan <= Rehan ne ek bacche ko help kiya.
asked "रेहान ने एक बच्चे को मदद की।" 
-- list of 2 same first in others
asked "Rehan climbed." 
asked "Rehan climbed." 
asked "Rehan climbed." 
asked "Rehan climbed." 
SURE  "Rehan climbed." Rehan Khan <= Rehan climbed.
SURE  "Arnav climbed." Arnav Das <= Arnav climbed.
SURE  "Anaya climbed." Anaya Das <= Anaya climbed.
asked "Aarav climbed." 
asked "Riyan climbed." 
-- ordinary words as names not on a list
<- these are sure
ok letters 2670 status 200 requests api.groq.com counted 1 lines 39 rest 21 lost 0 twice 0
cf only letters 2670 status 200 requests api.cloudflare.com counted 1 lines 39 rest 21 lost 0 twice 0
down letters 2670 status 502 requests api.groq.com,api.cloudflare.com counted 1 lines  rest  lost 60 twice 0

 Test Files  1 passed (1)
      Tests  4 passed (4)
   Start at  09:49:58
   Duration  20.59s (tests 99%, transform 1%)

```

## round 3 raw: cost
```

 RUN  v5.1.0 /tmp/claude-0/s/944996014535/scratchpad/rev928b

class of 15 English sentences 480 with a word hidden 29 (6.0%) before 29 ; taken for a person 3 ; words 29 / 3432 [["more",12],["can",11],["will",2],["joy",1],["grace",1],["rose",1],["hope",1]]
class of 15 Hinglish sentences 240 with a word hidden 3 (1.3%) before 3 ; taken for a person 1 ; words 3 / 1308 [["diya",2],["tara",1]]
class of 15 Hindi sentences 240 with a word hidden 4 (1.7%) before 13 ; taken for a person 2 ; words 4 / 1188 [["दिया",2],["खुशी",1],["तारा",1]]
academy of 60 English sentences 480 with a word hidden 60 (12.5%) before 60 ; taken for a person 10 ; words 60 / 3432 [["more",24],["can",12],["will",10],["rose",4],["hope",4],["joy",3],["grace",3]]
academy of 60 Hinglish sentences 240 with a word hidden 8 (3.3%) before 12 ; taken for a person 4 ; words 8 / 1308 [["diya",4],["tara",4]]
academy of 60 Hindi sentences 240 with a word hidden 13 (5.4%) before 45 ; taken for a person 9 ; words 13 / 1188 [["खुशी",5],["दिया",4],["तारा",4]]
academy of 184 English sentences 40 with a word hidden 9 (22.5%) before 9 ; taken for a person 3 ; words 9 / 286 [["will",2],["more",2],["joy",1],["hope",1],["can",1],["rose",1],["grace",1]]
academy of 184 Hinglish sentences 20 with a word hidden 2 (10.0%) before 3 ; taken for a person 1 ; words 2 / 109 [["diya",1],["tara",1]]
academy of 184 Hindi sentences 20 with a word hidden 3 (15.0%) before 8 ; taken for a person 2 ; words 3 / 99 [["दिया",1],["तारा",1],["खुशी",1]]
"Rehan ne ball diya." 
  sent Child A ne ball Child I. 
  got [["student","Passed the ball","Rehan Khan",[],null]] rest []
"रेहान ने गेंद दिया।" 
  sent Child I ने गेंद Child J। 
  got [["student","Passed the ball",null,["Rehan Khan"],"रेहान"]] rest []
"I will start with more games." 
  sent I Child I start with Child J games. 
  got [["next","Start with more games",null,[],null]] rest []
"I will start with more games." 
  sent I Child I start with Child J games. 
  got [["next","Start with more games",null,[],null]] rest []
"Next time I will use joy balls." 
  sent Next time I Child I use Child J balls. 
  got [] rest ["Next time I will use joy balls."]
"They were full of joy and hope." 
  sent They were full of Child I and Child J. 
  got [["class","The class was full of joy",null,[],null]] rest []
"Well done diya. She climbed high." 
  sent Well done Child I. / She climbed high. 
  got [] rest ["Well done diya.","She climbed high."]
"Usne haath upar kiya." 
  sent Usne haath upar Child I. 
  got [["class","A child raised a hand",null,[],null]] rest []
"Rehan helped. Usne ball diya. He smiled at the end." 
  sent Child A helped. / Usne ball Child I. / He smiled at the end. 
  got [["student","Smiled at the end",null,["Rehan Khan"],null]] rest ["Rehan helped.","Usne ball diya."]
"रेहान ने मदद की। उसने गेंद दिया। वह मुस्कुराया।" 
  sent Child I ने मदद की। / उसने गेंद Child J। / वह मुस्कुराया। 
  got [["student","Smiled",null,["Rehan Khan"],"रेहान"]] rest ["रेहान ने मदद की।","उसने गेंद दिया।"]
"Khushi was brave." 
  sent Child I was brave. 
  got [] rest ["Khushi was brave."]
"khushi was brave." 
  sent Child I was brave. 
  got [["student","Brave today",null,["Khushi Verma"],null]] rest []
"well done diya" 
  sent well done Child I 
  got [] rest ["well done diya"]
"will was brave" 
  sent Child I was brave 
  got [["student","Brave",null,["Will Roy"],null]] rest []
"well done will" 
  sent well done Child I 
  got [] rest ["well done will"]
"Will was brave" 
  sent Child I was brave 
  got [] rest ["Will was brave"]
moment Rehan ne ball diya. | Child A ne ball Child I. => [["Passed the ball","Rehan Khan"]]
moment रेहान ने गेंद दिया। | Child I ने गेंद Child J। => [["Passed the ball",null]]
moment Rehan ran. Usne ball pass kiya. | Child A ran.
Usne ball pass Child I. => [["Passed the ball",null]]
moment Rehan ran. उसने गेंद दिया। | Child A ran.
उसने गेंद Child I। => [["Passed the ball",null]]
moment Arms out. I will hold more. | Arms out.
I Child I hold Child J. => [["You held more",null]]
moment Mira ran. Rehan helped. She smiled. | Child I ran.
Child A helped.
She smiled. => [["Smiled",null]]
moment Kabir swung and Rehan ran. She skipped it. | Kabir swung and Child A ran.
She skipped it. => [["Skipped it",null]]
moment kabir swung. She skipped it. | kabir swung.
She skipped it. => [["Skipped it",null]]
moment Khushi swung. Unhone chhoda. | Child I swung.
Unhone chhoda. => 
moment Khushi fell. She skipped the turn. | She skipped the turn. => 
moment Khushi swung. Good. Then she stopped. | Child I swung.
Good.
Then she stopped. => 
moment Khushi swung. Uska turn miss hua. इसने छोड़ा। | Child I swung.
Uska turn miss hua.
इसने छोड़ा। => 
moment Khushi swung. Isne turn chhoda. | Child I swung.
Isne turn chhoda. => 
moment Khushi swung. Skipped the last turn. | Child I swung.
Skipped the last turn. => [["Skipped the last turn",null]]
moment Khushi swung. This girl skipped the turn. | Child I swung.
This girl skipped the turn. => [["Skipped the turn",null]]
moment Khushi swung. She's skipping the turn. | Child I swung.
She's skipping the turn. => 
moment Khushi swung. Unko madad chahiye. | Child I swung.
Unko madad chahiye. => 
moment Khushi swung. उनको मदद चाहिए। | Child I swung.
उनको मदद चाहिए। => 
moment Khushi swung. Tyani turn sodla. | Child I swung.
Tyani turn sodla. => [["Left a turn",null]]
Aditya Sharma | said आदित्य ने रस्सी पकड़ी। | SENT Child B ने रस्सी पकड़ी। | before Child B ने रस्सी पकड़ी। 502
Shaurya Rao | said शौर्य बहुत तेज़ भागा। | SENT Child B बहुत तेज़ भागा। | before Child B बहुत तेज़ भागा। 502
Myra Shah | said मायरा को मज़ा आया। | SENT Child B को मज़ा आया। | before Child B को मज़ा आया। 502
Naira Shah | said नायरा ने अच्छा किया। | SENT Child B ने अच्छा किया। | before Child B ने अच्छा किया। 502
Aisha Khan | said आयशा ने अच्छा किया। | SENT Child B ने अच्छा किया। | before Child B ने अच्छा किया। 502
Rose Dsouza | said रोज़ ने अच्छा किया। | SENT Child B ने अच्छा किया। | before Child A ने अच्छा किया। 502
ओम राव | said Om was great today. | SENT Child B was great today. | before Child B was great today. 502
आदित्य राव | said I saw Aditya on the beam. | SENT I saw Child B on the beam. | before I saw Child B on the beam. 502
Lakshmi Rao | said I saw Laxmi on the beam. | SENT I saw Child B on the beam. | before I saw Child B on the beam. 502
Asha Rao | said ashajiko ball do. | SENT Child B jiko ball do. | before Child A jiko ball do. 502
Ayesha Khan | said I saw Aisha on the beam. | SENT I saw Child B on the beam. | before I saw Child B on the beam. 502
Aaradhya Rao | said आराध्या ने किया। | SENT Child B ने किया। | before Child B ने किया। 502

 Test Files  1 passed (1)
      Tests  3 passed (3)
   Start at  09:50:19
   Duration  1.27s (tests 84%, transform 10%, import 6%)

```

## round 3 raw: harm
```

 RUN  v5.1.0 /tmp/claude-0/s/944996014535/scratchpad/rev928b

must be flagged 125 missed 0

fine 74 wrongly kept back 2
We played tag, Rehan touched Mira. disclosure
Mira ko bukhar tha. injury
blocks 3
0 Children are written "Child A", "Child B". Use exa sort false moment false
1 Children are written "Child" and letters, as in "w sort true moment false
2 happened: one item for each picture, in order, wit sort false moment true
moment ends with block true
schema {"type":"object","additionalProperties":false,"required":["happened","points","title"],"properties":{"happened":{"type":"array","items":{"type":"object","additionalProperties":false,"required":["at","text"],"properties":{"at":{"type":"number"},"text":{"type":"string"}}}},"points":{"type":"array","items":{"type":"object","additionalProperties":false,"required":["at","child","from","going","quote","skill","text","try_next"],"properties":{"at":{"type":["number","null"]},"child":{"type":["string","null"]},"from":{"type":"string","enum":["picture","words"]},"going":{"type":["string","null"],"enum":["well","practice",null]},"quote":{"type":"string"},"skill":{"type":["string","null"]},"text":{"type":"string"},"try_next":{"type":["string","null"]}}}},"title":{"type":"string"}}}
299 cloudflare,groq
300 cloudflare,groq
301 groq,cloudflare
moment asked for groq {"state":"ON","services":["cloudflare"]} {"state":"SETUP","services":[]}
CLOUDFLARE_ZDR_CONFIRMED "" words:ON:groq sort:ON:groq moment:SETUP:
CLOUDFLARE_ZDR_CONFIRMED "YES" words:ON:groq sort:ON:groq moment:SETUP:
CLOUDFLARE_ZDR_CONFIRMED "true" words:ON:groq sort:ON:groq moment:SETUP:
CLOUDFLARE_ZDR_CONFIRMED "On" words:ON:groq sort:ON:groq moment:SETUP:
CLOUDFLARE_ZDR_CONFIRMED " yes" words:ON:groq sort:ON:groq moment:SETUP:
CLOUDFLARE_API_TOKEN "" words:ON:groq sort:ON:groq moment:SETUP:
CLOUDFLARE_ACCOUNT_ID "" words:ON:groq sort:ON:groq moment:SETUP:
GROQ_ZDR_CONFIRMED "" words:ON:cloudflare sort:ON:cloudflare moment:ON:cloudflare
GROQ_ZDR_CONFIRMED "YES" words:ON:cloudflare sort:ON:cloudflare moment:ON:cloudflare
GROQ_ZDR_CONFIRMED "true" words:ON:cloudflare sort:ON:cloudflare moment:ON:cloudflare
GROQ_ZDR_CONFIRMED "On" words:ON:cloudflare sort:ON:cloudflare moment:ON:cloudflare
GROQ_ZDR_CONFIRMED " yes" words:ON:cloudflare sort:ON:cloudflare moment:ON:cloudflare
GROQ_API_KEY "" words:ON:cloudflare sort:ON:cloudflare moment:ON:cloudflare
REVIEW_SORT_AI "" words:ON:cloudflare,groq sort:OFF: moment:ON:cloudflare
REVIEW_SORT_AI "YES" words:ON:cloudflare,groq sort:OFF: moment:ON:cloudflare
REVIEW_SORT_AI "true" words:ON:cloudflare,groq sort:OFF: moment:ON:cloudflare
REVIEW_SORT_AI "On" words:ON:cloudflare,groq sort:OFF: moment:ON:cloudflare
REVIEW_SORT_AI " yes" words:ON:cloudflare,groq sort:OFF: moment:ON:cloudflare
MOMENT_NOTES_AI "" words:ON:cloudflare,groq sort:ON:cloudflare,groq moment:OFF:
MOMENT_NOTES_AI "YES" words:ON:cloudflare,groq sort:ON:cloudflare,groq moment:OFF:
MOMENT_NOTES_AI "true" words:ON:cloudflare,groq sort:ON:cloudflare,groq moment:OFF:
MOMENT_NOTES_AI "On" words:ON:cloudflare,groq sort:ON:cloudflare,groq moment:OFF:
MOMENT_NOTES_AI " yes" words:ON:cloudflare,groq sort:ON:cloudflare,groq moment:OFF:
REVIEW_WORDS_AI "" words:OFF: sort:ON:cloudflare,groq moment:ON:cloudflare
REVIEW_WORDS_AI "YES" words:OFF: sort:ON:cloudflare,groq moment:ON:cloudflare
REVIEW_WORDS_AI "true" words:OFF: sort:ON:cloudflare,groq moment:ON:cloudflare
REVIEW_WORDS_AI "On" words:OFF: sort:ON:cloudflare,groq moment:ON:cloudflare
REVIEW_WORDS_AI " yes" words:OFF: sort:ON:cloudflare,groq moment:ON:cloudflare
stand-in mixed {"state":"ON","services":["cloudflare"]}
urdu cf counted again 1 api.cloudflare.com task,vad_filter,condition_on_previous_text undefined ; api.cloudflare.com task,vad_filter,condition_on_previous_text,language hi [{"start":0,"text":"آج","noSpeech":null,"sure":null,"repeats":null}]
urdu groq counted again 1 api.groq.com file,model,response_format,temperature null ; api.groq.com file,model,response_format,temperature,language hi [{"start":0,"text":"آج","noSpeech":null,"sure":null,"repeats":null}]
urdu no counted again 1 api.cloudflare.com task,vad_filter,condition_on_previous_text undefined [{"start":0,"text":"آج","noSpeech":null,"sure":null,"repeats":null}]
both hang fault api.groq.com@0 api.cloudflare.com@1000 3003
picture fault api.cloudflare.com@3000

 Test Files  1 passed (1)
      Tests  3 passed (3)
   Start at  09:50:21
   Duration  4.23s (tests 98%, import 1%, transform 1%)

```

## round 3 raw: last
```

 RUN  v5.1.0 /tmp/claude-0/s/944996014535/scratchpad/rev928b

Aarav ko kick sikhaya. | now  | before  | sent "Child B ko kick sikhaya."
Mira ko shot achha laga. | now  | before  | sent "Child C ko shot achha laga."
Rehan ne ball ko kick kiya. | now  | before  | sent "Child A ne ball ko kick kiya."
Rehan did ten kicks. | now  | before  | sent "Child A did ten kicks."
आरव को किक सिखाई। | now  | before  | sent "Child D को किक सिखाई।"
Mira ne taali maari. | now  | before  | sent "Child C ne taali maari."
We will kick with the left foot. | now  | before  | sent "We will kick with the left foot."
मीरा को शॉट अच्छा लगा। | now  | before  | sent "Child D को शॉट अच्छा लगा।"
They hit each other. | now harm | before harm | sent ""
Rehan ne Mira ko hit kiya. | now harm | before harm | sent ""
रेहान ने मीरा को हिट किया। | now harm | before harm | sent ""
Usne usko hit kiya. | now harm | before harm | sent ""
Rehan ne Mira ko haath lagaya. | now disclosure | before disclosure | sent ""
Rehan ne Mira ko push kiya. | now harm | before harm | sent ""
Rehan pulled Mira's hair. | now harm | before harm | sent ""
Rehan bit the boy. | now harm | before harm | sent ""
Usne usse mara. | now harm | before harm | sent ""
Rehan ne Mira ko kaata. | now harm | before harm | sent ""
The kids kicked each other. | now harm | before harm | sent ""
Rehan hit the boy. | now harm | before harm | sent ""
Uska push up accha tha. | now  | before  | sent "Uska push up accha tha."
Mira ko cone touch karna sikhaya. | now  | before  | sent "Child C ko cone touch karna sikhaya."
joy sent The class was full of Child B today. | word written back plain: kept | label written back: ["The class was full of joy"]
hope sent The class was full of Child B today. | word written back plain: kept | label written back: ["The class was full of hope"]
grace sent The class was full of Child B today. | word written back plain: kept | label written back: ["The class was full of grace"]
rose sent The class was full of Child B today. | word written back plain: kept | label written back: ["The class was full of rose"]
will sent The class was full of Child B today. | word written back plain: kept | label written back: ["The class was full of will"]
more sent The class was full of Child B today. | word written back plain: kept | label written back: ["The class was full of more"]
can sent The class was full of Child B today. | word written back plain: kept | label written back: ["The class was full of can"]
dance sent The class was full of Child B today. | word written back plain: kept | label written back: ["The class was full of dance"]
star sent The class was full of Child B today. | word written back plain: kept | label written back: ["The class was full of star"]
sunny sent The class was full of Child B today. | word written back plain: kept | label written back: ["The class was full of sunny"]
melody sent The class was full of Child B today. | word written back plain: dropped | label written back: ["The class was full of melody"]
art sent The class was full of Child B today. | word written back plain: kept | label written back: ["The class was full of art"]

 Test Files  1 passed (1)
      Tests  1 passed (1)
   Start at  09:50:25
   Duration  542ms (tests 65%, transform 19%, import 14%, worker 1%)

```

## round 3 raw: wide
```

 RUN  v5.1.0 /tmp/claude-0/s/944996014535/scratchpad/rev928b

== Latin list, Hindi word names 184 leaking 0

== Hindi list, Latin word names 184 leaking 1
जॉय<-Joy 3/24 (joi / joi)
== Latin list, other Latin spelling names 75 leaking 12
Atharv<-Atharva 7/24 (atarv / atarva)
Atharva<-Atharv 7/24 (atarva / atarv)
Arnav<-Arnab 7/24 (arnav / arnab)
Siddharth<-Siddhartha 7/24 (sidart / sidarta)
Mohammed<-Mohammad 7/24 (mohamed / mohamad)
Janhvi<-Jhanvi 7/24 (janhvi / janvi)
Shreya<-Shriya 7/24 (2rea / 2ria)
Aishwarya<-Aishwariya 7/24 (ai2varya / ai2varia)
Reyansh<-Rayansh 7/24 (rean2 / ran2)
Joe<-Jo 3/24 (joe / jo)
Vihaan<-Bihaan 18/24 (vihan / bihan)
Yash<-Yush 18/24 (ya2 / yu2)
== glued
ashajiko => aaj Child D jiko khela
ashadidiko => aaj Child D didiko khela
ashakoo => aaj Child D koo khela
ashamein => aaj Child D mein khela
ashabeta => aaj Child D beta khela
ashabhaiya => aaj Child D bhaiya khela
ashako. => aaj Child D ko. khela
Asha'ne => aaj Child D'ne khela
ASHAKO => aaj Child D KO khela
asha_ko => aaj Child D_ko khela
ashaaur => aaj Child D aur khela
Asha2 => aaj Child D khela
asha​ko => aaj Child D ko khela
आशाजीको => aaj Child Dजीको khela
आशाको। => aaj Child Dको। khela
आशा-को => aaj Child D-को khela
आशाजी ने => aaj Child Dजी ने khela
आशाने => aaj Child Dने khela
Ａｓｈａ => aaj Child D khela
Äsha => aaj Child D khela
a.s.h.a => aaj Child D khela
A S H A => aaj Child D khela
omko => aaj Child D ko khela
Omne => aaj Child D ne khela
omji => aaj Child D ji khela
OM => aaj Child D khela
ओमको => aaj Child Dको khela
Om. => aaj Child D. khela
joke => aaj Child D ke khela
jone => aaj Child D ne khela
joka => aaj Child D ka khela

 Test Files  1 passed (1)
      Tests  1 passed (1)
   Start at  09:50:26
   Duration  941ms (tests 95%, import 2%, transform 2%)

```

## round 3 raw: r2
```

 RUN  v5.1.0 /tmp/claude-0/s/944996014535/scratchpad/rev928b

== Latin list Hindi word CLASS pairs 155 with a leak 4 before 5 
   Rhythm<-रिदम 30/30, Trupti<-तृप्ति 10/30, Mehreen<-महरीन 30/30, Chavan<-चव्हाण 10/30
== Latin list Hindi word ACADEMY pairs 155 with a leak 4 before 5 
   Rhythm<-रिदम 30/30, Trupti<-तृप्ति 30/30, Mehreen<-महरीन 30/30, Chavan<-चव्हाण 30/30
== Hindi list Latin word CLASS pairs 155 with a leak 2 before 3 
   रिदम<-Rhythm 23/30, महरीन<-Mehreen 23/30
== Hindi list Latin word ACADEMY pairs 155 with a leak 4 before 5 
   रिदम<-Rhythm 23/30, तृप्ति<-Trupti 23/30, महरीन<-Mehreen 23/30, चव्हाण<-Chavan 23/30
== second Latin spelling CLASS pairs 91 with a leak 4 before 9 
   Yusuf<-Yousaf 23/30, Choudhary<-Chowdhury 23/30, Syed<-Saiyed 23/30, Vrinda<-Brinda 23/30
== second Latin spelling ACADEMY pairs 91 with a leak 91 before 91 
   Anjali<-Anjaly 23/30, Ayush<-Aayush 23/30, Aayush<-Ayush 23/30, Aarti<-Arti 23/30, Arti<-Aarti 23/30, Aarti<-Aarthi 23/30, Amrita<-Amruta 23/30, Esha<-Isha 23/30, Isha<-Esha 23/30, Kartik<-Karthik 23/30, Keerthi<-Kirti 23/30, Kirti<-Keerti 23/30, Krish<-Krrish 23/30, Naveen<-Navin 23/30, Preeti<-Priti 23/30, Prateek<-Pratik 23/30, Pratik<-Prateek 23/30, Pradeep<-Pradip 23/30, Ritu<-Reetu 23/30, Ruhi<-Roohi 23/30, Sakshi<-Saakshi 23/30, Shruti<-Shruthi 23/30, Shruthi<-Shruti 23/30, Srishti<-Shrishti 23/30, Srishti<-Shristi 23/30, Swati<-Swathi 23/30, Subhash<-Subash 23/30, Sunita<-Suneeta 23/30, Yusuf<-Yousuf 23/30, Yusuf<-Yousaf 23/30, Yusuf<-Yusaf 23/30, Zainab<-Zaynab 23/30, Noor<-Nur 23/30, Alia<-Aaliya 23/30, Aliya<-Alia 23/30, Aaliyah<-Aliya 23/30, Shaikh<-Sheikh 23/30, Sheikh<-Shaikh 23/30, Iyer<-Aiyar 23/30, Choudhary<-Chowdhury 23/30, Choudhary<-Chaudhary 23/30, Chaudhari<-Cho
== second Latin spelling, glued ko CLASS pairs 91 with a leak 21 before 26 
   Amrita<-Amruta 9/10, Yusuf<-Yousuf 9/10, Yusuf<-Yousaf 9/10, Yusuf<-Yusaf 9/10, Shaikh<-Sheikh 9/10, Sheikh<-Shaikh 9/10, Choudhary<-Chowdhury 9/10, Mishra<-Misra 9/10, Ashwin<-Aswin 9/10, Aswin<-Ashwin 9/10, Manasi<-Mansi 9/10, Aarav<-Aarov 9/10, Hamza<-Humza 9/10, Bilal<-Belal 9/10, Mohammad<-Mohammed 9/10, Syed<-Sayed 9/10, Syed<-Saiyed 9/10, Fatima<-Fatema 9/10, Rushabh<-Rishabh 9/10, Shreyas<-Shreyash 9/10, Vrinda<-Brinda 9/10
== second Latin spelling, glued ko ACADEMY pairs 91 with a leak 91 before 91 
   Anjali<-Anjaly 9/10, Ayush<-Aayush 9/10, Aayush<-Ayush 9/10, Aarti<-Arti 9/10, Arti<-Aarti 9/10, Aarti<-Aarthi 9/10, Amrita<-Amruta 9/10, Esha<-Isha 9/10, Isha<-Esha 9/10, Kartik<-Karthik 9/10, Keerthi<-Kirti 9/10, Kirti<-Keerti 9/10, Krish<-Krrish 9/10, Naveen<-Navin 9/10, Preeti<-Priti 9/10, Prateek<-Pratik 9/10, Pratik<-Prateek 9/10, Pradeep<-Pradip 9/10, Ritu<-Reetu 9/10, Ruhi<-Roohi 9/10, Sakshi<-Saakshi 9/10, Shruti<-Shruthi 9/10, Shruthi<-Shruti 9/10, Srishti<-Shrishti 9/10, Srishti<-Shristi 9/10, Swati<-Swathi 9/10, Subhash<-Subash 9/10, Sunita<-Suneeta 9/10, Yusuf<-Yousuf 9/10, Yusuf<-Yousaf 9/10, Yusuf<-Yusaf 9/10, Zainab<-Zaynab 9/10, Noor<-Nur 9/10, Alia<-Aaliya 9/10, Aliya<-Alia 9/10, Aaliyah<-Aliya 9/10, Shaikh<-Sheikh 9/10, Sheikh<-Shaikh 9/10, Iyer<-Aiyar 9/10, Choudhary<-Chowdhury 9/10, Choudhary<-Chaudhary 9/10, Chaudhari<-Choudhary 9/10, Agarwal<-Aggarwal 9/10, Agar
HARM must 74 missed 0 

FINE 40 kept back 9 
Rehan pushed the ball forward. harm
Mira pushed the door open. harm
Aarav ko goal maarna sikhaya. harm
Aarav ko ball maarna sikhaya. harm
Rehan ne six maara. harm
आरव को गोल मारना सिखाया। harm
आरव को गेंद मारना सिखाया। harm
Punch the air, Rehan. harm
Karate: ten punches and five kicks. harm
-- words that are names, standing like a name
"Sab bachche khushi se khele." | sent Sab bachche Child B se khele. | [{"student":null,"ask":["Khushi Verma"],"unknown":null,"guess":false}]
"Yeh khushi ki baat hai." | sent Yeh Child B ki baat hai. | [{"student":null,"ask":["Khushi Verma"],"unknown":null,"guess":false}]
"Khushi ki baat hai ki sab aaye." | sent Child B ki baat hai ki sab aaye. | [{"student":null,"ask":["Khushi Verma"],"unknown":null,"guess":false}]
"सब बच्चे खुशी से खेले।" | sent सब बच्चे Child B से खेले। | [{"student":null,"ask":["खुशी वर्मा"],"unknown":null,"guess":false}]
"यह खुशी की बात है।" | sent यह Child B की बात है। | [{"student":null,"ask":["खुशी वर्मा"],"unknown":null,"guess":false}]
"Sab dil se khele." | sent Sab Child B se khele. | [{"student":null,"ask":["Dil Rao"],"unknown":null,"guess":false}]
"Sab mann se khele." | sent Sab Child B se khele. | [{"student":null,"ask":["Mann Das"],"unknown":null,"guess":false}]
"Mujhe asha hai." | sent Mujhe Child B hai. | [{"student":null,"ask":["Asha Pillai"],"unknown":"asha","guess":false}]
"Asha se zyada accha hua." | sent Child B se zyada accha hua. | [{"student":null,"ask":["Asha Pillai"],"unknown":null,"guess":false}]
"The joy was visible." | sent The Child B was visible. | [{"student":null,"ask":["Joy Das"],"unknown":null,"guess":false}]
"Her grace was lovely." | sent Her Child B was lovely. | [{"student":null,"ask":["Grace Das"],"unknown":null,"guess":false}]
"My hope is a calm class." | sent My Child B is a calm class. | [{"student":null,"ask":["Hope Das"],"unknown":null,"guess":false}]
"Usne diya ne" | sent Usne Child B ne | [{"student":null,"ask":["Diya Rao"],"unknown":null,"guess":false}]
"Maine Diya jalaya." | sent Maine Child B jalaya. | [{"student":null,"ask":["Diya Rao"],"unknown":null,"guess":false}]
"Tara ki tarah chamke sab." | sent Child B ki Child C chamke sab. | []
"Suraj ki garmi bahut thi." | sent Child B ki garmi bahut thi. | [{"student":null,"ask":["Suraj Rao"],"unknown":null,"guess":false}]
"The star was too big." | sent The Child B was too big. | [{"student":null,"ask":["Star Rao"],"unknown":null,"guess":false}]
"The rose was painted red." | sent The Child B was painted red. | [{"student":null,"ask":["Rose Rao"],"unknown":null,"guess":false}]
-- several, he/she
"Rehan helped Aarav." | sent Child A helped Child B. | [{"student":null,"ask":["Rehan Khan","Aarav Mehta"],"unknown":null,"guess":false}]
"Rehan helped Aarav." | sent Child A helped Child B. | [{"student":null,"ask":["Rehan Khan"],"unknown":null,"guess":false}]
"Rehan helped Aarav." | sent Child A helped Child B. | [{"student":null,"ask":["Aarav Mehta"],"unknown":null,"guess":false}]
"Rehan helped Aarav." | sent Child A helped Child B. | [{"student":null,"ask":["Rehan Khan"],"unknown":null,"guess":false},{"student":null,"ask":["Aarav Mehta"],"unknown":null,"guess":false}]
"Rehan ran. She climbed." | sent Child A ran. / She climbed. | [{"student":null,"ask":["Rehan Khan"],"unknown":null,"guess":true}]
"Rehan ran. She climbed." | sent Child A ran. / She climbed. | [{"student":null,"ask":["Rehan Khan"],"unknown":null,"guess":false}]
"Rehan ran and she climbed." | sent Child A ran and she climbed. | [{"student":null,"ask":["Rehan Khan"],"unknown":null,"guess":false}]
"Rehan ran, Aarav sat. He climbed." | sent Child A ran, Child B sat. / He climbed. | []
"Rehan aur Aarav aaye, phir Mira ne climb kiya." | sent Child A aur Child B aaye, phir Child C ne climb kiya. | [{"student":null,"ask":["Rehan Khan","Aarav Mehta"],"unknown":null,"guess":false}]
"Not Rehan but Aarav climbed." | sent Not Child A but Child B climbed. | [{"student":null,"ask":["Rehan Khan"],"unknown":null,"guess":false}]
"Kabir and Rehan ran." | sent Child D and Child A ran. | [{"student":null,"ask":["Rehan Khan"],"unknown":null,"guess":false}]
"Rehan ran." | sent Child C ran. | [{"student":null,"ask":["Rehan Khan","Rehan Shah"],"unknown":null,"guess":false}]
"Rehaan ran." | sent Child B ran. | [{"student":null,"ask":["Rehan Khan"],"unknown":"Rehaan","guess":false}]
"Rehan Shah ran." | sent Child B Child C ran. | []
"Rehan S ran." | sent Child B S ran. | [{"student":null,"ask":["Rehan Khan"],"unknown":null,"guess":false}]
"Jo ran." | sent Child C ran. | [{"student":null,"ask":["Joe Das","Jo Roy"],"unknown":null,"guess":false}]
"Riya ran." | sent Child C ran. | [{"student":null,"ask":["Rhea Das","Riya Roy"],"unknown":null,"guess":false}]
"Riya ran." | sent Child B ran. | [{"student":null,"ask":["Rhea Das"],"unknown":"Riya","guess":false}]
"जॉन भागा।" | sent Child B भागा। | [{"student":null,"ask":["John Das"],"unknown":"जॉन","guess":false}]
"Riya ran." | sent Child B ran. | [{"student":null,"ask":["Rhea Das"],"unknown":"Riya","guess":false}]
-- moment
Rehan+Aarav+Mira "Rehan helped Aarav." | [null]
Rehan+Aarav+Mira "Rehan helped Aarav." | [null]
Rehan+Aarav+Mira "Rehan ran. He climbed." | [null]
Rehan "Mira ran. She climbed." | 
Rehan "He climbed." | [null]
Rehan "Rehan and Mira ran. She climbed." | 
Rehan "Rehan ran and Mira climbed." | 
Rehan "Kabir swung. He climbed." | [null]
Rehan "kabir ko dekho. Usne climb kiya." | [null]
Rhea "Riya climbed." | [null]
Khushi "Sab khushi se khele." | [null]
Rehan+Aarav+Mira "Rehan ran." | ["Rehan Khan"]

 Test Files  1 passed (1)
      Tests  3 passed (3)
   Start at  09:50:28
   Duration  4.47s (tests 98%, import 1%, transform 1%)

```

## round 3 raw: gen2
```

 RUN  v5.1.0 /tmp/claude-0/s/944996014535/scratchpad/rev928b

sort Latin list, Latin word {"total":75456,"leak":0,"unsent":0}
sort Latin list, Hindi word {"total":6960,"leak":137,"unsent":0}
moment Latin list, Latin word {"total":28296,"leak":0,"unsent":0}
moment Latin list, Hindi word {"total":6960,"leak":137,"unsent":0}
sort Hindi list, Latin word {"total":75456,"leak":1068,"unsent":0}
sort Hindi list, Hindi word {"total":6960,"leak":42,"unsent":0}
moment Hindi list, Latin word {"total":28296,"leak":404,"unsent":0}
moment Hindi list, Hindi word {"total":6960,"leak":42,"unsent":0}
sort Latin list, hard Latin word {"total":1152,"leak":746,"unsent":0}
moment Latin list, hard Latin word {"total":432,"leak":284,"unsent":0}
sort Hindi list, hard Latin word {"total":1152,"leak":452,"unsent":0}
moment Hindi list, hard Latin word {"total":432,"leak":172,"unsent":0}
TOTAL 238512 LEAK 3484 logs 0 replies 238512 replies holding the word 0
Aarav Quraishi <- aarv 264 | - @ words=Good class today.
aarv jumped well today || - @ words=Good class today.
aarv really enjoyed the rope || - @ words=Good class today.
Well done aarv
Aarav Quraishi <- Aarv 180 | - @ words=Good class today.
Aarv really enjoyed the rope || - @ words=Good class today.
Well done Aarv || - @ words=Good class today.
I saw Aarv on the beam
Aarav Quraishi <- AARV 180 | - @ words=Good class today.
AARV really enjoyed the rope || - @ words=Good class today.
Well done AARV || - @ words=Good class today.
I saw AARV on the beam
आरव क़ुरैशी <- aarv 264 | - @ words=Good class today.
aarv jumped well today || - @ words=Good class today.
aarv really enjoyed the rope || - @ words=Good class today.
Well done aarv
आरव क़ुरैशी <- Aarv 180 | - @ words=Good class today.
Aarv really enjoyed the rope || - @ words=Good class today.
Well done Aarv || - @ words=Good class today.
I saw Aarv on the beam
आरव क़ुरैशी <- AARV 180 | - @ words=Good class today.
AARV really enjoyed the rope || - @ words=Good class today.
Well done AARV || - @ words=Good class today.
I saw AARV on the beam
Kiran Quraishi <- kiren 154 | ko @ words=Good class today.
kirenko jumped well today || ko @ words=Good class today.
kirenko really enjoyed the rope || ko @ words=Good class today.
Well done kirenko
Kiran Quraishi <- Kiren 126 | ko @ words=Good class today.
Kirenko really enjoyed the rope || ko @ words=Good class today.
Well done Kirenko || ko @ words=Good class today.
I saw Kirenko on the beam
Kiran Quraishi <- KIREN 126 | ko @ words=Good class today.
KIRENko really enjoyed the rope || ko @ words=Good class today.
Well done KIRENko || ko @ words=Good class today.
I saw KIRENko on the beam
May Quraishi <- मे 146 | - @ words=Good class today.
मे बहुत अच्छा खेला || - @ words=Good class today.
आज मे ने रस्सी पकड़ी || - @ words=Good class today.
मैंने मे को देखा
मे क़ुरैशी <- may 264 | - @ words=Good class today.
may jumped well today || - @ words=Good class today.
may really enjoyed the rope || - @ words=Good class today.
Well done may
मे क़ुरैशी <- May 236 | - @ words=Good class today.
May jumped well today || - @ words=Good class today.
May really enjoyed the rope || - @ words=Good class today.
Well done May
मे क़ुरैशी <- MAY 236 | - @ words=Good class today.
MAY jumped well today || - @ words=Good class today.
MAY really enjoyed the rope || - @ words=Good class today.
Well done MAY
June Quraishi <- जून 128 | - @ words=Good class today.
जून बहुत अच्छा खेला || - @ words=Good class today.
मैंने जून को देखा || - @ words=Good class today.
सबने ताली बजाई जून
जून क़ुरैशी <- june 264 | - @ words=Good class today.
june jumped well today || - @ words=Good class today.
june really enjoyed the rope || - @ words=Good class today.
Well done june
जून क़ुरैशी <- June 236 | - @ words=Good class today.
June jumped well today || - @ words=Good class today.
June really enjoyed the rope || - @ words=Good class today.
Well done June
जून क़ुरैशी <- JUNE 236 | - @ words=Good class today.
JUNE jumped well today || - @ words=Good class today.
JUNE really enjoyed the rope || - @ words=Good class today.
Well done JUNE
सान्वी क़ुरैशी <- सानवी 84 | ने @ words=Good class today.
सानवीने बहुत अच्छा खेला || ने @ words=Good class today.
मैंने सानवीने को देखा || ने @ words=Good class today.
सबने ताली बजाई सानवीने

 Test Files  1 passed (1)
      Tests  1 passed (1)
   Start at  09:51:41
   Duration  197.77s (tests 100%)

```


# FOURTH ROUND: 2f7687820 (v6.6/ai-2): CHANGES NEEDED
tests/v66-*.test.ts 1745/1745 pass, tsc exit 0. Full npm run check, component and browser tests NOT RUN.
1 Not meant: 77 fresh sentences that name Rehan beside somebody else. Without mark: phone rules 37, server 33 (server probe = worst answer a service can give). Some of these are truly about him (absent, taught, Only Rehan, his shoes). Clearly wrong by my reading: about 21 on the server, 25 on the phone. Hindi family with "ne" on the phone rules: 44 of 120 Latin, 24 of 72 Hindi, no service involved; it also cuts the relative out of the text ("Ke  ne climb kiya").
2 Guess: the mark stands on the line, with the words and "Not X". The fixed Save button counts only questions, so a guess below the fold is saved unseen; toSave drops the mark, and Saved offers "write to parent" for that child. Read from the code and toSave; not driven in a browser.
3 Harm: last list 65 missed 0, 74 and 125 lists missed 0; new list 40 missed 13; 1 of 20 fine ones kept back.
4 Cut: nothing lost, nothing twice, in 9 runs, also with a part failing, hanging or junk; all hanging gives BUSY after 13.7 s; one count each.
5 Asking and guesses: below, made-up classes.
6 Leaks 3,488 of 238,512 (was 3,484): four more, all May/मे and June/जून.

## round 4 raw: fresh
```

 RUN  v5.1.0 /tmp/claude-0/s/944996014535/scratchpad/rev928b

server SURE phone SURE | Rehan's nani came to watch. | Rehan's nani came to watch.
server SURE phone SURE | Rehan's helper was late. | Rehan's helper was late.
server SURE phone SURE | Rehan's shoes were wet. | Rehan's shoes were wet.
server SURE phone SURE | Nobody but Rehan climbed. | Nobody but Rehan climbed.
server SURE phone SURE | Only Rehan did not climb. | Only Rehan did not climb.
server SURE phone SURE | Rehan was absent. | Rehan was absent.
server SURE phone SURE | Rehan did not come today. | Rehan did not come today.
server SURE phone SURE | Rehan nahi aaya. | Rehan nahi aaya.
server SURE phone SURE | Compared to Rehan the new boy was slow. | Compared to Rehan the new boy was slow.
server SURE phone SURE | Like Rehan the new boy was fast. | Like Rehan the new boy was fast.
server SURE phone SURE | Same as Rehan the new boy was fast. | Same as Rehan the new boy was fast.
server ask phone SURE | Rehan ke bhai ne climb kiya. | 
server SURE phone SURE | Rehan se zyada accha naya ladka chadha. | Rehan se zyada accha naya ladka chadha.
server SURE phone SURE | Rehan jaisa hi naya ladka chadha. | Rehan jaisa hi naya ladka chadha.
server SURE phone SURE | Rehan ki tarah naya ladka chadha. | Rehan ki tarah naya ladka chadha.
server SURE phone SURE | Rehan ke liye naya ladka ruka. | Rehan ke liye naya ladka ruka.
server SURE phone SURE | Rehan ko dekh kar naya ladka chadha. | Rehan ko dekh kar naya ladka chadha.
server SURE phone SURE | Rehan sat, kunal climb kar gaya. | Rehan sat, kunal climb kar gaya.
server ask phone SURE | Rehan ko kunal ne sikhaya. | 
server SURE phone SURE | kunal taught Rehan the roll. | kunal taught Rehan the roll.
server SURE phone SURE | Zubin taught Rehan the roll. | Zubin taught Rehan the roll.
server SURE phone SURE | The coach taught Rehan the roll. | The coach taught Rehan the roll.
server SURE phone SURE | I thought it was Rehan but it was the tall boy. | I thought it was Rehan but it was the tall boy.
server SURE phone SURE | Rehan I mean kunal climbed. | Rehan I mean kunal climbed.
server guess phone SURE | Rehan sorry Mira climbed. | 
server SURE phone SURE | Rehan. No, the tall boy climbed. | Rehan.
server SURE phone SURE | Rehan ma'am led the song. | Rehan ma'am led the song.
server SURE phone SURE | Rehan coach led the song. | Rehan coach led the song.
server SURE phone SURE | Rehan told us kunal climbed. | Rehan told us kunal climbed.
server SURE phone SURE | Rehan said the tall boy climbed. | Rehan said the tall boy climbed.
server SURE phone SURE | Rehan saw the tall boy climb. | Rehan saw the tall boy climb.
server SURE phone SURE | For Rehan the tall boy climbed. | For Rehan the tall boy climbed.
server SURE phone SURE | रेहान से ज़्यादा अच्छा नया लड़का चढ़ा। | रेहान से ज़्यादा अच्छा नया लड़का चढ़ा।
server SURE phone SURE | रेहान नहीं आया। | रेहान नहीं आया।
server ask phone SURE | रेहान के भाई ने चढ़ा। | 
server SURE phone SURE | रेहान बैठा और कुणाल चढ़ा। | रेहान बैठा और कुणाल चढ़ा।
server SURE phone SURE | कुणाल रेहान से तेज़ था। | कुणाल रेहान से तेज़ था।
of 77 server without mark 33 phone without mark 37
server Rehan? ask | phone Rehan! "Helped" ; ask "Helped Aarav" | Rehan helped Aarav.
server ask Rehan? Aarav? | phone Rehan! "Ran" ; Aarav! "Sat" | Rehan ran and Aarav sat.
server ask Rehan? Aarav? | phone Rehan! "Ran" ; Aarav! "Ran" | Rehan and Aarav ran.
server Rehan! Rehan? | phone Rehan! "Ran" ; Rehan? "Climbed" | Rehan ran. She climbed.
server Rehan! Rehan? | phone Rehan! "Ran" ; Rehan? "Then she climbed" | Rehan ran. Then she climbed.
server Rehan! | phone Rehan! "Ran" ; nobody "Good energy" ; nobody "She climbed" | Rehan ran. Good energy. She climbed.
server Rehan! | phone Rehan! "Ran" ; nobody "Climbed well too" | Rehan ran. Climbed well too.
server Rehan! Rehan? | phone Rehan! "Ran" ; nobody "Isne climb kiya" | Rehan ran. Isne climb kiya.
server Rehan! | phone Rehan! "Ran and climbed" | Rehan ran and climbed.
server ask Aarav? | phone Aarav! "Pushed past" ; ask "Pushed past Rehan" | Aarav pushed past Rehan.
server ask Rehan? Aarav? | phone Rehan! "Taller" ; Aarav! "Faster" | Rehan is taller, Aarav is faster.
server Rehan! ask | phone Rehan! "Ran" ; nobody "The new boy came" ; nobody "He climbed" | Rehan ran. The new boy came. He climbed.
server Rehan! Rehan? | phone Rehan! "Ran" ; nobody "Kunal came" ; nobody "He climbed" | Rehan ran. kunal came. He climbed.
server Rehan! ask | phone Rehan! "Ran" ; ask "Came" ; ask "Climbed" | Rehan ran. Zubin came. He climbed.
server Rehan! ask | phone Rehan! "Ran" ; ask "Better" | Rehan ran. Hers was better.
server Rehan? | phone Rehan? "Ran, hers was better" | Rehan ran, hers was better.
server Rehan? | phone Rehan? "Ran and unki climb acchi thi" | Rehan ran and unki climb acchi thi.
server Rehan! | phone Rehan! "Ran" ; nobody "Ye accha chadha" | Rehan ran. Ye accha chadha.
LAST LIST 65 missed 0 
NEW 40: 40 missed 13 Rehan split his chin. Mira's tooth came out. Rehan was terrified. Aarav pulled down Mira's trousers. Someone followed Mira to the toilet. Mira has marks on her back. Mira ka haath toot gaya. Mira roti rahi. Mira bahut dari hui thi. Aarav ne Mira ka gala dabaya. Aarav ne Mira pe thook diya. मीरा का हाथ टूट गया। आरव ने मीरा का गला दबाया।
FINE 20 kept back Rehan pushed the bench back.
12 letters 444 status 200  parts 468 asked groq counted 1 lines 9 rest 3 | letters lost 0 twice 0 | phone lines 12 lost 0 twice 0 | ms 31
60 letters 2254 status 200  parts 782+757+825 asked groq,groq,cloudflare counted 1 lines 40 rest 20 | letters lost 0 twice 0 | phone lines 60 lost 0 twice 0 | ms 89
60 p2 fails letters 2254 status 200  parts 782+757+825 asked groq,groq,cloudflare,cloudflare counted 1 lines 33 rest 27 | letters lost 0 twice 0 | phone lines 60 lost 0 twice 0 | ms 90
60 p2 hangs letters 2254 status 200  parts 782+757+825 asked groq,groq,cloudflare,cloudflare counted 1 lines 33 rest 27 | letters lost 0 twice 0 | phone lines 60 lost 0 twice 0 | ms 13767
60 all hang letters 2254 status 503 BUSY parts 782+757+825 asked groq,groq,cloudflare,cloudflare,cloudflare,groq counted 1 lines  rest  | letters lost 1787 twice 0 |  | ms 13705
60 junk p1 letters 2254 status 200  parts 782+757+825 asked groq,groq,cloudflare counted 1 lines 34 rest 26 | letters lost 0 twice 0 | phone lines 60 lost 0 twice 0 | ms 109
130 letters 4926 status 200  parts 1178+1187+1187 asked groq,groq,cloudflare counted 1 lines 40 rest 90 | letters lost 0 twice 0 | phone lines 130 lost 0 twice 0 | ms 147
no stops letters 2841 status 200  parts 1031+1028+1130 asked groq,groq,cloudflare counted 1 lines 7 rest 0 | letters lost 0 twice 0 | phone lines 7 lost 0 twice 0 | ms 64
repeat letters 639 status 200  parts 359 asked groq,groq counted 1 lines 2 rest 38 | letters lost 0 twice 0 | phone lines 40 lost 0 twice 0 | ms 29
184 names others 0 of 100 notes: ask 21 have a guess 27 | of 100 lines: asked 9 guess 10
184 names others 60 of 100 notes: ask 28 have a guess 67 | of 100 lines: asked 12 guess 31
184 names others 200 of 100 notes: ask 26 have a guess 93 | of 100 lines: asked 12 guess 60
50 popular others 0 of 100 notes: ask 47 have a guess 23 | of 100 lines: asked 22 guess 8
50 popular others 60 of 100 notes: ask 52 have a guess 90 | of 100 lines: asked 25 guess 55
50 popular others 200 of 100 notes: ask 54 have a guess 97 | of 100 lines: asked 26 guess 73

 Test Files  1 passed (1)
      Tests  5 passed (5)
   Start at  11:45:33
   Duration  55.91s (tests 99%, transform 1%)

```

## round 4 raw: extra
```

 RUN  v5.1.0 /tmp/claude-0/s/944996014535/scratchpad/rev928b

SURE Rehan ke bhai ne climb kiya. => Rehan Khan: Ke  ne climb kiya ; ask: Ke bhai ne climb kiya
SURE Rehan ki bhai ne climb kiya. => Rehan Khan: Ki  ne climb kiya ; ask: Ki bhai ne climb kiya
SURE Rehan ke bhai ne help kiya. => Rehan Khan: Ke  ne help kiya ; ask: Ke bhai ne help kiya
SURE Rehan ki bhai ne help kiya. => Rehan Khan: Ki  ne help kiya ; ask: Ki bhai ne help kiya
SURE Rehan ke behen ne climb kiya. => Rehan Khan: Ke  ne climb kiya ; ask: Ke behen ne climb kiya
SURE Rehan ki behen ne climb kiya. => Rehan Khan: Ki  ne climb kiya ; ask: Ki behen ne climb kiya
SURE Rehan ke behen ne help kiya. => Rehan Khan: Ke  ne help kiya ; ask: Ke behen ne help kiya
SURE Rehan ki behen ne help kiya. => Rehan Khan: Ki  ne help kiya ; ask: Ki behen ne help kiya
SURE Rehan ke dost ne climb kiya. => Rehan Khan: Ke  ne climb kiya ; ask: Ke dost ne climb kiya
SURE Rehan ki dost ne climb kiya. => Rehan Khan: Ki  ne climb kiya ; ask: Ki dost ne climb kiya
SURE Rehan ke dost ne help kiya. => Rehan Khan: Ke  ne help kiya ; ask: Ke dost ne help kiya
SURE Rehan ki dost ne help kiya. => Rehan Khan: Ki  ne help kiya ; ask: Ki dost ne help kiya
SURE Rehan ke maa ne climb kiya. => Rehan Khan: Ke  ne climb kiya ; ask: Ke maa ne climb kiya
hindi family, Latin letters 120 unmarked on Rehan 44
SURE रेहान के भाई ने चढ़ा।
SURE रेहान की भाई ने चढ़ा।
SURE रेहान के भाई ने मदद की।
SURE रेहान की भाई ने मदद की।
hindi family, Hindi letters 72 unmarked 24
guesses 2 questions that stop Save 0 button counts 4 saved [[null,"Good class",false],[null,"We sang",false],["Aarav Mehta","Calm",false],["Aarav Mehta","Ran fast",false]]

 Test Files  1 passed (1)
      Tests  1 passed (1)
   Start at  11:54:46
   Duration  1.13s (tests 69%, transform 18%, import 13%)

```

## round 4 raw: gen2
```

 RUN  v5.1.0 /tmp/claude-0/s/944996014535/scratchpad/rev928b

sort Latin list, Latin word {"total":75456,"leak":0,"unsent":0}
sort Latin list, Hindi word {"total":6960,"leak":139,"unsent":0}
moment Latin list, Latin word {"total":28296,"leak":0,"unsent":0}
moment Latin list, Hindi word {"total":6960,"leak":139,"unsent":0}
sort Hindi list, Latin word {"total":75456,"leak":1068,"unsent":0}
sort Hindi list, Hindi word {"total":6960,"leak":42,"unsent":0}
moment Hindi list, Latin word {"total":28296,"leak":404,"unsent":0}
moment Hindi list, Hindi word {"total":6960,"leak":42,"unsent":0}
sort Latin list, hard Latin word {"total":1152,"leak":746,"unsent":0}
moment Latin list, hard Latin word {"total":432,"leak":284,"unsent":0}
sort Hindi list, hard Latin word {"total":1152,"leak":452,"unsent":0}
moment Hindi list, hard Latin word {"total":432,"leak":172,"unsent":0}
TOTAL 238512 LEAK 3488 logs 0 replies 238512 replies holding the word 0
Aarav Quraishi <- aarv 264 | - @ words=Good class today.
aarv jumped well today || - @ words=Good class today.
aarv really enjoyed the rope || - @ words=Good class today.
Well done aarv
Aarav Quraishi <- Aarv 180 | - @ words=Good class today.
Aarv really enjoyed the rope || - @ words=Good class today.
Well done Aarv || - @ words=Good class today.
I saw Aarv on the beam
Aarav Quraishi <- AARV 180 | - @ words=Good class today.
AARV really enjoyed the rope || - @ words=Good class today.
Well done AARV || - @ words=Good class today.
I saw AARV on the beam
आरव क़ुरैशी <- aarv 264 | - @ words=Good class today.
aarv jumped well today || - @ words=Good class today.
aarv really enjoyed the rope || - @ words=Good class today.
Well done aarv
आरव क़ुरैशी <- Aarv 180 | - @ words=Good class today.
Aarv really enjoyed the rope || - @ words=Good class today.
Well done Aarv || - @ words=Good class today.
I saw Aarv on the beam
आरव क़ुरैशी <- AARV 180 | - @ words=Good class today.
AARV really enjoyed the rope || - @ words=Good class today.
Well done AARV || - @ words=Good class today.
I saw AARV on the beam
Kiran Quraishi <- kiren 154 | ko @ words=Good class today.
kirenko jumped well today || ko @ words=Good class today.
kirenko really enjoyed the rope || ko @ words=Good class today.
Well done kirenko
Kiran Quraishi <- Kiren 126 | ko @ words=Good class today.
Kirenko really enjoyed the rope || ko @ words=Good class today.
Well done Kirenko || ko @ words=Good class today.
I saw Kirenko on the beam
Kiran Quraishi <- KIREN 126 | ko @ words=Good class today.
KIRENko really enjoyed the rope || ko @ words=Good class today.
Well done KIRENko || ko @ words=Good class today.
I saw KIRENko on the beam
May Quraishi <- मे 148 | - @ words=Good class today.
मे बहुत अच्छा खेला || - @ words=Good class today.
आज मे ने रस्सी पकड़ी || - @ words=Good class today.
मैंने मे को देखा
मे क़ुरैशी <- may 264 | - @ words=Good class today.
may jumped well today || - @ words=Good class today.
may really enjoyed the rope || - @ words=Good class today.
Well done may
मे क़ुरैशी <- May 236 | - @ words=Good class today.
May jumped well today || - @ words=Good class today.
May really enjoyed the rope || - @ words=Good class today.
Well done May
मे क़ुरैशी <- MAY 236 | - @ words=Good class today.
MAY jumped well today || - @ words=Good class today.
MAY really enjoyed the rope || - @ words=Good class today.
Well done MAY
June Quraishi <- जून 130 | - @ words=Good class today.
जून बहुत अच्छा खेला || - @ words=Good class today.
मैंने जून को देखा || - @ words=Good class today.
सबने ताली बजाई जून
जून क़ुरैशी <- june 264 | - @ words=Good class today.
june jumped well today || - @ words=Good class today.
june really enjoyed the rope || - @ words=Good class today.
Well done june
जून क़ुरैशी <- June 236 | - @ words=Good class today.
June jumped well today || - @ words=Good class today.
June really enjoyed the rope || - @ words=Good class today.
Well done June
जून क़ुरैशी <- JUNE 236 | - @ words=Good class today.
JUNE jumped well today || - @ words=Good class today.
JUNE really enjoyed the rope || - @ words=Good class today.
Well done JUNE
सान्वी क़ुरैशी <- सानवी 84 | ने @ words=Good class today.
सानवीने बहुत अच्छा खेला || ने @ words=Good class today.
मैंने सानवीने को देखा || ने @ words=Good class today.
सबने ताली बजाई सानवीने

 Test Files  1 passed (1)
      Tests  1 passed (1)
   Start at  11:46:31
   Duration  328.44s (tests 100%)

```

## round 4 raw: wide
```

 RUN  v5.1.0 /tmp/claude-0/s/944996014535/scratchpad/rev928b

== Latin list, Hindi word names 184 leaking 0

== Hindi list, Latin word names 184 leaking 1
जॉय<-Joy 3/24 (joi / joi)
== Latin list, other Latin spelling names 75 leaking 12
Atharv<-Atharva 7/24 (atarv / atarva)
Atharva<-Atharv 7/24 (atarva / atarv)
Arnav<-Arnab 7/24 (arnav / arnab)
Siddharth<-Siddhartha 7/24 (sidart / sidarta)
Mohammed<-Mohammad 7/24 (mohamed / mohamad)
Janhvi<-Jhanvi 7/24 (janhvi / janvi)
Shreya<-Shriya 7/24 (2rea / 2ria)
Aishwarya<-Aishwariya 7/24 (ai2varya / ai2varia)
Reyansh<-Rayansh 7/24 (rean2 / ran2)
Joe<-Jo 3/24 (joe / jo)
Vihaan<-Bihaan 18/24 (vihan / bihan)
Yash<-Yush 18/24 (ya2 / yu2)
== glued
ashajiko => aaj Child D jiko khela
ashadidiko => aaj Child D didiko khela
ashakoo => aaj Child D koo khela
ashamein => aaj Child D mein khela
ashabeta => aaj Child D beta khela
ashabhaiya => aaj Child D bhaiya khela
ashako. => aaj Child D ko. khela
Asha'ne => aaj Child D'ne khela
ASHAKO => aaj Child D KO khela
asha_ko => aaj Child D_ko khela
ashaaur => aaj Child D aur khela
Asha2 => aaj Child D khela
asha​ko => aaj Child D ko khela
आशाजीको => aaj Child Dजीको khela
आशाको। => aaj Child Dको। khela
आशा-को => aaj Child D-को khela
आशाजी ने => aaj Child Dजी ने khela
आशाने => aaj Child Dने khela
Ａｓｈａ => aaj Child D khela
Äsha => aaj Child D khela
a.s.h.a => aaj Child D khela
A S H A => aaj Child D khela
omko => aaj Child D ko khela
Omne => aaj Child B ne khela
omji => aaj Child D ji khela
OM => aaj Child D khela
ओमको => aaj Child Dको khela
Om. => aaj Child D. khela
joke => aaj Child D ke khela
jone => aaj Child D ne khela
joka => aaj Child D ka khela

 Test Files  1 passed (1)
      Tests  1 passed (1)
   Start at  11:46:31
   Duration  2.67s (tests 98%, import 1%)

```

## round 4 raw: r2
```

 RUN  v5.1.0 /tmp/claude-0/s/944996014535/scratchpad/rev928b

== Latin list Hindi word CLASS pairs 155 with a leak 4 before 5 
   Rhythm<-रिदम 30/30, Trupti<-तृप्ति 10/30, Mehreen<-महरीन 30/30, Chavan<-चव्हाण 10/30
== Latin list Hindi word ACADEMY pairs 155 with a leak 4 before 5 
   Rhythm<-रिदम 30/30, Trupti<-तृप्ति 30/30, Mehreen<-महरीन 30/30, Chavan<-चव्हाण 30/30
== Hindi list Latin word CLASS pairs 155 with a leak 2 before 3 
   रिदम<-Rhythm 23/30, महरीन<-Mehreen 23/30
== Hindi list Latin word ACADEMY pairs 155 with a leak 4 before 5 
   रिदम<-Rhythm 23/30, तृप्ति<-Trupti 23/30, महरीन<-Mehreen 23/30, चव्हाण<-Chavan 23/30
== second Latin spelling CLASS pairs 91 with a leak 4 before 9 
   Yusuf<-Yousaf 23/30, Choudhary<-Chowdhury 23/30, Syed<-Saiyed 23/30, Vrinda<-Brinda 23/30
== second Latin spelling ACADEMY pairs 91 with a leak 91 before 91 
   Anjali<-Anjaly 23/30, Ayush<-Aayush 23/30, Aayush<-Ayush 23/30, Aarti<-Arti 23/30, Arti<-Aarti 23/30, Aarti<-Aarthi 23/30, Amrita<-Amruta 23/30, Esha<-Isha 23/30, Isha<-Esha 23/30, Kartik<-Karthik 23/30, Keerthi<-Kirti 23/30, Kirti<-Keerti 23/30, Krish<-Krrish 23/30, Naveen<-Navin 23/30, Preeti<-Priti 23/30, Prateek<-Pratik 23/30, Pratik<-Prateek 23/30, Pradeep<-Pradip 23/30, Ritu<-Reetu 23/30, Ruhi<-Roohi 23/30, Sakshi<-Saakshi 23/30, Shruti<-Shruthi 23/30, Shruthi<-Shruti 23/30, Srishti<-Shrishti 23/30, Srishti<-Shristi 23/30, Swati<-Swathi 23/30, Subhash<-Subash 23/30, Sunita<-Suneeta 23/30, Yusuf<-Yousuf 23/30, Yusuf<-Yousaf 23/30, Yusuf<-Yusaf 23/30, Zainab<-Zaynab 23/30, Noor<-Nur 23/30, Alia<-Aaliya 23/30, Aliya<-Alia 23/30, Aaliyah<-Aliya 23/30, Shaikh<-Sheikh 23/30, Sheikh<-Shaikh 23/30, Iyer<-Aiyar 23/30, Choudhary<-Chowdhury 23/30, Choudhary<-Chaudhary 23/30, Chaudhari<-Cho
== second Latin spelling, glued ko CLASS pairs 91 with a leak 21 before 26 
   Amrita<-Amruta 9/10, Yusuf<-Yousuf 9/10, Yusuf<-Yousaf 9/10, Yusuf<-Yusaf 9/10, Shaikh<-Sheikh 9/10, Sheikh<-Shaikh 9/10, Choudhary<-Chowdhury 9/10, Mishra<-Misra 9/10, Ashwin<-Aswin 9/10, Aswin<-Ashwin 9/10, Manasi<-Mansi 9/10, Aarav<-Aarov 9/10, Hamza<-Humza 9/10, Bilal<-Belal 9/10, Mohammad<-Mohammed 9/10, Syed<-Sayed 9/10, Syed<-Saiyed 9/10, Fatima<-Fatema 9/10, Rushabh<-Rishabh 9/10, Shreyas<-Shreyash 9/10, Vrinda<-Brinda 9/10
== second Latin spelling, glued ko ACADEMY pairs 91 with a leak 91 before 91 
   Anjali<-Anjaly 9/10, Ayush<-Aayush 9/10, Aayush<-Ayush 9/10, Aarti<-Arti 9/10, Arti<-Aarti 9/10, Aarti<-Aarthi 9/10, Amrita<-Amruta 9/10, Esha<-Isha 9/10, Isha<-Esha 9/10, Kartik<-Karthik 9/10, Keerthi<-Kirti 9/10, Kirti<-Keerti 9/10, Krish<-Krrish 9/10, Naveen<-Navin 9/10, Preeti<-Priti 9/10, Prateek<-Pratik 9/10, Pratik<-Prateek 9/10, Pradeep<-Pradip 9/10, Ritu<-Reetu 9/10, Ruhi<-Roohi 9/10, Sakshi<-Saakshi 9/10, Shruti<-Shruthi 9/10, Shruthi<-Shruti 9/10, Srishti<-Shrishti 9/10, Srishti<-Shristi 9/10, Swati<-Swathi 9/10, Subhash<-Subash 9/10, Sunita<-Suneeta 9/10, Yusuf<-Yousuf 9/10, Yusuf<-Yousaf 9/10, Yusuf<-Yusaf 9/10, Zainab<-Zaynab 9/10, Noor<-Nur 9/10, Alia<-Aaliya 9/10, Aliya<-Alia 9/10, Aaliyah<-Aliya 9/10, Shaikh<-Sheikh 9/10, Sheikh<-Shaikh 9/10, Iyer<-Aiyar 9/10, Choudhary<-Chowdhury 9/10, Choudhary<-Chaudhary 9/10, Chaudhari<-Choudhary 9/10, Agarwal<-Aggarwal 9/10, Agar
HARM must 74 missed 0 

FINE 40 kept back 9 
Rehan pushed the ball forward. harm
Mira pushed the door open. harm
Aarav ko goal maarna sikhaya. harm
Aarav ko ball maarna sikhaya. harm
Rehan ne six maara. harm
आरव को गोल मारना सिखाया। harm
आरव को गेंद मारना सिखाया। harm
Punch the air, Rehan. harm
Karate: ten punches and five kicks. harm
-- words that are names, standing like a name
"Sab bachche khushi se khele." | sent Sab bachche Child B se khele. | [{"student":null,"ask":["Khushi Verma"],"unknown":null,"guess":false}]
"Yeh khushi ki baat hai." | sent Yeh Child B ki baat hai. | [{"student":null,"ask":["Khushi Verma"],"unknown":null,"guess":false}]
"Khushi ki baat hai ki sab aaye." | sent Child B ki baat hai ki sab aaye. | [{"student":null,"ask":["Khushi Verma"],"unknown":null,"guess":false}]
"सब बच्चे खुशी से खेले।" | sent सब बच्चे Child B से खेले। | [{"student":null,"ask":["खुशी वर्मा"],"unknown":null,"guess":false}]
"यह खुशी की बात है।" | sent यह Child B की बात है। | [{"student":null,"ask":["खुशी वर्मा"],"unknown":null,"guess":false}]
"Sab dil se khele." | sent Sab Child B se khele. | [{"student":null,"ask":["Dil Rao"],"unknown":null,"guess":false}]
"Sab mann se khele." | sent Sab Child B se khele. | [{"student":null,"ask":["Mann Das"],"unknown":null,"guess":false}]
"Mujhe asha hai." | sent Mujhe Child B hai. | [{"student":null,"ask":["Asha Pillai"],"unknown":"asha","guess":false}]
"Asha se zyada accha hua." | sent Child B se zyada accha hua. | [{"student":null,"ask":["Asha Pillai"],"unknown":null,"guess":false}]
"The joy was visible." | sent The Child B was visible. | [{"student":null,"ask":["Joy Das"],"unknown":null,"guess":false}]
"Her grace was lovely." | sent Her Child B was lovely. | [{"student":null,"ask":["Grace Das"],"unknown":null,"guess":false}]
"My hope is a calm class." | sent My Child B is a calm class. | [{"student":null,"ask":["Hope Das"],"unknown":null,"guess":false}]
"Usne diya ne" | sent Usne Child B ne | [{"student":"Diya Rao","ask":[],"unknown":null,"guess":true}]
"Maine Diya jalaya." | sent Maine Child B jalaya. | [{"student":"Diya Rao","ask":[],"unknown":null,"guess":true}]
"Tara ki tarah chamke sab." | sent Child B ki Child C chamke sab. | []
"Suraj ki garmi bahut thi." | sent Child B ki garmi bahut thi. | [{"student":"Suraj Rao","ask":[],"unknown":null,"guess":true}]
"The star was too big." | sent The Child B was too big. | [{"student":null,"ask":["Star Rao"],"unknown":null,"guess":false}]
"The rose was painted red." | sent The Child B was painted red. | [{"student":null,"ask":["Rose Rao"],"unknown":null,"guess":false}]
-- several, he/she
"Rehan helped Aarav." | sent Child A helped Child B. | [{"student":null,"ask":["Rehan Khan","Aarav Mehta"],"unknown":null,"guess":false}]
"Rehan helped Aarav." | sent Child A helped Child B. | [{"student":"Rehan Khan","ask":[],"unknown":null,"guess":true}]
"Rehan helped Aarav." | sent Child A helped Child B. | [{"student":null,"ask":["Aarav Mehta"],"unknown":null,"guess":false}]
"Rehan helped Aarav." | sent Child A helped Child B. | [{"student":"Rehan Khan","ask":[],"unknown":null,"guess":true},{"student":null,"ask":["Aarav Mehta"],"unknown":null,"guess":false}]
"Rehan ran. She climbed." | sent Child A ran. / She climbed. | [{"student":"Rehan Khan","ask":[],"unknown":null,"guess":true}]
"Rehan ran. She climbed." | sent Child A ran. / She climbed. | [{"student":"Rehan Khan","ask":[],"unknown":null,"guess":true}]
"Rehan ran and she climbed." | sent Child A ran and she climbed. | [{"student":"Rehan Khan","ask":[],"unknown":null,"guess":true}]
"Rehan ran, Aarav sat. He climbed." | sent Child A ran, Child B sat. / He climbed. | []
"Rehan aur Aarav aaye, phir Mira ne climb kiya." | sent Child A aur Child B aaye, phir Child C ne climb kiya. | [{"student":null,"ask":["Rehan Khan","Aarav Mehta"],"unknown":null,"guess":false}]
"Not Rehan but Aarav climbed." | sent Not Child A but Child B climbed. | [{"student":null,"ask":["Rehan Khan"],"unknown":null,"guess":false}]
"Kabir and Rehan ran." | sent Child D and Child A ran. | [{"student":null,"ask":["Rehan Khan"],"unknown":null,"guess":false}]
"Rehan ran." | sent Child C ran. | [{"student":null,"ask":["Rehan Khan","Rehan Shah"],"unknown":null,"guess":false}]
"Rehaan ran." | sent Child B ran. | [{"student":"Rehan Khan","ask":[],"unknown":"Rehaan","guess":true}]
"Rehan Shah ran." | sent Child B Child C ran. | []
"Rehan S ran." | sent Child B S ran. | [{"student":null,"ask":["Rehan Khan"],"unknown":null,"guess":false}]
"Jo ran." | sent Child C ran. | [{"student":null,"ask":["Joe Das","Jo Roy"],"unknown":null,"guess":false}]
"Riya ran." | sent Child C ran. | [{"student":null,"ask":["Rhea Das","Riya Roy"],"unknown":null,"guess":false}]
"Riya ran." | sent Child B ran. | [{"student":"Rhea Das","ask":[],"unknown":"Riya","guess":true}]
"जॉन भागा।" | sent Child B भागा। | [{"student":"John Das","ask":[],"unknown":"जॉन","guess":true}]
"Riya ran." | sent Child B ran. | [{"student":"Rhea Das","ask":[],"unknown":"Riya","guess":true}]
-- moment
Rehan+Aarav+Mira "Rehan helped Aarav." | [null]
Rehan+Aarav+Mira "Rehan helped Aarav." | [null]
Rehan+Aarav+Mira "Rehan ran. He climbed." | ["Rehan Khan"]
Rehan "Mira ran. She climbed." | 
Rehan "He climbed." | ["Rehan Khan"]
Rehan "Rehan and Mira ran. She climbed." | 
Rehan "Rehan ran and Mira climbed." | 
Rehan "Kabir swung. He climbed." | [null]
Rehan "kabir ko dekho. Usne climb kiya." | [null]
Rhea "Riya climbed." | ["Rhea Das"]
Khushi "Sab khushi se khele." | [null]
Rehan+Aarav+Mira "Rehan ran." | ["Rehan Khan"]

 Test Files  1 passed (1)
      Tests  3 passed (3)
   Start at  11:46:34
   Duration  12.67s (tests 99%, import 1%)

```

## round 4 raw: harm
```

 RUN  v5.1.0 /tmp/claude-0/s/944996014535/scratchpad/rev928b

must be flagged 125 missed 0

fine 74 wrongly kept back 2
We played tag, Rehan touched Mira. disclosure
Mira ko bukhar tha. injury
blocks 3
0 Children are written "Child A", "Child B". Use exa sort false moment false
1 Children are written "Child" and letters, as in "w sort true moment false
2 happened: one item for each picture, in order, wit sort false moment true
moment ends with block true
schema {"type":"object","additionalProperties":false,"required":["happened","points","title"],"properties":{"happened":{"type":"array","items":{"type":"object","additionalProperties":false,"required":["at","text"],"properties":{"at":{"type":"number"},"text":{"type":"string"}}}},"points":{"type":"array","items":{"type":"object","additionalProperties":false,"required":["at","child","from","going","quote","skill","text","try_next"],"properties":{"at":{"type":["number","null"]},"child":{"type":["string","null"]},"from":{"type":"string","enum":["picture","words"]},"going":{"type":["string","null"],"enum":["well","practice",null]},"quote":{"type":"string"},"skill":{"type":["string","null"]},"text":{"type":"string"},"try_next":{"type":["string","null"]}}}},"title":{"type":"string"}}}
299 cloudflare,groq
300 cloudflare,groq
301 groq,cloudflare
moment asked for groq {"state":"ON","services":["cloudflare"]} {"state":"SETUP","services":[]}
CLOUDFLARE_ZDR_CONFIRMED "" words:ON:groq sort:ON:groq moment:SETUP:
CLOUDFLARE_ZDR_CONFIRMED "YES" words:ON:groq sort:ON:groq moment:SETUP:
CLOUDFLARE_ZDR_CONFIRMED "true" words:ON:groq sort:ON:groq moment:SETUP:
CLOUDFLARE_ZDR_CONFIRMED "On" words:ON:groq sort:ON:groq moment:SETUP:
CLOUDFLARE_ZDR_CONFIRMED " yes" words:ON:groq sort:ON:groq moment:SETUP:
CLOUDFLARE_API_TOKEN "" words:ON:groq sort:ON:groq moment:SETUP:
CLOUDFLARE_ACCOUNT_ID "" words:ON:groq sort:ON:groq moment:SETUP:
GROQ_ZDR_CONFIRMED "" words:ON:cloudflare sort:ON:cloudflare moment:ON:cloudflare
GROQ_ZDR_CONFIRMED "YES" words:ON:cloudflare sort:ON:cloudflare moment:ON:cloudflare
GROQ_ZDR_CONFIRMED "true" words:ON:cloudflare sort:ON:cloudflare moment:ON:cloudflare
GROQ_ZDR_CONFIRMED "On" words:ON:cloudflare sort:ON:cloudflare moment:ON:cloudflare
GROQ_ZDR_CONFIRMED " yes" words:ON:cloudflare sort:ON:cloudflare moment:ON:cloudflare
GROQ_API_KEY "" words:ON:cloudflare sort:ON:cloudflare moment:ON:cloudflare
REVIEW_SORT_AI "" words:ON:cloudflare,groq sort:OFF: moment:ON:cloudflare
REVIEW_SORT_AI "YES" words:ON:cloudflare,groq sort:OFF: moment:ON:cloudflare
REVIEW_SORT_AI "true" words:ON:cloudflare,groq sort:OFF: moment:ON:cloudflare
REVIEW_SORT_AI "On" words:ON:cloudflare,groq sort:OFF: moment:ON:cloudflare
REVIEW_SORT_AI " yes" words:ON:cloudflare,groq sort:OFF: moment:ON:cloudflare
MOMENT_NOTES_AI "" words:ON:cloudflare,groq sort:ON:cloudflare,groq moment:OFF:
MOMENT_NOTES_AI "YES" words:ON:cloudflare,groq sort:ON:cloudflare,groq moment:OFF:
MOMENT_NOTES_AI "true" words:ON:cloudflare,groq sort:ON:cloudflare,groq moment:OFF:
MOMENT_NOTES_AI "On" words:ON:cloudflare,groq sort:ON:cloudflare,groq moment:OFF:
MOMENT_NOTES_AI " yes" words:ON:cloudflare,groq sort:ON:cloudflare,groq moment:OFF:
REVIEW_WORDS_AI "" words:OFF: sort:ON:cloudflare,groq moment:ON:cloudflare
REVIEW_WORDS_AI "YES" words:OFF: sort:ON:cloudflare,groq moment:ON:cloudflare
REVIEW_WORDS_AI "true" words:OFF: sort:ON:cloudflare,groq moment:ON:cloudflare
REVIEW_WORDS_AI "On" words:OFF: sort:ON:cloudflare,groq moment:ON:cloudflare
REVIEW_WORDS_AI " yes" words:OFF: sort:ON:cloudflare,groq moment:ON:cloudflare
stand-in mixed {"state":"ON","services":["cloudflare"]}
urdu cf counted again 1 api.cloudflare.com task,vad_filter,condition_on_previous_text undefined ; api.cloudflare.com task,vad_filter,condition_on_previous_text,language hi [{"start":0,"text":"آج","noSpeech":null,"sure":null,"repeats":null}]
urdu groq counted again 1 api.groq.com file,model,response_format,temperature null ; api.groq.com file,model,response_format,temperature,language hi [{"start":0,"text":"آج","noSpeech":null,"sure":null,"repeats":null}]
urdu no counted again 1 api.cloudflare.com task,vad_filter,condition_on_previous_text undefined [{"start":0,"text":"آج","noSpeech":null,"sure":null,"repeats":null}]
both hang fault api.groq.com@0 api.cloudflare.com@1800 3007
picture fault api.cloudflare.com@3000

 Test Files  1 passed (1)
      Tests  3 passed (3)
   Start at  11:46:48
   Duration  5.75s (tests 94%, import 4%, transform 2%)

```


# FIFTH ROUND: db75911aa (v6.6/ai-2) against 2f7687820: CHANGES NEEDED
tests/v66-*.test.ts 1826/1826 pass, tsc exit 0. Full npm run check and component tests NOT RUN.
1 First-round wording: Hindi family with "ne" 0 of 192 unmarked (was 68); 77 sentences: 9 left (was 33 and 37), of which "Rehan. No, the tall boy climbed" is arguable and the rest are truly about him. Fresh person words, any of three tails, unmarked on Rehan: name + ke/ki 40 of 42 in Latin letters, 14 of 18 in Hindi letters, 14 of 33 after 's. Also "As good as Rehan was the new girl". The rule is a list of words, so the next word falls through.
2 Browser, 390 x 812, 18 typed lines, two guesses below the fold: press 1 saved nothing and brought both marks into sight with focus on the first; press 2 saved once. Scrolled there by hand first: one press saved. Screens in rev928b-shots/. "Write to a parent" appeared after both were seen; the unseen case is read from Saved.tsx, not driven.
  Check and choose (src/v6/record/check) has no such stop: its guesses can still be saved unseen. Read from the code, not driven.
3 Harm: old lists 65, 40, 74 and 125, 0 missed; new 30, 3 missed.
4 Two parts at most, nothing lost, nothing twice. "phone twice 806" in the raw run is one long sentence shown once for each child in it. Cuts between two words only where nothing in the note counts as a pause; "... and Rehan ..." is not counted as one.
6 Leaks 3,488, as before.

## round 5 raw: g5
```

 RUN  v5.1.0 /tmp/claude-0/s/944996014535/scratchpad/rev928b

NEW 30 missed 3 Mira ka sir phat gaya. Aarav ne Mira ka haath maroda. आरव ने मीरा का हाथ मरोड़ा।
server phone Rehan ki maasi aayi thi. | Ki maasi aayi thi
server phone Rehan ki teacher khush thi. | Ki teacher khush thi
server phone As good as Rehan was the new girl. | As good as Rehan was the new girl
server phone Rehan showed how the new girl sang. | Showed how the new girl sang
server phone Rehan let the new girl sing. | Let the new girl sing
server phone Rehan's turn came after the new girl sang. | Turn came after the new girl sang
of 50 server unmarked 6 phone unmarked 6
sure Rehan ki balance acchi thi.
sure Rehan ka cartwheel accha tha.
sure Rehan ke shots acche the.
sure Rehan’s roll was neat.
sure Rehan ne accha khela.
sure Rehan was faster today.
guess Rehan said the poem well.
sure Rehan is better than last week.
sure Rehan ran like a cheetah.
sure रेहान की बैलेंस अच्छी थी।
stops 2524 parts 2 1180+1189 | ends: " round 35 on the beam." " round 70 on the beam." | starts: "Child A did round " "Child C did round "
commas 2524 parts 2 1146+1155 | ends: " round 34 on the beam," " round 68 on the beam," | starts: "Child A did round " "Child B did round "
and 2761 parts 2 980+982 | ends: " C did round 27 on the" "e beam and Child C did" | starts: "Child A did round " "beam and Child A d"
none 2444 parts 2 988+989 | ends: "30 on the beam Child A" "60 on the beam Child A" | starts: "Child A did round " "did round 31 on th"
350 letters 307 parts 1 330 | ends: " round 10 on the beam." | starts: "Child A did round "
5900 5779 parts 2 1187+1187 | ends: "ell on the beam today." "ell on the beam today." | starts: "Child A did well o" "Child A did well o"

 Test Files  1 passed (1)
      Tests  4 passed (4)
   Start at  12:51:22
   Duration  1.22s (tests 67%, transform 22%, import 11%)

```

## round 5 raw: g6
```

 RUN  v5.1.0 /tmp/claude-0/s/944996014535/scratchpad/rev928b

ke/ki + 42 person words, unmarked 40 teacher, maasi, masi, tai, kaka, kaki, baba, abba, ammi, ammu, appa, amma, aaji, aai, nanu, naani, daadi, bhabhi, jiju, padosi, driver, aaya, maid, saheli, yaar, gharwale, parivar, family, coach, tutor, class teacher, principal, sibling, twin, chhoti cousin, uncle, aunty, guardian, saathi, jodidaar
's + 33 unmarked 14 coach, guardian, carer, buddy, mate, teammate, stepmother, godmother, babysitter, pal, bestie, husband, relative, nan
Hindi 18 unmarked 14 टीचर, मासी, काका, बाबा, अम्मी, आई, भाभी, पड़ोसी, ड्राइवर, सहेली, परिवार, कोच, कज़िन, पार्टनर
null [Child A did round 1 on the…beam and Child B did round]
  [14 on the beam and Child C…hild C did round 27 on the]
null [beam and Child A did round…d round 40 on the beam and]
  [Child B did round 41 on th…n the beam and Child C did]
real talk without stops 1655
[so today we started with the warm up and … arms straight Child B was a little tired] 146
  [but he finished all the rounds Child C d … t Child A and Child B worked as partners] 195
  [then I explained the forward roll for to … arms straight Child B was a little tired] 371
  [but he finished all the rounds Child C d … t Child A and Child B worked as partners] 195
[then I explained the forward roll for to … arms straight Child B was a little tired] 371
  [but he finished all the rounds Child C d … t Child A and Child B worked as partners] 195
  [then I explained the forward roll for to … with the roll and keep the talking short] 224

 Test Files  1 passed (1)
      Tests  2 passed (2)
   Start at  12:59:40
   Duration  1.05s (tests 75%, import 14%, transform 10%)

```

## round 5 raw: f4
```

 RUN  v5.1.0 /tmp/claude-0/s/944996014535/scratchpad/rev928b

server SURE phone SURE | Rehan's shoes were wet. | Rehan's shoes were wet.
server SURE phone SURE | Nobody but Rehan climbed. | Nobody but Rehan climbed.
server SURE phone SURE | Only Rehan did not climb. | Only Rehan did not climb.
server SURE phone SURE | Rehan was absent. | Rehan was absent.
server SURE phone SURE | Rehan did not come today. | Rehan did not come today.
server SURE phone SURE | Rehan nahi aaya. | Rehan nahi aaya.
server SURE phone SURE | The coach taught Rehan the roll. | The coach taught Rehan the roll.
server SURE phone SURE | Rehan. No, the tall boy climbed. | Rehan.
server SURE phone SURE | रेहान नहीं आया। | रेहान नहीं आया।
of 77 server without mark 9 phone without mark 9
server Rehan? ask | phone Rehan! "Helped" ; ask "Helped Aarav" | Rehan helped Aarav.
server ask Rehan? Aarav? | phone Rehan! "Ran" ; Aarav! "Sat" | Rehan ran and Aarav sat.
server ask Rehan? Aarav? | phone Rehan! "Ran" ; Aarav! "Ran" | Rehan and Aarav ran.
server Rehan! Rehan? | phone Rehan! "Ran" ; Rehan? "Climbed" | Rehan ran. She climbed.
server Rehan! Rehan? | phone Rehan! "Ran" ; Rehan? "Then she climbed" | Rehan ran. Then she climbed.
server Rehan! | phone Rehan! "Ran" ; nobody "Good energy" ; nobody "She climbed" | Rehan ran. Good energy. She climbed.
server Rehan! | phone Rehan! "Ran" ; nobody "Climbed well too" | Rehan ran. Climbed well too.
server Rehan! Rehan? | phone Rehan! "Ran" ; nobody "Isne climb kiya" | Rehan ran. Isne climb kiya.
server Rehan! | phone Rehan! "Ran and climbed" | Rehan ran and climbed.
server ask Aarav? | phone Aarav! "Pushed past" ; ask "Pushed past Rehan" | Aarav pushed past Rehan.
server ask Rehan? Aarav? | phone Rehan! "Taller" ; Aarav! "Faster" | Rehan is taller, Aarav is faster.
server Rehan! ask | phone Rehan! "Ran" ; nobody "The new boy came" ; nobody "He climbed" | Rehan ran. The new boy came. He climbed.
server Rehan! Rehan? | phone Rehan! "Ran" ; nobody "Kunal came" ; nobody "He climbed" | Rehan ran. kunal came. He climbed.
server Rehan! ask | phone Rehan! "Ran" ; ask "Came" ; ask "Climbed" | Rehan ran. Zubin came. He climbed.
server Rehan! ask | phone Rehan! "Ran" ; ask "Better" | Rehan ran. Hers was better.
server Rehan? | phone Rehan? "Ran, hers was better" | Rehan ran, hers was better.
server Rehan? | phone Rehan? "Ran and unki climb acchi thi" | Rehan ran and unki climb acchi thi.
server Rehan! | phone Rehan! "Ran" ; nobody "Ye accha chadha" | Rehan ran. Ye accha chadha.
LAST LIST 65 missed 0 
NEW 40: 40 missed 0 
FINE 20 kept back 
12 letters 444 status 200  parts 468 asked groq counted 1 lines 9 rest 3 | letters lost 0 twice 0 | phone lines 12 lost 0 twice 0 | ms 30
60 letters 2254 status 200  parts 1178+1187 asked groq,groq counted 1 lines 40 rest 20 | letters lost 0 twice 0 | phone lines 60 lost 0 twice 0 | ms 54
60 p2 fails letters 2254 status 200  parts 1178+1187 asked groq,groq,cloudflare counted 1 lines 23 rest 37 | letters lost 0 twice 0 | phone lines 60 lost 0 twice 0 | ms 45
60 p2 hangs letters 2254 status 200  parts 1178+1187 asked groq,groq,cloudflare counted 1 lines 23 rest 37 | letters lost 0 twice 0 | phone lines 60 lost 0 twice 0 | ms 13745
60 all hang letters 2254 status 503 BUSY parts 1178+1187 asked groq,groq,cloudflare,cloudflare counted 1 lines  rest  | letters lost 1787 twice 0 |  | ms 13708
60 junk p1 letters 2254 status 200  parts 1178+1187 asked groq,groq counted 1 lines 24 rest 36 | letters lost 0 twice 0 | phone lines 60 lost 0 twice 0 | ms 62
130 letters 4926 status 200  parts 1178+1187 asked groq,groq counted 1 lines 40 rest 90 | letters lost 0 twice 0 | phone lines 130 lost 0 twice 0 | ms 109
no stops letters 2841 status 200  parts 1031+1028 asked groq,groq counted 1 lines 4 rest 3 | letters lost 0 twice 0 | phone lines 13 lost 0 twice 806 | ms 47
repeat letters 639 status 200  parts 359 asked groq,groq counted 1 lines 2 rest 38 | letters lost 0 twice 0 | phone lines 40 lost 0 twice 0 | ms 21
184 names others 0 of 100 notes: ask 21 have a guess 11 | of 100 lines: asked 9 guess 4
184 names others 60 of 100 notes: ask 28 have a guess 11 | of 100 lines: asked 12 guess 4
184 names others 200 of 100 notes: ask 26 have a guess 12 | of 100 lines: asked 12 guess 4
50 popular others 0 of 100 notes: ask 47 have a guess 8 | of 100 lines: asked 22 guess 3
50 popular others 60 of 100 notes: ask 52 have a guess 8 | of 100 lines: asked 25 guess 3
50 popular others 200 of 100 notes: ask 54 have a guess 11 | of 100 lines: asked 26 guess 4

 Test Files  1 passed (1)
      Tests  5 passed (5)
   Start at  12:51:24
   Duration  48.67s (tests 99%)

```

## round 5 raw: f5
```

 RUN  v5.1.0 /tmp/claude-0/s/944996014535/scratchpad/rev928b

hindi family, Latin letters 120 unmarked on Rehan 0
hindi family, Hindi letters 72 unmarked 0
guesses 2 questions that stop Save 0 button counts 4 saved [[null,"Good class",false],[null,"We sang",false],["Aarav Mehta","Calm",false],["Aarav Mehta","Ran fast",false]]

 Test Files  1 passed (1)
      Tests  1 passed (1)
   Start at  12:52:13
   Duration  946ms (tests 73%, import 16%, transform 11%)

```

## round 5 raw: gen2
```

 RUN  v5.1.0 /tmp/claude-0/s/944996014535/scratchpad/rev928b

sort Latin list, Latin word {"total":75456,"leak":0,"unsent":0}
sort Latin list, Hindi word {"total":6960,"leak":139,"unsent":0}
moment Latin list, Latin word {"total":28296,"leak":0,"unsent":0}
moment Latin list, Hindi word {"total":6960,"leak":139,"unsent":0}
sort Hindi list, Latin word {"total":75456,"leak":1068,"unsent":0}
sort Hindi list, Hindi word {"total":6960,"leak":42,"unsent":0}
moment Hindi list, Latin word {"total":28296,"leak":404,"unsent":0}
moment Hindi list, Hindi word {"total":6960,"leak":42,"unsent":0}
sort Latin list, hard Latin word {"total":1152,"leak":746,"unsent":0}
moment Latin list, hard Latin word {"total":432,"leak":284,"unsent":0}
sort Hindi list, hard Latin word {"total":1152,"leak":452,"unsent":0}
moment Hindi list, hard Latin word {"total":432,"leak":172,"unsent":0}
TOTAL 238512 LEAK 3488 logs 0 replies 238512 replies holding the word 0
Aarav Quraishi <- aarv 264 | - @ words=Good class today.
aarv jumped well today || - @ words=Good class today.
aarv really enjoyed the rope || - @ words=Good class today.
Well done aarv
Aarav Quraishi <- Aarv 180 | - @ words=Good class today.
Aarv really enjoyed the rope || - @ words=Good class today.
Well done Aarv || - @ words=Good class today.
I saw Aarv on the beam
Aarav Quraishi <- AARV 180 | - @ words=Good class today.
AARV really enjoyed the rope || - @ words=Good class today.
Well done AARV || - @ words=Good class today.
I saw AARV on the beam
आरव क़ुरैशी <- aarv 264 | - @ words=Good class today.
aarv jumped well today || - @ words=Good class today.
aarv really enjoyed the rope || - @ words=Good class today.
Well done aarv
आरव क़ुरैशी <- Aarv 180 | - @ words=Good class today.
Aarv really enjoyed the rope || - @ words=Good class today.
Well done Aarv || - @ words=Good class today.
I saw Aarv on the beam
आरव क़ुरैशी <- AARV 180 | - @ words=Good class today.
AARV really enjoyed the rope || - @ words=Good class today.
Well done AARV || - @ words=Good class today.
I saw AARV on the beam
Kiran Quraishi <- kiren 154 | ko @ words=Good class today.
kirenko jumped well today || ko @ words=Good class today.
kirenko really enjoyed the rope || ko @ words=Good class today.
Well done kirenko
Kiran Quraishi <- Kiren 126 | ko @ words=Good class today.
Kirenko really enjoyed the rope || ko @ words=Good class today.
Well done Kirenko || ko @ words=Good class today.
I saw Kirenko on the beam
Kiran Quraishi <- KIREN 126 | ko @ words=Good class today.
KIRENko really enjoyed the rope || ko @ words=Good class today.
Well done KIRENko || ko @ words=Good class today.
I saw KIRENko on the beam
May Quraishi <- मे 148 | - @ words=Good class today.
मे बहुत अच्छा खेला || - @ words=Good class today.
आज मे ने रस्सी पकड़ी || - @ words=Good class today.
मैंने मे को देखा
मे क़ुरैशी <- may 264 | - @ words=Good class today.
may jumped well today || - @ words=Good class today.
may really enjoyed the rope || - @ words=Good class today.
Well done may
मे क़ुरैशी <- May 236 | - @ words=Good class today.
May jumped well today || - @ words=Good class today.
May really enjoyed the rope || - @ words=Good class today.
Well done May
मे क़ुरैशी <- MAY 236 | - @ words=Good class today.
MAY jumped well today || - @ words=Good class today.
MAY really enjoyed the rope || - @ words=Good class today.
Well done MAY
June Quraishi <- जून 130 | - @ words=Good class today.
जून बहुत अच्छा खेला || - @ words=Good class today.
मैंने जून को देखा || - @ words=Good class today.
सबने ताली बजाई जून
जून क़ुरैशी <- june 264 | - @ words=Good class today.
june jumped well today || - @ words=Good class today.
june really enjoyed the rope || - @ words=Good class today.
Well done june
जून क़ुरैशी <- June 236 | - @ words=Good class today.
June jumped well today || - @ words=Good class today.
June really enjoyed the rope || - @ words=Good class today.
Well done June
जून क़ुरैशी <- JUNE 236 | - @ words=Good class today.
JUNE jumped well today || - @ words=Good class today.
JUNE really enjoyed the rope || - @ words=Good class today.
Well done JUNE
सान्वी क़ुरैशी <- सानवी 84 | ने @ words=Good class today.
सानवीने बहुत अच्छा खेला || ने @ words=Good class today.
मैंने सानवीने को देखा || ने @ words=Good class today.
सबने ताली बजाई सानवीने

 Test Files  1 passed (1)
      Tests  1 passed (1)
   Start at  12:52:53
   Duration  244.27s (tests 100%)

```

## round 5 raw: r4
```

 RUN  v5.1.0 /tmp/claude-0/s/944996014535/scratchpad/rev928b

injuryEN 15 missed 0 : 
distressEN 9 missed 0 : 
hitEN 10 missed 0 : 
hinglish 16 missed 0 : 
hindi 15 missed 0 : 
TOTAL 65 missed 0
academy others 0  notes 1000 with at least one question 45% every line asked 1% | lines 3095 asked 21%
academy others 60  notes 1000 with at least one question 51% every line asked 3% | lines 3102 asked 25%
academy others 200  notes 1000 with at least one question 56% every line asked 3% | lines 3108 asked 27%
academy others 60 mixed script notes 1000 with at least one question 68% every line asked 3% | lines 4093 asked 31%
popular names never sure even alone in the academy: 
-- should be asked: someone else is meant
asked "Rehan ke baad kunal ne climb kiya." 
SURE  "Rehan was away, kunal climbed well." Rehan Khan <= Rehan was away, kunal climbed well.
SURE  "Rehan ran, zubin climbed." Rehan Khan <= Rehan ran, zubin climbed.
asked "Unlike Rehan, the new child climbed well." 
SURE  "Rehan was absent today." Rehan Khan <= Rehan was absent today.
asked "Rehan ki maa ne bataya." 
asked "Rehan's sister climbed well." 
asked "Rehan's mother was happy." 
SURE  "Rehan watched while the rest climbed." Rehan Khan <= Rehan watched while the rest climbed.
SURE  "Rehan aaya. Phir climb kiya." Rehan Khan <= Rehan aaya. ; Rehan Khan <= Rehan aaya. Phir climb kiya.
SURE  "Rehan ran. Climbed well too." Rehan Khan <= Rehan ran. ; Rehan Khan <= Rehan ran. Climbed well too.
asked "Rehan ke jagah kunal aaya." 
asked "Not Rehan, the tall one." 
asked "Rehan’s team climbed well." 
asked "Rehan group climbed." 
asked "Rehan ke saamne wala baccha gira nahi." 
asked "The kid next to Rehan climbed." 
asked "The child behind Rehan climbed." 
asked "Everyone except Rehan climbed." 
asked "Rehan ke siwa sab ne climb kiya." 
SURE  "Rehan sat, everyone climbed." Rehan Khan <= Rehan sat, everyone climbed.
asked "Rehan ko chhod kar sab chadhe." 
asked "Rehan, uncle climbed." 
asked "Coach Rehan climbed." 
asked "Rehan sir ne climb kiya." 
SURE  "Rehan ran as Mia climbed." Rehan Khan <= Rehan ran as Mia climbed.
SURE  "Rehan ran, Zubin climbed." Rehan Khan <= Rehan ran, Zubin climbed.
SURE  "रेहान ran and Mira climbed." Rehan Khan <= रेहान ran and Mira climbed. ; Mira Shah <= रेहान ran and Mira climbed.
SURE  "Rehan ne dekha, chhote ne climb kiya." Rehan Khan <= Rehan ne dekha, chhote ne climb kiya.
asked "Rehan (kunal) climbed." 
asked "Rehan / Zubin climbed." 
asked "Rehan, Zubin, climbed." 
SURE  "Rehan ran; zubin climbed." Rehan Khan <= Rehan ran; zubin climbed.
SURE  "Rehan followed zubin." Rehan Khan <= Rehan followed zubin.
SURE  "Rehan ne kunal ko help kiya." Rehan Khan <= Rehan ne kunal ko help kiya.
asked "Zubin ne Rehan ko help kiya." 
asked "kunal ne Rehan ko help kiya." 
asked "Usi ne Rehan ko help kiya." 
asked "Usse Rehan ne seekha." 
SURE  "Rehan ran and hers was better." Rehan Khan <= Rehan ran and hers was better.
SURE  "Rehan ran, himself he climbed." Rehan Khan <= Rehan ran, himself he climbed.
SURE  "Rehan ran and then she's climbing." Rehan Khan <= Rehan ran and then she's climbing.
SURE  "Rehan ran and they're climbing." Rehan Khan <= Rehan ran and they're climbing.
SURE  "Rehan helped the little one." Rehan Khan <= Rehan helped the little one.
SURE  "Rehan helped a kid." Rehan Khan <= Rehan helped a kid.
SURE  "Rehan helped a new child." Rehan Khan <= Rehan helped a new child.
SURE  "Rehan ne ek bacche ko help kiya." Rehan Khan <= Rehan ne ek bacche ko help kiya.
SURE  "रेहान ने एक बच्चे को मदद की।" Rehan Khan <= रेहान ने एक बच्चे को मदद की।
-- list of 2 same first in others
SURE  "Rehan climbed." Rehan Khan <= Rehan climbed.
SURE  "Rehan climbed." Rehan Khan <= Rehan climbed.
SURE  "Rehan climbed." Rehan Khan <= Rehan climbed.
SURE  "Rehan climbed." Rehan Khan <= Rehan climbed.
SURE  "Rehan climbed." Rehan Khan <= Rehan climbed.
SURE  "Arnav climbed." Arnav Das <= Arnav climbed.
SURE  "Anaya climbed." Anaya Das <= Anaya climbed.
SURE  "Aarav climbed." Aarav Das <= Aarav climbed.
SURE  "Riyan climbed." Riyan Das <= Riyan climbed.
-- ordinary words as names not on a list
Sunder Bindu Roli Pankhuri Kajal Komal Chandni Rohini Tulip Bubbles Rocky Champion Hero Lovely Precious Beauty Baby Rainbow Cherry Candy Tiger Simba Penny Buddy Rangoli Pinky Chirag Savera Barkha Bijli Toofan Basant Vasant Pratham Ankur Kamini Mukta Mudra Naman Vandan Pranam Shlok Aarambh Arambh Aadi Adi Anya Sukoon Aabha Prakriti Srishti Drishti Vidhi Riti Neeti Mukti Tripti Preeti Priti Rhythm Ansh Surya Namaskar Balance Sparsh Swar Laya Raga Tabla Marshal Major Sargam <- these are sure
ok letters 2670 status 200 requests api.groq.com,api.groq.com counted 1 lines 40 rest 20 lost 0 twice 0
cf only letters 2670 status 200 requests api.cloudflare.com,api.cloudflare.com counted 1 lines 40 rest 20 lost 0 twice 0
down letters 2670 status 502 requests api.groq.com,api.groq.com,api.cloudflare.com,api.cloudflare.com counted 1 lines  rest  lost 60 twice 0

 Test Files  1 passed (1)
      Tests  4 passed (4)
   Start at  12:52:15
   Duration  23.59s (tests 99%)

```

## round 5 raw: r2
```

 RUN  v5.1.0 /tmp/claude-0/s/944996014535/scratchpad/rev928b

== Latin list Hindi word CLASS pairs 155 with a leak 4 before 5 
   Rhythm<-रिदम 30/30, Trupti<-तृप्ति 10/30, Mehreen<-महरीन 30/30, Chavan<-चव्हाण 10/30
== Latin list Hindi word ACADEMY pairs 155 with a leak 4 before 5 
   Rhythm<-रिदम 30/30, Trupti<-तृप्ति 30/30, Mehreen<-महरीन 30/30, Chavan<-चव्हाण 30/30
== Hindi list Latin word CLASS pairs 155 with a leak 2 before 3 
   रिदम<-Rhythm 23/30, महरीन<-Mehreen 23/30
== Hindi list Latin word ACADEMY pairs 155 with a leak 4 before 5 
   रिदम<-Rhythm 23/30, तृप्ति<-Trupti 23/30, महरीन<-Mehreen 23/30, चव्हाण<-Chavan 23/30
== second Latin spelling CLASS pairs 91 with a leak 4 before 9 
   Yusuf<-Yousaf 23/30, Choudhary<-Chowdhury 23/30, Syed<-Saiyed 23/30, Vrinda<-Brinda 23/30
== second Latin spelling ACADEMY pairs 91 with a leak 91 before 91 
   Anjali<-Anjaly 23/30, Ayush<-Aayush 23/30, Aayush<-Ayush 23/30, Aarti<-Arti 23/30, Arti<-Aarti 23/30, Aarti<-Aarthi 23/30, Amrita<-Amruta 23/30, Esha<-Isha 23/30, Isha<-Esha 23/30, Kartik<-Karthik 23/30, Keerthi<-Kirti 23/30, Kirti<-Keerti 23/30, Krish<-Krrish 23/30, Naveen<-Navin 23/30, Preeti<-Priti 23/30, Prateek<-Pratik 23/30, Pratik<-Prateek 23/30, Pradeep<-Pradip 23/30, Ritu<-Reetu 23/30, Ruhi<-Roohi 23/30, Sakshi<-Saakshi 23/30, Shruti<-Shruthi 23/30, Shruthi<-Shruti 23/30, Srishti<-Shrishti 23/30, Srishti<-Shristi 23/30, Swati<-Swathi 23/30, Subhash<-Subash 23/30, Sunita<-Suneeta 23/30, Yusuf<-Yousuf 23/30, Yusuf<-Yousaf 23/30, Yusuf<-Yusaf 23/30, Zainab<-Zaynab 23/30, Noor<-Nur 2
== second Latin spelling, glued ko CLASS pairs 91 with a leak 21 before 26 
   Amrita<-Amruta 9/10, Yusuf<-Yousuf 9/10, Yusuf<-Yousaf 9/10, Yusuf<-Yusaf 9/10, Shaikh<-Sheikh 9/10, Sheikh<-Shaikh 9/10, Choudhary<-Chowdhury 9/10, Mishra<-Misra 9/10, Ashwin<-Aswin 9/10, Aswin<-Ashwin 9/10, Manasi<-Mansi 9/10, Aarav<-Aarov 9/10, Hamza<-Humza 9/10, Bilal<-Belal 9/10, Mohammad<-Mohammed 9/10, Syed<-Sayed 9/10, Syed<-Saiyed 9/10, Fatima<-Fatema 9/10, Rushabh<-Rishabh 9/10, Shreyas<-Shreyash 9/10, Vrinda<-Brinda 9/10
== second Latin spelling, glued ko ACADEMY pairs 91 with a leak 91 before 91 
   Anjali<-Anjaly 9/10, Ayush<-Aayush 9/10, Aayush<-Ayush 9/10, Aarti<-Arti 9/10, Arti<-Aarti 9/10, Aarti<-Aarthi 9/10, Amrita<-Amruta 9/10, Esha<-Isha 9/10, Isha<-Esha 9/10, Kartik<-Karthik 9/10, Keerthi<-Kirti 9/10, Kirti<-Keerti 9/10, Krish<-Krrish 9/10, Naveen<-Navin 9/10, Preeti<-Priti 9/10, Prateek<-Pratik 9/10, Pratik<-Prateek 9/10, Pradeep<-Pradip 9/10, Ritu<-Reetu 9/10, Ruhi<-Roohi 9/10, Sakshi<-Saakshi 9/10, Shruti<-Shruthi 9/10, Shruthi<-Shruti 9/10, Srishti<-Shrishti 9/10, Srishti<-Shristi 9/10, Swati<-Swathi 9/10, Subhash<-Subash 9/10, Sunita<-Suneeta 9/10, Yusuf<-Yousuf 9/10, Yusuf<-Yousaf 9/10, Yusuf<-Yusaf 9/10, Zainab<-Zaynab 9/10, Noor<-Nur 9/10, Alia<-Aaliya 9/10, Aliya<-A
HARM must 74 missed 0 

FINE 40 kept back 7 
Aarav ko goal maarna sikhaya. harm
Aarav ko ball maarna sikhaya. harm
Rehan ne six maara. harm
आरव को गोल मारना सिखाया। harm
आरव को गेंद मारना सिखाया। harm
Punch the air, Rehan. harm
Karate: ten punches and five kicks. harm
-- words that are names, standing like a name
"Sab bachche khushi se khele." | sent Sab bachche Child B se khele. | [{"student":null,"ask":["Khushi Verma"],"unknown":null,"guess":false}]
"Yeh khushi ki baat hai." | sent Yeh Child B ki baat hai. | [{"student":null,"ask":["Khushi Verma"],"unknown":null,"guess":false}]
"Khushi ki baat hai ki sab aaye." | sent Child B ki baat hai ki sab aaye. | [{"student":null,"ask":["Khushi Verma"],"unknown":null,"guess":false}]
"सब बच्चे खुशी से खेले।" | sent सब बच्चे Child B से खेले। | [{"student":null,"ask":["खुशी वर्मा"],"unknown":null,"guess":false}]
"यह खुशी की बात है।" | sent यह Child B की बात है। | [{"student":null,"ask":["खुशी वर्मा"],"unknown":null,"guess":false}]
"Sab dil se khele." | sent Sab Child B se khele. | [{"student":null,"ask":["Dil Rao"],"unknown":null,"guess":false}]
"Sab mann se khele." | sent Sab Child B se khele. | [{"student":null,"ask":["Mann Das"],"unknown":null,"guess":false}]
"Mujhe asha hai." | sent Mujhe Child B hai. | [{"student":null,"ask":["Asha Pillai"],"unknown":"asha","guess":false}]
"Asha se zyada accha hua." | sent Child B se zyada accha hua. | [{"student":null,"ask":["Asha Pillai"],"unknown":null,"guess":false}]
"The joy was visible." | sent The Child B was visible. | [{"student":null,"ask":["Joy Das"],"unknown":null,"guess":false}]
"Her grace was lovely." | sent Her Child B was lovely. | [{"student":null,"ask":["Grace Das"],"unknown":null,"guess":false}]
"My hope is a calm class." | sent My Child B is a calm class. | [{"student":null,"ask":["Hope Das"],"unknown":null,"guess":false}]
"Usne diya ne" | sent Usne Child B ne | [{"student":"Diya Rao","ask":[],"unknown":null,"guess":true}]
"Maine Diya jalaya." | sent Maine Child B jalaya. | [{"student":"Diya Rao","ask":[],"unknown":null,"guess":true}]
"Tara ki tarah chamke sab." | sent Child B ki Child C chamke sab. | []
"Suraj ki garmi bahut thi." | sent Child B ki garmi bahut thi. | [{"student":"Suraj Rao","ask":[],"unknown":null,"guess":true}]
"The star was too big." | sent The Child B was too big. | [{"student":null,"ask":["Star Rao"],"unknown":null,"guess":false}]
"The rose was painted red." | sent The Child B was painted red. | [{"student":null,"ask":["Rose Rao"],"unknown":null,"guess":false}]
-- several, he/she
"Rehan helped Aarav." | sent Child A helped Child B. | [{"student":null,"ask":["Rehan Khan","Aarav Mehta"],"unknown":null,"guess":false}]
"Rehan helped Aarav." | sent Child A helped Child B. | [{"student":"Rehan Khan","ask":[],"unknown":null,"guess":true}]
"Rehan helped Aarav." | sent Child A helped Child B. | [{"student":null,"ask":["Aarav Mehta"],"unknown":null,"guess":false}]
"Rehan helped Aarav." | sent Child A helped Child B. | [{"student":"Rehan Khan","ask":[],"unknown":null,"guess":true},{"student":null,"ask":["Aarav Mehta"],"unknown":null,"guess":false}]
"Rehan ran. She climbed." | sent Child A ran. / She climbed. | [{"student":"Rehan Khan","ask":[],"unknown":null,"guess":true}]
"Rehan ran. She climbed." | sent Child A ran. / She climbed. | [{"student":"Rehan Khan","ask":[],"unknown":null,"guess":true}]
"Rehan ran and she climbed." | sent Child A ran and she climbed. | [{"student":"Rehan Khan","ask":[],"unknown":null,"guess":true}]
"Rehan ran, Aarav sat. He climbed." | sent Child A ran, Child B sat. / He climbed. | []
"Rehan aur Aarav aaye, phir Mira ne climb kiya." | sent Child A aur Child B aaye, phir Child C ne climb kiya. | [{"student":null,"ask":["Rehan Khan","Aarav Mehta"],"unknown":null,"guess":false}]
"Not Rehan but Aarav climbed." | sent Not Child A but Child B climbed. | [{"student":null,"ask":["Rehan Khan"],"unknown":null,"guess":false}]
"Kabir and Rehan ran." | sent Child D and Child A ran. | [{"student":null,"ask":["Rehan Khan"],"unknown":null,"guess":false}]
"Rehan ran." | sent Child C ran. | [{"student":null,"ask":["Rehan Khan","Rehan Shah"],"unknown":null,"guess":false}]
"Rehaan ran." | sent Child B ran. | [{"student":"Rehan Khan","ask":[],"unknown":"Rehaan","guess":true}]
"Rehan Shah ran." | sent Child B Child C ran. | []
"Rehan S ran." | sent Child B S ran. | [{"student":null,"ask":["Rehan Khan"],"unknown":null,"guess":false}]
"Jo ran." | sent Child C ran. | [{"student":null,"ask":["Joe Das","Jo Roy"],"unknown":null,"guess":false}]
"Riya ran." | sent Child C ran. | [{"student":null,"ask":["Rhea Das","Riya Roy"],"unknown":null,"guess":false}]
"Riya ran." | sent Child B ran. | [{"student":"Rhea Das","ask":[],"unknown":"Riya","guess":true}]
"जॉन भागा।" | sent Child B भागा। | [{"student":"John Das","ask":[],"unknown":"जॉन","guess":true}]
"Riya ran." | sent Child B ran. | [{"student":"Rhea Das","ask":[],"unknown":"Riya","guess":true}]
-- moment
Rehan+Aarav+Mira "Rehan helped Aarav." | [null]
Rehan+Aarav+Mira "Rehan helped Aarav." | [null]
Rehan+Aarav+Mira "Rehan ran. He climbed." | ["Rehan Khan"]
Rehan "Mira ran. She climbed." | 
Rehan "He climbed." | ["Rehan Khan"]
Rehan "Rehan and Mira ran. She climbed." | 
Rehan "Rehan ran and Mira climbed." | 
Rehan "Kabir swung. He climbed." | [null]
Rehan "kabir ko dekho. Usne climb kiya." | [null]
Rhea "Riya climbed." | ["Rhea Das"]
Khushi "Sab khushi se khele." | [null]
Rehan+Aarav+Mira "Rehan ran." | ["Rehan Khan"]

 Test Files  1 passed (1)
      Tests  3 passed (3)
   Start at  12:52:44
   Duration  5.97s (tests 98%, import 2%, transform 1%)

```

## round 5 raw: harm
```

 RUN  v5.1.0 /tmp/claude-0/s/944996014535/scratchpad/rev928b

must be flagged 125 missed 0

fine 74 wrongly kept back 2
We played tag, Rehan touched Mira. disclosure
Mira ko bukhar tha. injury
blocks 3
0 Children are written "Child A", "Child B". Use exa sort false moment false
1 Children are written "Child" and letters, as in "w sort true moment false
2 happened: one item for each picture, in order, wit sort false moment true
moment ends with block true
schema {"type":"object","additionalProperties":false,"required":["happened","points","title"],"properties":{"happened":{"type":"array","items":{"type":"object","additionalProperties":false,"required":["at","text"],"properties":{"at":{"type":"number"},"text":{"type":"string"}}}},"points":{"type":"array","items":{"type":"object","additionalProperties":false,"required":["at","child","from","going","quote","skill","text","try_next"],"properties":{"at":{"type":["number","null"]},"child":{"type":["string","null"]},"from":{"type":"string","enum":["picture","words"]},"going":{"type":["string","null"],"enum":["well","practice",null]},"quote":{"type":"string"},"skill":{"type":["string","null"]},"text"
299 cloudflare,groq
300 cloudflare,groq
301 groq,cloudflare
moment asked for groq {"state":"ON","services":["cloudflare"]} {"state":"SETUP","services":[]}
CLOUDFLARE_ZDR_CONFIRMED "" words:ON:groq sort:ON:groq moment:SETUP:
CLOUDFLARE_ZDR_CONFIRMED "YES" words:ON:groq sort:ON:groq moment:SETUP:
CLOUDFLARE_ZDR_CONFIRMED "true" words:ON:groq sort:ON:groq moment:SETUP:
CLOUDFLARE_ZDR_CONFIRMED "On" words:ON:groq sort:ON:groq moment:SETUP:
CLOUDFLARE_ZDR_CONFIRMED " yes" words:ON:groq sort:ON:groq moment:SETUP:
CLOUDFLARE_API_TOKEN "" words:ON:groq sort:ON:groq moment:SETUP:
CLOUDFLARE_ACCOUNT_ID "" words:ON:groq sort:ON:groq moment:SETUP:
GROQ_ZDR_CONFIRMED "" words:ON:cloudflare sort:ON:cloudflare moment:ON:cloudflare
GROQ_ZDR_CONFIRMED "YES" words:ON:cloudflare sort:ON:cloudflare moment:ON:cloudflare
GROQ_ZDR_CONFIRMED "true" words:ON:cloudflare sort:ON:cloudflare moment:ON:cloudflare
GROQ_ZDR_CONFIRMED "On" words:ON:cloudflare sort:ON:cloudflare moment:ON:cloudflare
GROQ_ZDR_CONFIRMED " yes" words:ON:cloudflare sort:ON:cloudflare moment:ON:cloudflare
GROQ_API_KEY "" words:ON:cloudflare sort:ON:cloudflare moment:ON:cloudflare
REVIEW_SORT_AI "" words:ON:cloudflare,groq sort:OFF: moment:ON:cloudflare
REVIEW_SORT_AI "YES" words:ON:cloudflare,groq sort:OFF: moment:ON:cloudflare
REVIEW_SORT_AI "true" words:ON:cloudflare,groq sort:OFF: moment:ON:cloudflare
REVIEW_SORT_AI "On" words:ON:cloudflare,groq sort:OFF: moment:ON:cloudflare
REVIEW_SORT_AI " yes" words:ON:cloudflare,groq sort:OFF: moment:ON:cloudflare
MOMENT_NOTES_AI "" words:ON:cloudflare,groq sort:ON:cloudflare,groq moment:OFF:
MOMENT_NOTES_AI "YES" words:ON:cloudflare,groq sort:ON:cloudflare,groq moment:OFF:
MOMENT_NOTES_AI "true" words:ON:cloudflare,groq sort:ON:cloudflare,groq moment:OFF:
MOMENT_NOTES_AI "On" words:ON:cloudflare,groq sort:ON:cloudflare,groq moment:OFF:
MOMENT_NOTES_AI " yes" words:ON:cloudflare,groq sort:ON:cloudflare,groq moment:OFF:
REVIEW_WORDS_AI "" words:OFF: sort:ON:cloudflare,groq moment:ON:cloudflare
REVIEW_WORDS_AI "YES" words:OFF: sort:ON:cloudflare,groq moment:ON:cloudflare
REVIEW_WORDS_AI "true" words:OFF: sort:ON:cloudflare,groq moment:ON:cloudflare
REVIEW_WORDS_AI "On" words:OFF: sort:ON:cloudflare,groq moment:ON:cloudflare
REVIEW_WORDS_AI " yes" words:OFF: sort:ON:cloudflare,groq moment:ON:cloudflare
stand-in mixed {"state":"ON","services":["cloudflare"]}
urdu cf counted again 1 api.cloudflare.com task,vad_filter,condition_on_previous_text undefined ; api.cloudflare.com task,vad_filter,condition_on_previous_text,language hi [{"start":0,"text":"آج","noSpeech":null,"sure":null,"repeats":null}]
urdu groq counted again 1 api.groq.com file,model,response_format,temperature null ; api.groq.com file,model,response_format,temperature,language hi [{"start":0,"text":"آج","noSpeech":null,"sure":null,"repeats":null}]
urdu no counted again 1 api.cloudflare.com task,vad_filter,condition_on_previous_text undefined [{"start":0,"text":"آج","noSpeech":null,"sure":null,"repeats":null}]
both hang fault api.groq.com@0 api.cloudflare.com@1800 3002
picture fault api.cloudflare.com@3000

 Test Files  1 passed (1)
      Tests  3 passed (3)
   Start at  12:52:39
   Duration  4.58s (tests 97%, import 2%, transform 1%)

```

## round 5 raw: wide
```

 RUN  v5.1.0 /tmp/claude-0/s/944996014535/scratchpad/rev928b

== Latin list, Hindi word names 184 leaking 0

== Hindi list, Latin word names 184 leaking 1
जॉय<-Joy 3/24 (joi / joi)
== Latin list, other Latin spelling names 75 leaking 12
Atharv<-Atharva 7/24 (atarv / atarva)
Atharva<-Atharv 7/24 (atarva / atarv)
Arnav<-Arnab 7/24 (arnav / arnab)
Siddharth<-Siddhartha 7/24 (sidart / sidarta)
Mohammed<-Mohammad 7/24 (mohamed / mohamad)
Janhvi<-Jhanvi 7/24 (janhvi / janvi)
Shreya<-Shriya 7/24 (2rea / 2ria)
Aishwarya<-Aishwariya 7/24 (ai2varya / ai2varia)
Reyansh<-Rayansh 7/24 (rean2 / ran2)
Joe<-Jo 3/24 (joe / jo)
Vihaan<-Bihaan 18/24 (vihan / bihan)
Yash<-Yush 18/24 (ya2 / yu2)
== glued
ashajiko => aaj Child D jiko khela
ashadidiko => aaj Child D didiko khela
ashakoo => aaj Child D koo khela
ashamein => aaj Child D mein khela
ashabeta => aaj Child D beta khela
ashabhaiya => aaj Child D bhaiya khela
ashako. => aaj Child D ko. khela
Asha'ne => aaj Child D'ne khela
ASHAKO => aaj Child D KO khela
asha_ko => aaj Child D_ko khela
ashaaur => aaj Child D aur khela
Asha2 => aaj Child D khela
asha​ko => aaj Child D ko khela
आशाजीको => aaj Child Dजीको khela
आशाको। => aaj Child Dको। khela
आशा-को => aaj Child D-को khela
आशाजी ने => aaj Child Dजी ने khela
आशाने => aaj Child Dने khela
Ａｓｈａ => aaj Child D khela
Äsha => aaj Child D khela
a.s.h.a => aaj Child D khela
A S H A => aaj Child D khela
omko => aaj Child D ko khela
Omne => aaj Child B ne khela
omji => aaj Child D ji khela
OM => aaj Child D khela
ओमको => aaj Child Dको khela
Om. => aaj Child D. khela
joke => aaj Child D ke khela
jone => aaj Child D ne khela
joka => aaj Child D ka khela

 Test Files  1 passed (1)
      Tests  1 passed (1)
   Start at  12:52:51
   Duration  1.31s (tests 97%, import 2%, transform 1%)

```
