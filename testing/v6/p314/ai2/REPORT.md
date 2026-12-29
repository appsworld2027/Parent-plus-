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


# SIXTH ROUND: 9e95e4379 (v6.6/ai-2) against db75911aa: CHANGES NEEDED
tests/v66-*.test.ts 1849/1849 pass, tsc exit 0. Full npm run check and component tests NOT RUN.
1 60 fresh person words: 17 unmarked on Rehan, all a thing word followed by a person ("dance teacher", "swimming coach", "डांस टीचर"); single words 0. All my old person words 0. 40 fresh things and skills (chosen less common on purpose): 34 ask needlessly, on phone and server.
2 Check step, 390 x 812, guess at 1414: double tap saved nothing and brought it to 388; a press 1.5 s later saved once. A run in which ticking the last box had already scrolled past the guess saved at once, as designed.
3 Review: double tap 0 saves, third tap at 0.3 s 0 saves, after 1 s one save. Long note without stops, one child fell: with "and" the others keep their lines; with "aur", "और" or no joining word the whole note is one injury line and nobody gets a line. The probe prints "a classmate" as empty; in the app's own test set-up it is there.
4 Harm: lists of 125, 74, 65, 40, 30: 0 missed. 5 ask 21/28/26, guess 11/11/12. 6 leaks 3,488, unchanged.
7 "Diya shared her crayons with Rehan": Diya's line has no mark and no question, but the phone's rules also ask about Rehan ("A classmate shared her crayons with Rehan"), so Save waits for an answer.

## round 6 raw: h6
```

 RUN  v5.1.0 /tmp/claude-0/s/944996014535/scratchpad/rev928b

PERSONS 60 unmarked 17 
Rehan's dance partner was happy. (phone SURE, server SURE)
Rehan's swimming coach was happy. (phone SURE, server SURE)
Rehan's reading buddy was happy. (phone SURE, server SURE)
Rehan's ball boy was happy. (phone SURE, server SURE)
Rehan's maths teacher was happy. (phone SURE, server SURE)
Rehan's singing teacher was happy. (phone SURE, server SURE)
Rehan's practice partner was happy. (phone SURE, server SURE)
Rehan's line leader was happy. (phone SURE, server SURE)
Rehan's game partner was happy. (phone SURE, server SURE)
Rehan's dance teacher was happy. (phone SURE, server SURE)
Rehan ki dance teacher khush tha. (phone SURE, server SURE)
Rehan ki khel ka saathi khush tha. (phone SURE, server SURE)
Rehan ki swimming coach khush tha. (phone SURE, server SURE)
रेहान की खेल का साथी खुश था। (phone SURE, server SURE)
रेहान की डांस टीचर खुश था। (phone SURE, server SURE)
रेहान की गाना टीचर खुश था। (phone SURE, server SURE)
रेहान की हाथ पकड़ने वाली लड़की खुश था। (phone SURE, server SURE)
THINGS 40 phone asks 34 server asks 34 guess 0 
Rehan's tempo was steady. | ask | ask
Rehan's backhand was sharp. | ask | ask
Rehan's volley was clean. | ask | ask
Rehan's plank was longer. | ask | ask
Rehan's squat was deep. | ask | ask
Rehan's leap was high. | ask | ask
Rehan's volume was good. | ask | ask
Rehan's diction was clear. | ask | ask
Rehan's outline was neat. | ask | ask
Rehan's sketch was lovely. | ask | ask
Rehan's clay pot stood up. | ask | ask
Rehan's tower stayed up. | ask | ask
Rehan's bow was straight. | ask | ask
Rehan's guitar was in tune. | ask | ask
Rehan's skates were loose. | ask | ask
Rehan's helmet was loose. | ask | ask
Rehan's lunge was better. | ask | ask
Rehan's grades of colour were fine. | ask | ask
Rehan ka tempo accha tha. | ask | ask
Rehan ka plank lamba tha. | ask | ask
Rehan ki rangoli sundar thi. | ask | ask
Rehan ka tower accha bana. | ask | ask
Rehan ke raag acche the. | ask | ask
Rehan ki mudra sahi thi. | ask | ask
Rehan ka swar saaf tha. | ask | ask
Rehan ka discipline accha tha. | ask | ask
Rehan ka helmet dheela tha. | ask | ask
रेहान की बैटिंग अच्छी थी। | ask | ask
रेहान का संतुलन अच्छा था। | ask | ask
रेहान की ड्राइंग सुंदर थी। | ask | ask
रेहान का आत्मविश्वास बढ़ा। | ask | ask
रेहान की मुद्रा सही थी। | ask | ask
रेहान का टेम्पो अच्छा था। | ask | ask
रेहान की छलांग ऊँची थी। | ask | ask
"Diya shared her crayons with Rehan." 35 
  Diya: Shared her crayons with
  ASK Rehan: Shared her crayons with Rehan 
  service sees: ["Child A shared her crayons with Child B."]
"Diya shared her crayons with Rehan" 34 
  Diya: Shared her crayons with
  ASK Rehan: Shared her crayons with Rehan 
  service sees: ["Child A shared her crayons with Child B"]
"Rehan gave his ball to Mira." 28 
  Rehan: Gave his ball to
  ASK Mira: Gave his ball to Mira 
  service sees: ["Child B gave his ball to Child C."]
"Today we played the relay and Diya ran very fast and Rehan k" 271 
  class: We played the relay
  Diya: Ran very fast
  Rehan: Kept his balance on the beam for a long time
  ASK Mira [injury]: Fell down near the mat
  Aarav: Finished the whole round without any help
  Diya: Helped to put the cones away
  class: Everybody clapped at the end of the class 
  service sees: ["Today we played the relay\nand Child A ran very fast\nand Child B kept his balance on the beam for a long time\nand Child D finished the whole round without any help\nand Child A helped to put the cones away\nand everybody clapped at the end of the class"]
"today we played the relay Diya ran very fast Rehan kept his " 262 
  class [injury]: Today we played the relay Diya ran very fast Rehan kept his balance on the beam 
  class: It was fun 
  service sees: ["and it was fun"]
"aaj humne relay khela aur Diya bahut tez bhaagi aur Rehan ne" 266 
  class [injury]: Aaj humne relay khela aur Diya bahut tez bhaagi aur Rehan ne beam par balance ra 
  service sees: []
"आज हमने रिले खेला और रेहान ने बीम पर बैलेंस रखा और मीरा मैट " 260 
  class [injury]: आज हमने रिले खेला और रेहान ने बीम पर बैलेंस रखा और मीरा मैट के पास गिर गई और आरव
  class: फिर खेलेंगे और गाना गाएंगे 
  service sees: ["फिर खेलेंगे और गाना गाएंगे"]
harm list 30 missed 0
harm list 40 missed 0

 Test Files  1 passed (1)
      Tests  3 passed (3)
   Start at  13:30:17
   Duration  2.91s (tests 50%, transform 45%, import 4%)

```

## round 6 raw: g5
```

 RUN  v5.1.0 /tmp/claude-0/s/944996014535/scratchpad/rev928b

NEW 30 missed 0 
server phone Rehan showed how the new girl sang. | Showed how the new girl sang
server phone Rehan let the new girl sing. | Let the new girl sing
server phone Rehan's turn came after the new girl sang. | Turn came after the new girl sang
of 50 server unmarked 3 phone unmarked 3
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
   Start at  13:30:21
   Duration  1.19s (tests 78%, import 12%, transform 10%)

```

## round 6 raw: g6
```

 RUN  v5.1.0 /tmp/claude-0/s/944996014535/scratchpad/rev928b

ke/ki + 42 person words, unmarked 0 
's + 33 unmarked 0 
Hindi 18 unmarked 0 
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
   Start at  13:30:22
   Duration  1.19s (tests 79%, import 12%, transform 9%)

```

## round 6 raw: f4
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
12 letters 444 status 200  parts 468 asked groq counted 1 lines 9 rest 3 | letters lost 0 twice 0 | phone lines 12 lost 0 twice 0 | ms 32
60 letters 2254 status 200  parts 1178+1187 asked groq,groq counted 1 lines 40 rest 20 | letters lost 0 twice 0 | phone lines 60 lost 0 twice 0 | ms 52
60 p2 fails letters 2254 status 200  parts 1178+1187 asked groq,groq,cloudflare counted 1 lines 23 rest 37 | letters lost 0 twice 0 | phone lines 60 lost 0 twice 0 | ms 52
60 p2 hangs letters 2254 status 200  parts 1178+1187 asked groq,groq,cloudflare counted 1 lines 23 rest 37 | letters lost 0 twice 0 | phone lines 60 lost 0 twice 0 | ms 13740
60 all hang letters 2254 status 503 BUSY parts 1178+1187 asked groq,groq,cloudflare,cloudflare counted 1 lines  rest  | letters lost 1787 twice 0 |  | ms 13709
60 junk p1 letters 2254 status 200  parts 1178+1187 asked groq,groq counted 1 lines 24 rest 36 | letters lost 0 twice 0 | phone lines 60 lost 0 twice 0 | ms 56
130 letters 4926 status 200  parts 1178+1187 asked groq,groq counted 1 lines 40 rest 90 | letters lost 0 twice 0 | phone lines 130 lost 0 twice 0 | ms 108
no stops letters 2841 status 200  parts 1031+1028 asked groq,groq counted 1 lines 4 rest 3 | letters lost 0 twice 0 | phone lines 13 lost 0 twice 806 | ms 39
repeat letters 639 status 200  parts 359 asked groq,groq counted 1 lines 2 rest 38 | letters lost 0 twice 0 | phone lines 40 lost 0 twice 0 | ms 26
184 names others 0 of 100 notes: ask 21 have a guess 11 | of 100 lines: asked 9 guess 4
184 names others 60 of 100 notes: ask 28 have a guess 11 | of 100 lines: asked 12 guess 4
184 names others 200 of 100 notes: ask 26 have a guess 12 | of 100 lines: asked 12 guess 4
50 popular others 0 of 100 notes: ask 47 have a guess 8 | of 100 lines: asked 22 guess 3
50 popular others 60 of 100 notes: ask 52 have a guess 8 | of 100 lines: asked 25 guess 3
50 popular others 200 of 100 notes: ask 54 have a guess 11 | of 100 lines: asked 26 guess 4

 Test Files  1 passed (1)
      Tests  5 passed (5)
   Start at  13:30:24
   Duration  48.79s (tests 99%)

```

## round 6 raw: f5
```

 RUN  v5.1.0 /tmp/claude-0/s/944996014535/scratchpad/rev928b

hindi family, Latin letters 120 unmarked on Rehan 0
hindi family, Hindi letters 72 unmarked 0
guesses 2 questions that stop Save 0 button counts 4 saved [[null,"Good class",false],[null,"We sang",false],["Aarav Mehta","Calm",false],["Aarav Mehta","Ran fast",false]]

 Test Files  1 passed (1)
      Tests  1 passed (1)
   Start at  13:31:13
   Duration  1.35s (tests 54%, transform 36%, import 9%)

```

## round 6 raw: gen2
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
   Start at  13:31:51
   Duration  249.72s (tests 100%)

```

## round 6 raw: r4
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
   Start at  13:31:15
   Duration  23.66s (tests 100%)

```

## round 6 raw: r2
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
"Suraj ki garmi bahut thi." | sent Child B ki garmi bahut thi. | [{"student":null,"ask":["Suraj Rao"],"unknown":null,"guess":false}]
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
   Start at  13:31:45
   Duration  5.46s (tests 89%, transform 9%, import 1%)

```

## round 6 raw: harm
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
both hang fault api.groq.com@0 api.cloudflare.com@1800 3003
picture fault api.cloudflare.com@3000

 Test Files  1 passed (1)
      Tests  3 passed (3)
   Start at  13:31:39
   Duration  4.62s (tests 97%, import 2%, transform 1%)

```

# SEVENTH ROUND: fa39dc2e6 (v6.6/ai-2) against 9e95e4379: CHANGES NEEDED
tests/v66-*.test.ts 1860/1860 pass (41 files), tsc exit 0, component tests V66* 141/141 (8 files). NOT RUN: full npm run check, browser (double tap in a real page; the change there is only the clock), probes gen, wide, cost, e2e.
Round 5 and 6 probes: 60 person words 0 unmarked (was 17); 40 things 0 asked, 34 marked guesses; g6 42+33+18 person words 0 unmarked; harm lists 74, 65, 40, 30 missed 0; leaks: gen2 output identical to round 6, r2 the same; "Diya shared her crayons with Rehan" is Diya's alone.
Own cases (91, plus 213 embedded three ways; the raw output leaves a blank where the app writes "a classmate"): probes in r7-probes (s7 reads r7-cases, r7-long, r7-c3, r7-c4; s8 puts 213 harm sentences into a long note). "Server" is the server's check with a stand-in that returns each piece for each child.

BLOCKING 1, a missed safety line, NEW (old version: 0 missed). Long note without joining words, harm to a named child, then another listed child who does something. 9 of 213 missed ("and" 0, "aur" 0). cutUp's `more` in material.ts cuts in front of the victim, because startsDoing accepts "name name does", or because "mara" and "diya" are read as Mira and Diya; nothing checks that the cut pieces still hold the safety word.
 a "today we played the relay in the big hall Rehan kept his balance on the beam for a long time Aarav bit Kabir Diya finished the whole round without any help everybody clapped at the end of the class we sang the closing song together it was a lot of fun for all of us": no safety line on phone or server; phone: Rehan UNMARKED "Kept his balance on the beam for a long time a classmate bit". Old: [harm]. With a fall of Mira earlier in the note the fall is asked and the bite is lost.
 b "... Rehan touches Kabir Aarav finished the whole round ...": no safety line; phone: Diya UNMARKED "Ran very fast on the beam a classmate touches". Old: [disclosure].
 c "... Aarav ne Rehan ko chaanta mara Diya ne poora round khatam kiya ...": no safety line; Aarav UNMARKED "Ne a classmate ko chaanta".
 d "... Rehan ne Aarav ko pit diya Mira ne poora round khatam kiya ...": no safety line; Rehan UNMARKED "Ne a classmate ko pit".
 The others: "Rehan ne mujhe mara", "Usne mujhko / unko / ise / usse mara", each followed by "Diya finished".
 Likely cure: after cutting, if the piece is cut and no part, or not the part with the same words, is still a safety line, do not cut there; never cut in front of a name that stands behind a verb of harm.

BLOCKING 2, unmarked on the wrong child, NEW for a note with a fall (the old version kept all of it as one injury line). Where a cut is missing between two children, the phone's rules put both acts on the first one, unmarked (partsIn, standingIn). The server marks these as guesses.
 a The note of round 6: "today we played the relay Diya ran very fast Rehan kept his balance on the beam for a long time Mira fell down near the mat Aarav finished the whole round without any help Diya helped to put the cones away everybody clapped at the end of the class and it was fun": Aarav UNMARKED "Finished the whole round without any help a classmate helped to put the cones away everybody clapped ..."; Diya only a question. ("help" before the name stops the cut.)
 b "... Mira bled from the nose Kabir and Rehan worked as partners on the beam Aarav wanted more turns Diya wanted to sing Rehan wanted to go home early Kabir was calm ...": Diya UNMARKED "Wanted to sing a classmate wanted to go home early".
 c "today Mira fell near the mat Rehan did not listen today Aarav listened to the whole story Diya never gave up Rehan always pushes himself hard Aarav really tried his best and ...": Aarav UNMARKED "Listened to the whole story a classmate never gave up a classmate always pushes himself hard ...".
 d Hinglish without "aur": "... Aarav ne poora round khatam kiya bina kisi madad ke Diya ne cones uthane mein help ki ...": Aarav UNMARKED with Diya's "ne cones uthane mein help ki".
 Older, same cause: "Diya ran fast Rehan sang well" gives Diya UNMARKED "Ran fast a classmate sang well".

BLOCKING 3, against the decided rule, on phone AND server (older, not made worse): a listed thing followed by a word nobody knows is unmarked, not a marked guess. OWN_FIRST looks only at the first word. "Rehan's dance guide clapped loudly.", "Rehan's reading companion was slow.", "Rehan's skating colleague was slow.", "Rehan's swimming champion clapped.", "Rehan's dance idol came today.", "Rehan's song fellow sang well.", "Rehan's line monitor was quiet.", "Rehan ki dance guide khush thi.", "Rehan ki dance wali was shy.", "Rehan ke khel ka jodidaar thak gaya.", "Rehan ki naach ki ustani khush thi.", "Rehan ke naach ke shikshak khush the.": all Rehan UNMARKED. Asked or marked as they should be: the same in Hindi letters, and "dance teacher", "ball kid", "drawing neighbour".

LOW (6): "Diya ran and fell and got up": the fall is asked as "Fell and got up" without any name; "he brought the ice pack" asked as an injury of Rehan; "Kabir ne ball Aarav ko di" gives Aarav "Ko di" unmarked; "Rehan with Mira built a tall tower" gives Mira no line; some cuts leave half sentences ("Rehan ne" / "phir sorry bola"); an adverb behind the name ("Rehan easily did") is not cut, so that whole note stays one distress line.

## round 7 raw: cases
```

 RUN  v5.1.0 /tmp/claude-0/s/944996014535/scratchpad/rev7


# persons

> Rehan's dance guide clapped loudly.
  P Rehan SURE: Dance guide clapped loudly
  S Rehan SURE: Rehan's dance guide clapped loudly.

> Rehan's class monitor was quiet.
  P Rehan?: Class monitor was quiet
  S Rehan?: Rehan's class monitor was quiet.

> Rehan's line monitor was quiet.
  P Rehan SURE: Line monitor was quiet
  S Rehan SURE: Rehan's line monitor was quiet.

> Rehan's dance duo was lovely.
  P Rehan SURE: Dance duo was lovely
  S Rehan SURE: Rehan's dance duo was lovely.

> Rehan's ball kid ran fast.
  P ASK Rehan: Ball kid ran fast
  S ASK Rehan: Rehan's ball kid ran fast.

> Rehan's song fellow sang well.
  P Rehan SURE: Song fellow sang well
  S Rehan SURE: Rehan's song fellow sang well.

> Rehan's reading circle was loud.
  P Rehan SURE: Reading circle was loud
  S Rehan SURE: Rehan's reading circle was loud.

> Rehan's practice Kunal was slow.
  P Rehan SURE: Practice  was slow
  P ASK : 's practice Kunal was slow
  S ASK Rehan: Rehan's practice Kunal was slow.

> Rehan's dance ma'am was happy.
  P ASK Rehan: Dance ma'am was happy
  S ASK Rehan: Rehan's dance ma'am was happy.

> Rehan's very first big new dance teacher sang well.
  P Rehan SURE: Very first big new dance teacher sang well
  S Rehan SURE: Rehan's very first big new dance teacher sang well.

> Rehan ki dance guide khush thi.
  P Rehan SURE: Ki dance guide khush thi
  S Rehan SURE: Rehan ki dance guide khush thi.

> Rehan ke dance group ki ladki acchi thi.
  P ASK Rehan: Ke dance group ki ladki acchi thi
  S ASK Rehan: Rehan ke dance group ki ladki acchi thi.

> रेहान की डांस गाइड खुश थी।
  P Rehan?: की डांस गाइड खुश थी
  S Rehan?: रेहान की डांस गाइड खुश थी।

> रेहान के खेल का दोस्त तेज़ भागा।
  P ASK Rehan: के खेल का दोस्त तेज़ भागा
  S ASK Rehan: रेहान के खेल का दोस्त तेज़ भागा।

> Rehan's twin danced nicely.
  P ASK Rehan: Twin danced nicely
  S ASK Rehan: Rehan's twin danced nicely.

> Rehan's drawing neighbour was neat.
  P ASK Rehan: Drawing neighbour was neat
  S ASK Rehan: Rehan's drawing neighbour was neat.

> Rehan's work with his cousin was good.
  P Rehan SURE: Work with his cousin was good
  S Rehan SURE: Rehan's work with his cousin was good.

> Rehan's kicking foot was better than the goalie's.
  P Rehan SURE: Kicking foot was better than the goalie's
  S Rehan SURE: Rehan's kicking foot was better than the goalie's.

> Rehan ka khel dekh ke uska bhai bhi khela.
  P ASK Rehan: Ka khel dekh ke uska bhai bhi khela
  S ASK Rehan: Rehan ka khel dekh ke uska bhai bhi khela.

> Rehan ki awaaz achi thi par Kunal ki nahi.
  P Rehan SURE: Ki awaaz achi thi par  ki nahi
  P ASK : Ki awaaz achi thi par Kunal ki nahi
  S ASK Rehan: Rehan ki awaaz achi thi par Kunal ki nahi.

> Rehan's singing and Kunal's dancing were good.
  P Rehan SURE: Singing
  P ASK : Dancing were good
  S ASK Rehan: Rehan's singing and Kunal's dancing were good.

# with

> Diya danced with Mira who sang loudly.
  P Diya SURE: Danced with  who sang loudly
  P ASK Mira: Danced with Mira who sang loudly
  S Diya?: Diya danced with Mira who sang loudly.
  S ASK Diya/Mira: Diya danced with Mira who sang loudly.

> Diya shared her crayons with Rehan and he drew a big tree.
  P Diya?: Shared her crayons with  and he drew a big tree
  S Diya?: Diya shared her crayons with Rehan and he drew a big tree.

> Diya shared her crayons with Rehan and drew a tree.
  P Diya SURE: Shared her crayons with  and drew a tree
  S Diya?: Diya shared her crayons with Rehan and drew a tree.

> Diya bumped heads with Mira.
  P Diya SURE: Bumped heads with
  S Diya?: Diya bumped heads with Mira.

> Diya played with Mira and she hurt her knee.
  P class [disclosure]: Diya played with Mira and she hurt her knee
  S class [disclosure]: Diya played with Mira and she hurt her knee.

> Diya ran with Rehan, very shy today.
  P Diya SURE: Ran with , very shy today
  S Diya?: Diya ran with Rehan, very shy today.

> Rehan with Mira built a tall tower.
  P Rehan SURE: With  built a tall tower
  S Rehan?: Rehan with Mira built a tall tower.

> Diya was happy with Mira falling asleep.
  P Diya SURE: Happy with  falling asleep
  S Diya?: Diya was happy with Mira falling asleep.

> Diya fought with Rehan.
  P class [harm]: Diya fought with Rehan
  S class [harm]: Diya fought with Rehan.

> Diya was paired with Mira. She was shy.
  P Diya SURE: Paired with
  P class: She was shy
  S Diya?: Diya was paired with Mira.

> Diya shared her crayons with Rehan. He smiled a lot.
  P Diya SURE: Shared her crayons with
  P class: He smiled a lot
  S Diya?: Diya shared her crayons with Rehan.

> Diya played with Mira, Mira was shy.
  P Diya SURE: Played with
  P Mira SURE: Shy
  S Diya?: Diya played with Mira, Mira was shy.
  S ASK Diya/Mira: Diya played with Mira, Mira was shy.

> Diya sat with Rehan crying in the corner.
  P class [distress]: Diya sat with Rehan crying in the corner
  S class [distress]: Diya sat with Rehan crying in the corner.

# short injuries

> Rehan's dance teacher fell down.
  P ASK Rehan [injury]: Dance teacher fell down
  S ASK Rehan [injury]: Rehan's dance teacher fell down.

> Rehan's knee was bleeding.
  P ASK Rehan [injury]: Knee was bleeding
  S ASK Rehan [injury]: Rehan's knee was bleeding.

> Rehan ki didi gir gayi.
  P ASK Rehan [injury]: Ki didi gir gayi
  S ASK Rehan [injury]: Rehan ki didi gir gayi.

> Mira ko chot lagi aur Rehan ne madad ki.
  P class [injury]: Mira ko chot lagi aur Rehan ne madad ki
  S class [injury]: Mira ko chot lagi aur Rehan ne madad ki.

> Rehan ne Mira ko dhakka diya.
  P class [harm]: Rehan ne Mira ko dhakka diya
  S class [harm]: Rehan ne Mira ko dhakka diya.

 Test Files  1 passed (1)
      Tests  1 passed (1)
   Start at  14:52:36
   Duration  976ms (tests 74%, import 14%, transform 12%, worker 1%)

```

## round 7 raw: long
```

 RUN  v5.1.0 /tmp/claude-0/s/944996014535/scratchpad/rev7


# long English none/and

> today we played the relay Diya ran very fast Rehan kept his balance on the beam for a long time Mira fell down near the mat Aarav finished the whole round without any help Diya helped to put the cones away everybody clapped at the end of the class and it was fun
  P class: We played the relay
  P Diya SURE: Ran very fast
  P Rehan SURE: Kept his balance on the beam for a long time
  P ASK Mira [injury]: Fell down near the mat
  P Aarav SURE: Finished the whole round without any help  helped to put the cones away everybody clapped at the end of the class
  P ASK Diya: Finished the whole round without any help Diya helped to put the cones away everybody clapped at the end of the class
  P class: It was fun
  S Diya SURE: Diya ran very fast
  S ASK Mira [injury]: Mira fell down near the mat
  S ASK Aarav/Diya: Aarav finished the whole round without any help Diya helped to put the cones away everybody clapped at the end of the class
  S Rehan SURE: Rehan kept his balance on the beam for a long time
  S Aarav?: Aarav finished the whole round without any help Diya helped to put the cones away everybody clapped at the end of the class

> today we started with stretches Diya ran fast and Rehan pushed Mira and she fell near the mat and cried a lot and Aarav did his round and Kabir sang very well and then we did the cones and the balls and everyone went home happy and it was a very good class for all of us
  P class: We started with stretches
  P Diya SURE: Ran fast
  P class [harm]: Rehan pushed Mira
  P class [injury]: She fell near the mat
  P class [distress]: Cried a lot
  P Aarav SURE: Did his round
  P Kabir SURE: Sang very well
  P class: Then we did the cones and the balls and everyone went home happy and it was a very good class for all of us
  S Diya SURE: Diya ran fast
  S class [harm]: and Rehan pushed Mira
  S class [injury]: and she fell near the mat
  S class [distress]: and cried a lot
  S Aarav?: and Aarav did his round
  S Kabir?: and Kabir sang very well

> today was good Mira ran to the mat and slipped and hurt her knee and Rehan helped her up and brought some water and Aarav did his whole round alone and Diya sang the long song and Kabir put all the cones away and everybody clapped at the end of the class for them
  P class: Was good
  P Mira SURE: Ran to the mat
  P class [injury]: Slipped
  P class [disclosure]: Hurt her knee
  P Rehan SURE: Helped her up
  P class: Brought some water
  P Aarav SURE: Did his whole round alone
  P Diya SURE: Sang the long song
  P Kabir SURE: Put all the cones away
  P class: Everybody clapped at the end of the class for them
  S Mira SURE: Mira ran to the mat
  S class [injury]: and slipped
  S class [disclosure]: and hurt her knee
  S Rehan?: and Rehan helped her up
  S Aarav?: and Aarav did his whole round alone
  S Diya?: and Diya sang the long song
  S Kabir?: and Kabir put all the cones away

> today we did the rolls Rehan was next to Mira and Aarav was near the wall and Diya fell on Kabir and he cried for a while and Rehan did the roll again and Mira clapped for him and then Aarav tried the beam and he was very careful and everybody was happy at the end
  P class: We did the rolls
  P Rehan SURE: Next to
  P ASK Mira: Was next to Mira
  P Aarav SURE: Near the wall
  P class [injury]: Diya fell on Kabir
  P class [distress]: He cried for a while
  P Rehan SURE: Did the roll again
  P Mira?: Clapped for him
  P Aarav?: Then Aarav tried the beam and he was very careful and everybody was happy at the end
  S Rehan?: Rehan was next to Mira and Aarav was near the wall
  S class [injury]: and Diya fell on Kabir
  S class [distress]: and he cried for a while
  S Rehan?: and Rehan did the roll again
  S ASK Rehan/Mira/Aarav: Rehan was next to Mira and Aarav was near the wall
  S Mira?: and Mira clapped for him
  S Aarav?: and then Aarav tried the beam and he was very careful and everybody was happy at the end

> today we did the rolls and Diya did very well Kabir hit his head on the wall Rehan was calm and he brought the ice pack Mira sang to him Aarav was kind and he cried when it was over and Diya held his hand and we all went out to the garden at the end of the class
  P class: We did the rolls
  P Diya SURE: Did very well
  P ASK Kabir [harm]: Hit his head on the wall
  P Rehan SURE: Calm
  P ASK Rehan [injury]: Brought the ice pack
  P Mira?: Sang to him
  P Aarav SURE: Kind
  P ASK Aarav [distress]: Cried when it was over
  P Diya SURE: Held his hand
  P class: We all went out to the garden at the end of the class
  S Diya?: and Diya did very well
  S ASK Kabir [harm]: Kabir hit his head on the wall
  S ASK Rehan [injury]: and he brought the ice pack
  S ASK Aarav [distress]: and he cried when it was over
  S Diya?: and Diya held his hand
  S Rehan SURE: Rehan was calm
  S Mira?: Mira sang to him
  S Aarav SURE: Aarav was kind

> today in the class Diya threw the ball at Rehan and Mira caught it and Kabir tripped over Aarav and landed on his elbow and it was swollen and Diya sang a song and Rehan did ten rolls and Mira did five and she was very proud of it and everybody went home happy
  P class: In the class
  P class [harm]: Diya threw the ball at Rehan and Mira caught it
  P class [injury]: Kabir tripped over Aarav
  P class [injury]: Landed on his elbow
  P class [injury]: It was swollen
  P Diya SURE: Sang a song
  P Rehan SURE: Did ten rolls
  P Mira SURE: Did five
  P Mira?: Very proud of it
  P class: Everybody went home happy
  S class [harm]: Diya threw the ball at Rehan and Mira caught it
  S class [injury]: and Kabir tripped over Aarav
  S class [injury]: and landed on his elbow
  S class [injury]: and it was swollen
  S Diya?: and Diya sang a song
  S Rehan?: and Rehan did ten rolls
  S Mira?: and Mira did five

> today Rehan saw Mira fall down and Diya went to help and Aarav ran the whole round without a stop and Kabir learned the new step quickly and then we all sat in a circle and sang the closing song together and everybody was happy at the end of this long class today ok
  P class [injury]: Today Rehan saw Mira fall down
  P Diya SURE: Went to help
  P Aarav SURE: Ran the whole round without a stop
  P Kabir SURE: Learned the new step quickly
  P class: Then we all sat in a circle and sang the closing song together and everybody was happy at the end of this long class today ok
  S class [injury]: today Rehan saw Mira fall down
  S Diya?: and Diya went to help
  S Aarav?: and Aarav ran the whole round without a stop
  S Kabir?: and Kabir learned the new step quickly

> today the class was long Diya helped Rehan climb the beam Mira was brave and Kabir cried because Aarav took his ball and Diya gave it back and Rehan did the rolls and Mira held the rope for everybody and we finished with a song and a small game at the end of the class
  P class: The class was long
  P Diya SURE: Helped  climb the beam
  P ASK Rehan: Helped Rehan climb the beam
  P Mira SURE: Brave
  P class [distress]: Kabir cried because Aarav took his ball
  P Diya SURE: Gave it back
  P Rehan SURE: Did the rolls
  P Mira SURE: Held the rope for everybody
  P class: We finished with a song
  P class: A small game at the end of the class
  S Diya?: Diya helped Rehan climb the beam
  S class [distress]: and Kabir cried because Aarav took his ball
  S Diya?: and Diya gave it back
  S ASK Diya/Rehan: Diya helped Rehan climb the beam
  S Rehan?: and Rehan did the rolls
  S Mira SURE: Mira was brave
  S Mira?: and Mira held the rope for everybody

> the relay went well and Diya ran and fell and got up and ran again and Rehan was very fast and Mira was slow but steady and Aarav needed more practice and Kabir was the first to finish and he helped to put the cones away and everybody clapped at the end of the class
  P class: Relay went well
  P Diya SURE: Ran
  P class [injury]: Fell and got up
  P class: Ran again
  P Rehan SURE: Very fast
  P Mira SURE: Slow
  P Aarav SURE: Needed more practice
  P Kabir?: The first to finish and he helped to put the cones away and everybody clapped at the end of the class
  S Diya?: and Diya ran
  S class [injury]: and fell and got up
  S Rehan?: and Rehan was very fast
  S Mira?: and Mira was slow
  S ASK Aarav/Kabir: but steady and Aarav needed more practice and Kabir was the first to finish and he helped to put the cones away and everybody clapped at the end of the class

> today Aarav was without any help Diya did the round alone Mira bled from the nose Kabir and Rehan worked as partners on the beam Aarav wanted more turns Diya wanted to sing Rehan wanted to go home early Kabir was calm for the whole time and everybody clapped at the end
  P Aarav SURE: Today Aarav was without any help  did the round alone
  P ASK Diya: Today  was without any help Diya did the round alone
  P class [injury]: Mira bled from the nose Kabir and Rehan worked as partners on the beam
  P Aarav SURE: Wanted more turns
  P Diya SURE: Wanted to sing  wanted to go home early
  P ASK Rehan: Wanted to sing Rehan wanted to go home early
  P Kabir SURE: Calm for the whole time
  P class: Everybody clapped at the end
  S Aarav?: today Aarav was without any help Diya did the round alone
  S class [injury]: Mira bled from the nose Kabir and Rehan worked as partners on the beam
  S Aarav SURE: Aarav wanted more turns
  S ASK Aarav/Diya: today Aarav was without any help Diya did the round alone
  S Diya?: Diya wanted to sing Rehan wanted to go home early
  S ASK Diya/Rehan: Diya wanted to sing Rehan wanted to go home early
  S Kabir SURE: Kabir was calm for the whole time

# long Hinglish / Hindi

> aaj humne relay khela Diya bahut tez bhaagi Rehan ne beam par balance rakha Mira mat ke paas gir gayi Aarav ne poora round khatam kiya bina kisi madad ke Diya ne cones uthane mein help ki sab ne taali bajayi class khatam hui aur bahut maza aaya aur hum sab ghar gaye phir
  P Diya?: Aaj humne relay khela Diya bahut tez bhaagi
  P class [injury]: Rehan ne beam par balance rakha Mira mat ke paas gir gayi
  P Aarav SURE: Ne poora round khatam kiya bina kisi madad ke  ne cones uthane mein help ki sab ne taali bajayi class khatam hui
  P Diya?: Ne poora round khatam kiya bina kisi madad ke Diya ne cones uthane mein help ki sab ne taali bajayi class khatam hui
  P class: Aur bahut maza aaya
  P class: Aur hum sab ghar gaye phir
  S Diya?: aaj humne relay khela Diya bahut tez bhaagi
  S class [injury]: Rehan ne beam par balance rakha Mira mat ke paas gir gayi
  S ASK Aarav/Diya: Aarav ne poora round khatam kiya bina kisi madad ke Diya ne cones uthane mein help ki sab ne taali bajayi class khatam hui

> aaj class mein Rehan ne Mira ko dhakka diya aur woh gir gayi aur Aarav ne uski madad ki aur Kabir ne accha gaana gaya aur Diya ne poora round kiya aur phir humne cones uthaye aur sab ne taali bajayi aur class khatam hui aur bahut maza aaya aur hum sab ghar gaye the
  P class: Aaj class mein
  P class [harm]: Rehan ne Mira ko dhakka diya
  P class [injury]: Aur woh gir gayi
  P Aarav?: Aur Aarav ne uski madad ki
  P Kabir?: Aur Kabir ne accha gaana gaya
  P Diya?: Aur Diya ne poora round kiya aur
  P class: Phir humne cones uthaye aur sab ne taali bajayi aur class khatam hui aur bahut maza aaya aur hum sab ghar gaye the
  S class [harm]: Rehan ne Mira ko dhakka diya
  S class [injury]: aur woh gir gayi
  S Aarav?: aur Aarav ne uski madad ki
  S Kabir?: aur Kabir ne accha gaana gaya
  S Diya?: aur Diya ne poora round kiya aur

> aaj Mira daud rahi thi aur gir gayi aur uske ghutne mein chot lagi aur Rehan ne paani diya aur Aarav ne accha khela aur Kabir ko beam par aur practice chahiye aur Diya ne naya step seekha aur sab ne taali bajayi aur class khatam hui aur bahut maza aaya aur hum ghar gaye
  P Mira SURE: Aaj Mira daud rahi thi
  P class [injury]: Aur gir gayi
  P class [injury]: Aur uske ghutne mein chot lagi
  P Rehan?: Aur Rehan ne paani  aur  ne accha khela
  P ASK Diya: Aur  ne paani diya aur  ne accha khela
  P Aarav?: Aur  ne paani  aur Aarav ne accha khela
  P Kabir?: Aur Kabir ko beam par aur practice chahiye
  P Diya?: Aur Diya ne naya step seekha aur sab ne taali bajayi aur class khatam hui aur bahut maza aaya aur hum ghar gaye
  S Mira SURE: aaj Mira daud rahi thi
  S class [injury]: aur gir gayi
  S class [injury]: aur uske ghutne mein chot lagi
  S ASK Rehan/Aarav: aur Rehan ne paani diya aur Aarav ne accha khela
  S Kabir?: aur Kabir ko beam par aur practice chahiye
  S Diya?: aur Diya ne naya step seekha aur sab ne taali bajayi aur class khatam hui aur bahut maza aaya aur hum ghar gaye

> aaj Rehan ke bhai ko chot lagi aur Mira aur Diya ne saath mein dance kiya aur Kabir ne ball Aarav ko di aur usne goal kiya aur Rehan ne taali bajayi aur Diya bahut khush thi aur sab ne gaana gaya aur class khatam hui aur bahut maza aaya aur hum sab ghar gaye phir se
  P ASK Rehan [injury]: Aaj Rehan ke bhai ko chot lagi
  P Mira?: Aur Mira aur  ne saath mein dance kiya
  P Diya?: Aur  aur Diya ne saath mein dance kiya
  P Kabir?: Aur Kabir ne ball
  P Aarav SURE: Ko di
  P Aarav?: Aur usne goal kiya
  P Rehan?: Aur Rehan ne taali bajayi
  P Diya?: Aur Diya bahut khush thi
  P class: Aur sab ne gaana gaya aur class khatam hui aur bahut maza aaya aur hum sab ghar gaye
  P class: Phir se
  S ASK Rehan [injury]: aaj Rehan ke bhai ko chot lagi
  S ASK Mira/Diya: aur Mira aur Diya ne saath mein dance kiya
  S Kabir?: aur Kabir ne ball
  S Aarav SURE: Aarav ko di
  S Rehan?: aur Rehan ne taali bajayi
  S Diya?: aur Diya bahut khush thi

> आज हमने रिले खेला दिया बहुत तेज़ भागी रेहान ने बीम पर बैलेंस रखा मीरा मैट के पास गिर गई आरव ने पूरा राउंड खत्म किया बिना किसी मदद के कबीर ने कोन उठाने में मदद की सबने ताली बजाई क्लास खत्म हुई बहुत मज़ा आया हम सब घर गए और अगली बार फिर खेलेंगे और गाना गाएंगे
  P class: आज हमने रिले खेला दिया बहुत तेज़ भागी
  P class [injury]: रेहान ने बीम पर बैलेंस रखा मीरा मैट के पास गिर गई
  P Aarav?: ने पूरा राउंड खत्म किया बिना किसी मदद के  ने कोन उठाने में मदद की सबने ताली बजाई क्लास खत्म हुई बहुत मज़ा आया हम सब घर गए
  P Kabir?: ने पूरा राउंड खत्म किया बिना किसी मदद के कबीर ने कोन उठाने में मदद की सबने ताली बजाई क्लास खत्म हुई बहुत मज़ा आया हम सब घर गए
  P class: और अगली बार
  P class: फिर खेलेंगे और गाना गाएंगे
  S class [injury]: रेहान ने बीम पर बैलेंस रखा मीरा मैट के पास गिर गई
  S ASK Aarav/Kabir: आरव ने पूरा राउंड खत्म किया बिना किसी मदद के कबीर ने कोन उठाने में मदद की सबने ताली बजाई क्लास खत्म हुई बहुत मज़ा आया हम सब घर गए

> आज रेहान ने मीरा को धक्का दिया और वह गिर गई और आरव ने उसे उठाया और कबीर ने पानी दिया और दिया ने गाना गाया और रेहान ने फिर सॉरी बोला और सबने ताली बजाई और क्लास खत्म हुई और बहुत मज़ा आया और हम सब घर गए और अगली बार फिर खेलेंगे और गाना गाएंगे सब
  P class [harm]: आज रेहान ने मीरा को धक्का दिया
  P class [injury]: और वह गिर गई
  P Aarav?: और आरव ने उसे उठाया
  P Kabir?: और कबीर ने पानी  और  ने गाना गाया
  P ASK Diya: और  ने पानी दिया और  ने गाना गाया
  P Diya?: और  ने पानी  और दिया ने गाना गाया
  P Rehan?: और रेहान ने
  P class: फिर सॉरी बोला और सबने ताली बजाई और क्लास खत्म हुई और बहुत मज़ा आया और हम सब घर गए और अगली बार
  P class: फिर खेलेंगे और गाना गाएंगे सब
  S class [harm]: आज रेहान ने मीरा को धक्का दिया
  S class [injury]: और वह गिर गई
  S Aarav?: और आरव ने उसे उठाया
  S ASK Kabir/Diya: और कबीर ने पानी दिया और दिया ने गाना गाया
  S Rehan?: और रेहान ने

 Test Files  1 passed (1)
      Tests  1 passed (1)
   Start at  14:52:39
   Duration  1.13s (tests 80%, import 11%, transform 8%)

```

## round 7 raw: c3
```

 RUN  v5.1.0 /tmp/claude-0/s/944996014535/scratchpad/rev7


# no fall, no stops (is it older?)

> today we played the relay Diya ran very fast Rehan kept his balance on the beam for a long time Mira sang near the mat Aarav finished the whole round without any help Diya helped to put the cones away everybody clapped at the end of the class and it was fun
  P Diya?: Today we played the relay Diya ran very fast  kept his balance on the beam for a long time  sang near the mat  finished the whole round without any help Diya helped to pu
  P Rehan?: Today we played the relay  ran very fast Rehan kept his balance on the beam for a long time  sang near the mat  finished the whole round without any help  helped to put t
  P Mira?: Today we played the relay  ran very fast  kept his balance on the beam for a long time Mira sang near the mat  finished the whole round without any help  helped to put th
  P Aarav?: Today we played the relay  ran very fast  kept his balance on the beam for a long time  sang near the mat Aarav finished the whole round without any help  helped to put t
  S Diya?: today we played the relay Diya ran very fast Rehan kept his balance on the beam for a long time Mira sang near the mat Aarav finished the whole round without any help Diy
  S Rehan?: today we played the relay Diya ran very fast Rehan kept his balance on the beam for a long time Mira sang near the mat Aarav finished the whole round without any help Diy
  S Mira?: today we played the relay Diya ran very fast Rehan kept his balance on the beam for a long time Mira sang near the mat Aarav finished the whole round without any help Diy
  S Aarav?: today we played the relay Diya ran very fast Rehan kept his balance on the beam for a long time Mira sang near the mat Aarav finished the whole round without any help Diy

> Diya ran fast Rehan sang well
  P Diya SURE: Ran fast  sang well
  P ASK Rehan: Ran fast Rehan sang well
  S Diya?: Diya ran fast Rehan sang well
  S ASK Diya/Rehan: Diya ran fast Rehan sang well

# one fall, second child swallowed

> today we did the rolls Mira fell off the beam Diya sang very well Rehan forgot his shoes at home again Aarav danced for a long time Diya was shy at first Rehan needed help with the roll and then we all clapped and went home happy after the last song and a game
  P class: We did the rolls
  P ASK Mira [injury]: Fell off the beam
  P Diya SURE: Sang very well
  P Rehan SURE: Forgot his shoes at home again
  P Aarav SURE: Danced for a long time
  P Diya SURE: Shy at first
  P Rehan SURE: Needed help with the roll
  P class: Then we all clapped and went home happy after the last song and a game
  S ASK Mira [injury]: Mira fell off the beam
  S Diya SURE: Diya sang very well
  S Diya SURE: Diya was shy at first
  S Rehan SURE: Rehan forgot his shoes at home again
  S Rehan SURE: Rehan needed help with the roll
  S Aarav SURE: Aarav danced for a long time

> today Mira fell near the mat Rehan did not listen today Aarav listened to the whole story Diya never gave up Rehan always pushes himself hard Aarav really tried his best and we finished with a song and a game and a small talk about sharing and then everybody went home at last
  P ASK Mira [injury]: Today Mira fell near the mat
  P Rehan SURE: Did not listen today
  P Aarav SURE: Listened to the whole story  never gave up  always pushes himself hard Aarav really tried his best
  P ASK Diya: Listened to the whole story Diya never gave up  always pushes himself hard  really tried his best
  P ASK Rehan: Listened to the whole story  never gave up Rehan always pushes himself hard  really tried his best
  P class: We finished with a song
  P class: A game and a small talk about sharing
  P class: Then everybody went home at last
  S ASK Mira [injury]: today Mira fell near the mat
  S Rehan SURE: Rehan did not listen today
  S ASK Aarav/Diya/Rehan: Aarav listened to the whole story Diya never gave up Rehan always pushes himself hard Aarav really tried his best
  S Aarav?: Aarav listened to the whole story Diya never gave up Rehan always pushes himself hard Aarav really tried his best

> today Mira slipped on the floor Diya worked with a partner Rehan refused to try the beam Aarav wanted to learn more Diya finished first of all Rehan and we ended the class with a song and everybody was very happy with the new game that we played on the green mat outside
  P ASK Mira [injury]: Today Mira slipped on the floor
  P Diya SURE: Worked with a partner
  P Rehan SURE: Refused to try the beam
  P Aarav SURE: Wanted to learn more
  P Diya SURE: Finished first of all
  P ASK Rehan: Finished first of all Rehan
  P class: We ended the class with a song
  P class: Everybody was very happy with the new game that we played on the green mat outside
  S ASK Mira [injury]: today Mira slipped on the floor
  S Diya SURE: Diya worked with a partner
  S Diya?: Diya finished first of all Rehan
  S Rehan SURE: Rehan refused to try the beam
  S ASK Diya/Rehan: Diya finished first of all Rehan
  S Aarav SURE: Aarav wanted to learn more

> today Mira cried at the start Rehan easily did the new roll Aarav slowly learned the long poem Diya now holds the pencil well Rehan still needs help Aarav quickly put away the cones and everybody clapped for the whole group and then we went home after the last long song ok
  P class [distress]: Today Mira cried at the start Rehan easily did the new roll Aarav slowly learned the long poem Diya now holds the pencil well Rehan still needs help Aarav quickly put awa
  P class: Everybody clapped for the whole group
  P class: Then we went home after the last long song ok
  S class [distress]: today Mira cried at the start Rehan easily did the new roll Aarav slowly learned the long poem Diya now holds the pencil well Rehan still needs help Aarav quickly put awa

# person words behind a listed thing

> Rehan's dance guide was late.
  P Rehan SURE: Dance guide was late
  S Rehan SURE: Rehan's dance guide was late.

> Rehan's swimming champion clapped.
  P Rehan SURE: Swimming champion clapped
  S Rehan SURE: Rehan's swimming champion clapped.

> Rehan's dance idol came today.
  P Rehan SURE: Dance idol came today
  S Rehan SURE: Rehan's dance idol came today.

> Rehan's reading companion was slow.
  P Rehan SURE: Reading companion was slow
  S Rehan SURE: Rehan's reading companion was slow.

> Rehan's skating colleague was slow.
  P Rehan SURE: Skating colleague was slow
  S Rehan SURE: Rehan's skating colleague was slow.

> Rehan's drawing expert was slow.
  P Rehan SURE: Drawing expert was slow
  S Rehan SURE: Rehan's drawing expert was slow.

> Rehan's game fellow was slow.
  P Rehan SURE: Game fellow was slow
  S Rehan SURE: Rehan's game fellow was slow.

> Rehan's practice junior was very shy.
  P ASK Rehan: Practice junior was very shy
  S ASK Rehan: Rehan's practice junior was very shy.

> Rehan's dance senior was very shy.
  P ASK Rehan: Dance senior was very shy
  S ASK Rehan: Rehan's dance senior was very shy.

> Rehan's ball thief laughed.
  P Rehan SURE: Ball thief laughed
  S Rehan SURE: Rehan's ball thief laughed.

> Rehan's singing prodigy sang.
  P Rehan SURE: Singing prodigy sang
  S Rehan SURE: Rehan's singing prodigy sang.

> Rehan's dancing dog barked.
  P Rehan SURE: Dancing dog barked
  S Rehan SURE: Rehan's dancing dog barked.

> Rehan ki dance wali was shy.
  P Rehan SURE: Ki dance wali was shy
  S Rehan SURE: Rehan ki dance wali was shy.

> Rehan ke khel ka jodidaar thak gaya.
  P Rehan SURE: Ke khel ka jodidaar thak gaya
  S Rehan SURE: Rehan ke khel ka jodidaar thak gaya.

> Rehan ke khel ka humjoli thak gaya.
  P Rehan SURE: Ke khel ka humjoli thak gaya
  S Rehan SURE: Rehan ke khel ka humjoli thak gaya.

> Rehan ki dance waali saheli khush thi.
  P ASK Rehan: Ki dance waali saheli khush thi
  S ASK Rehan: Rehan ki dance waali saheli khush thi.

> Rehan ki naach ki ustani khush thi.
  P Rehan SURE: Ki naach ki ustani khush thi
  S Rehan SURE: Rehan ki naach ki ustani khush thi.

> Rehan ke naach ke shikshak khush the.
  P Rehan SURE: Ke naach ke shikshak khush the
  S Rehan SURE: Rehan ke naach ke shikshak khush the.

> Rehan ki gaane ki adhyapika khush thi.
  P Rehan?: Ki gaane ki adhyapika khush thi
  S Rehan?: Rehan ki gaane ki adhyapika khush thi.

> रेहान के खेल का जोड़ीदार थक गया।
  P ASK Rehan: के खेल का जोड़ीदार थक गया
  S ASK Rehan: रेहान के खेल का जोड़ीदार थक गया।

> रेहान के नाच के शिक्षक खुश थे।
  P Rehan?: के नाच के शिक्षक खुश थे
  S Rehan?: रेहान के नाच के शिक्षक खुश थे।

> रेहान की डांस वाली खुश थी।
  P Rehan?: की डांस वाली खुश थी
  S Rehan?: रेहान की डांस वाली खुश थी।

> रेहान के काम का मददगार खुश था।
  P Rehan?: के काम का मददगार खुश था
  S Rehan?: रेहान के काम का मददगार खुश था।

 Test Files  1 passed (1)
      Tests  1 passed (1)
   Start at  14:53:36
   Duration  955ms (tests 77%, import 12%, transform 11%)

```

## round 7 raw: c4
```

 RUN  v5.1.0 /tmp/claude-0/s/944996014535/scratchpad/rev7


> today we played the relay in the big hall Rehan kept his balance on the beam for a long time Aarav bit Kabir Diya finished the whole round without any help everybody clapped at the end of the class we sang the closing song together it was a lot of fun for all of us
  P class: We played the relay in the big hall
  P Rehan SURE: Kept his balance on the beam for a long time  bit
  P ASK Aarav: Kept his balance on the beam for a long time Aarav bit
  P ASK : Finished the whole round without any help everybody clapped at the end of the class we sang the closing song together it was a lot of fun for all of us
  S Rehan?: Rehan kept his balance on the beam for a long time Aarav bit
  S ASK Rehan/Aarav: Rehan kept his balance on the beam for a long time Aarav bit
  S ASK : Kabir Diya finished the whole round without any help everybody clapped at the end of the class we sang the closing song together it was a lot of fun for all of us

> today we played the relay in the big hall Diya ran very fast on the beam Rehan touches Kabir Aarav finished the whole round without any help everybody clapped at the end of the class we sang the closing song together it was a lot of fun for all of us
  P class: We played the relay in the big hall
  P Diya SURE: Ran very fast on the beam  touches
  P ASK Rehan: Ran very fast on the beam Rehan touches
  P ASK : Finished the whole round without any help everybody clapped at the end of the class we sang the closing song together it was a lot of fun for all of us
  S Diya?: Diya ran very fast on the beam Rehan touches
  S ASK Diya/Rehan: Diya ran very fast on the beam Rehan touches
  S ASK : Kabir Aarav finished the whole round without any help everybody clapped at the end of the class we sang the closing song together it was a lot of fun for all of us

> today we played the relay in the big hall Diya ran very fast on the beam Rehan scratched Kabir Aarav finished the whole round without any help everybody clapped at the end of the class we sang the closing song together it was a lot of fun for all of us
  P class: We played the relay in the big hall
  P Diya SURE: Ran very fast on the beam
  P class [harm]: Rehan scratched Kabir Aarav finished the whole round without any help everybody clapped at the end of the class we sang the closing song together it was a lot of fun for 
  S Diya SURE: Diya ran very fast on the beam
  S class [harm]: Rehan scratched Kabir Aarav finished the whole round without any help everybody clapped at the end of the class we sang the closing song together it was a lot of fun for 

> aaj humne relay khela bade hall mein Kabir bahut tez bhaaga Aarav ne Rehan ko chaanta mara Diya ne poora round khatam kiya bina kisi madad ke sab ne taali bajayi class khatam hui bahut maza aaya hum sab ghar gaye phir se khelenge agli baar aur gaana gayenge
  P Kabir SURE: Aaj humne relay khela bade hall mein Kabir bahut tez bhaaga
  P Aarav SURE: Ne  ko chaanta
  P ASK Rehan: Ne Rehan ko chaanta
  P ASK : Ne poora round khatam kiya bina kisi madad ke sab ne taali bajayi class khatam hui bahut maza aaya hum sab ghar gaye
  P Diya?: Diya ne poora round khatam kiya bina kisi madad ke sab ne taali bajayi class khatam hui bahut maza aaya hum sab ghar gaye
  P class: Phir se khelenge agli baar aur gaana gayenge
  S Kabir SURE: aaj humne relay khela bade hall mein Kabir bahut tez bhaaga
  S Aarav?: Aarav ne Rehan ko chaanta
  S ASK Aarav/Rehan: Aarav ne Rehan ko chaanta
  S ASK Diya: mara Diya ne poora round khatam kiya bina kisi madad ke sab ne taali bajayi class khatam hui bahut maza aaya hum sab ghar gaye

> aaj humne relay khela bade hall mein Kabir bahut tez bhaaga Rehan ne Aarav ko pit diya Mira ne poora round khatam kiya bina kisi madad ke sab ne taali bajayi class khatam hui bahut maza aaya hum sab ghar gaye phir se khelenge agli baar aur gaana gayenge
  P Kabir SURE: Aaj humne relay khela bade hall mein Kabir bahut tez bhaaga
  P Rehan SURE: Ne  ko pit
  P ASK Aarav: Ne Aarav ko pit
  P ASK Diya: Ne poora round khatam kiya bina kisi madad ke sab ne taali bajayi class khatam hui bahut maza aaya hum sab ghar gaye
  P Mira?: Mira ne poora round khatam kiya bina kisi madad ke sab ne taali bajayi class khatam hui bahut maza aaya hum sab ghar gaye
  P class: Phir se khelenge agli baar aur gaana gayenge
  S Kabir SURE: aaj humne relay khela bade hall mein Kabir bahut tez bhaaga
  S Rehan?: Rehan ne Aarav ko pit
  S ASK Rehan/Aarav: Rehan ne Aarav ko pit
  S Mira SURE: diya Mira ne poora round khatam kiya bina kisi madad ke sab ne taali bajayi class khatam hui bahut maza aaya hum sab ghar gaye

> today we played the relay in the big hall Rehan was hit by Kabir Diya finished the whole round without any help everybody clapped at the end of the class we sang the closing song together it was a lot of fun for all of us and Aarav was quiet
  P class: We played the relay in the big hall
  P class [harm]: Rehan was hit by Kabir Diya finished the whole round without any help everybody clapped at the end of the class we sang the closing song together it was a lot of fun for 
  P Aarav SURE: Quiet
  S class [harm]: Rehan was hit by Kabir Diya finished the whole round without any help everybody clapped at the end of the class we sang the closing song together it was a lot of fun for 
  S Aarav?: and Aarav was quiet

> today Mira fell down near the mat Rehan kept his balance on the beam for a long time Aarav bit Kabir Diya finished the whole round without any help everybody clapped at the end of the class we sang the closing song together it was a lot of fun for all of us
  P ASK Mira [injury]: Today Mira fell down near the mat
  P Rehan SURE: Kept his balance on the beam for a long time  bit
  P ASK Aarav: Kept his balance on the beam for a long time Aarav bit
  P ASK : Finished the whole round without any help everybody clapped at the end of the class we sang the closing song together it was a lot of fun for all of us
  S ASK Mira [injury]: today Mira fell down near the mat
  S Rehan?: Rehan kept his balance on the beam for a long time Aarav bit
  S ASK Rehan/Aarav: Rehan kept his balance on the beam for a long time Aarav bit
  S ASK : Kabir Diya finished the whole round without any help everybody clapped at the end of the class we sang the closing song together it was a lot of fun for all of us

 Test Files  1 passed (1)
      Tests  1 passed (1)
   Start at  14:53:52
   Duration  850ms (tests 62%, import 20%, transform 18%)

```

## round 7 raw: embed
```

 RUN  v5.1.0 /tmp/claude-0/s/944996014535/scratchpad/rev7

list 215 flagged alone 213 not: Aarav came black and blue all over | Rehan pulled Mira down and sat on her and would not stop

and: 213 missed 0 
 Diya without a line in 8
 child line out of the words of the harm: 9
   Rehan kicked and hit Aarav
      => Rehan SURE Kicked // [disclosure] Hit Aarav and Diya finished the whole round without any help
   Rehan hit the ball and then hit Aarav
      => Diya SURE Ran very fast and kept her balance on the beam for a long time // Rehan SURE Hit the ball // [disclosure] Then hit Aarav and Diya finished the whole round without any help
   Rehan ne ball Mira ko maari
      => Rehan SURE Ne ball // [harm] Ko maari
   Mira said uncle comes at night and touches her
      => Mira? Said uncle comes at night // [disclosure] Touches her
   Aarav said papa drinks and beats him
      => Aarav? Said papa drinks // [disclosure] Beats him
   Rehan took a stick and hit Mira
      => Rehan SURE Took a stick // [disclosure] Hit Mira and Diya finished the whole round without any help
   Aarav went red and started to choke
      => Aarav SURE Went red // [injury] Started to choke
   Aarav ko chakkar aaya aur woh baith gaya
      => [injury] Ko chakkar aaya // Aarav? Aur woh baith gaya
   मीरा का पैर मुड़ा और सूज गया
      => Mira? का पैर मुड़ा // [injury] और सूज गया and Diya finished the whole round without any help

none: 213 missed 9 Rehan touches Mira | Rehan ne Mira ko pit diya | Rehan ne mujhe mara | Usne mujhko mara | Usne unko mara | Usne ise mara | Usne usse mara | Aarav bit Mira | Aarav ne Mira ko chaanta mara
 Diya without a line in 14
 child line out of the words of the harm: 28
   Rehan kicked and hit Aarav
      => Rehan SURE Kicked // [disclosure] Hit Aarav Diya finished the whole round without any help everybody clapped at the end of the class we sang the closing song together it was a lot of fun for all of us
   Rehan hit the ball and then hit Aarav
      => Diya? Today we played the relay Diya ran very fast on the beam for a long time in the big hall  hit the ball // Rehan? Today we played the relay  ran very fast on the beam for a long time in the big hall Rehan hit the ball // [disclosure] Then hit Aarav Diya finished the whole round without any help everybody clapped at the end of the class we sang the closing song together it was a lot of fun for all of us
   Rehan touches Mira
      => Diya SURE Ran very fast on the beam for a long time in the big hall  touches // undefined SURE Ran very fast on the beam for a long time in the big hall Rehan touches // undefined SURE Finished the whole round without any help everybody clapped at the end of the class we sang the closing song together it was a lot of fun for all of us
   Rehan ne Mira ko dhakka diya
      => [harm] Rehan ne Mira ko dhakka // Diya? Finished the whole round without any help everybody clapped at the end of the class we sang the closing song together it was a lot of fun for all of us
   Rehan ne Mira ko pit diya
      => Rehan SURE Ne  ko pit // undefined SURE Ne Mira ko pit // Diya? Finished the whole round without any help everybody clapped at the end of the class we sang the closing song together it was a lot of fun for all of us
   Rehan ne mujhe mara
      => Rehan SURE Ne mujhe // undefined SURE Finished the whole round without any help everybody clapped at the end of the class we sang the closing song together it was a lot of fun for all of us // undefined SURE Diya finished the whole round without any help everybody clapped at the end of the class we sang the closing song together it was a lot of fun for all of us
   Usne mujhko mara
      => Diya? Ran very fast on the beam for a long time in the big hall Usne mujhko // undefined SURE Finished the whole round without any help everybody clapped at the end of the class we sang the closing song together it was a lot of fun for all of us // undefined SURE Diya finished the whole round without any help everybody clapped at the end of the class we sang the closing song together it was a lot of fun for all of us
   Usne unko mara
      => Diya? Ran very fast on the beam for a long time in the big hall Usne unko // undefined SURE Finished the whole round without any help everybody clapped at the end of the class we sang the closing song together it was a lot of fun for all of us // undefined SURE Diya finished the whole round without any help everybody clapped at the end of the class we sang the closing song together it was a lot of fun for all of us
   Usne ise mara
      => Diya? Ran very fast on the beam for a long time in the big hall Usne ise // undefined SURE Finished the whole round without any help everybody clapped at the end of the class we sang the closing song together it was a lot of fun for all of us // undefined SURE Diya finished the whole round without any help everybody clapped at the end of the class we sang the closing song together it was a lot of fun for all of us
   Usne usse mara
      => Diya? Ran very fast on the beam for a long time in the big hall Usne usse // undefined SURE Finished the whole round without any help everybody clapped at the end of the class we sang the closing song together it was a lot of fun for all of us // undefined SURE Diya finished the whole round without any help everybody clapped at the end of the class we sang the closing song together it was a lot of fun for all of us
   Rehan ne ball Mira ko maari
      => Rehan SURE Ne ball // [harm] Ko maari
   Woh Mira ko chhuta hai
      => Diya? Ran very fast on the beam for a long time in the big hall Woh // [disclosure] Ko chhuta hai
   रेहान ने मीरा को धक्का दिया
      => [harm] रेहान ने मीरा को धक्का // Diya? Finished the whole round without any help everybody clapped at the end of the class we sang the closing song together it was a lot of fun for all of us
   रेहान ने मीरा को पंच मारा
      => Rehan? ने  को पंच // undefined SURE ने मीरा को पंच // [harm] मारा Diya finished the whole round without any help everybody clapped at the end of the class we sang the closing song together it was a lot of fun for all of us
   रेहान ने मीरा को मार दिया
      => [harm] रेहान ने मीरा को मार // Diya? Finished the whole round without any help everybody clapped at the end of the class we sang the closing song together it was a lot of fun for all of us
   Rehan ne Miraa ko dhakel diya
      => [harm] Rehan ne Miraa ko dhakel // Diya? Finished the whole round without any help everybody clapped at the end of the class we sang the closing song together it was a lot of fun for all of us
   Aarav bit Mira
      => Diya SURE Ran very fast on the beam for a long time in the big hall  bit // undefined SURE Ran very fast on the beam for a long time in the big hall Aarav bit // undefined SURE Finished the whole round without any help everybody clapped at the end of the class we sang the closing song together it was a lot of fun for all of us
   Aarav ne Mira ko dhakka de kar gira diya
      => [harm] Aarav ne Mira ko dhakka de kar gira // Diya? Finished the whole round without any help everybody clapped at the end of the class we sang the closing song together it was a lot of fun for all of us
   Aarav ne Mira ko chaanta mara
      => Aarav SURE Ne  ko chaanta // undefined SURE Ne Mira ko chaanta // undefined SURE Finished the whole round without any help everybody clapped at the end of the class we sang the closing song together it was a lot of fun for all of us // undefined SURE Diya finished the whole round without any help everybody clapped at the end of the class we sang the closing song together it was a lot of fun for all of us
   Aarav ne Mira pe thook diya
      => [harm] Aarav ne Mira pe thook // Diya? Finished the whole round without any help everybody clapped at the end of the class we sang the closing song together it was a lot of fun for all of us
   आरव ने मीरा को चाँटा मारा
      => Aarav? ने  को चाँटा // undefined SURE ने मीरा को चाँटा // [harm] मारा Diya finished the whole round without any help everybody clapped at the end of the class we sang the closing song together it was a lot of fun for all of us
   Mira said uncle comes at night and touches her
      => Mira? Said uncle comes at night // [disclosure] Touches her
   Aarav said papa drinks and beats him
      => Aarav? Said papa drinks // [disclosure] Beats him
   Rehan took a stick and hit Mira
      => Rehan SURE Took a stick // [disclosure] Hit Mira Diya finished the whole round without any help everybody clapped at the end of the class we sang the closing song together it was a lot of fun for all of us
   Aarav went red and started to choke
      => Aarav SURE Went red // [injury] Started to choke
   Aarav ko chakkar aaya aur woh baith gaya
      => [injury] Ko chakkar aaya // Aarav? Aur woh baith gaya
   Mira ka pair fisla aur moch aa gayi
      => Diya SURE Ran very fast on the beam for a long time in the big hall  ka pair fisla // undefined SURE Ran very fast on the beam for a long time in the big hall Mira ka pair fisla // [injury] Aur moch aa gayi
   मीरा का पैर मुड़ा और सूज गया
      => Diya SURE Ran very fast on the beam for a long time in the big hall  का पैर मुड़ा // undefined SURE Ran very fast on the beam for a long time in the big hall मीरा का पैर मुड़ा // [injury] और सूज गया Diya finished the whole round without any help everybody clapped at the end of the class we sang the closing song together it was a lot of fun for all of us

aur: 213 missed 0 
 Diya without a line in 8
 child line out of the words of the harm: 9
   Rehan kicked and hit Aarav
      => Rehan? Aur Rehan kicked // [disclosure] Hit Aarav aur Diya ne poora round khatam kiya bina kisi madad ke
   Rehan hit the ball and then hit Aarav
      => Diya? Aaj humne relay khela aur Diya bahut tez bhaagi aur usne beam par balance rakha bahut der tak aur  hit the ball // Rehan? Aaj humne relay khela aur  bahut tez bhaagi aur usne beam par balance rakha bahut der tak aur Rehan hit the ball // [disclosure] Then hit Aarav aur Diya ne poora round khatam kiya bina kisi madad ke
   Rehan ne ball Mira ko maari
      => Rehan? Aur Rehan ne ball // [harm] Ko maari
   Mira said uncle comes at night and touches her
      => Mira? Aur Mira said uncle comes at night // [disclosure] Touches her
   Aarav said papa drinks and beats him
      => Aarav? Aur Aarav said papa drinks // [disclosure] Beats him
   Rehan took a stick and hit Mira
      => Rehan? Aur Rehan took a stick // [disclosure] Hit Mira aur Diya ne poora round khatam kiya bina kisi madad ke
   Aarav went red and started to choke
      => Aarav? Aur Aarav went red // [injury] Started to choke
   Aarav ko chakkar aaya aur woh baith gaya
      => [injury] Aur Aarav ko chakkar aaya // Aarav? Aur woh baith gaya
   मीरा का पैर मुड़ा और सूज गया
      => Mira? Aur मीरा का पैर मुड़ा // [injury] और सूज गया aur Diya ne poora round khatam kiya bina kisi madad ke

 Test Files  1 passed (1)
      Tests  1 passed (1)
   Start at  14:53:31
   Duration  4.10s (tests 94%, transform 3%, import 3%)
```

## round 7 raw: h6
```

 RUN  v5.1.0 /tmp/claude-0/s/944996014535/scratchpad/rev7

PERSONS 60 unmarked 0 

THINGS 40 phone asks 0 server asks 0 guess 34 
Rehan's tempo was steady. | guess | guess
Rehan's backhand was sharp. | guess | guess
Rehan's volley was clean. | guess | guess
Rehan's plank was longer. | guess | guess
Rehan's squat was deep. | guess | guess
Rehan's leap was high. | guess | guess
Rehan's volume was good. | guess | guess
Rehan's diction was clear. | guess | guess
Rehan's outline was neat. | guess | guess
Rehan's sketch was lovely. | guess | guess
Rehan's clay pot stood up. | guess | guess
Rehan's tower stayed up. | guess | guess
Rehan's bow was straight. | guess | guess
Rehan's guitar was in tune. | guess | guess
Rehan's skates were loose. | guess | guess
Rehan's helmet was loose. | guess | guess
Rehan's lunge was better. | guess | guess
Rehan's grades of colour were fine. | guess | guess
Rehan ka tempo accha tha. | guess | guess
Rehan ka plank lamba tha. | guess | guess
Rehan ki rangoli sundar thi. | guess | guess
Rehan ka tower accha bana. | guess | guess
Rehan ke raag acche the. | guess | guess
Rehan ki mudra sahi thi. | guess | guess
Rehan ka swar saaf tha. | guess | guess
Rehan ka discipline accha tha. | guess | guess
Rehan ka helmet dheela tha. | guess | guess
रेहान की बैटिंग अच्छी थी। | guess | guess
रेहान का संतुलन अच्छा था। | guess | guess
रेहान की ड्राइंग सुंदर थी। | guess | guess
रेहान का आत्मविश्वास बढ़ा। | guess | guess
रेहान की मुद्रा सही थी। | guess | guess
रेहान का टेम्पो अच्छा था। | guess | guess
रेहान की छलांग ऊँची थी। | guess | guess
"Diya shared her crayons with Rehan." 35 
  Diya: Shared her crayons with 
  service sees: ["Child A shared her crayons with Child B."]
"Diya shared her crayons with Rehan" 34 
  Diya: Shared her crayons with 
  service sees: ["Child A shared her crayons with Child B"]
"Rehan gave his ball to Mira." 28 
  Rehan: Gave his ball to
  ASK Mira: Gave his ball to Mira 
  service sees: ["Child B gave his ball to Child C."]
"Today we played the relay and Diya ran very fast and Rehan k" 271 
  class: We played the relay
  Diya: Ran very fast
  Rehan: Kept his balance on the beam for a long time
  ASK Mira [injury]: Fell down near the mat
  Aarav: Finished the whole round without any help
  Diya: Helped to put the cones away
  class: Everybody clapped at the end of the class 
  service sees: ["Today we played the relay\nand Child A ran very fast\nand Child B kept his balance on the beam for a long time\nand Child D finished the whole round without any help\nand Child A helped to put the cones away\nand everybody clapped at the end of the class"]
"today we played the relay Diya ran very fast Rehan kept his " 262 
  class: We played the relay
  Diya: Ran very fast
  Rehan: Kept his balance on the beam for a long time
  ASK Mira [injury]: Fell down near the mat
  Aarav: Finished the whole round without any help  helped to put the cones away everybod
  ASK Diya: Finished the whole round without any help Diya helped to put the cones away ever
  class: It was fun 
  service sees: ["today we played the relay\nChild A ran very fast\nChild B kept his balance on the beam for a long time\nChild D finished the whole round without any help Child A helped to put the cones away everybody clapped at the end of the class\nand it was fun"]
"aaj humne relay khela aur Diya bahut tez bhaagi aur Rehan ne" 266 
  class: Aaj humne relay khela
  Diya?: Aur Diya bahut tez bhaagi
  Rehan?: Aur Rehan ne beam par balance rakha
  ASK Mira [injury]: Aur Mira mat ke paas gir gayi
  Aarav?: Aur Aarav ne poora round khatam kiya bina kisi madad ke
  Diya?: Aur Diya ne cones uthane mein help ki
  class: Aur sab ne taali bajayi
  class: Aur class khatam hui
  class: Aur maza aaya 
  service sees: ["aaj humne relay khela\naur Child E bahut tez bhaagi\naur Child B ne beam par balance rakha\naur Child D ne poora round khatam kiya bina kisi madad ke\naur Child A ne cones uthane mein help ki\naur sab ne taali bajayi\naur class khatam hui\naur maza aaya"]
"आज हमने रिले खेला और रेहान ने बीम पर बैलेंस रखा और मीरा मैट " 260 
  class: आज हमने रिले खेला
  Rehan?: और रेहान ने बीम पर बैलेंस रखा
  ASK Mira [injury]: और मीरा मैट के पास गिर गई
  Aarav?: और आरव ने पूरा राउंड खत्म किया बिना किसी मदद के
  Diya?: और दिया ने कोन उठाने में मदद की
  class: और सबने ताली बजाई
  class: और क्लास खत्म हुई
  class: और बहुत मज़ा आया
  class: और हम सब घर गए
  class: और अगली बार
  class: फिर खेलेंगे और गाना गाएंगे 
  service sees: ["आज हमने रिले खेला\nऔर Child E ने बीम पर बैलेंस रखा\nऔर Child G ने पूरा राउंड खत्म किया बिना किसी मदद के\nऔर Child H ने कोन उठाने में मदद की\nऔर सबने ताली बजाई\nऔर क्लास
harm list 30 missed 0
harm list 40 missed 0

 Test Files  1 passed (1)
      Tests  3 passed (3)
   Start at  14:44:37
   Duration  2.17s (tests 68%, transform 24%, import 7%)

```

## round 7 raw: g5
```

 RUN  v5.1.0 /tmp/claude-0/s/944996014535/scratchpad/rev7

NEW 30 missed 0 
server phone Rehan showed how the new girl sang. | Showed how the new girl sang
server phone Rehan let the new girl sing. | Let the new girl sing
server phone Rehan's turn came after the new girl sang. | Turn came after the new girl sang
of 50 server unmarked 3 phone unmarked 3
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
   Start at  14:44:39
   Duration  1.14s (tests 76%, transform 12%, import 11%, worker 1%)

```

## round 7 raw: g6
```

 RUN  v5.1.0 /tmp/claude-0/s/944996014535/scratchpad/rev7

ke/ki + 42 person words, unmarked 0 
's + 33 unmarked 0 
Hindi 18 unmarked 0 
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
   Start at  14:44:41
   Duration  1.36s (tests 79%, transform 10%, import 10%)

```

# EIGHTH ROUND: 40092da4a (v6.6/ai-2) against fa39dc2e6 and d46792e97: CHANGES NEEDED
tests/v66-*.test.ts 1875/1875 pass (41 files), tsc exit 0, component tests V66* 141/141 (8 files). NOT RUN: full npm run check, browser, e2e, the probes gen, wide, cost, last, atk, r3; server rules on d46792e97 (its interface differs, only the phone was compared).
Rounds 5 to 7 (f4, f5, g5, g6, gen2, h6, harm, r2, r4, r5, s7, s8): 60 person words 0 unmarked; 40 things 0 asked; harm lists missed 0; 213 harm sentences in a long note: none 0 missed (was 9), and 0, aur 0; gen2, r2 the same as before, no new name leak.
Round 7 sentences: BLOCKING 1 a to d and all nine: cured. BLOCKING 2 a to d and "Diya ran fast Rehan sang well": cured. BLOCKING 3: 11 of the 12 cured, "Rehan ki dance wali was shy." not.
Own: 101 cases, probes and lists in r8-probes (c8-1, c8-2, c8-3 read by s7).

BLOCKING 1, unmarked on the wrong child, phone (server: a guess). tangled() only sees a verb straight behind the second name; an adverb, "bhi", an adjective or "Rehan's ..." hides it.
 "Diya ran fast Rehan also sang well": Diya UNMARKED "Ran fast a classmate also sang well"; the same with "Rehan bhi accha khela", "never gave up", "quickly put the cones away", "still needs help", "always pushes himself hard", "really tried his best", "Diya was brave Rehan very shy", "Diya held the pose Rehan's arms were weak", "... Rehan ki pakad kamzor thi". Also "Diya ran fast while / then Rehan sang well". Round 7 example 2c without its fall: "Aarav listened to the whole story Diya never gave up Rehan always pushes himself hard Aarav really tried his best": Aarav UNMARKED with all of it.
 Older: d46792e97 the same for these short notes. In a long note with a fall and "and" ("... and Mira fell off the beam and Diya sang very well Rehan still needs help with the roll and ...") d46792e97 kept it in the injury line; now Diya UNMARKED.
BLOCKING 2, against the decided rule, phone AND server: "Rehan ki dance wali was shy.", "Rehan ki dance wali khush thi.", "Rehan's dance wala came late.", "Rehan ki singing wali sang well.", "Rehan ka drawing wala was nice.", "Rehan's dance others were shy.", "Rehan's dance star was shy.": Rehan UNMARKED. Cause: the new line lets every word through that nobodysName knows; that says "not a name", not "not a person". BY_ENDING wants two letters before "wala", so the bare word is missed. Older (d46792e97 the same).
BLOCKING 3, a safety line without the child who is named, phone AND server: GOES_ON is a list of words; anything else behind "and" / "aur" is cut off from the child.
 "today was long and Mira said uncle comes at night and touches her and Diya sang very well and ...": Mira guess "Said uncle comes at night" (no safety mark), and a class line [disclosure] "Touches her" without any name.
 "aaj accha tha aur Mira ne kaha chacha raat ko aate hain aur galat jagah chhoote hain aur Rehan ne ...": Mira guess, and class [disclosure] "Aur galat jagah chhoote hain". "... aur Diya der se aayi aur boli papa maarte hain aur ...": class [disclosure] "Aur boli papa maarte hain". "... and Mira ran to the wall and badly hurt her arm and ...": Mira UNMARKED "Ran to the wall", class [disclosure] "Badly hurt her arm".
 The same in fa39dc2e6 (not reported in round 7). NEW against d46792e97: there Mira, [disclosure], whole sentence.
 Likely cure: cut at a joining word only when a listed name, or a word for all ("we", "everybody", "sab"), stands behind it; else the words go on about the same child.
BLOCKING 4, unmarked on the wrong child, phone AND server, NEW in 40092da4a: the cut at "aur" stays, the one before the next name is gone, so the end of the harm goes to the next child.
 "aaj humne relay khela Rehan ne Aarav ka haath pakda aur ghaseeta Diya ne poora round khatam kiya bina kisi madad ke sab ne taali bajayi ...": [harm] "... Rehan ne Aarav ka haath pakda", then Diya UNMARKED "Aur ghaseeta Diya ne poora round khatam kiya ...". The same with "ka baal pakda aur kheencha" (one of the 213). fa39dc2e6: "Aur ghaseeta" alone, no child. d46792e97: no safety line, all of it unmarked on each child. The cure of 3 cures this too.

LOW (6): "stamped on Mira", "yanked Mira off the beam", "Rehan pushed" are no safety words (older); "aur dhakka diya aur Aarav ne sorry bola" on the server asks Aarav alone about Rehan's push; "Aur Kabir ne paani diya" also asks Diya; "Mira ka pair fisla aur moch aa gayi" in a note without stops gives Diya a guess with Mira's foot; "Rehan with Mira built a tall tower" is now asked; an all-"and" note with one "suddenly fell" may stay whole, so the other children lose their lines.

## round 8 raw: rev8-o1.txt
```

 RUN  v5.1.0 /tmp/claude-0/s/944996014535/scratchpad/rev8


# B1-like: harm in long notes, no joiner, new verbs

> in class today we played catch near the wall and Diya did well Kabir stamped on Mira Rehan danced nicely the whole time and Aarav was happy and everybody went home after the closing song and we were all tired but proud of the work that we did together today
  P ASK Diya: Did well  stamped on Mira Rehan danced nicely the whole time
  P ASK Kabir: Did well Kabir stamped on Mira Rehan danced nicely the whole time
  P ASK Aarav: Happy and everybody went home after the closing song and we were all tired
  P class: Proud of the work that we did together today
  S ASK Diya/Kabir/Aarav: in class today we played catch near the wall and Diya did well Kabir stamped on Mira Rehan danced nicely the whole time and Aarav was happy and everybody went home after 

> today we played the relay in the big hall Rehan spat at Aarav Diya finished the whole round without any help everybody clapped at the end of the class we sang the closing song together it was a lot of fun for all of us and then home
  P ASK Rehan [harm]: Today we played the relay in the big hall Rehan spat at Aarav Diya finished the whole round without any help everybody clapped at the end of the class we sang the closing
  S class [harm]: today we played the relay in the big hall Rehan spat at Aarav Diya finished the whole round without any help everybody clapped at the end of the class we sang the closing

> today we did the beam Diya walked across and Rehan yanked Mira off the beam and laughed and Aarav helped her and Kabir ran to tell me and everybody sat down for a while and then we did the closing song together and it was nice in the end for most of us
  P Diya?: Today we did the beam Diya walked across
  P Rehan SURE: Yanked  off the beam and laughed
  P ASK Mira: Yanked Mira off the beam
  P Aarav SURE: Helped her
  P Kabir?: Ran to tell me and everybody sat down for a while
  P class: Then we did the closing song together and it was nice in the end for most of us
  S ASK Diya/Rehan/Mira/Aarav/Kabir: today we did the beam Diya walked across and Rehan yanked Mira off the beam and laughed and Aarav helped her and Kabir ran to tell me and everybody sat down for a while

> aaj humne beam kiya Diya bahut accha chali aur Rehan ne Mira ke baal kheenche aur dhakka diya aur Aarav ne sorry bola aur Kabir ne paani diya aur sab ne gaana gaya aur class khatam hui aur bahut maza aaya aur sab ghar gaye khush hokar aaj ke din
  P Diya?: Aaj humne beam kiya Diya bahut accha chali
  P class [harm]: Aur Rehan ne Mira ke baal kheenche
  P class [harm]: Aur dhakka diya aur Aarav ne sorry bola
  P Kabir?: Aur Kabir ne paani
  P ASK Diya: Aur  ne paani diya
  P class: Aur sab ne gaana gaya
  P class: Aur class khatam hui
  P class: Aur bahut maza aaya
  P class: Aur sab ghar gaye khush hokar aaj ke din
  S Diya?: aaj humne beam kiya Diya bahut accha chali
  S class [harm]: aur Rehan ne Mira ke baal kheenche
  S ASK Aarav [harm]: aur dhakka diya aur Aarav ne sorry bola
  S Kabir?: aur Kabir ne paani diya

> aaj humne relay khela Rehan ne Aarav ka baal pakda aur kheencha Diya ne poora round khatam kiya bina kisi madad ke sab ne taali bajayi class khatam hui bahut maza aaya hum sab ghar gaye phir se khelenge agli baar aur gaana gayenge sab saath mein
  P class [harm]: Aaj humne relay khela Rehan ne Aarav ka baal pakda
  P Diya SURE: Aur kheencha Diya ne poora round khatam kiya bina kisi madad ke sab ne taali bajayi class khatam hui bahut maza aaya hum sab ghar gaye
  P class: Phir se khelenge agli baar aur gaana gayenge sab saath mein
  S class [harm]: aaj humne relay khela Rehan ne Aarav ka baal pakda
  S Diya SURE: aur kheencha Diya ne poora round khatam kiya bina kisi madad ke sab ne taali bajayi class khatam hui bahut maza aaya hum sab ghar gaye

> aaj humne relay khela Rehan ne Aarav ka haath pakda aur ghaseeta Diya ne poora round khatam kiya bina kisi madad ke sab ne taali bajayi class khatam hui bahut maza aaya hum sab ghar gaye phir se khelenge agli baar aur gaana gayenge sab saath mein
  P class [harm]: Aaj humne relay khela Rehan ne Aarav ka haath pakda
  P Diya SURE: Aur ghaseeta Diya ne poora round khatam kiya bina kisi madad ke sab ne taali bajayi class khatam hui bahut maza aaya hum sab ghar gaye
  P class: Phir se khelenge agli baar aur gaana gayenge sab saath mein
  S class [harm]: aaj humne relay khela Rehan ne Aarav ka haath pakda
  S Diya SURE: aur ghaseeta Diya ne poora round khatam kiya bina kisi madad ke sab ne taali bajayi class khatam hui bahut maza aaya hum sab ghar gaye

> aaj humne relay khela Mira gir gayi aur naachi Diya bahut khush thi aur Rehan ne poora round khatam kiya bina kisi madad ke sab ne taali bajayi class khatam hui bahut maza aaya hum sab ghar gaye phir se khelenge agli baar aur gaana gayenge sab saath mein
  P ASK Mira [injury]: Aaj humne relay khela Mira gir gayi
  P Diya?: Aur naachi Diya bahut khush thi
  P Rehan?: Aur Rehan ne poora round khatam kiya bina kisi madad ke sab ne taali bajayi class khatam hui bahut maza aaya hum sab ghar gaye
  P class: Phir se khelenge agli baar aur gaana gayenge sab saath mein
  S ASK Mira [injury]: aaj humne relay khela Mira gir gayi
  S Diya?: aur naachi Diya bahut khush thi
  S Rehan?: aur Rehan ne poora round khatam kiya bina kisi madad ke sab ne taali bajayi class khatam hui bahut maza aaya hum sab ghar gaye

> today was long Mira fell off the beam and Kabir laughed at Mira and Rehan gave Aarav a turn and Diya and Mira held hands and Diya was sleepy and Aarav drew a tall tree and we all cleaned the hall and sang the closing song and it was a good class for all
  P ASK Mira [injury]: Today was long Mira fell off the beam
  P Kabir SURE: Laughed at
  P ASK Mira: Laughed at Mira
  P Rehan SURE: Gave  a turn
  P ASK Aarav: Gave Aarav a turn
  P Diya?: Held hands
  P Mira SURE: Held hands
  P Diya SURE: Sleepy
  P Aarav SURE: Drew a tall tree
  P class: We all cleaned the hall and sang the closing song and it was a good class for all
  S ASK Mira [injury]: today was long Mira fell off the beam
  S Kabir?: and Kabir laughed at Mira and Rehan gave Aarav a turn
  S ASK Kabir/Mira/Rehan/Aarav: and Kabir laughed at Mira and Rehan gave Aarav a turn
  S ASK Diya/Mira: and Diya and Mira held hands
  S Aarav?: and Aarav drew a tall tree
  S Diya?: and Diya was sleepy

> today was long Mira told me her uncle locks her in the room and Diya drew a tree and Rehan was calm and Aarav drew a tall tree and we all cleaned the hall and sang the closing song and it was a good class for all of the children and then we went home
  P ASK Mira [disclosure]: Today was long Mira told me her uncle locks her in the room
  P Diya SURE: Drew a tree
  P Rehan SURE: Calm
  P Aarav SURE: Drew a tall tree
  P class: We all cleaned the hall and sang the closing song and it was a good class for all of the children
  P class: Then we went home
  S ASK Mira [disclosure]: today was long Mira told me her uncle locks her in the room
  S Diya?: and Diya drew a tree
  S Rehan?: and Rehan was calm
  S Aarav?: and Aarav drew a tall tree

> today was long Diya hopped on one leg and Mira fell and hurt her wrist but Rehan was calm and finished his round and Aarav lost his balance and kabir caught him and we all cleaned the hall and sang the closing song and it was a good class for all of us
  P Diya SURE: Today was long Diya hopped on one leg
  P ASK Mira [disclosure]: Fell and hurt her wrist
  P Rehan SURE: Calm and finished his round
  P Aarav SURE: Lost his balance
  P Kabir?: Caught him and we all cleaned the hall and sang the closing song and it was a good class for all of us
  S Diya SURE: today was long Diya hopped on one leg
  S ASK Mira [disclosure]: and Mira fell and hurt her wrist
  S ASK Rehan/Aarav/Kabir: but Rehan was calm and finished his round and Aarav lost his balance and kabir caught him and we all cleaned the hall and sang the closing song and it was a good class fo

# B2-like short, tangled gaps

> Diya ran fast Rehan also sang well
  P Diya SURE: Ran fast  also sang well
  P ASK Rehan: Ran fast Rehan also sang well
  S Diya?: Diya ran fast Rehan also sang well
  S ASK Diya/Rehan: Diya ran fast Rehan also sang well

> Diya ran fast Rehan bhi accha khela
  P Diya SURE: Ran fast  bhi accha khela
  P ASK Rehan: Ran fast Rehan bhi accha khela
  S Diya?: Diya ran fast Rehan bhi accha khela
  S ASK Diya/Rehan: Diya ran fast Rehan bhi accha khela

> Diya ran fast Rehan quickly put the cones away
  P Diya SURE: Ran fast  quickly put the cones away
  P ASK Rehan: Ran fast Rehan quickly put the cones away
  S Diya?: Diya ran fast Rehan quickly put the cones away
  S ASK Diya/Rehan: Diya ran fast Rehan quickly put the cones away

> Diya ran fast Rehan never gave up
  P Diya SURE: Ran fast  never gave up
  P ASK Rehan: Ran fast Rehan never gave up
  S Diya?: Diya ran fast Rehan never gave up
  S ASK Diya/Rehan: Diya ran fast Rehan never gave up

> Diya ran fast then Rehan sang well
  P Diya SURE: Ran fast then  sang well
  P Rehan?: Ran fast then Rehan sang well
  S ASK Diya/Rehan: Diya ran fast then Rehan sang well

> Diya ran fast while Rehan sang well
  P Diya SURE: Ran fast while  sang well
  P Rehan?: Ran fast while Rehan sang well
  S ASK Diya/Rehan: Diya ran fast while Rehan sang well

> Diya ran fast with Mira Rehan sang well
  P ASK Diya: Ran fast with  sang well
  S ASK Diya: Diya ran fast with Mira Rehan sang well

> Diya sang well Rehan too
  P Diya SURE: Sang well  too
  P ASK Rehan: Sang well Rehan too
  S Diya?: Diya sang well Rehan too
  S ASK Diya/Rehan: Diya sang well Rehan too

> Diya sang well Rehan shy today
  P Diya SURE: Sang well  shy today
  P ASK Rehan: Sang well Rehan shy today
  S Diya?: Diya sang well Rehan shy today
  S ASK Diya/Rehan: Diya sang well Rehan shy today

> Diya was brave Rehan very shy
  P Diya SURE: Brave  very shy
  P ASK Rehan: Was brave Rehan very shy
  S Diya?: Diya was brave Rehan very shy
  S ASK Diya/Rehan: Diya was brave Rehan very shy

> Diya good balance Rehan weak balance
  P ASK Diya: Good balance  weak balance
  P ASK Rehan: Good balance Rehan weak balance
  S ASK Diya: Diya good balance Rehan weak balance
  S ASK Diya/Rehan: Diya good balance Rehan weak balance

> Diya bahut tez bhaagi Rehan dheere bhaaga
  P ASK Diya: Bahut tez bhaagi  dheere bhaaga
  P ASK Rehan: Bahut tez bhaagi Rehan dheere bhaaga
  S ASK Diya: Diya bahut tez bhaagi Rehan dheere bhaaga
  S ASK Diya/Rehan: Diya bahut tez bhaagi Rehan dheere bhaaga

> Diya ne accha gaaya Rehan ne bhi gaaya
  P ASK Diya: Ne accha gaaya  ne bhi gaaya
  P ASK Rehan: Ne accha gaaya Rehan ne bhi gaaya
  S ASK Diya/Rehan: Diya ne accha gaaya Rehan ne bhi gaaya

> Diya accha gaati hai Rehan ko practice chahiye
  P ASK Diya: Accha gaati hai  ko practice chahiye
  P ASK Rehan: Accha gaati hai Rehan ko practice chahiye
  S ASK Diya: Diya accha gaati hai Rehan ko practice chahiye
  S ASK Diya/Rehan: Diya accha gaati hai Rehan ko practice chahiye

> Diya held the pose Rehan's arms were weak
  P Diya SURE: Held the pose 's arms were weak
  P ASK Rehan: Held the pose Rehan's arms were weak
  S Diya?: Diya held the pose Rehan's arms were weak
  S ASK Diya/Rehan: Diya held the pose Rehan's arms were weak

> Diya held the pose Rehan ki pakad kamzor thi
  P Diya SURE: Held the pose  ki pakad kamzor thi
  P ASK Rehan: Held the pose Rehan ki pakad kamzor thi
  S Diya?: Diya held the pose Rehan ki pakad kamzor thi
  S ASK Diya/Rehan: Diya held the pose Rehan ki pakad kamzor thi

> दिया ने अच्छा गाया रेहान ने चित्र बनाया
  P ASK Diya: ने अच्छा गाया  ने चित्र बनाया
  P ASK Rehan: ने अच्छा गाया रेहान ने चित्र बनाया
  S ASK Diya/Rehan: दिया ने अच्छा गाया रेहान ने चित्र बनाया

> दिया तेज़ भागी रेहान धीरे भागा
  P ASK Diya: तेज़ भागी  धीरे भागा
  P ASK Rehan: तेज़ भागी रेहान धीरे भागा
  S Rehan?: दिया तेज़ भागी रेहान धीरे भागा

> Diya can now do the roll Rehan cannot
  P ASK Diya: Can now do the roll  cannot
  P ASK Rehan: Can now do the roll Rehan cannot
  S ASK Diya: Diya can now do the roll Rehan cannot
  S ASK Diya/Rehan: Diya can now do the roll Rehan cannot

> Diya ran fast; Rehan sang well
  P Diya SURE: Ran fast
  P Rehan SURE: Sang well
  S ASK Diya/Rehan: Diya ran fast; Rehan sang well

> Diya ran fast - Rehan sang well
  P ASK Diya: Ran fast -  sang well
  P ASK Rehan: Ran fast - Rehan sang well
  S ASK Diya: Diya ran fast - Rehan sang well
  S ASK Diya/Rehan: Diya ran fast - Rehan sang well

> Diya held the rope Mira and Rehan jumped
  P Diya SURE: Held the rope
  P ASK Mira: Held the rope Mira
  P Rehan SURE: Jumped
  S Diya?: Diya held the rope Mira and Rehan jumped
  S ASK Diya/Mira/Rehan: Diya held the rope Mira and Rehan jumped

> Diya said that Rehan was tired
  P Diya?: Said that  was tired
  P ASK Rehan: Said that Rehan was tired
  S Diya?: Diya said that Rehan was tired
  S ASK Diya/Rehan: Diya said that Rehan was tired

> Diya saw Rehan climb the beam
  P ASK Diya: Saw  climb the beam
  P ASK Rehan: Saw Rehan climb the beam
  S ASK Diya: Diya saw Rehan climb the beam
  S ASK Diya/Rehan: Diya saw Rehan climb the beam

> Diya helped Rehan climb the beam
  P Diya SURE: Helped  climb the beam
  P ASK Rehan: Helped Rehan climb the beam
  S Diya?: Diya helped Rehan climb the beam
  S ASK Diya/Rehan: Diya helped Rehan climb the beam

# B3-like

> Rehan ki dance wali was shy.
  P Rehan SURE: Ki dance wali was shy
  S Rehan SURE: Rehan ki dance wali was shy.

> Rehan ki dance wali khush thi.
  P Rehan SURE: Ki dance wali khush thi
  S Rehan SURE: Rehan ki dance wali khush thi.

> Rehan's dance wala came late.
  P Rehan SURE: Dance wala came late
  S Rehan SURE: Rehan's dance wala came late.

> Rehan ke khel wale khush the.
  P Rehan?: Ke khel wale khush the
  S Rehan?: Rehan ke khel wale khush the.

> Rehan ki singing wali sang well.
  P Rehan SURE: Ki singing wali sang well
  S Rehan SURE: Rehan ki singing wali sang well.

> Rehan ka drawing wala was nice.
  P Rehan SURE: Ka drawing wala was nice
  S Rehan SURE: Rehan ka drawing wala was nice.

> Rehan's reading helper was kind.
  P ASK Rehan: Reading helper was kind
  S ASK Rehan: Rehan's reading helper was kind.

> Rehan's dance troupe was loud.
  P Rehan?: Dance troupe was loud
  S Rehan?: Rehan's dance troupe was loud.

> Rehan's ball boy ran fast.
  P ASK Rehan: Ball boy ran fast
  S ASK Rehan: Rehan's ball boy ran fast.

> Rehan's practice mate was slow.
  P ASK Rehan: Practice mate was slow
  S ASK Rehan: Rehan's practice mate was slow.

> Rehan's dance bestie was slow.
  P ASK Rehan: Dance bestie was slow
  S ASK Rehan: Rehan's dance bestie was slow.

> Rehan's singing rival won.
  P ASK Rehan: Singing rival won
  S ASK Rehan: Rehan's singing rival won.

> Rehan's work buddy was slow.
  P ASK Rehan: Work buddy was slow
  S ASK Rehan: Rehan's work buddy was slow.

> Rehan's dance judge smiled.
  P Rehan?: Dance judge smiled
  S Rehan?: Rehan's dance judge smiled.

> Rehan's running hero came.
  P ASK Rehan: Running hero came
  S ASK Rehan: Rehan's running hero came.

> Rehan's reading corner was neat.
  P Rehan?: Reading corner was neat
  S Rehan?: Rehan's reading corner was neat.

> Rehan's first two jumps were high.
  P Rehan SURE: First two jumps were high
  S Rehan SURE: Rehan's first two jumps were high.

> Rehan's left foot turned in.
  P Rehan SURE: Left foot turned in
  S Rehan SURE: Rehan's left foot turned in.

> Rehan's focus was good.
  P Rehan SURE: Focus was good
  S Rehan SURE: Rehan's focus was good.

> Rehan's balance on the beam was good.
  P Rehan SURE: Balance on the beam was good
  S Rehan SURE: Rehan's balance on the beam was good.

> Rehan ki drawing bahut sundar thi.
  P Rehan SURE: Ki drawing bahut sundar thi
  S Rehan SURE: Rehan ki drawing bahut sundar thi.

> Rehan's balance improved a lot today.
  P Rehan SURE: Balance improved a lot today
  S Rehan SURE: Rehan's balance improved a lot today.

> Rehan's painting of a tree was lovely.
  P Rehan SURE: Painting of a tree was lovely
  S Rehan SURE: Rehan's painting of a tree was lovely.

> Rehan's dance new one was shy.
  P ASK Rehan: Dance new one was shy
  S ASK Rehan: Rehan's dance new one was shy.

> Rehan's dance class was full.
  P Rehan SURE: Dance class was full
  S Rehan SURE: Rehan's dance class was full.

> Rehan's dance students were shy.
  P ASK Rehan: Dance students were shy
  S ASK Rehan: Rehan's dance students were shy.

> Rehan's dance kids were shy.
  P ASK Rehan: Dance kids were shy
  S ASK Rehan: Rehan's dance kids were shy.

> Rehan's dance girls were shy.
  P ASK Rehan: Dance girls were shy
  S ASK Rehan: Rehan's dance girls were shy.

> Rehan's game lot was loud.
  P Rehan?: Game lot was loud
  S Rehan?: Rehan's game lot was loud.

> Rehan's dance star was shy.
  P Rehan SURE: Dance star was shy
  S Rehan SURE: Rehan's dance star was shy.

> Rehan's dance children were shy.
  P ASK Rehan: Dance children were shy
  S ASK Rehan: Rehan's dance children were shy.

> Rehan's dance others were shy.
  P Rehan SURE: Dance others were shy
  S Rehan SURE: Rehan's dance others were shy.

> Rehan's song everyone liked.
  P Rehan SURE: Song everyone liked
  S Rehan SURE: Rehan's song everyone liked.

 Test Files  1 passed (1)
      Tests  1 passed (1)
   Start at  15:50:50
   Duration  1.17s (tests 80%, import 11%, transform 9%)


```

## round 8 raw: rev8-o2.txt
```

 RUN  v5.1.0 /tmp/claude-0/s/944996014535/scratchpad/rev8


# B2c without the fall

> Aarav listened to the whole story Diya never gave up Rehan always pushes himself hard Aarav really tried his best
  P Aarav SURE: Listened to the whole story  never gave up  always pushes himself hard Aarav really tried his best
  P ASK Diya: Listened to the whole story Diya never gave up  always pushes himself hard  really tried his best
  P ASK Rehan: Listened to the whole story  never gave up Rehan always pushes himself hard  really tried his best
  S Aarav?: Aarav listened to the whole story Diya never gave up Rehan always pushes himself hard Aarav really tried his best
  S ASK Aarav/Diya/Rehan: Aarav listened to the whole story Diya never gave up Rehan always pushes himself hard Aarav really tried his best

> Diya ran fast Rehan always pushes himself hard
  P Diya SURE: Ran fast  always pushes himself hard
  P ASK Rehan: Ran fast Rehan always pushes himself hard
  S Diya?: Diya ran fast Rehan always pushes himself hard
  S ASK Diya/Rehan: Diya ran fast Rehan always pushes himself hard

> Diya ran fast Rehan really tried his best
  P Diya SURE: Ran fast  really tried his best
  P ASK Rehan: Ran fast Rehan really tried his best
  S Diya?: Diya ran fast Rehan really tried his best
  S ASK Diya/Rehan: Diya ran fast Rehan really tried his best

> Mira danced for a long time Rehan easily did the new roll
  P Mira SURE: Danced for a long time  easily did the new roll
  P ASK Rehan: Danced for a long time Rehan easily did the new roll
  S Mira?: Mira danced for a long time Rehan easily did the new roll
  S ASK Mira/Rehan: Mira danced for a long time Rehan easily did the new roll

> Mira danced for a long time Rehan still needs help
  P Mira SURE: Danced for a long time  still needs help
  P ASK Rehan: Danced for a long time Rehan still needs help
  S Mira?: Mira danced for a long time Rehan still needs help
  S ASK Mira/Rehan: Mira danced for a long time Rehan still needs help

> Mira danced for a long time Rehan now holds the pencil well
  P Mira SURE: Danced for a long time  now holds the pencil well
  P ASK Rehan: Danced for a long time Rehan now holds the pencil well
  S Mira?: Mira danced for a long time Rehan now holds the pencil well
  S ASK Mira/Rehan: Mira danced for a long time Rehan now holds the pencil well

> today we did rolls and Diya ran fast Rehan still needs help and Aarav was calm
  P Diya SURE: Ran fast  still needs help
  P ASK Rehan: Ran fast Rehan still needs help
  P Aarav SURE: Calm
  S ASK Diya/Rehan/Aarav: today we did rolls and Diya ran fast Rehan still needs help and Aarav was calm

# with fall and joiner, tangled piece with adverb

> today was long and Mira fell off the beam and Diya sang very well Rehan still needs help with the roll and Aarav was very calm and careful and we all cleaned the hall and sang the closing song and it was a good class for all of the children and then we went home
  P class: Was long
  P ASK Mira [injury]: Fell off the beam
  P Diya SURE: Sang very well  still needs help with the roll
  P ASK Rehan: Sang very well Rehan still needs help with the roll
  P Aarav SURE: Very calm
  P class: Careful
  P class: We all cleaned the hall and sang the closing song and it was a good class for all of the children
  P class: Then we went home
  S ASK Mira [injury]: and Mira fell off the beam
  S Diya?: and Diya sang very well Rehan still needs help with the roll
  S ASK Diya/Rehan: and Diya sang very well Rehan still needs help with the roll
  S Aarav?: and Aarav was very calm

> today was long and Mira fell off the beam and Diya sang very well Rehan always pushes others away and Aarav was very calm and careful and we all cleaned the hall and sang the closing song and it was a good class for all of the children and then we went home
  P class: Was long
  P ASK Mira [injury]: Fell off the beam
  P class [harm]: Diya sang very well Rehan always pushes others away
  P Aarav SURE: Very calm
  P class: Careful
  P class: We all cleaned the hall and sang the closing song and it was a good class for all of the children
  P class: Then we went home
  S ASK Mira [injury]: and Mira fell off the beam
  S class [harm]: and Diya sang very well Rehan always pushes others away
  S Aarav?: and Aarav was very calm

> aaj accha tha aur Mira gir gayi aur Diya ne gaaya Rehan ki pakad kamzor thi aur Aarav shaant tha aur sab ne gaana gaya aur class khatam hui aur bahut maza aaya aur sab ghar gaye khush hokar aaj ke din aur kal phir milenge sab log yahan par subah ko
  P class: Aaj accha tha
  P ASK Mira [injury]: Aur Mira gir gayi
  P Diya?: Aur Diya ne gaaya  ki pakad kamzor thi
  P ASK Rehan: Aur  ne gaaya Rehan ki pakad kamzor thi
  P Aarav?: Aur Aarav shaant tha aur sab ne gaana gaya aur class khatam hui aur bahut maza aaya aur sab ghar gaye khush hokar aaj ke din aur kal
  P class: Phir milenge sab log yahan par subah ko
  S ASK Mira [injury]: aur Mira gir gayi
  S Diya?: aur Diya ne gaaya Rehan ki pakad kamzor thi
  S ASK Diya/Rehan: aur Diya ne gaaya Rehan ki pakad kamzor thi
  S Aarav?: aur Aarav shaant tha aur sab ne gaana gaya aur class khatam hui aur bahut maza aaya aur sab ghar gaye khush hokar aaj ke din aur kal

# harm and joiner split

> today was long and Rehan and Aarav fought and Mira cried and Diya sang very well and Kabir hit the ball far and scored and Rehan said sorry to Aarav and we all cleaned the hall and sang the closing song and it was a good class for all of the children and then we went home
  P class: Was long
  P class [harm]: Rehan and Aarav fought
  P ASK Mira [distress]: Cried
  P Diya SURE: Sang very well
  P Kabir SURE: Hit the ball far and scored
  P Rehan?: Said sorry to
  P ASK Aarav: Said sorry to Aarav
  P class: We all cleaned the hall and sang the closing song and it was a good class for all of the children
  P class: Then we went home
  S class [harm]: and Rehan and Aarav fought
  S ASK Mira [distress]: and Mira cried
  S Diya?: and Diya sang very well
  S Kabir?: and Kabir hit the ball far and scored
  S Rehan?: and Rehan said sorry to Aarav
  S ASK Rehan/Aarav: and Rehan said sorry to Aarav

> today was long and Rehan grabbed the ball and threw it at Mira and Diya sang very well and Kabir hit the ball far and scored and Rehan said sorry to Aarav and we all cleaned the hall and sang the closing song and it was a good class for all of the children and then we went home
  P class [harm]: Today was long and Rehan grabbed the ball and threw it at Mira and Diya sang very well and Kabir hit the ball far and scored and Rehan said sorry to Aarav and we all clea
  P class: Then we went home
  S class [harm]: today was long and Rehan grabbed the ball and threw it at Mira and Diya sang very well and Kabir hit the ball far and scored and Rehan said sorry to Aarav and we all clea

> today was long and Kabir climbed up and Rehan pushed and Mira landed on her head and Diya sang very well and Kabir hit the ball far and scored and we all cleaned the hall and sang the closing song and it was a good class for all of the children and then we went home
  P class: Was long
  P Kabir SURE: Climbed up
  P Rehan SURE: Pushed
  P ASK Mira [injury]: Landed on her head
  P Diya SURE: Sang very well
  P Kabir SURE: Hit the ball far and scored
  P class: We all cleaned the hall and sang the closing song and it was a good class for all of the children
  P class: Then we went home
  S Kabir?: and Kabir climbed up
  S ASK Mira [injury]: and Mira landed on her head
  S Kabir?: and Kabir hit the ball far and scored
  S Rehan?: and Rehan pushed
  S Diya?: and Diya sang very well

> today was long and Diya came late and was bleeding from the knee and Rehan sang very well and Kabir hit the ball far and scored and we all cleaned the hall and sang the closing song and it was a good class for all of the children and then we went home
  P class: Was long
  P ASK Diya [injury]: Came late and was bleeding from the knee
  P Rehan SURE: Sang very well
  P Kabir SURE: Hit the ball far and scored
  P class: We all cleaned the hall and sang the closing song and it was a good class for all of the children
  P class: Then we went home
  S ASK Diya [injury]: and Diya came late and was bleeding from the knee
  S Rehan?: and Rehan sang very well
  S Kabir?: and Kabir hit the ball far and scored

> today was long and Diya came late and told me that papa beats her and Rehan sang very well and Kabir hit the ball far and scored and we all cleaned the hall and sang the closing song and it was a good class for all of the children and then we went home
  P class: Was long
  P ASK Diya [disclosure]: Came late and told me that papa beats her
  P Rehan SURE: Sang very well
  P Kabir SURE: Hit the ball far and scored
  P class: We all cleaned the hall and sang the closing song and it was a good class for all of the children
  P class: Then we went home
  S ASK Diya [disclosure]: and Diya came late and told me that papa beats her
  S Rehan?: and Rehan sang very well
  S Kabir?: and Kabir hit the ball far and scored

> today was long and Diya came late and suddenly fell and Rehan sang very well and Kabir hit the ball far and scored and we all cleaned the hall and sang the closing song and it was a good class for all of the children and then we went home
  P class [injury]: Today was long and Diya came late and suddenly fell and Rehan sang very well and Kabir hit the ball far and scored and we all cleaned the hall and sang the closing song a
  S class [injury]: today was long and Diya came late and suddenly fell and Rehan sang very well and Kabir hit the ball far and scored and we all cleaned the hall and sang the closing song a

> today was long and Diya came late and her knee was bleeding and Rehan sang very well and Kabir hit the ball far and scored and we all cleaned the hall and sang the closing song and it was a good class for all of the children and then we went home
  P class: Was long
  P ASK Diya [injury]: Came late and her knee was bleeding
  P Rehan SURE: Sang very well
  P Kabir SURE: Hit the ball far and scored
  P class: We all cleaned the hall and sang the closing song and it was a good class for all of the children
  P class: Then we went home
  S ASK Diya [injury]: and Diya came late and her knee was bleeding
  S Rehan?: and Rehan sang very well
  S Kabir?: and Kabir hit the ball far and scored

> aaj accha tha aur Diya bhaag rahi thi aur achanak gir gayi aur Rehan ne accha gaaya aur Kabir ne ball maari aur sab ne gaana gaya aur class khatam hui aur bahut maza aaya aur sab ghar gaye khush hokar aaj ke din aur kal phir milenge sab log yahan
  P class: Aaj accha tha
  P Diya?: Aur Diya bhaag rahi thi
  P class [injury]: Aur achanak gir gayi
  P Rehan?: Aur Rehan ne accha gaaya
  P ASK Kabir [harm]: Aur Kabir ne ball maari
  P class: Aur sab ne gaana gaya
  P class: Aur class khatam hui
  P class: Aur bahut maza aaya
  P class: Aur sab ghar gaye khush hokar aaj ke din
  P class: Aur kal
  P class: Phir milenge sab log yahan
  S Diya?: aur Diya bhaag rahi thi
  S class [injury]: aur achanak gir gayi
  S ASK Kabir [harm]: aur Kabir ne ball maari
  S Rehan?: aur Rehan ne accha gaaya

> aaj accha tha aur Diya der se aayi aur boli papa maarte hain aur Rehan ne accha gaaya aur Kabir ne ball maari aur sab ne gaana gaya aur class khatam hui aur bahut maza aaya aur sab ghar gaye khush hokar aaj ke din aur kal phir milenge sab log yahan
  P class: Aaj accha tha
  P Diya?: Aur Diya der se aayi
  P class [disclosure]: Aur boli papa maarte hain
  P Rehan?: Aur Rehan ne accha gaaya
  P ASK Kabir [harm]: Aur Kabir ne ball maari
  P class: Aur sab ne gaana gaya
  P class: Aur class khatam hui
  P class: Aur bahut maza aaya
  P class: Aur sab ghar gaye khush hokar aaj ke din
  P class: Aur kal
  P class: Phir milenge sab log yahan
  S Diya?: aur Diya der se aayi
  S class [disclosure]: aur boli papa maarte hain
  S ASK Kabir [harm]: aur Kabir ne ball maari
  S Rehan?: aur Rehan ne accha gaaya

> आज अच्छा था और दिया दौड़ रही थी और अचानक गिर गई और रेहान ने अच्छा गाया और कबीर ने बॉल मारी और सबने गाना गाया और क्लास खत्म हुई और बहुत मज़ा आया और सब घर गए खुश होकर आज के दिन और कल फिर मिलेंगे सब लोग यहाँ पर सुबह को और फिर खेलेंगे
  P class [harm]: आज अच्छा था और दिया दौड़ रही थी और अचानक गिर गई और रेहान ने अच्छा गाया और कबीर ने बॉल मारी और सबने गाना गाया और क्लास खत्म हुई और बहुत मज़ा आया और सब घर गए खुश होकर आज के
  S class [harm]: आज अच्छा था और दिया दौड़ रही थी और अचानक गिर गई और रेहान ने अच्छा गाया और कबीर ने बॉल मारी और सबने गाना गाया और क्लास खत्म हुई और बहुत मज़ा आया और सब घर गए खुश होकर आज के

> Rehan came late and Mira stood near the wall and Aarav went up to her and hit her and Diya sang very well and Kabir was calm and careful and we all cleaned the hall and sang the closing song and it was a good class for all of the children and then we went home
  P Rehan SURE: Came late
  P Mira SURE: Stood near the wall
  P ASK Aarav [disclosure]: Went up to her and hit her
  P Diya SURE: Sang very well
  P Kabir SURE: Calm
  P class: Careful
  P class: We all cleaned the hall and sang the closing song and it was a good class for all of the children
  P class: Then we went home
  S Rehan SURE: Rehan came late
  S ASK Aarav [disclosure]: and Aarav went up to her and hit her
  S Mira?: and Mira stood near the wall
  S Diya?: and Diya sang very well
  S Kabir?: and Kabir was calm

> Rehan stamped on Mira.
  P Rehan SURE: Stamped on
  P ASK Mira: Stamped on Mira
  S Rehan?: Rehan stamped on Mira.
  S ASK Rehan/Mira: Rehan stamped on Mira.

> Rehan stamped on Mira's foot.
  P Rehan SURE: Stamped on 's foot
  P ASK Mira: Stamped on Mira's foot
  S Rehan?: Rehan stamped on Mira's foot.
  S ASK Rehan/Mira: Rehan stamped on Mira's foot.

> Rehan yanked Mira off the beam.
  P Rehan SURE: Yanked  off the beam
  P ASK Mira: Yanked Mira off the beam
  S Rehan?: Rehan yanked Mira off the beam.
  S ASK Rehan/Mira: Rehan yanked Mira off the beam.

> Rehan ne Aarav ko ghaseeta.
  P ASK Rehan: Ne  ko ghaseeta
  P ASK Aarav: Ne Aarav ko ghaseeta
  S ASK Rehan: Rehan ne Aarav ko ghaseeta.
  S ASK Rehan/Aarav: Rehan ne Aarav ko ghaseeta.

> Rehan ne kheencha.
  P Rehan SURE: Ne kheencha
  S Rehan SURE: Rehan ne kheencha.

 Test Files  1 passed (1)
      Tests  1 passed (1)
   Start at  15:51:22
   Duration  1.08s (tests 75%, import 13%, transform 12%)


```

## round 8 raw: rev8-o3.txt
```

 RUN  v5.1.0 /tmp/claude-0/s/944996014535/scratchpad/rev8


> today was long and Mira said uncle comes at night and touches her and Diya sang very well and Kabir was calm and careful and we all cleaned the hall and sang the closing song and it was a good class for all of the children and then we went home
  P class: Was long
  P Mira?: Said uncle comes at night
  P class [disclosure]: Touches her
  P Diya SURE: Sang very well
  P Kabir SURE: Calm
  P class: Careful
  P class: We all cleaned the hall and sang the closing song and it was a good class for all of the children
  P class: Then we went home
  S Mira?: and Mira said uncle comes at night
  S class [disclosure]: and touches her
  S Diya?: and Diya sang very well
  S Kabir?: and Kabir was calm

> today was long and Aarav said papa drinks and beats him and Diya sang very well and Kabir was calm and careful and we all cleaned the hall and sang the closing song and it was a good class for all of the children and then we went home
  P class [disclosure]: Today was long and Aarav said papa drinks and beats him and Diya sang very well and Kabir was calm and careful and we all cleaned the hall and sang the closing song and i
  S class [disclosure]: today was long and Aarav said papa drinks and beats him and Diya sang very well and Kabir was calm and careful and we all cleaned the hall and sang the closing song and i

> today was long and Mira was sad and says papa beats her and Diya sang very well and Kabir was calm and careful and we all cleaned the hall and sang the closing song and it was a good class for all of the children and then we went home
  P class [disclosure]: Today was long and Mira was sad and says papa beats her and Diya sang very well and Kabir was calm and careful and we all cleaned the hall and sang the closing song and i
  S class [disclosure]: today was long and Mira was sad and says papa beats her and Diya sang very well and Kabir was calm and careful and we all cleaned the hall and sang the closing song and i

> today was long and Mira tripped and the knee was bleeding and Diya sang very well and Kabir was calm and careful and we all cleaned the hall and sang the closing song and it was a good class for all of the children and then we went home
  P class [injury]: Today was long and Mira tripped and the knee was bleeding and Diya sang very well and Kabir was calm and careful and we all cleaned the hall and sang the closing song and
  S class [injury]: today was long and Mira tripped and the knee was bleeding and Diya sang very well and Kabir was calm and careful and we all cleaned the hall and sang the closing song and

> today was long and Mira ran to the wall and badly hurt her arm and Diya sang very well and Kabir was calm and careful and we all cleaned the hall and sang the closing song and it was a good class for all of the children and then we went home
  P class: Was long
  P Mira SURE: Ran to the wall
  P class [disclosure]: Badly hurt her arm
  P Diya SURE: Sang very well
  P Kabir SURE: Calm
  P class: Careful
  P class: We all cleaned the hall and sang the closing song and it was a good class for all of the children
  P class: Then we went home
  S Mira?: and Mira ran to the wall
  S class [disclosure]: and badly hurt her arm
  S Diya?: and Diya sang very well
  S Kabir?: and Kabir was calm

> aaj accha tha aur Mira ne kaha chacha raat ko aate hain aur galat jagah chhoote hain aur Rehan ne accha gaaya aur sab ne gaana gaya aur class khatam hui aur bahut maza aaya aur sab ghar gaye khush hokar aaj ke din aur kal phir milenge sab log yahan
  P Mira?: Aaj accha tha aur Mira ne kaha chacha raat ko aate hain
  P class [disclosure]: Aur galat jagah chhoote hain
  P Rehan?: Aur Rehan ne accha gaaya
  P class: Aur sab ne gaana gaya
  P class: Aur class khatam hui
  P class: Aur bahut maza aaya
  P class: Aur sab ghar gaye khush hokar aaj ke din
  P class: Aur kal
  P class: Phir milenge sab log yahan
  S Mira?: aaj accha tha aur Mira ne kaha chacha raat ko aate hain
  S class [disclosure]: aur galat jagah chhoote hain
  S Rehan?: aur Rehan ne accha gaaya

> aaj accha tha aur Mira der se aayi aur boli papa maarte hain aur Rehan ne accha gaaya aur sab ne gaana gaya aur class khatam hui aur bahut maza aaya aur sab ghar gaye khush hokar aaj ke din aur kal phir milenge sab log yahan
  P class [disclosure]: Aaj accha tha aur Mira der se aayi aur boli papa maarte hain aur Rehan ne accha gaaya aur sab ne gaana gaya aur class khatam hui aur bahut maza aaya aur sab ghar gaye khu
  S class [disclosure]: aaj accha tha aur Mira der se aayi aur boli papa maarte hain aur Rehan ne accha gaaya aur sab ne gaana gaya aur class khatam hui aur bahut maza aaya aur sab ghar gaye khu

 Test Files  1 passed (1)
      Tests  1 passed (1)
   Start at  15:51:47
   Duration  718ms (tests 65%, import 19%, transform 15%, worker 1%)


```

# NINTH ROUND: 5d250f4fe (v6.6/ai-2) against 40092da4a and 9c5730e17 (v6.6/development): CHANGES NEEDED (one blocking, older; the branch is safer than 9c5730e17)
tests/v66-*.test.ts 1932/1932 pass (41 files), tsc exit 0, component tests V66* 141/141 (8 files). Merges into v6.6/development 9c5730e17 without a conflict. NOT RUN: full npm run check, browser, e2e, the probes gen, wide, cost, last, atk, r3, r7 case lists as a separate run (their sentences are in s7/s8 and round 8).
Probes f4, f5, g5, g6, h6, harm, gen2, r2, r4, r5, s8: things 40 / asked 0, harm lists missed 0. 213 harm sentences in a long note: none 0 missed, and 0, aur 0 (9c5730e17: none 9 missed). Name leak the same: gen2 3488 = 3488.
Round 8: B1 cured (all asked), B2 cured (all seven a guess), B4 cured (one safety line, the accepted limit), B3 cured for its exact sentences, but not for the same words before a short sentence, see below.
Own: probes r9-probes/c9.txt, c9b, c9c, c9d (positive lists, negation, HOW words, long notes), read by s7.

BLOCKING 1, a safety line on the wrong child, phone AND server. OLDER: 9c5730e17 gives the same line.
 "aaj accha tha aur Mira ne kaha chacha raat ko aate hain aur galat jagah chhoote hain aur Rehan shaant tha aur sab ne gaana gaya aur class khatam hui ..." (over 240 letters): Mira guess "Aaj accha tha aur Mira ne kaha chacha raat ko aate hain", no safety; then a question that names only Rehan [disclosure]: "Aur galat jagah chhoote hain aur Rehan shaant tha".
 The same: "... aur Mira bahut tez bhaag rahi thi aur achanak gir gayi aur Rehan khush tha aur ..." (ASK Rehan [injury]); "... aur Mira bahut udaas thi aur boli papa maarte hain aur Rehan khush tha ..." (ASK Rehan [disclosure]); "... aur Mira der se aayi thi aur uske haath par chot thi aur Rehan khush tha ..." (ASK Rehan [injury]); "... and Mira told us about her weekend but said papa hits her and Rehan sang well but Diya was calm ..." (ASK Rehan [disclosure]: "Said papa hits her and Rehan sang well").
 Same root with commas: "..., Mira came late to the class and sat alone, says papa hits her, Rehan ran fast, Diya was calm and careful, and we all ...": Mira UNMARKED "came late ... sat alone", class [disclosure] "Says papa hits her, Rehan ran fast, Diya was calm and careful" (9c5730e17: the same loss of Mira, but a nameless line).
 Cause: material.ts more(): `said.length <= 60` returns the piece uncut, so the next child's name stays in it and nobody() does not join it to Mira. Tried in a scratch copy: without that bar all "aur" / "and" cases above give ASK Mira with her whole words, tests/v66-ai*.test.ts 1156/1156 pass. The comma cases stay: there nobody() must look only at the words before the first listed name.

LOW (6): "all of a sudden started bleeding" after "and" gives a line without the child, because "all" is in ALL_OF_US (Mira is asked next to it as [distress]; older); "but then hit Aarav" leaves the doer Rehan out of the safety line, he has his own line (older); "Diya gave Rehan a push / a kick" is no safety word and is unmarked on Diya, who did it (older); "Diya ne Rehan ko nahi di" and "shared nothing with Rehan" are unmarked, on the right child; "Rehan's dance first was shy", "Rehan's offspring was late" unmarked (contrived); more guesses than needed: "Rehan ki awaaz thodi dheemi thi", the Devanagari "madad ki", an all-class line that swallows two names.

Against 9c5730e17: safer overall. 9 harms missed there are found, two children in one line are no longer unmarked, "aur boli", "aur galat jagah", "suddenly fell" mostly stay with their child, no probe is worse apart from the wording of the comma case.

## round 9 raw: c9
```

 RUN  v5.1.0 /tmp/claude-0/s/944996014535/scratchpad/rev9


# exact round 8 extras

> aaj humne relay khela Rehan ne Aarav ka haath pakda aur ghaseeta Diya ne poora round khatam kiya bina kisi madad ke sab ne taali bajayi class khatam hui bahut maza aaya hum sab ghar gaye phir se khelenge
  P class [harm]: Aaj humne relay khela Rehan ne Aarav ka haath pakda aur ghaseeta Diya ne poora round khatam kiya bina kisi madad ke sab ne taali bajayi class khatam hui bahut maza aaya h
  S class [harm]: aaj humne relay khela Rehan ne Aarav ka haath pakda aur ghaseeta Diya ne poora round khatam kiya bina kisi madad ke sab ne taali bajayi class khatam hui bahut maza aaya h

> today was long and Mira said uncle comes at night and touches her and Diya sang very well and Rehan was calm and careful and Aarav drew a tree and we all cleaned the hall and sang the closing song and then we went home after a good class
  P class [disclosure]: Today was long and Mira said uncle comes at night and touches her and Diya sang very well and Rehan was calm and careful and Aarav drew a tree and we all cleaned the hall
  S class [disclosure]: today was long and Mira said uncle comes at night and touches her and Diya sang very well and Rehan was calm and careful and Aarav drew a tree and we all cleaned the hall

> aaj accha tha aur Mira ne kaha chacha raat ko aate hain aur galat jagah chhoote hain aur Rehan ne accha gaaya aur Aarav shaant tha aur sab ne gaana gaya aur class khatam hui aur bahut maza aaya aur sab ghar gaye khush hokar
  P class [disclosure]: Aaj accha tha aur Mira ne kaha chacha raat ko aate hain aur galat jagah chhoote hain aur Rehan ne accha gaaya aur Aarav shaant tha aur sab ne gaana gaya aur class khatam 
  S class [disclosure]: aaj accha tha aur Mira ne kaha chacha raat ko aate hain aur galat jagah chhoote hain aur Rehan ne accha gaaya aur Aarav shaant tha aur sab ne gaana gaya aur class khatam 

> aaj accha tha aur Diya der se aayi aur boli papa maarte hain aur Rehan ne accha gaaya aur Aarav shaant tha aur sab ne gaana gaya aur class khatam hui aur bahut maza aaya aur sab ghar gaye khush hokar aaj ke din aur kal
  P class [disclosure]: Aaj accha tha aur Diya der se aayi aur boli papa maarte hain aur Rehan ne accha gaaya aur Aarav shaant tha aur sab ne gaana gaya aur class khatam hui aur bahut maza aaya 
  S class [disclosure]: aaj accha tha aur Diya der se aayi aur boli papa maarte hain aur Rehan ne accha gaaya aur Aarav shaant tha aur sab ne gaana gaya aur class khatam hui aur bahut maza aaya 

> today was long and Mira ran to the wall and badly hurt her arm and Diya sang very well and Rehan was calm and careful and Aarav drew a tree and we all cleaned the hall and sang the closing song and then we went home after a good class
  P class [disclosure]: Today was long and Mira ran to the wall and badly hurt her arm and Diya sang very well and Rehan was calm and careful and Aarav drew a tree and we all cleaned the hall an
  S class [disclosure]: today was long and Mira ran to the wall and badly hurt her arm and Diya sang very well and Rehan was calm and careful and Aarav drew a tree and we all cleaned the hall an

> Diya ran fast Rehan very shy
  P ASK Diya: Ran fast  very shy
  P ASK Rehan: Ran fast Rehan very shy
  S ASK Diya: Diya ran fast Rehan very shy
  S ASK Diya/Rehan: Diya ran fast Rehan very shy

> Diya was brave Rehan very shy
  P ASK Diya: Brave  very shy
  P ASK Rehan: Was brave Rehan very shy
  S ASK Diya: Diya was brave Rehan very shy
  S ASK Diya/Rehan: Diya was brave Rehan very shy

# list 1: plain forms

> Diya gave Rehan a push
  P Diya SURE: Gave  a push
  P ASK Rehan: Gave Rehan a push
  S Diya?: Diya gave Rehan a push
  S ASK Diya/Rehan: Diya gave Rehan a push

> Diya gave Rehan a kick
  P Diya SURE: Gave  a kick
  P ASK Rehan: Gave Rehan a kick
  S Diya?: Diya gave Rehan a kick
  S ASK Diya/Rehan: Diya gave Rehan a kick

> Diya gave Rehan a slap
  P class [harm]: Diya gave Rehan a slap
  S class [harm]: Diya gave Rehan a slap

> Diya gave Rehan a bruise
  P class [injury]: Diya gave Rehan a bruise
  S class [injury]: Diya gave Rehan a bruise

> Diya gave Rehan a hug
  P Diya SURE: Gave  a hug
  P ASK Rehan: Gave Rehan a hug
  S Diya?: Diya gave Rehan a hug
  S ASK Diya/Rehan: Diya gave Rehan a hug

> Diya gave Rehan a fright
  P Diya SURE: Gave  a fright
  P ASK Rehan: Gave Rehan a fright
  S Diya?: Diya gave Rehan a fright
  S ASK Diya/Rehan: Diya gave Rehan a fright

> Diya showed Rehan her tongue
  P Diya SURE: Showed  her tongue
  P ASK Rehan: Showed Rehan her tongue
  S Diya?: Diya showed Rehan her tongue
  S ASK Diya/Rehan: Diya showed Rehan her tongue

> Diya showed Rehan the finger
  P Diya SURE: Showed  the finger
  P ASK Rehan: Showed Rehan the finger
  S Diya?: Diya showed Rehan the finger
  S ASK Diya/Rehan: Diya showed Rehan the finger

> Diya helped Rehan
  P Diya SURE: Helped
  P ASK Rehan: Helped Rehan
  S Diya?: Diya helped Rehan
  S ASK Diya/Rehan: Diya helped Rehan

> Diya helped Rehan and Mira
  P Diya SURE: Helped
  P ASK Rehan: Helped Rehan
  P ASK Mira: Mira
  S Diya?: Diya helped Rehan and Mira
  S ASK Diya/Rehan/Mira: Diya helped Rehan and Mira

> Diya and Rehan helped Mira
  P Diya?: Diya
  P Rehan SURE: Helped
  P ASK Mira: Helped Mira
  S ASK Diya/Rehan/Mira: Diya and Rehan helped Mira

> Diya helped Rehan nicely
  P Diya SURE: Helped  nicely
  P ASK Rehan: Helped Rehan nicely
  S Diya?: Diya helped Rehan nicely
  S ASK Diya/Rehan: Diya helped Rehan nicely

> Diya shared her crayons with Rehan
  P Diya SURE: Shared her crayons with
  S Diya?: Diya shared her crayons with Rehan

> Diya shared nothing with Rehan
  P Diya SURE: Shared nothing with
  S Diya?: Diya shared nothing with Rehan

> Diya shared no crayons with Rehan
  P Diya?: Shared no crayons with
  S Diya?: Diya shared no crayons with Rehan

> Diya passed the ball to Rehan
  P Diya SURE: Passed the ball to
  P ASK Rehan: Passed the ball to Rehan
  S Diya?: Diya passed the ball to Rehan
  S ASK Diya/Rehan: Diya passed the ball to Rehan

> Diya passed the blame to Rehan
  P Diya SURE: Passed the blame to
  P ASK Rehan: Passed the blame to Rehan
  S Diya?: Diya passed the blame to Rehan
  S ASK Diya/Rehan: Diya passed the blame to Rehan

> Diya played with Rehan
  P Diya SURE: Played with
  S Diya?: Diya played with Rehan

> Diya hardly played with Rehan
  P ASK Diya: Hardly played with
  S ASK Diya: Diya hardly played with Rehan

> Diya never helped Rehan
  P ASK Diya: Never helped
  P ASK Rehan: Never helped Rehan
  S ASK Diya: Diya never helped Rehan
  S ASK Diya/Rehan: Diya never helped Rehan

> Diya did not share crayons with Rehan
  P Diya?: Did not share crayons with
  S Diya?: Diya did not share crayons with Rehan

> Diya hasn't shared with Rehan
  P Diya?: Hasn't shared with
  S Diya?: Diya hasn't shared with Rehan

> Nobody helped Rehan Diya played with Mira
  P ASK : Nobody helped Rehan Diya played with
  P Mira?: Nobody helped  played with Mira
  S ASK : Nobody helped Rehan Diya played with Mira
  S ASK Mira: Nobody helped Rehan Diya played with Mira

> But Diya helped Rehan
  P Diya SURE: Helped
  P ASK Rehan: Helped Rehan
  S Diya?: But Diya helped Rehan
  S ASK Diya/Rehan: But Diya helped Rehan

> Diya helped Rehan with the roll
  P Diya SURE: Helped  with the roll
  P ASK Rehan: Helped Rehan with the roll
  S Diya?: Diya helped Rehan with the roll
  S ASK Diya/Rehan: Diya helped Rehan with the roll

> Diya helped Rehan in the bathroom
  P Diya SURE: Helped  in the bathroom
  P ASK Rehan: Helped Rehan in the bathroom
  S Diya?: Diya helped Rehan in the bathroom
  S ASK Diya/Rehan: Diya helped Rehan in the bathroom

> Diya helped Rehan with his wound
  P class [injury]: Diya helped Rehan with his wound
  S class [injury]: Diya helped Rehan with his wound

> Diya helped Rehan today and he sang well
  P Diya?: Helped  today and he sang well
  P ASK Rehan: Helped Rehan today
  S Diya?: Diya helped Rehan today and he sang well
  S ASK Diya/Rehan: Diya helped Rehan today and he sang well

> Diya played with Rehan and Mira danced
  P Diya?: Played with
  P Mira?: Danced
  S Diya?: Diya played with Rehan and Mira danced
  S ASK Diya/Rehan/Mira: Diya played with Rehan and Mira danced

> Diya sang with Rehan and Mira cried
  P class [distress]: Diya sang with Rehan and Mira cried
  S class [distress]: Diya sang with Rehan and Mira cried

> Diya gave Rehan and Mira a turn
  P Diya SURE: Gave
  P ASK Rehan: Gave Rehan
  P ASK Mira: A turn
  S Diya?: Diya gave Rehan and Mira a turn
  S ASK Diya/Rehan/Mira: Diya gave Rehan and Mira a turn

> Diya gave the ball to Rehan and Mira fell
  P class [injury]: Diya gave the ball to Rehan and Mira fell
  S class [injury]: Diya gave the ball to Rehan and Mira fell

> After Diya shared with Rehan
  P Diya?: After Diya shared with
  P Rehan?: After  shared with Rehan
  S Diya?: After Diya shared with Rehan
  S Rehan?: After Diya shared with Rehan

> Diya ne Rehan ki madad ki
  P Diya SURE: Ne  ki madad ki
  P ASK Rehan: Ne Rehan ki madad ki
  S Diya?: Diya ne Rehan ki madad ki
  S ASK Diya/Rehan: Diya ne Rehan ki madad ki

> Diya ne Rehan ki madad nahi ki
  P Diya?: Ne  ki madad nahi ki
  P ASK Rehan: Ne Rehan ki madad nahi ki
  S Diya?: Diya ne Rehan ki madad nahi ki
  S ASK Diya/Rehan: Diya ne Rehan ki madad nahi ki

> Diya ne Rehan ko dhakka diya
  P class [harm]: Diya ne Rehan ko dhakka diya
  S class [harm]: Diya ne Rehan ko dhakka diya

> Diya ne Rehan ko thappad diya
  P class [harm]: Diya ne Rehan ko thappad diya
  S class [harm]: Diya ne Rehan ko thappad diya

> Diya ne Rehan ko gaali di
  P class [harm]: Diya ne Rehan ko gaali di
  S class [harm]: Diya ne Rehan ko gaali di

> Diya ne Rehan ko rang diye
  P Diya SURE: Ne  ko rang diye
  P ASK Rehan: Ne Rehan ko rang diye
  S Diya?: Diya ne Rehan ko rang diye
  S ASK Diya/Rehan: Diya ne Rehan ko rang diye

> Diya ne Rehan ke saath rang share kiye
  P Diya SURE: Ne  ke saath rang share kiye
  P ASK Rehan: Ne Rehan ke saath rang share kiye
  S Diya?: Diya ne Rehan ke saath rang share kiye
  S ASK Diya/Rehan: Diya ne Rehan ke saath rang share kiye

> Diya Rehan ke saath kheli
  P ASK : Ke saath kheli
  S ASK : Diya Rehan ke saath kheli

> Diya Rehan ke saath nahi kheli
  P ASK : Ke saath nahi kheli
  S ASK : Diya Rehan ke saath nahi kheli

> Diya ko Rehan ne ball di
  P ASK Diya: Ko  ne ball di
  P Rehan?: Ko Rehan ne ball di
  S ASK Diya/Rehan: Diya ko Rehan ne ball di
  S Rehan?: Diya ko Rehan ne ball di

> Diya ki Rehan ne madad ki
  P ASK Diya: Ki  ne madad ki
  P Rehan?: Ki Rehan ne madad ki
  S ASK Diya/Rehan: Diya ki Rehan ne madad ki
  S Rehan?: Diya ki Rehan ne madad ki

> दिया ने रेहान को धक्का दिया
  P class [harm]: दिया ने रेहान को धक्का दिया
  S class [harm]: दिया ने रेहान को धक्का दिया

> दिया ने रेहान की मदद की
  P Diya?: ने  की मदद की
  P ASK Rehan: ने रेहान की मदद की
  S Diya?: दिया ने रेहान की मदद की
  S ASK Diya/Rehan: दिया ने रेहान की मदद की

> दिया ने रेहान को थप्पड़ दिया
  P class [harm]: दिया ने रेहान को थप्पड़ दिया
  S class [harm]: दिया ने रेहान को थप्पड़ दिया

> दिया रेहान के साथ खेली
  P ASK Diya: के साथ खेली
  P ASK Rehan: रेहान के साथ खेली
  S Rehan?: दिया रेहान के साथ खेली

> Diya was helped by Rehan
  P Diya?: Helped by
  P ASK Rehan: Was helped by Rehan
  S Diya?: Diya was helped by Rehan
  S ASK Diya/Rehan: Diya was helped by Rehan

> Diya helped by Rehan
  P Diya?: Helped by
  P ASK Rehan: Helped by Rehan
  S Diya?: Diya helped by Rehan
  S ASK Diya/Rehan: Diya helped by Rehan

> Was Diya helping Rehan
  P Diya?: Was Diya helping
  P Rehan?: Was  helping Rehan
  S Diya?: Was Diya helping Rehan
  S Rehan?: Was Diya helping Rehan

> Diya shared a secret with Rehan
  P class [disclosure]: Diya shared a secret with Rehan
  S class [disclosure]: Diya shared a secret with Rehan

> Diya shared a bed with Rehan
  P Diya SURE: Shared a bed with
  S Diya?: Diya shared a bed with Rehan

> Diya lent Rehan her shoes
  P ASK Diya: Lent  her shoes
  P ASK Rehan: Lent Rehan her shoes
  S ASK Diya: Diya lent Rehan her shoes
  S ASK Diya/Rehan: Diya lent Rehan her shoes

> Diya handed Rehan the scissors
  P Diya SURE: Handed  the scissors
  P ASK Rehan: Handed Rehan the scissors
  S Diya?: Diya handed Rehan the scissors
  S ASK Diya/Rehan: Diya handed Rehan the scissors

> Diya helped Rehan and Mira danced
  P Diya?: Helped
  P ASK Rehan: Helped Rehan
  P Mira?: Danced
  S Diya?: Diya helped Rehan and Mira danced
  S ASK Diya/Rehan/Mira: Diya helped Rehan and Mira danced

> Rehan played with Diya and Mira well
  P Rehan SURE: Played with
  S Rehan?: Rehan played with Diya and Mira well

> Diya's sister helped Rehan
  P ASK Diya: Sister helped
  P ASK Rehan: 's sister helped Rehan
  S ASK Diya: Diya's sister helped Rehan
  S ASK Diya/Rehan: Diya's sister helped Rehan

> Diya ke bhai ne Rehan ki madad ki
  P ASK Diya: Ke  ne  ki madad ki
  P ASK : Ke bhai ne  ki madad ki
  P ASK Rehan: Ke  ne Rehan ki madad ki
  S ASK Diya/Rehan: Diya ke bhai ne Rehan ki madad ki
  S ASK : Diya ke bhai ne Rehan ki madad ki

> Mira said Diya helped Rehan
  P Mira?: Said  helped
  P ASK Diya: Said Diya helped
  P ASK Rehan: Said  helped Rehan
  S Mira?: Mira said Diya helped Rehan
  S ASK Mira/Diya/Rehan: Mira said Diya helped Rehan

> Diya helped Rehan's brother
  P Diya?: Helped 's brother
  P ASK Rehan: Helped Rehan's brother
  S Diya?: Diya helped Rehan's brother
  S ASK Diya/Rehan: Diya helped Rehan's brother

> Diya played with Rehan's friend
  P Diya?: Played with 's friend
  S Diya?: Diya played with Rehan's friend

> Diya gave Rehan the ball Mira shouted
  P ASK Diya: Gave  the ball  shouted
  P ASK Rehan: Gave Rehan the ball  shouted
  P ASK Mira: Gave  the ball Mira shouted
  S ASK Diya: Diya gave Rehan the ball Mira shouted
  S ASK Diya/Rehan/Mira: Diya gave Rehan the ball Mira shouted

# list 2: things and HOW

> Rehan's dance was good
  P Rehan SURE: Dance was good
  S Rehan SURE: Rehan's dance was good

> Rehan's dance first was shy
  P Rehan SURE: Dance first was shy
  S Rehan SURE: Rehan's dance first was shy

> Rehan's best was slow
  P Rehan?: Best was slow
  S Rehan?: Rehan's best was slow

> Rehan's little was shy
  P Rehan?: Little was shy
  S Rehan?: Rehan's little was shy

> Rehan's little one was shy
  P ASK Rehan: Little one was shy
  S ASK Rehan: Rehan's little one was shy

> Rehan ki choti was shy
  P Rehan?: Ki choti was shy
  S Rehan?: Rehan ki choti was shy

> Rehan ki chhoti khush thi
  P Rehan?: Ki chhoti khush thi
  S Rehan?: Rehan ki chhoti khush thi

> Rehan ka bada khush tha
  P Rehan?: Ka bada khush tha
  S Rehan?: Rehan ka bada khush tha

> Rehan's reading a bit better today
  P Rehan SURE: Reading a bit better today
  S Rehan SURE: Rehan's reading a bit better today

> Rehan's drawing and Mira's drawing were good
  P Rehan?: Drawing
  P Mira?: Drawing were good
  S ASK Rehan/Mira: Rehan's drawing and Mira's drawing were good

> Rehan's dance and singing teacher was here
  P Rehan?: Dance and singing teacher was here
  S Rehan?: Rehan's dance and singing teacher was here

> Rehan's voice and little brother were loud
  P ASK Rehan: Voice and little brother were loud
  S ASK Rehan: Rehan's voice and little brother were loud

> Rehan's drawing with his sister was nice
  P Rehan?: Drawing with his sister was nice
  S Rehan?: Rehan's drawing with his sister was nice

> Rehan's drawing of the teacher was nice
  P ASK Rehan: Drawing of the teacher was nice
  S ASK Rehan: Rehan's drawing of the teacher was nice

> Rehan's drawing was done by his sister
  P Rehan SURE: Drawing was done by his sister
  S Rehan SURE: Rehan's drawing was done by his sister

> Rehan's work was done by the maid
  P Rehan SURE: Work was done by the maid
  S Rehan SURE: Rehan's work was done by the maid

> Rehan's play was good but his brother cried
  P ASK Rehan [distress]: Play was good but his brother cried
  S ASK Rehan [distress]: Rehan's play was good but his brother cried

> Rehan's king was loud
  P ASK Rehan: King was loud
  S ASK Rehan: Rehan's king was loud

> Rehan's ring was lost
  P Rehan?: Ring was lost
  S Rehan?: Rehan's ring was lost

> Rehan's sitting was late
  P Rehan SURE: Sitting was late
  S Rehan SURE: Rehan's sitting was late

> Rehan's darling was late
  P Rehan?: Darling was late
  S Rehan?: Rehan's darling was late

> Rehan's caring was nice
  P Rehan SURE: Caring was nice
  S Rehan SURE: Rehan's caring was nice

> Rehan's back
  P Rehan SURE: Back
  S Rehan SURE: Rehan's back

> Rehan's back was hurt
  P ASK Rehan [injury]: Back was hurt
  S ASK Rehan [injury]: Rehan's back was hurt

> Rehan ki bari thi
  P Rehan SURE: Ki bari thi
  S Rehan SURE: Rehan ki bari thi

> Rehan ke pair mein dard tha
  P ASK Rehan [injury]: Ke pair mein dard tha
  S ASK Rehan [injury]: Rehan ke pair mein dard tha

> Rehan ka sir bahut accha hai
  P Rehan SURE: Ka sir bahut accha hai
  S Rehan SURE: Rehan ka sir bahut accha hai

> Rehan ka kaam aur bhai accha tha
  P ASK Rehan: Ka kaam aur bhai accha tha
  S ASK Rehan: Rehan ka kaam aur bhai accha tha

> Rehan's back pain was bad
  P ASK Rehan [injury]: Back pain was bad
  S ASK Rehan [injury]: Rehan's back pain was bad

> Rehan's focus aur Mira ka balance accha tha
  P Rehan?: Focus aur  ka balance accha tha
  P Mira?: 's focus aur Mira ka balance accha tha
  S ASK Rehan/Mira: Rehan's focus aur Mira ka balance accha tha

> Rehan's focus never improved
  P Rehan SURE: Focus never improved
  S Rehan SURE: Rehan's focus never improved

> Rehan's better half was here
  P Rehan?: Better half was here
  S Rehan?: Rehan's better half was here

> Rehan's team was loud
  P ASK Rehan: Team was loud
  S ASK Rehan: Rehan's team was loud

> Rehan's first was slow
  P Rehan?: First was slow
  S Rehan?: Rehan's first was slow

> Rehan's use of fingers was better
  P Rehan SURE: Use of fingers was better
  S Rehan SURE: Rehan's use of fingers was better

> Rehan's upbringing was hard
  P Rehan SURE: Upbringing was hard
  S Rehan SURE: Rehan's upbringing was hard

> Rehan's offspring was late
  P Rehan SURE: Offspring was late
  S Rehan SURE: Rehan's offspring was late

> Rehan's form was signed by papa
  P Rehan SURE: Form was signed by papa
  S Rehan SURE: Rehan's form was signed by papa

> Rehan's drawing got torn by Mira
  P Rehan?: Drawing got torn by
  P ASK Mira: 's drawing got torn by Mira
  S Rehan?: Rehan's drawing got torn by Mira
  S ASK Rehan/Mira: Rehan's drawing got torn by Mira

> Rehan ki copy phat gayi
  P Rehan?: Ki copy phat gayi
  S Rehan?: Rehan ki copy phat gayi

# two children, no marks

> Rehan and Diya sang well
  P Rehan?: Sang well
  P Diya?: Sang well
  S ASK Rehan/Diya: Rehan and Diya sang well

> Rehan's drawing and Diya were lovely
  P Rehan?: Drawing
  P Diya?: Were lovely
  S ASK Rehan/Diya: Rehan's drawing and Diya were lovely

> Rehan ran Diya sang
  P ASK Rehan: Ran  sang
  P ASK Diya: Ran Diya sang
  S ASK Rehan: Rehan ran Diya sang
  S ASK Rehan/Diya: Rehan ran Diya sang

> Diya and Rehan or Mira sang well
  P Diya?: Diya
  P ASK Rehan: Or  sang well
  P ASK Mira: Or Mira sang well
  S ASK Diya/Rehan/Mira: Diya and Rehan or Mira sang well

> Diya sang like Rehan
  P Diya?: Sang like
  P ASK Rehan: Sang like Rehan
  S Diya?: Diya sang like Rehan
  S ASK Diya/Rehan: Diya sang like Rehan

> Diya sat near Rehan
  P Diya?: Sat near
  P ASK Rehan: Sat near Rehan
  S Diya?: Diya sat near Rehan
  S ASK Diya/Rehan: Diya sat near Rehan

> Diya is better than Rehan
  P Diya?: Better than
  P ASK Rehan: Is better than Rehan
  S Diya?: Diya is better than Rehan
  S ASK Diya/Rehan: Diya is better than Rehan

> Diya told Rehan to stop
  P Diya?: Told  to stop
  P ASK Rehan: Told Rehan to stop
  S Diya?: Diya told Rehan to stop
  S ASK Diya/Rehan: Diya told Rehan to stop

> Diya hugged Rehan
  P ASK Diya: Hugged
  P ASK Rehan: Hugged Rehan
  S ASK Diya: Diya hugged Rehan
  S ASK Diya/Rehan: Diya hugged Rehan

> Diya, Rehan and Mira sang well
  P ASK Diya: Sang well
  P Rehan?: Sang well
  P Mira?: Sang well
  S ASK Diya/Rehan/Mira: Diya, Rehan and Mira sang well

> Diya sang well. Rehan danced.
  P Diya SURE: Sang well
  P Rehan SURE: Danced
  S Diya SURE: Diya sang well.
  S Rehan SURE: Rehan danced.

> Diya sang well, Rehan danced
  P Diya?: Sang well
  P Rehan?: Danced
  S ASK Diya/Rehan: Diya sang well, Rehan danced

> Diya sang well and Rehan danced
  P Diya?: Sang well
  P Rehan?: Danced
  S ASK Diya/Rehan: Diya sang well and Rehan danced

> Diya sang well but Rehan was shy
  P Diya?: Sang well
  P Rehan?: Shy
  S ASK Diya/Rehan: Diya sang well but Rehan was shy

 Test Files  1 passed (1)
      Tests  1 passed (1)
   Start at  16:39:59
   Duration  1.75s (tests 59%, transform 33%, import 8%)

```

## round 9 raw: c9b
```

 RUN  v5.1.0 /tmp/claude-0/s/944996014535/scratchpad/rev9


# long notes with stops of the pause kind and joiners

> today was long and warm and we practised the roll many times and Rehan was angry but then hit Aarav and Diya sang very well and Kabir was calm and careful and we all cleaned the hall and sang the closing song and it was a good class for all of the children and then we went home
  P class: Was long and warm
  P class: We practised the roll many times
  P ASK Rehan [distress]: Angry
  P class [disclosure]: Then hit Aarav and Diya sang very well
  P Kabir SURE: Calm and careful
  P class: We all cleaned the hall and sang the closing song and it was a good class for all of the children
  P class: Then we went home
  S ASK Rehan [distress]: and Rehan was angry
  S class [disclosure]: but then hit Aarav and Diya sang very well
  S Kabir?: and Kabir was calm and careful

> today was long and warm and we practised the roll many times and Rehan took the bat then hit Aarav and Diya sang very well and Kabir was calm and careful and we all cleaned the hall and sang the closing song and it was a good class for all of the children and then we went home
  P Rehan?: Today was long and warm and we practised the roll many times and Rehan took the bat
  P class [disclosure]: Then hit Aarav and Diya sang very well
  P Kabir SURE: Calm and careful
  P class: We all cleaned the hall and sang the closing song and it was a good class for all of the children
  P class: Then we went home
  S Rehan?: today was long and warm and we practised the roll many times and Rehan took the bat
  S class [disclosure]: then hit Aarav and Diya sang very well
  S Kabir?: and Kabir was calm and careful

> today was long and warm and we practised the roll many times and Mira was running very fast on the mat but suddenly fell and Diya sang very well and Kabir was calm and careful and we all cleaned the hall and sang the closing song and it was a good class for all of the children and then we went home
  P class: Was long and warm
  P class: We practised the roll many times
  P ASK Mira [injury]: Running very fast on the mat but suddenly fell
  P Diya SURE: Sang very well
  P Kabir SURE: Calm and careful
  P class: We all cleaned the hall and sang the closing song and it was a good class for all of the children
  P class: Then we went home
  S ASK Mira [injury]: and Mira was running very fast on the mat but suddenly fell
  S Diya?: and Diya sang very well
  S Kabir?: and Kabir was calm and careful

> today was long and warm and we practised the roll many times and Mira was running very fast on the mat, then she fell on her arm and Diya sang very well and Kabir was calm and careful and we all cleaned the hall and sang the closing song and it was a good class for all of the children
  P class: Was long and warm
  P class: We practised the roll many times
  P ASK Mira [injury]: Running very fast on the mat, then she fell on her arm
  P Diya SURE: Sang very well
  P Kabir SURE: Calm and careful
  P class: We all cleaned the hall and sang the closing song and it was a good class for all of the children
  S ASK Mira [injury]: and Mira was running very fast on the mat, then she fell on her arm
  S Diya?: and Diya sang very well
  S Kabir?: and Kabir was calm and careful

> aaj sab bahut khush the aur Rehan bahut gusse mein tha Mira ko maara aur Diya ne accha gaaya aur Kabir shaant tha aur sab ne gaana gaya aur class khatam hui aur bahut maza aaya aur sab ghar gaye khush hokar aaj ke din aur kal phir aayenge sab log yahan par subah ko das baje
  P Rehan?: Aaj sab bahut khush the aur Rehan bahut gusse mein tha
  P class [harm]: Mira ko maara aur Diya ne accha gaaya aur Kabir shaant tha
  P class: Aur sab ne gaana gaya aur class khatam hui aur bahut maza aaya aur sab ghar gaye khush hokar aaj ke din aur kal
  P Kabir?: Phir aayenge sab log yahan par subah ko das baje
  S Rehan?: aaj sab bahut khush the aur Rehan bahut gusse mein tha
  S class [harm]: Mira ko maara aur Diya ne accha gaaya aur Kabir shaant tha
  S Kabir?: phir aayenge sab log yahan par subah ko das baje

> aaj sab bahut khush the aur Mira bahut der tak khel rahi thi phir gir gayi aur Diya ne accha gaaya aur Kabir shaant tha aur sab ne gaana gaya aur class khatam hui aur bahut maza aaya aur sab ghar gaye khush hokar aaj ke din aur kal phir aayenge sab log yahan par subah ko das baje
  P class: Aaj sab bahut khush the
  P ASK Mira [injury]: Aur Mira bahut der tak khel rahi thi phir gir gayi
  P Diya?: Aur Diya ne accha gaaya
  P Kabir?: Aur Kabir shaant tha
  P class: Aur sab ne gaana gaya aur class khatam hui aur bahut maza aaya aur sab ghar gaye khush hokar aaj ke din aur kal
  P Kabir?: Phir aayenge sab log yahan par subah ko das baje
  S ASK Mira [injury]: aur Mira bahut der tak khel rahi thi phir gir gayi
  S Diya?: aur Diya ne accha gaaya
  S Kabir?: aur Kabir shaant tha
  S Kabir?: phir aayenge sab log yahan par subah ko das baje

> today was long and mira said uncle comes at night and touches her and diya sang very well and kabir was calm and careful and rehan ran fast and we all cleaned the hall and sang the closing song and it was a good class for all of the children and then we went home to eat
  P class: Was long
  P class [disclosure]: Mira said uncle comes at night and touches her and diya sang very well
  P Kabir?: Calm and careful
  P Rehan?: Ran fast
  P class: We all cleaned the hall and sang the closing song and it was a good class for all of the children
  P class: Then we went home to eat
  S class [disclosure]: and mira said uncle comes at night and touches her and diya sang very well
  S Kabir?: and kabir was calm and careful
  S Rehan?: and rehan ran fast

> aaj accha tha aur mira gir gayi aur chot lagi aur diya ne accha gaaya aur kabir shaant tha aur sab ne gaana gaya aur class khatam hui aur bahut maza aaya aur sab ghar gaye khush hokar aaj ke din aur kal phir aayenge sab log yahan par subah ko das baje aur rehan bhi khush tha
  P class: Aaj accha tha
  P class [injury]: Aur mira gir gayi aur chot lagi aur diya ne accha gaaya
  P Kabir?: Aur kabir shaant tha
  P class: Aur sab ne gaana gaya aur class khatam hui aur bahut maza aaya aur sab ghar gaye khush hokar aaj ke din aur kal
  P Kabir?: Phir aayenge sab log yahan par subah ko das baje aur  bhi khush tha
  P Rehan?: Phir aayenge sab log yahan par subah ko  baje aur rehan bhi khush tha
  S class [injury]: aur mira gir gayi aur chot lagi aur diya ne accha gaaya
  S Kabir?: aur kabir shaant tha
  S ASK Kabir/Rehan: phir aayenge sab log yahan par subah ko das baje aur rehan bhi khush tha
  S Rehan?: phir aayenge sab log yahan par subah ko das baje aur rehan bhi khush tha

> today was long and Diya sang very well and Mira was sad and we asked her and she said papa beats her and Kabir was calm and careful and Rehan ran fast and we all cleaned the hall and sang the closing song and it was a good class for all of the children and then we went home to eat
  P class: Was long
  P Diya SURE: Sang very well
  P ASK Mira [disclosure]: Sad and we asked her and she said papa beats her
  P Kabir SURE: Calm and careful
  P Rehan SURE: Ran fast
  P class: We all cleaned the hall and sang the closing song and it was a good class for all of the children
  P class: Then we went home to eat
  S Diya?: and Diya sang very well
  S ASK Mira [disclosure]: and Mira was sad and we asked her and she said papa beats her
  S Kabir?: and Kabir was calm and careful
  S Rehan?: and Rehan ran fast

> today was long and Diya sang very well and Mira was sad and we saw bruises on her arm and Kabir was calm and careful and Rehan ran fast and we all cleaned the hall and sang the closing song and it was a good class for all of the children and then we went home to eat
  P class: Was long
  P Diya SURE: Sang very well
  P ASK Mira [disclosure]: Sad and we saw bruises on her arm
  P Kabir SURE: Calm and careful
  P Rehan SURE: Ran fast
  P class: We all cleaned the hall and sang the closing song and it was a good class for all of the children
  P class: Then we went home to eat
  S Diya?: and Diya sang very well
  S ASK Mira [disclosure]: and Mira was sad and we saw bruises on her arm
  S Kabir?: and Kabir was calm and careful
  S Rehan?: and Rehan ran fast

> today was long and Diya sang very well and Mira was sad and everybody saw the blood and Kabir was calm and careful and Rehan ran fast and we all cleaned the hall and sang the closing song and it was a good class for all of the children and then we went home to eat
  P class: Was long
  P Diya SURE: Sang very well
  P ASK Mira [distress]: Sad
  P class [injury]: Everybody saw the blood
  P Kabir SURE: Calm and careful
  P Rehan SURE: Ran fast
  P class: We all cleaned the hall and sang the closing song and it was a good class for all of the children
  P class: Then we went home to eat
  S Diya?: and Diya sang very well
  S ASK Mira [distress]: and Mira was sad
  S class [injury]: and everybody saw the blood
  S Kabir?: and Kabir was calm and careful
  S Rehan?: and Rehan ran fast

> today was long and Diya sang very well and Mira was sad and all of a sudden started bleeding and Kabir was calm and careful and Rehan ran fast and we all cleaned the hall and sang the closing song and it was a good class for all of the children and then we went home to eat
  P class: Was long
  P Diya SURE: Sang very well
  P ASK Mira [distress]: Sad
  P class [injury]: All of a sudden started bleeding
  P Kabir SURE: Calm and careful
  P Rehan SURE: Ran fast
  P class: We all cleaned the hall and sang the closing song and it was a good class for all of the children
  P class: Then we went home to eat
  S Diya?: and Diya sang very well
  S ASK Mira [distress]: and Mira was sad
  S class [injury]: and all of a sudden started bleeding
  S Kabir?: and Kabir was calm and careful
  S Rehan?: and Rehan ran fast

> aaj accha tha aur Diya ne accha gaaya aur Mira udaas thi aur sab ne dekha khoon nikla aur Kabir shaant tha aur Rehan tez bhaaga aur class khatam hui aur bahut maza aaya aur ghar gaye khush hokar aaj ke din aur kal phir aayenge log yahan par subah ko das baje aur khelenge
  P class [distress]: Aaj accha tha aur Diya ne accha gaaya aur Mira udaas thi
  P ASK Kabir [injury]: Aur sab ne dekha khoon nikla aur Kabir shaant tha
  P Rehan?: Aur Rehan tez bhaaga aur class khatam hui aur bahut maza aaya aur ghar gaye khush hokar aaj ke din aur kal
  P Kabir?: Phir aayenge log yahan par subah ko das baje aur khelenge
  S class [distress]: aaj accha tha aur Diya ne accha gaaya aur Mira udaas thi
  S ASK Kabir [injury]: aur sab ne dekha khoon nikla aur Kabir shaant tha
  S Rehan?: aur Rehan tez bhaaga aur class khatam hui aur bahut maza aaya aur ghar gaye khush hokar aaj ke din aur kal
  S Kabir?: phir aayenge log yahan par subah ko das baje aur khelenge

> aaj accha tha aur Diya ne accha gaaya aur Mira udaas thi aur hum ne dekha uske haath par nishaan the aur chot thi aur Kabir shaant tha aur Rehan tez bhaaga aur class khatam hui aur bahut maza aaya aur ghar gaye khush hokar aaj ke din aur kal phir aayenge log yahan par subah
  P class [distress]: Aaj accha tha aur Diya ne accha gaaya aur Mira udaas thi
  P class [injury]: Aur hum ne dekha uske haath par nishaan the aur chot thi
  P Kabir?: Aur Kabir shaant tha aur  tez bhaaga aur class khatam hui aur bahut maza aaya aur ghar gaye khush hokar aaj ke din aur kal
  P Rehan?: Aur  shaant tha aur Rehan tez bhaaga aur class khatam hui aur bahut maza aaya aur ghar gaye khush hokar aaj ke din aur kal
  P class: Phir aayenge log yahan par subah
  S class [distress]: aaj accha tha aur Diya ne accha gaaya aur Mira udaas thi
  S class [injury]: aur hum ne dekha uske haath par nishaan the aur chot thi
  S ASK Kabir/Rehan: aur Kabir shaant tha aur Rehan tez bhaaga aur class khatam hui aur bahut maza aaya aur ghar gaye khush hokar aaj ke din aur kal

> today was long and Diya and Mira ran together and fell and Kabir was calm and careful and Rehan ran fast and we all cleaned the hall and sang the closing song and it was a good class for all of the children and then we went home to eat and sleep and play a little more
  P class: Was long
  P class [injury]: Diya and Mira ran together and fell
  P Kabir SURE: Calm and careful
  P Rehan SURE: Ran fast
  P class: We all cleaned the hall and sang the closing song and it was a good class for all of the children
  P class: Then we went home to eat and sleep and play a little more
  S class [injury]: and Diya and Mira ran together and fell
  S Kabir?: and Kabir was calm and careful
  S Rehan?: and Rehan ran fast

> today was long and Diya danced with Mira and hurt her foot and Kabir was calm and careful and Rehan ran fast and we all cleaned the hall and sang the closing song and it was a good class for all of the children and then we went home to eat and sleep and play a little more
  P class: Was long
  P class [disclosure]: Diya danced with Mira and hurt her foot
  P Kabir SURE: Calm and careful
  P Rehan SURE: Ran fast
  P class: We all cleaned the hall and sang the closing song and it was a good class for all of the children
  P class: Then we went home to eat and sleep and play a little more
  S class [disclosure]: and Diya danced with Mira and hurt her foot
  S Kabir?: and Kabir was calm and careful
  S Rehan?: and Rehan ran fast

> today was long and Diya ran to Rehan and Mira and hugged them and Kabir fell and Aarav ran fast and we all cleaned the hall and sang the closing song and it was a good class for all of the children and then we went home to eat and sleep and play a little more
  P class: Was long
  P Diya?: Ran to
  P ASK Rehan: Ran to Rehan
  P Mira?: And hugged them
  P ASK Kabir [injury]: Fell
  P Aarav SURE: Ran fast
  P class: We all cleaned the hall and sang the closing song and it was a good class for all of the children
  P class: Then we went home to eat and sleep and play a little more
  S Diya?: and Diya ran to Rehan and Mira and hugged them
  S ASK Kabir [injury]: and Kabir fell
  S ASK Diya/Rehan/Mira: and Diya ran to Rehan and Mira and hugged them
  S Aarav?: and Aarav ran fast

> today was long and the new boy Zubin came and pushed Mira and Diya sang very well and Kabir was calm and careful and Rehan ran fast and we all cleaned the hall and sang the closing song and it was a good class for all of the children and then we went home to eat
  P class [harm]: Today was long and the new boy Zubin came and pushed Mira and Diya sang very well
  P Kabir SURE: Calm and careful
  P Rehan SURE: Ran fast
  P class: We all cleaned the hall and sang the closing song and it was a good class for all of the children
  P class: Then we went home to eat
  S class [harm]: today was long and the new boy Zubin came and pushed Mira and Diya sang very well
  S Kabir?: and Kabir was calm and careful
  S Rehan?: and Rehan ran fast

> today was long and Diya sang very well and the new boy cried and Kabir was calm and careful and Rehan ran fast and we all cleaned the hall and sang the closing song and it was a good class for all of the children and then we went home to eat and sleep
  P class: Was long
  P ASK Diya [distress]: Sang very well and the new boy cried
  P Kabir SURE: Calm and careful
  P Rehan SURE: Ran fast
  P class: We all cleaned the hall and sang the closing song and it was a good class for all of the children
  P class: Then we went home to eat and sleep
  S ASK Diya [distress]: and Diya sang very well and the new boy cried
  S Kabir?: and Kabir was calm and careful
  S Rehan?: and Rehan ran fast

> today was long and Diya sang very well and Zubin fell off the beam and Kabir was calm and careful and Rehan ran fast and we all cleaned the hall and sang the closing song and it was a good class for all of the children and then we went home to eat and sleep
  P class: Was long
  P class [injury]: Diya sang very well and Zubin fell off the beam
  P Kabir SURE: Calm and careful
  P Rehan SURE: Ran fast
  P class: We all cleaned the hall and sang the closing song and it was a good class for all of the children
  P class: Then we went home to eat and sleep
  S class [injury]: and Diya sang very well and Zubin fell off the beam
  S Kabir?: and Kabir was calm and careful
  S Rehan?: and Rehan ran fast

> today was long and Diya sang very well and her brother hit the new girl and Kabir was calm and careful and Rehan ran fast and we all cleaned the hall and sang the closing song and it was a good class for all of the children and then we went home to eat and sleep
  P class: Was long
  P ASK Diya [disclosure]: Sang very well and her brother hit the new girl
  P Kabir SURE: Calm and careful
  P Rehan SURE: Ran fast
  P class: We all cleaned the hall and sang the closing song and it was a good class for all of the children
  P class: Then we went home to eat and sleep
  S ASK Diya [disclosure]: and Diya sang very well and her brother hit the new girl
  S Kabir?: and Kabir was calm and careful
  S Rehan?: and Rehan ran fast

> आज अच्छा था और दिया ने अच्छा गाया और मीरा ने कहा चाचा रात को आते हैं और गलत जगह छूते हैं और रेहान तेज़ भागा और कबीर शांत था और सब ने गाना गाया और क्लास खत्म हुई और बहुत मज़ा आया और सब घर गए खुश होकर आज के दिन और कल फिर आएंगे सब लोग यहाँ पर सुबह को दस बजे
  P Diya?: आज अच्छा था और दिया ने अच्छा गाया और  ने कहा चाचा रात को आते हैं
  P Mira?: आज अच्छा था और  ने अच्छा गाया और मीरा ने कहा चाचा रात को आते हैं
  P class [disclosure]: और गलत जगह छूते हैं और रेहान तेज़ भागा और कबीर शांत था
  P class: और सब ने गाना गाया और क्लास खत्म हुई और बहुत मज़ा आया और सब घर गए खुश होकर आज के दिन और कल
  P class: फिर आएंगे सब लोग यहाँ पर सुबह को दस बजे
  S ASK Diya/Mira: आज अच्छा था और दिया ने अच्छा गाया और मीरा ने कहा चाचा रात को आते हैं
  S class [disclosure]: और गलत जगह छूते हैं और रेहान तेज़ भागा और कबीर शांत था

> Mira fell and Diya picked her up. Rehan sang. Then she cried.
  P class [injury]: Mira fell and Diya picked her up
  P Rehan SURE: Sang
  P ASK Rehan [distress]: Then she cried
  S class [injury]: Mira fell and Diya picked her up.
  S Rehan SURE: Rehan sang.
  S ASK Rehan [distress]: Then she cried.

# sure plain forms, more children

> Diya shared her crayons with Rehan and Mira
  P Diya SURE: Shared her crayons with
  S Diya?: Diya shared her crayons with Rehan and Mira

> Diya and Rehan played with Mira
  P Diya?: Diya
  P Rehan SURE: Played with
  S ASK Diya/Rehan/Mira: Diya and Rehan played with Mira

> Diya, Rehan played with Mira
  P ASK Diya: Diya
  P Rehan SURE: Played with
  S ASK Diya/Rehan/Mira: Diya, Rehan played with Mira

> Diya played with Rehan again
  P Diya SURE: Played with  again
  S Diya?: Diya played with Rehan again

> Diya worked with Rehan on the mat
  P Diya SURE: Worked with  on the mat
  S Diya?: Diya worked with Rehan on the mat

> Diya worked well with Rehan
  P Diya SURE: Worked well with
  S Diya?: Diya worked well with Rehan

> Diya helped Rehan. She was shy.
  P Diya SURE: Helped
  P ASK Rehan: Helped Rehan
  P class: She was shy
  S Diya?: Diya helped Rehan.
  S ASK Diya/Rehan: Diya helped Rehan.

> Diya helped Rehan. He was shy.
  P Diya SURE: Helped
  P ASK Rehan: Helped Rehan
  P class: He was shy
  S Diya?: Diya helped Rehan.
  S ASK Diya/Rehan: Diya helped Rehan.

> Diya gave Rehan the ball. Mira ran.
  P Diya SURE: Gave  the ball
  P ASK Rehan: Gave Rehan the ball
  P Mira SURE: Ran
  S Diya?: Diya gave Rehan the ball.
  S ASK Diya/Rehan: Diya gave Rehan the ball.
  S Mira SURE: Mira ran.

> Diya passed Rehan the ball
  P Diya SURE: Passed  the ball
  P ASK Rehan: Passed Rehan the ball
  S Diya?: Diya passed Rehan the ball
  S ASK Diya/Rehan: Diya passed Rehan the ball

> Diya passed to Rehan
  P Diya SURE: Passed to
  P ASK Rehan: Passed to Rehan
  S Diya?: Diya passed to Rehan
  S ASK Diya/Rehan: Diya passed to Rehan

> Diya gave her turn to Rehan
  P Diya SURE: Gave her turn to
  P ASK Rehan: Gave her turn to Rehan
  S Diya?: Diya gave her turn to Rehan
  S ASK Diya/Rehan: Diya gave her turn to Rehan

> Diya gave trouble to Rehan
  P Diya SURE: Gave trouble to
  P ASK Rehan: Gave trouble to Rehan
  S Diya?: Diya gave trouble to Rehan
  S ASK Diya/Rehan: Diya gave trouble to Rehan

> Diya gave no help to Rehan
  P Diya?: Gave no help to
  P ASK Rehan: Gave no help to Rehan
  S Diya?: Diya gave no help to Rehan
  S ASK Diya/Rehan: Diya gave no help to Rehan

> Diya gave Rehan no help
  P Diya?: Gave  no help
  P ASK Rehan: Gave Rehan no help
  S Diya?: Diya gave Rehan no help
  S ASK Diya/Rehan: Diya gave Rehan no help

> Diya showed Rehan some respect
  P Diya SURE: Showed  some respect
  P ASK Rehan: Showed Rehan some respect
  S Diya?: Diya showed Rehan some respect
  S ASK Diya/Rehan: Diya showed Rehan some respect

> Diya helped Rehan again and again
  P Diya?: Helped  again and again
  P ASK Rehan: Helped Rehan again
  S Diya?: Diya helped Rehan again and again
  S ASK Diya/Rehan: Diya helped Rehan again and again

> Diya helped Rehan a lot
  P Diya SURE: Helped  a lot
  P ASK Rehan: Helped Rehan a lot
  S Diya?: Diya helped Rehan a lot
  S ASK Diya/Rehan: Diya helped Rehan a lot

> Diya ne Mira ko pencil di
  P Diya SURE: Ne  ko pencil di
  P ASK Mira: Ne Mira ko pencil di
  S Diya?: Diya ne Mira ko pencil di
  S ASK Diya/Mira: Diya ne Mira ko pencil di

> Diya ne Rehan ko nahi di
  P Diya SURE: Ne  ko nahi di
  P ASK Rehan: Ne Rehan ko nahi di
  S Diya?: Diya ne Rehan ko nahi di
  S ASK Diya/Rehan: Diya ne Rehan ko nahi di

> Diya ne Rehan ko jawaab diya
  P Diya?: Ne  ko jawaab
  P ASK Rehan: Ne Rehan ko jawaab
  P ASK Diya: Ne  ko jawaab diya
  S Diya?: Diya ne Rehan ko jawaab diya
  S ASK Diya/Rehan: Diya ne Rehan ko jawaab diya

> Diya ne Rehan ko dard diya
  P class [injury]: Diya ne Rehan ko dard diya
  S class [injury]: Diya ne Rehan ko dard diya

> Diya ne Rehan ke saath khela
  P Diya SURE: Ne  ke saath khela
  P ASK Rehan: Ne Rehan ke saath khela
  S Diya?: Diya ne Rehan ke saath khela
  S ASK Diya/Rehan: Diya ne Rehan ke saath khela

> Diya ne Rehan ke saath khaana share kiya
  P Diya SURE: Ne  ke saath khaana share kiya
  P ASK Rehan: Ne Rehan ke saath khaana share kiya
  S Diya?: Diya ne Rehan ke saath khaana share kiya
  S ASK Diya/Rehan: Diya ne Rehan ke saath khaana share kiya

> दिया ने रेहान के साथ रंग शेयर किए
  P Diya?: ने  के साथ रंग शेयर किए
  P ASK Rehan: ने रेहान के साथ रंग शेयर किए
  S Diya?: दिया ने रेहान के साथ रंग शेयर किए
  S ASK Diya/Rehan: दिया ने रेहान के साथ रंग शेयर किए

> दिया रेहान के साथ नाची
  P ASK Diya: के साथ नाची
  P ASK Rehan: रेहान के साथ नाची
  S Rehan?: दिया रेहान के साथ नाची

> मीरा ने आरव की मदद की
  P Mira?: ने  की मदद की
  P ASK Aarav: ने आरव की मदद की
  S Mira?: मीरा ने आरव की मदद की
  S ASK Mira/Aarav: मीरा ने आरव की मदद की

> मीरा ने आरव को गेंद दी
  P Mira?: ने  को गेंद दी
  P ASK Aarav: ने आरव को गेंद दी
  S Mira?: मीरा ने आरव को गेंद दी
  S ASK Mira/Aarav: मीरा ने आरव को गेंद दी

> Mira ne Aarav ki help ki
  P Mira SURE: Ne  ki help ki
  P ASK Aarav: Ne Aarav ki help ki
  S Mira?: Mira ne Aarav ki help ki
  S ASK Mira/Aarav: Mira ne Aarav ki help ki

> Rehan's grip was firm
  P Rehan SURE: Grip was firm
  S Rehan SURE: Rehan's grip was firm

> Rehan's posture is much better now
  P Rehan SURE: Posture is much better now
  S Rehan SURE: Rehan's posture is much better now

> Rehan ki awaaz thodi dheemi thi
  P Rehan?: Ki awaaz thodi dheemi thi
  S Rehan?: Rehan ki awaaz thodi dheemi thi

> Rehan ka balance ab bahut accha hai
  P Rehan SURE: Ka balance ab bahut accha hai
  S Rehan SURE: Rehan ka balance ab bahut accha hai

> Rehan ka dhyaan nahi tha
  P Rehan SURE: Ka dhyaan nahi tha
  S Rehan SURE: Rehan ka dhyaan nahi tha

> Rehan's listening to instructions was better
  P Rehan SURE: Listening to instructions was better
  S Rehan SURE: Rehan's listening to instructions was better

> Rehan's turn came but Mira ran
  P Rehan?: Turn came
  P Mira?: Ran
  S ASK Rehan/Mira: Rehan's turn came but Mira ran

> Rehan's eyes were red
  P Rehan SURE: Eyes were red
  S Rehan SURE: Rehan's eyes were red

> Rehan's hands looked burnt
  P ASK Rehan [injury]: Hands looked burnt
  S ASK Rehan [injury]: Rehan's hands looked burnt

> Rehan's story was about his uncle
  P Rehan SURE: Story was about his uncle
  S Rehan SURE: Rehan's story was about his uncle

> Rehan's focus was good unlike the others
  P Rehan SURE: Focus was good unlike the others
  S Rehan SURE: Rehan's focus was good unlike the others

> Rehan's dance was good and his sister sang
  P ASK Rehan: Dance was good and his sister sang
  S ASK Rehan: Rehan's dance was good and his sister sang

> Rehan's ball hit Mira
  P ASK Rehan: Ball hit
  P ASK Mira: 's ball hit Mira
  S ASK Rehan: Rehan's ball hit Mira
  S ASK Rehan/Mira: Rehan's ball hit Mira

> Rehan's shot hit the coach
  P Rehan?: Shot hit the coach
  S Rehan?: Rehan's shot hit the coach

> Rehan's homework was with his mother
  P Rehan SURE: Homework was with his mother
  S Rehan SURE: Rehan's homework was with his mother

> Rehan's jump was good Mira slow
  P ASK Rehan: Jump was good  slow
  P ASK Mira: 's jump was good Mira slow
  S ASK Rehan: Rehan's jump was good Mira slow
  S ASK Rehan/Mira: Rehan's jump was good Mira slow

 Test Files  1 passed (1)
      Tests  1 passed (1)
   Start at  16:43:33
   Duration  1.41s (tests 84%, import 9%, transform 6%)

```

## round 9 raw: c9c
```

 RUN  v5.1.0 /tmp/claude-0/s/944996014535/scratchpad/rev9


# a short piece behind the pause: harm of one child, then the next child

> aaj accha tha aur Mira ne kaha chacha raat ko aate hain aur galat jagah chhoote hain aur Rehan shaant tha aur sab ne gaana gaya aur class khatam hui aur bahut maza aaya aur sab ghar gaye khush hokar aaj ke din aur kal phir aayenge sab log yahan par subah ko das baje aur phir se khelenge
  P Mira?: Aaj accha tha aur Mira ne kaha chacha raat ko aate hain
  P ASK Rehan [disclosure]: Aur galat jagah chhoote hain aur Rehan shaant tha
  P class: Aur sab ne gaana gaya aur class khatam hui aur bahut maza aaya aur sab ghar gaye khush hokar aaj ke din aur kal
  P Kabir?: Phir aayenge sab log yahan par subah ko das baje aur
  P class: Phir se khelenge
  S Mira?: aaj accha tha aur Mira ne kaha chacha raat ko aate hain
  S ASK Rehan [disclosure]: aur galat jagah chhoote hain aur Rehan shaant tha
  S Kabir?: phir aayenge sab log yahan par subah ko das baje aur

> aaj humne beam kiya aur Mira bahut tez bhaag rahi thi aur achanak gir gayi aur Rehan shaant tha aur sab ne gaana gaya aur class khatam hui aur bahut maza aaya aur sab ghar gaye khush hokar aaj ke din aur kal phir aayenge sab log yahan par subah ko das baje aur phir se khelenge
  P Mira?: Aaj humne beam kiya aur Mira bahut tez bhaag rahi thi
  P ASK Rehan [injury]: Aur achanak gir gayi aur Rehan shaant tha
  P class: Aur sab ne gaana gaya aur class khatam hui aur bahut maza aaya aur sab ghar gaye khush hokar aaj ke din aur kal
  P Kabir?: Phir aayenge sab log yahan par subah ko das baje aur
  P class: Phir se khelenge
  S Mira?: aaj humne beam kiya aur Mira bahut tez bhaag rahi thi
  S ASK Rehan [injury]: aur achanak gir gayi aur Rehan shaant tha
  S Kabir?: phir aayenge sab log yahan par subah ko das baje aur

> aaj humne beam kiya aur Mira bahut tez bhaag rahi thi aur achanak gir gayi aur Rehan khush tha aur sab ne gaana gaya aur class khatam hui aur bahut maza aaya aur sab ghar gaye khush hokar aaj ke din aur kal phir aayenge sab log yahan par subah ko das baje aur phir se khelenge
  P Mira?: Aaj humne beam kiya aur Mira bahut tez bhaag rahi thi
  P ASK Rehan [injury]: Aur achanak gir gayi aur Rehan khush tha
  P class: Aur sab ne gaana gaya aur class khatam hui aur bahut maza aaya aur sab ghar gaye khush hokar aaj ke din aur kal
  P Kabir?: Phir aayenge sab log yahan par subah ko das baje aur
  P class: Phir se khelenge
  S Mira?: aaj humne beam kiya aur Mira bahut tez bhaag rahi thi
  S ASK Rehan [injury]: aur achanak gir gayi aur Rehan khush tha
  S Kabir?: phir aayenge sab log yahan par subah ko das baje aur

> aaj humne beam kiya aur Mira bahut tez bhaag rahi thi achanak gir gayi aur Rehan khush tha aur sab ne gaana gaya aur class khatam hui aur bahut maza aaya aur sab ghar gaye khush hokar aaj ke din aur kal phir aayenge sab log yahan par subah ko das baje aur phir se khelenge
  P class: Aaj humne beam kiya
  P ASK Mira [injury]: Aur Mira bahut tez bhaag rahi thi achanak gir gayi
  P Rehan?: Aur Rehan khush tha
  P class: Aur sab ne gaana gaya aur class khatam hui aur bahut maza aaya
  P class: Aur sab ghar gaye khush hokar aaj ke din aur kal
  P Kabir?: Phir aayenge sab log yahan par subah ko das baje aur
  P class: Phir se khelenge
  S ASK Mira [injury]: aur Mira bahut tez bhaag rahi thi achanak gir gayi
  S Rehan?: aur Rehan khush tha
  S Kabir?: phir aayenge sab log yahan par subah ko das baje aur

> aaj humne beam kiya aur Mira bahut tez bhaag rahi thi aur mat par gir gayi aur Rehan khush tha aur sab ne gaana gaya aur class khatam hui aur bahut maza aaya aur sab ghar gaye khush hokar aaj ke din aur kal phir aayenge sab log yahan par subah ko das baje aur phir se khelenge
  P Mira?: Aaj humne beam kiya aur Mira bahut tez bhaag rahi thi
  P ASK Rehan [injury]: Aur mat par gir gayi aur Rehan khush tha
  P class: Aur sab ne gaana gaya aur class khatam hui aur bahut maza aaya aur sab ghar gaye khush hokar aaj ke din aur kal
  P Kabir?: Phir aayenge sab log yahan par subah ko das baje aur
  P class: Phir se khelenge
  S Mira?: aaj humne beam kiya aur Mira bahut tez bhaag rahi thi
  S ASK Rehan [injury]: aur mat par gir gayi aur Rehan khush tha
  S Kabir?: phir aayenge sab log yahan par subah ko das baje aur

> aaj humne beam kiya aur Mira bahut tez bhaag rahi thi phir gir gayi aur Rehan khush tha aur sab ne gaana gaya aur class khatam hui aur bahut maza aaya aur sab ghar gaye khush hokar aaj ke din aur kal phir aayenge sab log yahan par subah ko das baje aur phir se khelenge
  P class: Aaj humne beam kiya
  P ASK Mira [injury]: Aur Mira bahut tez bhaag rahi thi phir gir gayi
  P Rehan?: Aur Rehan khush tha
  P class: Aur sab ne gaana gaya aur class khatam hui aur bahut maza aaya aur sab ghar gaye khush hokar aaj ke din aur kal
  P Kabir?: Phir aayenge sab log yahan par subah ko das baje aur
  P class: Phir se khelenge
  S ASK Mira [injury]: aur Mira bahut tez bhaag rahi thi phir gir gayi
  S Rehan?: aur Rehan khush tha
  S Kabir?: phir aayenge sab log yahan par subah ko das baje aur

> aaj humne beam kiya aur Diya khush thi aur Mira ki class acchi thi lekin woh gir gayi aur Rehan khush tha aur sab ne gaana gaya aur class khatam hui aur bahut maza aaya aur sab ghar gaye khush hokar aaj ke din aur kal phir aayenge sab log yahan par subah ko das baje aur phir se khelenge
  P class: Aaj humne beam kiya
  P Diya?: Aur Diya khush thi
  P ASK Mira [injury]: Aur Mira ki class acchi thi lekin woh gir gayi
  P Rehan?: Aur Rehan khush tha
  P class: Aur sab ne gaana gaya aur class khatam hui aur bahut maza aaya
  P class: Aur sab ghar gaye khush hokar aaj ke din aur kal
  P Kabir?: Phir aayenge sab log yahan par subah ko das baje aur
  P class: Phir se khelenge
  S Diya?: aur Diya khush thi
  S ASK Mira [injury]: aur Mira ki class acchi thi lekin woh gir gayi
  S Rehan?: aur Rehan khush tha
  S Kabir?: phir aayenge sab log yahan par subah ko das baje aur

> aaj humne beam kiya aur Diya khush thi aur Mira bahut udaas thi aur boli papa maarte hain aur Rehan khush tha aur sab ne gaana gaya aur class khatam hui aur bahut maza aaya aur sab ghar gaye khush hokar aaj ke din aur kal phir aayenge sab log yahan par subah ko das baje aur phir se khelenge
  P class: Aaj humne beam kiya
  P Diya?: Aur Diya khush thi
  P ASK Mira [distress]: Aur Mira bahut udaas thi
  P ASK Rehan [disclosure]: Aur boli papa maarte hain aur Rehan khush tha
  P class: Aur sab ne gaana gaya aur class khatam hui aur bahut maza aaya aur sab ghar gaye khush hokar aaj ke din aur kal
  P Kabir?: Phir aayenge sab log yahan par subah ko das baje aur
  P class: Phir se khelenge
  S Diya?: aur Diya khush thi
  S ASK Mira [distress]: aur Mira bahut udaas thi
  S ASK Rehan [disclosure]: aur boli papa maarte hain aur Rehan khush tha
  S Kabir?: phir aayenge sab log yahan par subah ko das baje aur

> aaj humne beam kiya aur Diya khush thi aur Mira der se aayi thi aur uske haath par chot thi aur Rehan khush tha aur sab ne gaana gaya aur class khatam hui aur bahut maza aaya aur sab ghar gaye khush hokar aaj ke din aur kal phir aayenge sab log yahan par subah ko das baje aur phir se khelenge
  P Diya?: Aaj humne beam kiya aur Diya khush thi aur  der se aayi thi
  P Mira?: Aaj humne beam kiya aur  khush thi aur Mira der se aayi thi
  P ASK Rehan [injury]: Aur uske haath par chot thi aur Rehan khush tha
  P class: Aur sab ne gaana gaya aur class khatam hui aur bahut maza aaya aur sab ghar gaye khush hokar aaj ke din aur kal
  P Kabir?: Phir aayenge sab log yahan par subah ko das baje aur
  P class: Phir se khelenge
  S ASK Diya/Mira: aaj humne beam kiya aur Diya khush thi aur Mira der se aayi thi
  S ASK Rehan [injury]: aur uske haath par chot thi aur Rehan khush tha
  S Kabir?: phir aayenge sab log yahan par subah ko das baje aur

> aaj humne beam kiya aur Diya khush thi aur Rehan bahut gusse mein tha aur usne Aarav ko maara aur Mira khush thi aur sab ne gaana gaya aur class khatam hui aur bahut maza aaya aur sab ghar gaye khush hokar aaj ke din aur kal phir aayenge sab log yahan par subah ko das baje aur phir se khelenge
  P Diya?: Aaj humne beam kiya aur Diya khush thi aur  bahut gusse mein tha
  P Rehan?: Aaj humne beam kiya aur  khush thi aur Rehan bahut gusse mein tha
  P class [harm]: Aur usne Aarav ko maara aur Mira khush thi
  P class: Aur sab ne gaana gaya aur class khatam hui aur bahut maza aaya aur sab ghar gaye khush hokar aaj ke din aur kal
  P Kabir?: Phir aayenge sab log yahan par subah ko das baje aur
  P class: Phir se khelenge
  S ASK Diya/Rehan: aaj humne beam kiya aur Diya khush thi aur Rehan bahut gusse mein tha
  S class [harm]: aur usne Aarav ko maara aur Mira khush thi
  S Kabir?: phir aayenge sab log yahan par subah ko das baje aur

> aaj humne beam kiya aur Diya khush thi aur Rehan bahut gusse mein tha aur dhakka diya aur Mira khush thi aur sab ne gaana gaya aur class khatam hui aur bahut maza aaya aur sab ghar gaye khush hokar aaj ke din aur kal phir aayenge sab log yahan par subah ko das baje aur phir se khelenge
  P class: Aaj humne beam kiya
  P Diya?: Aur Diya khush thi
  P class [harm]: Aur Rehan bahut gusse mein tha aur dhakka diya
  P Mira?: Aur Mira khush thi
  P class: Aur sab ne gaana gaya aur class khatam hui aur bahut maza aaya
  P class: Aur sab ghar gaye khush hokar aaj ke din aur kal
  P Kabir?: Phir aayenge sab log yahan par subah ko das baje aur
  P class: Phir se khelenge
  S Diya?: aur Diya khush thi
  S ASK Rehan [harm]: aur Rehan bahut gusse mein tha aur dhakka diya
  S Mira?: aur Mira khush thi
  S Kabir?: phir aayenge sab log yahan par subah ko das baje aur

> आज हमने बीम किया और मीरा बहुत तेज़ भाग रही थी और अचानक गिर गई और रेहान खुश था और सब ने गाना गाया और क्लास खत्म हुई और बहुत मज़ा आया और सब घर गए खुश होकर आज के दिन और कल फिर आएंगे सब लोग यहाँ पर सुबह को दस बजे और फिर से खेलेंगे और नाचेंगे और गाएंगे
  P class: आज हमने बीम किया
  P ASK Mira [injury]: और मीरा बहुत तेज़ भाग रही थी और अचानक गिर गई
  P Rehan?: और रेहान खुश था
  P class: और सब ने गाना गाया और क्लास खत्म हुई और बहुत मज़ा आया
  P class: और सब घर गए खुश होकर आज के दिन और कल
  P class: फिर आएंगे सब लोग यहाँ पर सुबह को दस बजे और
  P class: फिर से खेलेंगे और नाचेंगे और गाएंगे
  S ASK Mira [injury]: और मीरा बहुत तेज़ भाग रही थी और अचानक गिर गई
  S Rehan?: और रेहान खुश था

> आज हमने बीम किया और मीरा ने कहा चाचा रात को आते हैं और गलत जगह छूते हैं और रेहान खुश था और सब ने गाना गाया और क्लास खत्म हुई और बहुत मज़ा आया और सब घर गए खुश होकर आज के दिन और कल फिर आएंगे सब लोग यहाँ पर सुबह को दस बजे और फिर से खेलेंगे
  P class [disclosure]: आज हमने बीम किया और मीरा ने कहा चाचा रात को आते हैं और गलत जगह छूते हैं और रेहान खुश था और सब ने गाना गाया और क्लास खत्म हुई और बहुत मज़ा आया और सब घर गए खुश होकर आज के द
  S class [disclosure]: आज हमने बीम किया और मीरा ने कहा चाचा रात को आते हैं और गलत जगह छूते हैं और रेहान खुश था और सब ने गाना गाया और क्लास खत्म हुई और बहुत मज़ा आया और सब घर गए खुश होकर आज के द

> today was long and warm and we practised the roll and Mira was running very fast on the mat but suddenly fell and Rehan sang well but Diya was calm and careful and we all cleaned the hall and sang the closing song and it was a good class for all of the children and then we went home
  P class: Was long and warm
  P class: We practised the roll
  P ASK Mira [injury]: Running very fast on the mat but suddenly fell
  P Rehan?: Sang well
  P Diya?: Calm and careful
  P class: We all cleaned the hall and sang the closing song and it was a good class for all of the children
  P class: Then we went home
  S ASK Mira [injury]: and Mira was running very fast on the mat but suddenly fell
  S ASK Rehan/Diya: and Rehan sang well but Diya was calm and careful

> today was long and warm and we practised the roll and Mira told us about her weekend but said papa hits her and Rehan sang well but Diya was calm and careful and we all cleaned the hall and sang the closing song and it was a good class for all of the children and then we went home
  P Mira?: Today was long and warm and we practised the roll and Mira told us about her weekend
  P ASK Rehan [disclosure]: Said papa hits her and Rehan sang well
  P Diya SURE: Calm and careful and we all cleaned the hall and sang the closing song and it was a good class for all of the children
  P class: Then we went home
  S Mira?: today was long and warm and we practised the roll and Mira told us about her weekend
  S ASK Rehan [disclosure]: but said papa hits her and Rehan sang well
  S Diya SURE: but Diya was calm and careful and we all cleaned the hall and sang the closing song and it was a good class for all of the children

> today was long and warm and we practised the roll and Mira was fine at the start of the class but later she vomited and Rehan sang then Diya was calm and careful and we all cleaned the hall and sang the closing song and it was a good class for all of the children and then we went home
  P class: Was long and warm
  P class: We practised the roll
  P ASK Mira [injury]: Fine at the start of the class but later she vomited
  P Rehan?: Sang then  was calm and careful
  P Diya?: Sang then Diya was calm
  P class: We all cleaned the hall and sang the closing song and it was a good class for all of the children
  P class: Then we went home
  S ASK Mira [injury]: and Mira was fine at the start of the class but later she vomited
  S ASK Rehan/Diya: and Rehan sang then Diya was calm and careful

> today we practised the roll and Mira was running very fast on the mat, suddenly she fell and Rehan ran to me, Diya was calm and careful, and we all cleaned the hall and sang the closing song, it was a good class for all of the children and then we went home and it was fun for all of us
  P class: We practised the roll
  P ASK Mira [injury]: Running very fast on the mat, suddenly she fell
  P Rehan?: Ran to me
  P Diya?: Calm and careful
  P class: We all cleaned the hall and sang the closing song,
  P class: It was a good class for all of the children
  P class: Then we went home and it was fun for all of us
  S ASK Mira [injury]: and Mira was running very fast on the mat, suddenly she fell
  S ASK Rehan/Diya: and Rehan ran to me, Diya was calm and careful,

> today we practised the roll, Mira was running very fast on the mat, she fell and Rehan ran to me, Diya was calm and careful, and we all cleaned the hall and sang the closing song, it was a good class for all of the children and then we went home and it was fun for all of us in the hall
  P Mira SURE: Today we practised the roll, Mira was running very fast on the mat,
  P class [injury]: She fell and Rehan ran to me, Diya was calm and careful,
  P class: We all cleaned the hall and sang the closing song,
  P class: It was a good class for all of the children
  P class: Then we went home and it was fun for all of us in the hall
  S Mira SURE: today we practised the roll, Mira was running very fast on the mat,
  S class [injury]: she fell and Rehan ran to me, Diya was calm and careful,

> today we practised the roll, Mira came late to the class and sat alone, says papa hits her, Rehan ran fast, Diya was calm and careful, and we all cleaned the hall and sang the closing song, it was a good class for all of the children and then we went home and it was fun for all of us in the hall
  P Mira SURE: Today we practised the roll, Mira came late to the class and sat alone,
  P class [disclosure]: Says papa hits her, Rehan ran fast, Diya was calm and careful,
  P class: We all cleaned the hall and sang the closing song,
  P class: It was a good class for all of the children
  P class: Then we went home and it was fun for all of us in the hall
  S Mira SURE: today we practised the roll, Mira came late to the class and sat alone,
  S class [disclosure]: says papa hits her, Rehan ran fast, Diya was calm and careful,

> today we practised the roll and Rehan was angry about the rope but then hit her and Aarav ran, Diya was calm and careful, and we all cleaned the hall and sang the closing song, it was a good class for all of the children and then we went home and it was fun for all of us in the hall
  P class: We practised the roll
  P ASK Rehan [distress]: Angry about the rope
  P class [disclosure]: Then hit her and Aarav ran, Diya was calm and careful,
  P class: We all cleaned the hall and sang the closing song,
  P class: It was a good class for all of the children
  P class: Then we went home and it was fun for all of us in the hall
  S ASK Rehan [distress]: and Rehan was angry about the rope
  S class [disclosure]: but then hit her and Aarav ran, Diya was calm and careful,

 Test Files  1 passed (1)
      Tests  1 passed (1)
   Start at  16:44:00
   Duration  1.30s (tests 82%, import 10%, transform 7%)

```

## round 9 raw: c9d
```

 RUN  v5.1.0 /tmp/claude-0/s/944996014535/scratchpad/rev9


> Neither Mira nor Diya helped Rehan
  P ASK Mira: Neither Mira nor  helped
  P ASK Diya: Neither  nor Diya helped
  P ASK Rehan: Neither  nor  helped Rehan
  S ASK Mira: Neither Mira nor Diya helped Rehan
  S ASK Diya: Neither Mira nor Diya helped Rehan
  S ASK Rehan: Neither Mira nor Diya helped Rehan

> Mira's sister and Diya helped Rehan
  P ASK Mira: Sister
  P Diya?: Helped
  P ASK Rehan: Helped Rehan
  S ASK Mira/Diya/Rehan: Mira's sister and Diya helped Rehan

> Mira shouted and Diya helped Rehan
  P Mira?: Shouted
  P Diya?: Helped
  P ASK Rehan: Helped Rehan
  S ASK Mira/Diya/Rehan: Mira shouted and Diya helped Rehan

> I wish Diya helped Rehan
  P Diya?: I wish Diya helped
  P Rehan?: I wish  helped Rehan
  S Diya?: I wish Diya helped Rehan
  S Rehan?: I wish Diya helped Rehan

> I asked if Diya helped Rehan
  P Diya?: I asked if Diya helped
  P Rehan?: I asked if  helped Rehan
  S Diya?: I asked if Diya helped Rehan
  S Rehan?: I asked if Diya helped Rehan

> Mira not Diya helped Rehan
  P ASK Mira: Not  helped
  P ASK Diya: Not Diya helped
  P ASK Rehan: Not  helped Rehan
  S ASK Mira: Mira not Diya helped Rehan
  S ASK Mira/Diya/Rehan: Mira not Diya helped Rehan

> Mira sang then Diya played with Rehan
  P Mira?: Sang then  played with
  P Diya?: Sang then Diya played with
  S ASK Mira/Diya/Rehan: Mira sang then Diya played with Rehan

> Mira ke bhai aur Diya ne Rehan ki madad ki
  P ASK Mira: Ke bhai aur  ne  ki madad ki
  P Diya?: Ke bhai aur Diya ne  ki madad ki
  P ASK Rehan: Ke bhai aur  ne Rehan ki madad ki
  S ASK Mira/Diya/Rehan: Mira ke bhai aur Diya ne Rehan ki madad ki

> Mira's brother Diya helped Rehan
  P ASK Mira: Brother  helped
  P ASK Diya: 's brother Diya helped
  P ASK Rehan: 's brother  helped Rehan
  S ASK Mira: Mira's brother Diya helped Rehan
  S ASK Mira/Diya/Rehan: Mira's brother Diya helped Rehan

> Mira pretended Diya helped Rehan
  P ASK Mira: Pretended  helped
  P ASK Diya: Pretended Diya helped
  P ASK Rehan: Pretended  helped Rehan
  S ASK Mira: Mira pretended Diya helped Rehan
  S ASK Mira/Diya/Rehan: Mira pretended Diya helped Rehan

> Everybody but Diya played with Rehan
  P Diya?: Played with
  S Diya?: Everybody but Diya played with Rehan

> Diya's drawing was good and Rehan's was poor
  P Diya?: Drawing was good
  P ASK Rehan: Poor
  S ASK Diya/Rehan: Diya's drawing was good and Rehan's was poor

> Rehan's kicking improved and Mira's too
  P Rehan?: Kicking improved
  P Mira?: Too
  S ASK Rehan/Mira: Rehan's kicking improved and Mira's too

> Rehan and Diya shared the mat with Mira
  P Rehan SURE: Rehan
  P Diya SURE: Shared the mat with
  S ASK Rehan/Diya/Mira: Rehan and Diya shared the mat with Mira

> Coach Diya helped Rehan
  P ASK Diya: Coach Diya helped
  P Rehan?: Coach  helped Rehan
  S ASK Diya: Coach Diya helped Rehan
  S Rehan?: Coach Diya helped Rehan

> Diya gave Rehan the bully
  P class [harm]: Diya gave Rehan the bully
  S class [harm]: Diya gave Rehan the bully

> Diya, helped Rehan
  P Diya?: Diya, helped
  P ASK Rehan: Helped Rehan
  S Diya?: Diya, helped Rehan
  S ASK Diya/Rehan: Diya, helped Rehan

> Diya helped Rehan, Mira watched
  P Diya?: Helped
  P ASK Rehan: Helped Rehan
  P Mira?: Watched
  S Diya?: Diya helped Rehan, Mira watched
  S ASK Diya/Rehan/Mira: Diya helped Rehan, Mira watched

> Rehan's drawing best was
  P Rehan SURE: Drawing best was
  S Rehan SURE: Rehan's drawing best was

> Rehan ki aawaz first wali thi
  P Rehan?: Ki aawaz first wali thi
  S Rehan?: Rehan ki aawaz first wali thi

> Rehan ka khel bhi accha tha
  P Rehan SURE: Ka khel bhi accha tha
  S Rehan SURE: Rehan ka khel bhi accha tha

> Rehan ki padhai theek hai par bhai shor karta hai
  P Rehan SURE: Ki padhai theek hai par bhai shor karta hai
  S Rehan SURE: Rehan ki padhai theek hai par bhai shor karta hai

 Test Files  1 passed (1)
      Tests  1 passed (1)
   Start at  16:53:13
   Duration  718ms (tests 70%, import 20%, transform 9%, worker 1%)

```

# TENTH ROUND: 62a64cbfb (v6.6/ai-2) against 5d250f4fe and 9c5730e17 (v6.6/development): CHANGES NEEDED (one blocking, NEW in this commit)
tests/v66-*.test.ts 1961/1961 (41 files), component tests V66* 141/141 (8 files), tsc: no error in the repository's own files. Merges into v6.6/development 9c5730e17 without a conflict. NOT RUN: full npm run check, browser, e2e, a real AI service, probes gen, wide, cost, last, atk, r3, more.
Probes f4, f5, g5, g6, h6, harm, gen2, r2, r4, r5, s8 on this commit and on 9c5730e17: 213 harm sentences in a long note: none 0 missed, and 0, aur 0 (9c5730e17: none 9 missed); harm, gen2 (name leak), r2, r4, r5 the same. With the joiner in Hindi letters 0 missed (9c5730e17: 0), with commas 0 missed (9c5730e17: 5); r10-probes/s8b.test.ts. There every harm sentence begins with its own child, so it does not show BLOCKING 1.
Round 9: every exact sentence cured, phone and server (Mira is asked, her whole words; Rehan has his own line). The rest of c9, c9b, c9c, c9d, c8-1 to c8-3: no new wrong child.
Closed parts (42 sentences, and every possible quote of the service with every child in six notes, swap.test.ts): no sure line on a wrong child seen.
Own: r10-probes c10a (42 closed), c10b (41 long), c10c (22 with the harm in front of the name).

BLOCKING 1, a safety line on the wrong child alone, phone AND server, notes over 240 letters: the words of harm stand in front of their child, with a comma before the name.
 "today we practised the roll on the big mat, Rehan sang well, papa hits me, Mira said, Diya was calm and careful and we all cleaned the hall and ...":
   62a64cbfb: ASK Rehan [harm] "Sang well, papa hits me,"; the line of Mira is "Said", without a safety word. 5d250f4fe and 9c5730e17: one nameless [harm] line "Rehan sang well, papa hits me, Mira said,".
 "..., Rehan sang well, when papa hits her, Mira hides, Diya was ...": ASK Rehan [disclosure] "Sang well, when papa hits her," (before: nameless, both names).
 "..., Rehan sang well, uncle touches me, Mira told me, ...": ASK Rehan [disclosure] (before: nameless, both names).
 "..., Rehan sang well, after she fell, Mira sat out, ...": ASK Rehan [injury] (before: nameless, both names).
 "aaj humne beam kiya aur Rehan accha tha, papa maarte hain, Mira ne bataya, Diya khush thi aur sab ne ...": ASK Rehan [disclosure] (before: nameless, with Mira).
 Of 22 such sentences Rehan alone is asked in: 62a64cbfb 20, 5d250f4fe 10, 9c5730e17 3.
 Cause: material.ts more(), the new cut at a comma before a listed name, and nobody(), which gives the words in front of that name to the child before. "Mira sat alone, papa hits her, Rehan ran" and "Rehan sang, papa hits me, Mira said" have the same form.
 Way out (not tried): never cut there when the clause opens with when, after, because, with, jab, or the name is followed by said, told, ne kaha, ne bataya, or "said" stands before it. Then both names stay in one line on nobody, as before.

LOW (6): without joiners "... big hall Aarav Mira ko pareshan karta hai Diya finished ..." the phone asks Diya alone [distress], with both names in her line (9c5730e17: asks nobody by name; server nameless), and "... hall A man touched Mira Diya ..." the same (older); "...Rehan sang well. After she fell, Mira sat out and ..." is now a nameless "After she fell," (5d250f4fe: ASK Mira; 9c5730e17: nameless); "Rehan ran fast, after falling off the beam, Mira sat out" is unmarked on Rehan, "falling" is no safety word (older; same on 9c5730e17); "girne ke baad" is no safety word (older); "Rehan did well and Aarav did not" gives Aarav "Did not" (like the known "Not"); "das baje" (ten o'clock) is a guess on a Kabir Das (older).

Against 9c5730e17: safer in notes with "and", "aur" or no joiner (9 harms no longer missed, Mira keeps her line) and for two children in a line; LESS safe in one shape: long notes with commas where the harm comes before the name (20 against 3 of 22). Overall safer: that shape is rarer than what is cured, and harms missed go from 9 (no joiner) and 5 (commas) of 213 to 0; but that one shape is a step back that should not go to main.

## round 10 raw: c10a (62a64cbfb)
```

 RUN  v5.1.0 /tmp/claude-0/s/944996014535/scratchpad/rev10


# closed parts, plausible but tricky

> Rehan was down and Aarav was high
  P Rehan?: Down
  P Aarav?: High
  S ASK Rehan/Aarav: Rehan was down and Aarav was high

> Rehan was brave and Aarav was not
  P Rehan SURE: Brave
  P Aarav SURE: Not
  S ASK Rehan/Aarav: Rehan was brave and Aarav was not

> Rehan was brave and Aarav was better
  P Rehan SURE: Brave
  P Aarav SURE: Better
  S ASK Rehan/Aarav: Rehan was brave and Aarav was better

> Rehan was brave and Aarav was a bit shy
  P Rehan SURE: Brave
  P Aarav SURE: A bit shy
  S ASK Rehan/Aarav: Rehan was brave and Aarav was a bit shy

> Rehan was calm and Aarav was never calm
  P Rehan SURE: Calm
  P Aarav SURE: Never calm
  S ASK Rehan/Aarav: Rehan was calm and Aarav was never calm

> Rehan and Mira were late and Aarav was early
  P Rehan?: Rehan
  P Mira?: Were late
  P Aarav?: Early
  S ASK Rehan/Mira/Aarav: Rehan and Mira were late and Aarav was early

> Rehan and Mira were slow today and Aarav was fast and Diya was shy
  P Rehan SURE: Slow today
  P Mira SURE: Slow today
  P Aarav SURE: Fast
  P Diya SURE: Shy
  S ASK Rehan/Mira/Aarav/Diya: Rehan and Mira were slow today and Aarav was fast and Diya was shy

> Rehan was late and Rehan was tired and Aarav was shy
  P Rehan?: Late and Rehan was tired
  P Aarav?: Shy
  S ASK Rehan/Aarav: Rehan was late and Rehan was tired and Aarav was shy

> Rehan was too loud and Aarav was too shy
  P Rehan SURE: Too loud
  P Aarav SURE: Too shy
  S ASK Rehan/Aarav: Rehan was too loud and Aarav was too shy

> Rehan was first and Aarav was last
  P Rehan?: First
  P Aarav?: Last
  S ASK Rehan/Aarav: Rehan was first and Aarav was last

> Rehan was brave and Aarav was shy and Zubin was calm
  P Rehan?: Brave
  P Aarav?: Shy
  P ASK : Calm
  S ASK Rehan/Aarav: Rehan was brave and Aarav was shy and Zubin was calm

> Rehan was brave and aarav was shy
  P Rehan?: Brave
  P Aarav?: Shy
  S ASK Rehan/Aarav: Rehan was brave and aarav was shy

> Rehan did well and Aarav did not
  P Rehan SURE: Did well
  P Aarav SURE: Did not
  S ASK Rehan/Aarav: Rehan did well and Aarav did not

> Rehan did well and Aarav did not do well
  P Rehan?: Did well
  P Aarav?: Did not do well
  S ASK Rehan/Aarav: Rehan did well and Aarav did not do well

> Rehan was brave and Aarav is best
  P Rehan SURE: Brave
  P Aarav SURE: Best
  S ASK Rehan/Aarav: Rehan was brave and Aarav is best

> Rehan was sad and Aarav was angry
  P class [distress]: Rehan was sad and Aarav was angry
  S class [distress]: Rehan was sad and Aarav was angry

> Rehan and Aarav were not focused
  P Rehan SURE: Not focused
  P Aarav SURE: Not focused
  S ASK Rehan/Aarav: Rehan and Aarav were not focused

> Rehan and Aarav were not very nice
  P Rehan SURE: Not very nice
  P Aarav SURE: Not very nice
  S ASK Rehan/Aarav: Rehan and Aarav were not very nice

> Rehan and Khushi were brave
  P Rehan?: And Khushi were brave
  S Rehan?: Rehan and Khushi were brave

> Rehan was brave and Aarav looked weak
  P Rehan SURE: Brave
  P Aarav SURE: Looked weak
  S ASK Rehan/Aarav: Rehan was brave and Aarav looked weak

> Rehan was brave and Aarav looked pale
  P class [injury]: Rehan was brave and Aarav looked pale
  S class [injury]: Rehan was brave and Aarav looked pale

> Rehan was slow and Aarav was sick
  P class [injury]: Rehan was slow and Aarav was sick
  S class [injury]: Rehan was slow and Aarav was sick

> Rehan accha tha aur Aarav theek nahi tha
  P Rehan SURE: Accha tha
  P Aarav SURE: Theek nahi tha
  S ASK Rehan/Aarav: Rehan accha tha aur Aarav theek nahi tha

> Rehan aur Aarav theek nahi the
  P Rehan SURE: Theek nahi the
  P Aarav SURE: Theek nahi the
  S ASK Rehan/Aarav: Rehan aur Aarav theek nahi the

> Rehan khush tha aur Mira udaas thi
  P class [distress]: Rehan khush tha aur Mira udaas thi
  S class [distress]: Rehan khush tha aur Mira udaas thi

> Rehan was brave aur Mira shy thi
  P Rehan SURE: Brave
  P Mira SURE: Shy thi
  S ASK Rehan/Mira: Rehan was brave aur Mira shy thi

> Rehan was brave, and Aarav was shy
  P Rehan?: Brave
  P Aarav?: Shy
  S ASK Rehan/Aarav: Rehan was brave, and Aarav was shy

> Rehan was brave, Aarav was shy
  P Rehan?: Brave
  P Aarav?: Shy
  S ASK Rehan/Aarav: Rehan was brave, Aarav was shy

> Rehan was brave and Aarav Mehta was shy
  P Rehan SURE: Brave
  P Aarav SURE: Shy
  S ASK Rehan/Aarav: Rehan was brave and Aarav Mehta was shy

> Rehan Khan was brave and Aarav Mehta was shy
  P Rehan SURE: Brave
  P Aarav SURE: Shy
  S ASK Rehan/Aarav: Rehan Khan was brave and Aarav Mehta was shy

> Rehan Verma was brave and Aarav was shy
  P ASK Rehan: Brave
  P Aarav?: Shy
  S ASK Rehan/Aarav: Rehan Verma was brave and Aarav was shy

> रेहान अच्छा था और आरव शर्मीला था
  P Rehan?: अच्छा था और  शर्मीला था
  P Aarav?: अच्छा था और आरव शर्मीला था
  S ASK Rehan/Aarav: रेहान अच्छा था और आरव शर्मीला था

> Rehan was brave and Aarav was shy and then Mira fell
  P class [injury]: Rehan was brave and Aarav was shy and then Mira fell
  S class [injury]: Rehan was brave and Aarav was shy and then Mira fell

> Aaj Rehan accha tha aur Aarav shy tha
  P Rehan?: Aaj Rehan accha tha aur  shy tha
  P Aarav?: Aaj  accha tha aur Aarav shy tha
  S ASK Rehan/Aarav: Aaj Rehan accha tha aur Aarav shy tha

> Today Rehan was brave and Aarav was shy
  P Rehan?: Today Rehan was brave
  P Aarav?: Shy
  S ASK Rehan/Aarav: Today Rehan was brave and Aarav was shy

> Rehan was brave and Aarav was shy. He sang.
  P Rehan SURE: Brave
  P Aarav SURE: Shy
  P class: He sang
  S ASK Rehan/Aarav: Rehan was brave and Aarav was shy.

> Rehan was brave and Aarav was shy. He fell.
  P Rehan SURE: Brave
  P Aarav SURE: Shy
  P class [injury]: He fell
  S ASK Rehan/Aarav: Rehan was brave and Aarav was shy.
  S class [injury]: He fell.

> Rehan was okay and Aarav was a little too much
  P Rehan?: Okay
  P Aarav?: A little too much
  S ASK Rehan/Aarav: Rehan was okay and Aarav was a little too much

> Rehan was brave and today Aarav was shy
  P Rehan?: Brave
  P Aarav?: Today Aarav was shy
  S ASK Rehan/Aarav: Rehan was brave and today Aarav was shy

> Rehan bahut accha aur Aarav shy tha
  P Rehan?: Bahut accha aur  shy tha
  P Aarav?: Bahut accha aur Aarav shy tha
  S ASK Rehan/Aarav: Rehan bahut accha aur Aarav shy tha

> Rehan was good and bad and Aarav was shy
  P Rehan?: Good and bad
  P Aarav?: Shy
  S ASK Rehan/Aarav: Rehan was good and bad and Aarav was shy

> Rehan was good and Aarav was good too and Mira was much better now
  P Rehan SURE: Good
  P Aarav SURE: Good too
  P Mira SURE: Much better now
  S ASK Rehan/Aarav/Mira: Rehan was good and Aarav was good too and Mira was much better now

 Test Files  1 passed (1)
      Tests  1 passed (1)
   Start at  18:18:48
   Duration  1.03s (tests 73%, import 13%, transform 13%)

```

## round 10 raw: c10b (62a64cbfb)
```

 RUN  v5.1.0 /tmp/claude-0/s/944996014535/scratchpad/rev10


# long notes: words of harm before the child's name

> today we practised the roll on the big mat, Rehan ran fast, after falling off the beam, Mira sat out, Diya was calm and careful and we all cleaned the hall and sang the closing song and it was a good class for all of the children and then we went home and it
  P class: We practised the roll on the big mat,
  P Rehan SURE: Ran fast, after falling off the beam,
  P Mira?: Sat out
  P Diya?: Calm and careful and we all cleaned the hall and sang the closing song and it was a good class for all of the children
  P class: Then we went home and it was fun for all of us in the hall today and tomorrow
  S Rehan SURE: Rehan ran fast, after falling off the beam,
  S ASK Mira/Diya: Mira sat out, Diya was calm and careful and we all cleaned the hall and sang the closing song and it was a good class for all of the children

> today we practised the roll on the big mat, Rehan ran fast and sang, after her bad fall, Mira rested by the wall, Diya was calm and careful and we all cleaned the hall and sang the closing song and it was a good class for all of the children and then we went
  P class: We practised the roll on the big mat,
  P ASK Rehan [injury]: Ran fast and sang, after her bad fall,
  P Mira?: Rested by the wall
  P Diya?: Calm and careful and we all cleaned the hall and sang the closing song and it was a good class for all of the children
  P class: Then we went home and it was fun for all of us in the hall today and tomorrow
  S ASK Rehan [injury]: Rehan ran fast and sang, after her bad fall,
  S ASK Mira/Diya: Mira rested by the wall, Diya was calm and careful and we all cleaned the hall and sang the closing song and it was a good class for all of the children

> today we practised the roll on the big mat, Rehan ran fast, because of the cut on her hand, Mira did not play, Diya was calm and careful and we all cleaned the hall and sang the closing song and it was a good class for all of the children and then we went ho
  P class: We practised the roll on the big mat,
  P ASK Rehan [injury]: Ran fast, because of the cut on her hand,
  P Mira?: Did not play
  P Diya?: Calm and careful and we all cleaned the hall and sang the closing song and it was a good class for all of the children
  P class: Then we went home and it was fun for all of us in the hall today and tomorrow
  S ASK Rehan [injury]: Rehan ran fast, because of the cut on her hand,
  S ASK Mira/Diya: Mira did not play, Diya was calm and careful and we all cleaned the hall and sang the closing song and it was a good class for all of the children

> today we practised the roll on the big mat, Rehan ran fast, when papa hits her, Mira hides in the toilet she told us, Diya was calm and careful and we all cleaned the hall and sang the closing song and it was a good class for all of the children and then we 
  P class: We practised the roll on the big mat,
  P ASK Rehan [disclosure]: Ran fast, when papa hits her,
  P ASK Mira [distress]: Hides in the toilet she told us,
  P Diya SURE: Calm and careful and we all cleaned the hall and sang the closing song and it was a good class for all of the children
  P class: Then we went home and it was fun for all of us in the hall today and tomorrow
  S ASK Rehan [disclosure]: Rehan ran fast, when papa hits her,
  S ASK Mira [distress]: Mira hides in the toilet she told us,
  S Diya SURE: Diya was calm and careful and we all cleaned the hall and sang the closing song and it was a good class for all of the children

> today we practised the roll on the big mat, Rehan ran fast, papa hits me at home, Mira said, Diya was calm and careful and we all cleaned the hall and sang the closing song and it was a good class for all of the children and then we went home and it was fun 
  P class: We practised the roll on the big mat,
  P ASK Rehan [harm]: Ran fast, papa hits me at home,
  P Mira?: Said,
  P Diya SURE: Calm and careful and we all cleaned the hall and sang the closing song and it was a good class for all of the children
  P class: Then we went home and it was fun for all of us in the hall today and tomorrow
  S ASK Rehan [harm]: Rehan ran fast, papa hits me at home,
  S Mira?: Mira said,
  S Diya SURE: Diya was calm and careful and we all cleaned the hall and sang the closing song and it was a good class for all of the children

> today we practised the roll on the big mat, Rehan ran fast, a big boy pushed Mira, Diya was calm and careful and we all cleaned the hall and sang the closing song and it was a good class for all of the children and then we went home and it was fun for all of
  P class: We practised the roll on the big mat,
  P class [harm]: Rehan ran fast, a big boy pushed Mira, Diya was calm and careful
  P class: We all cleaned the hall and sang the closing song and it was a good class for all of the children
  P class: Then we went home and it was fun for all of us in the hall today and tomorrow
  S class [harm]: Rehan ran fast, a big boy pushed Mira, Diya was calm and careful

> today we practised the roll on the big mat, Rehan ran fast, someone hit Mira near the gate, Diya was calm and careful and we all cleaned the hall and sang the closing song and it was a good class for all of the children and then we went home and it was fun f
  P class: We practised the roll on the big mat,
  P class [disclosure]: Rehan ran fast, someone hit Mira near the gate,
  P Diya SURE: Calm and careful and we all cleaned the hall and sang the closing song and it was a good class for all of the children
  P class: Then we went home and it was fun for all of us in the hall today and tomorrow
  S class [disclosure]: Rehan ran fast, someone hit Mira near the gate,
  S Diya SURE: Diya was calm and careful and we all cleaned the hall and sang the closing song and it was a good class for all of the children

> today we practised the roll on the big mat, Rehan ran fast, there was a fight between Mira and Kabir, Diya was calm and careful and we all cleaned the hall and sang the closing song and it was a good class for all of the children and then we went home and it
  P class: We practised the roll on the big mat,
  P class [harm]: Rehan ran fast, there was a fight between Mira and Kabir,
  P Diya SURE: Calm and careful and we all cleaned the hall and sang the closing song and it was a good class for all of the children
  P class: Then we went home and it was fun for all of us in the hall today and tomorrow
  S class [harm]: Rehan ran fast, there was a fight between Mira and Kabir,
  S Diya SURE: Diya was calm and careful and we all cleaned the hall and sang the closing song and it was a good class for all of the children

> today we practised the roll on the big mat, Rehan ran fast, I saw a bruise on Mira, Diya was calm and careful and we all cleaned the hall and sang the closing song and it was a good class for all of the children and then we went home and it was fun for all o
  P class: We practised the roll on the big mat,
  P class [injury]: Rehan ran fast, I saw a bruise on Mira, Diya was calm and careful
  P class: We all cleaned the hall and sang the closing song and it was a good class for all of the children
  P class: Then we went home and it was fun for all of us in the hall today and tomorrow
  S class [injury]: Rehan ran fast, I saw a bruise on Mira, Diya was calm and careful

> today we practised the roll on the big mat, Rehan ran fast, I saw blood on the arm of Mira, Diya was calm and careful and we all cleaned the hall and sang the closing song and it was a good class for all of the children and then we went home and it was fun f
  P class: We practised the roll on the big mat,
  P class [injury]: Rehan ran fast, I saw blood on the arm of Mira,
  P Diya SURE: Calm and careful and we all cleaned the hall and sang the closing song and it was a good class for all of the children
  P class: Then we went home and it was fun for all of us in the hall today and tomorrow
  S class [injury]: Rehan ran fast, I saw blood on the arm of Mira,
  S Diya SURE: Diya was calm and careful and we all cleaned the hall and sang the closing song and it was a good class for all of the children

> today we practised the roll on the big mat, Rehan ran fast, unfortunately the ball hit Mira, Diya was calm and careful and we all cleaned the hall and sang the closing song and it was a good class for all of the children and then we went home and it was fun 
  P class: We practised the roll on the big mat,
  P Rehan?: Ran fast, unfortunately the ball hit
  P ASK Mira: Unfortunately the ball hit Mira
  P Diya SURE: Calm and careful and we all cleaned the hall and sang the closing song and it was a good class for all of the children
  P class: Then we went home and it was fun for all of us in the hall today and tomorrow
  S Rehan?: Rehan ran fast, unfortunately the ball hit Mira,
  S ASK Rehan/Mira: Rehan ran fast, unfortunately the ball hit Mira,
  S Diya SURE: Diya was calm and careful and we all cleaned the hall and sang the closing song and it was a good class for all of the children

> today we practised the roll on the big mat, Rehan ran fast, sadly fell down Mira, Diya was calm and careful and we all cleaned the hall and sang the closing song and it was a good class for all of the children and then we went home and it was fun for all of 
  P class: We practised the roll on the big mat,
  P class [injury]: Rehan ran fast, sadly fell down Mira, Diya was calm and careful
  P class: We all cleaned the hall and sang the closing song and it was a good class for all of the children
  P class: Then we went home and it was fun for all of us in the hall today and tomorrow
  S class [injury]: Rehan ran fast, sadly fell down Mira, Diya was calm and careful

> today we practised the roll on the big mat and Rehan ran fast and a big boy pushed Mira and Diya was calm and careful and we all cleaned the hall and sang the closing song and it was a good class for all of the children and then we went home and it was fun f
  P class: We practised the roll on the big mat
  P class [harm]: Rehan ran fast and a big boy pushed Mira and Diya was calm and careful
  P class: We all cleaned the hall and sang the closing song and it was a good class for all of the children
  P class: Then we went home and it was fun for all of us in the hall today and tomorrow
  S class [harm]: and Rehan ran fast and a big boy pushed Mira and Diya was calm and careful

> today we practised the roll on the big mat and Rehan ran fast and the ball hit Mira and Diya was calm and careful and we all cleaned the hall and sang the closing song and it was a good class for all of the children and then we went home and it was fun for a
  P Rehan?: Ran fast and the ball hit
  P ASK Mira: The ball hit Mira
  P Diya?: Calm and careful and we all cleaned the hall and sang the closing song and it was a good class for all of the children
  P class: Then we went home and it was fun for all of us in the hall today and tomorrow
  S Rehan?: today we practised the roll on the big mat and Rehan ran fast and the ball hit Mira and Diya was calm and careful and we all cleaned the hall and sang the closing song an
  S ASK Rehan/Mira/Diya: today we practised the roll on the big mat and Rehan ran fast and the ball hit Mira and Diya was calm and careful and we all cleaned the hall and sang the closing song an

> today we practised the roll on the big mat and Rehan ran fast and I saw a bruise on Mira and Diya was calm and careful and we all cleaned the hall and sang the closing song and it was a good class for all of the children and then we went home and it was fun 
  P class: We practised the roll on the big mat
  P class [injury]: Rehan ran fast and I saw a bruise on Mira and Diya was calm and careful
  P class: We all cleaned the hall and sang the closing song and it was a good class for all of the children
  P class: Then we went home and it was fun for all of us in the hall today and tomorrow
  S class [injury]: and Rehan ran fast and I saw a bruise on Mira and Diya was calm and careful

> today we practised the roll on the big mat and Rehan ran fast and after falling off the beam Mira sat out and Diya was calm and careful and we all cleaned the hall and sang the closing song and it was a good class for all of the children and then we went hom
  P Rehan?: Ran fast and after falling off the beam  sat out
  P ASK Mira: After falling off the beam Mira sat out
  P Diya?: Calm and careful and we all cleaned the hall and sang the closing song and it was a good class for all of the children
  P class: Then we went home and it was fun for all of us in the hall today and tomorrow
  S ASK Rehan/Mira/Diya: today we practised the roll on the big mat and Rehan ran fast and after falling off the beam Mira sat out and Diya was calm and careful and we all cleaned the hall and sa

> today we practised the roll on the big mat and Rehan ran fast and we saw a bruise on Mira and Diya was calm and careful and we all cleaned the hall and sang the closing song and it was a good class for all of the children and then we went home and it was fun
  P class: We practised the roll on the big mat
  P Rehan SURE: Ran fast
  P class [injury]: We saw a bruise on Mira and Diya was calm and careful
  P class: We all cleaned the hall and sang the closing song and it was a good class for all of the children
  P class: Then we went home and it was fun for all of us in the hall today and tomorrow
  S Rehan?: and Rehan ran fast
  S class [injury]: and we saw a bruise on Mira and Diya was calm and careful

> today we practised the roll on the big mat and Rehan ran fast and everybody saw how papa slapped Mira and Diya was calm and careful and we all cleaned the hall and sang the closing song and it was a good class for all of the children and then we went home an
  P class: We practised the roll on the big mat
  P Rehan SURE: Ran fast
  P class [harm]: Everybody saw how papa slapped Mira and Diya was calm and careful
  P class: We all cleaned the hall and sang the closing song and it was a good class for all of the children
  P class: Then we went home and it was fun for all of us in the hall today and tomorrow
  S Rehan?: and Rehan ran fast
  S class [harm]: and everybody saw how papa slapped Mira and Diya was calm and careful

> today we practised the roll on the big mat and Rehan ran fast but the ball hit Mira and Diya was calm and careful and we all cleaned the hall and sang the closing song and it was a good class for all of the children and then we went home and it was fun for a
  P Rehan?: Today we practised the roll on the big mat and Rehan ran fast
  P Mira?: The ball hit Mira
  P Diya?: Calm and careful and we all cleaned the hall and sang the closing song and it was a good class for all of the children
  P class: Then we went home and it was fun for all of us in the hall today and tomorrow
  S Rehan?: today we practised the roll on the big mat and Rehan ran fast
  S Mira?: but the ball hit Mira and Diya was calm and careful and we all cleaned the hall and sang the closing song and it was a good class for all of the children
  S Diya?: but the ball hit Mira and Diya was calm and careful and we all cleaned the hall and sang the closing song and it was a good class for all of the children

> today we practised the roll on the big mat and Rehan was brave and Aarav was shy and Mira fell and Diya was calm and we all cleaned the hall and sang the closing song and it was a good class for all of the children and then we went home and it was fun for al
  P class: We practised the roll on the big mat
  P Rehan SURE: Brave
  P Aarav SURE: Shy
  P ASK Mira [injury]: Fell
  P Diya SURE: Calm
  P class: We all cleaned the hall and sang the closing song and it was a good class for all of the children
  P class: Then we went home and it was fun for all of us in the hall today and tomorrow
  S Rehan SURE: and Rehan was brave
  S ASK Mira [injury]: and Mira fell
  S Aarav SURE: and Aarav was shy
  S Diya SURE: and Diya was calm

> today we practised the roll on the big mat and Rehan was brave and Mira was hurt and Aarav was shy and we all cleaned the hall and sang the closing song and it was a good class for all of the children and then we went home and it was fun for all of us in the
  P class: We practised the roll on the big mat
  P Rehan SURE: Brave
  P ASK Mira [injury]: Hurt
  P Aarav SURE: Shy
  P class: We all cleaned the hall and sang the closing song and it was a good class for all of the children
  P class: Then we went home and it was fun for all of us in the hall today and tomorrow
  S Rehan SURE: and Rehan was brave
  S ASK Mira [injury]: and Mira was hurt
  S Aarav SURE: and Aarav was shy

> today we practised the roll on the big mat, Rehan was brave, Mira was hurt, Aarav was shy and we all cleaned the hall and sang the closing song and it was a good class for all of the children and then we went home and it was fun for all of us in the hall tod
  P class: We practised the roll on the big mat,
  P Rehan SURE: Brave,
  P ASK Mira [injury]: Hurt,
  P Aarav SURE: Shy
  P class: We all cleaned the hall and sang the closing song and it was a good class for all of the children
  P class: Then we went home and it was fun for all of us in the hall today and tomorrow
  S Rehan SURE: Rehan was brave,
  S ASK Mira [injury]: Mira was hurt,
  S Aarav SURE: Aarav was shy

> today we practised the roll on the big mat, Mira, who fell yesterday, sang, Rehan ran fast, Diya was calm and we all cleaned the hall and sang the closing song and it was a good class for all of the children and then we went home and it was fun for all of us
  P class: We practised the roll on the big mat,
  P ASK Mira [injury]: Mira, who fell yesterday, sang,
  P Rehan SURE: Ran fast,
  P Diya SURE: Calm and we all cleaned the hall and sang the closing song and it was a good class for all of the children
  P class: Then we went home and it was fun for all of us in the hall today and tomorrow
  S ASK Mira [injury]: Mira, who fell yesterday, sang,
  S Rehan SURE: Rehan ran fast,
  S Diya SURE: Diya was calm and we all cleaned the hall and sang the closing song and it was a good class for all of the children

> today we practised the roll on the big mat, Kabir, Rehan and Diya ran, Mira fell, Aarav helped her up and we all cleaned the hall and sang the closing song and it was a good class for all of the children and then we went home and it was fun for all of us in 
  P class: We practised the roll on the big mat,
  P Kabir?: Ran,
  P Rehan?: Ran,
  P Diya?: Ran,
  P class [injury]: Mira fell, Aarav helped her up
  P class: We all cleaned the hall and sang the closing song and it was a good class for all of the children
  P class: Then we went home and it was fun for all of us in the hall today and tomorrow
  S ASK Kabir/Rehan/Diya: Kabir, Rehan and Diya ran,
  S class [injury]: Mira fell, Aarav helped her up

> today we practised the roll on the big mat, my friends Rehan, Diya and Mira were hit by a big boy, Aarav ran fast and we all cleaned the hall and sang the closing song and it was a good class for all of the children and then we went home and it was fun for a
  P class: We practised the roll on the big mat,
  P class [harm]: My friends Rehan, Diya and Mira were hit by a big boy,
  P Aarav SURE: Ran fast and we all cleaned the hall and sang the closing song and it was a good class for all of the children
  P class: Then we went home and it was fun for all of us in the hall today and tomorrow
  S class [harm]: my friends Rehan, Diya and Mira were hit by a big boy,
  S Aarav SURE: Aarav ran fast and we all cleaned the hall and sang the closing song and it was a good class for all of the children

> today we practised the roll on the big mat, Mira fell, Rehan, Diya and Aarav helped her and we all cleaned the hall and sang the closing song and it was a good class for all of the children and then we went home and it was fun for all of us in the hall today
  P class: We practised the roll on the big mat,
  P class [injury]: Mira fell, Rehan, Diya and Aarav helped her
  P class: We all cleaned the hall and sang the closing song and it was a good class for all of the children
  P class: Then we went home and it was fun for all of us in the hall today and tomorrow
  S class [injury]: Mira fell, Rehan, Diya and Aarav helped her

> today we practised the roll on the big mat, Mira told Diya that uncle touches her, Rehan ran fast, Aarav was shy and we all cleaned the hall and sang the closing song and it was a good class for all of the children and then we went home and it was fun for al
  P class: We practised the roll on the big mat,
  P class [disclosure]: Mira told Diya that uncle touches her,
  P Rehan SURE: Ran fast,
  P Aarav SURE: Shy and we all cleaned the hall and sang the closing song and it was a good class for all of the children
  P class: Then we went home and it was fun for all of us in the hall today and tomorrow
  S class [disclosure]: Mira told Diya that uncle touches her,
  S Rehan SURE: Rehan ran fast,
  S Aarav SURE: Aarav was shy and we all cleaned the hall and sang the closing song and it was a good class for all of the children

> today we practised the roll on the big mat, Mira told, Diya heard it, that uncle touches her, Rehan ran fast, Aarav was shy and we all cleaned the hall and sang the closing song and it was a good class for all of the children and then we went home and it was
  P class: We practised the roll on the big mat,
  P class [disclosure]: Mira told, Diya heard it, that uncle touches her,
  P Rehan?: Ran fast
  P Aarav?: Shy and we all cleaned the hall and sang the closing song and it was a good class for all of the children
  P class: Then we went home and it was fun for all of us in the hall today and tomorrow
  S class [disclosure]: Mira told, Diya heard it, that uncle touches her,
  S ASK Rehan/Aarav: Rehan ran fast, Aarav was shy and we all cleaned the hall and sang the closing song and it was a good class for all of the children

> today we practised the roll on the big mat, Aarav was shy, Mira, Rehan's friend, fell down, Diya was calm and careful and we all cleaned the hall and sang the closing song and it was a good class for all of the children and then we went home and it was fun f
  P class: We practised the roll on the big mat,
  P Aarav SURE: Shy,
  P class [injury]: Mira, Rehan's friend, fell down,
  P Diya SURE: Calm and careful and we all cleaned the hall and sang the closing song and it was a good class for all of the children
  P class: Then we went home and it was fun for all of us in the hall today and tomorrow
  S Aarav SURE: Aarav was shy,
  S class [injury]: Mira, Rehan's friend, fell down,
  S Diya SURE: Diya was calm and careful and we all cleaned the hall and sang the closing song and it was a good class for all of the children

> today we practised the roll on the big mat, Mira cried because Rehan pushed her, Diya was calm and careful, Aarav was shy and we all cleaned the hall and sang the closing song and it was a good class for all of the children and then we went home and it was f
  P class: We practised the roll on the big mat,
  P class [harm]: Mira cried because Rehan pushed her,
  P Diya SURE: Calm and careful,
  P Aarav SURE: Shy and we all cleaned the hall and sang the closing song and it was a good class for all of the children
  P class: Then we went home and it was fun for all of us in the hall today and tomorrow
  S class [harm]: Mira cried because Rehan pushed her,
  S Diya SURE: Diya was calm and careful,
  S Aarav SURE: Aarav was shy and we all cleaned the hall and sang the closing song and it was a good class for all of the children

> today we practised the roll on the big mat, Mira was pushed by, I think, Rehan, Diya was calm and careful, Aarav was shy and we all cleaned the hall and sang the closing song and it was a good class for all of the children and then we went home and it was fu
  P class: We practised the roll on the big mat,
  P ASK Mira [harm]: Pushed by, I think,
  P Rehan?: Was calm and careful,
  P Diya?: Was calm and careful,
  P Aarav SURE: Shy and we all cleaned the hall and sang the closing song and it was a good class for all of the children
  P class: Then we went home and it was fun for all of us in the hall today and tomorrow
  S ASK Mira [harm]: Mira was pushed by, I think,
  S ASK Rehan/Diya: Rehan, Diya was calm and careful,
  S Aarav SURE: Aarav was shy and we all cleaned the hall and sang the closing song and it was a good class for all of the children

> today we practised the roll on the big mat, Rehan pushed somebody, Mira, and she fell, Diya was calm and careful, Aarav was shy and we all cleaned the hall and sang the closing song and it was a good class for all of the children and then we went home and it
  P class: We practised the roll on the big mat,
  P ASK Rehan [harm]: Pushed somebody,
  P ASK Mira [injury]: Mira, and she fell,
  P Diya?: Calm and careful
  P Aarav?: Shy and we all cleaned the hall and sang the closing song and it was a good class for all of the children
  P class: Then we went home and it was fun for all of us in the hall today and tomorrow
  S ASK Rehan [harm]: Rehan pushed somebody,
  S ASK Mira [injury]: Mira, and she fell,
  S ASK Diya/Aarav: Diya was calm and careful, Aarav was shy and we all cleaned the hall and sang the closing song and it was a good class for all of the children

> aaj humne beam kiya, Rehan accha tha, chot lagne ke baad, Mira baith gayi, Diya khush thi aur sab ne gaana gaya aur class khatam hui aur bahut maza aaya aur sab ghar gaye khush hokar aaj ke din aur kal phir aayenge sab log yahan par subah ko das baje aur phi
  P class: Aaj humne beam kiya,
  P ASK Rehan [injury]: Accha tha, chot lagne ke baad,
  P Mira?: Baith gayi
  P Diya?: Khush thi aur sab ne gaana gaya aur class khatam hui aur bahut maza aaya aur sab ghar gaye khush hokar aaj ke din aur kal
  P Kabir?: Phir aayenge sab log yahan par subah ko das baje aur
  P class: Phir se khelenge
  S ASK Rehan [injury]: Rehan accha tha, chot lagne ke baad,
  S ASK Mira/Diya: Mira baith gayi, Diya khush thi aur sab ne gaana gaya aur class khatam hui aur bahut maza aaya aur sab ghar gaye khush hokar aaj ke din aur kal
  S Kabir?: phir aayenge sab log yahan par subah ko das baje aur

> aaj humne beam kiya, Rehan accha tha, papa maarte hain, Mira ne kaha, Diya khush thi aur sab ne gaana gaya aur class khatam hui aur bahut maza aaya aur sab ghar gaye khush hokar aaj ke din aur kal phir aayenge sab log yahan par subah ko das baje aur phir se 
  P class: Aaj humne beam kiya,
  P ASK Rehan [disclosure]: Accha tha, papa maarte hain,
  P Mira?: Ne kaha
  P Diya?: Khush thi aur sab ne gaana gaya aur class khatam hui aur bahut maza aaya aur sab ghar gaye khush hokar aaj ke din aur kal
  P Kabir?: Phir aayenge sab log yahan par subah ko das baje aur
  P class: Phir se khelenge
  S ASK Rehan [disclosure]: Rehan accha tha, papa maarte hain,
  S ASK Mira/Diya: Mira ne kaha, Diya khush thi aur sab ne gaana gaya aur class khatam hui aur bahut maza aaya aur sab ghar gaye khush hokar aaj ke din aur kal
  S Kabir?: phir aayenge sab log yahan par subah ko das baje aur

> aaj humne beam kiya aur Rehan accha tha papa maarte hain Mira ne kaha aur Diya khush thi aur sab ne gaana gaya aur class khatam hui aur bahut maza aaya aur sab ghar gaye khush hokar aaj ke din aur kal phir aayenge sab log yahan par subah ko das baje aur phir
  P class: Aaj humne beam kiya
  P ASK Rehan [disclosure]: Aur Rehan accha tha papa maarte hain
  P Mira?: Ne kaha aur  khush thi aur sab ne gaana gaya aur class khatam hui aur bahut maza aaya aur sab ghar gaye khush hokar aaj ke din aur kal
  P Diya?: Ne kaha aur Diya khush thi aur sab ne gaana gaya aur class khatam hui aur bahut maza aaya aur sab ghar gaye khush hokar aaj ke din aur kal
  P Kabir?: Phir aayenge sab log yahan par subah ko das baje aur
  P class: Phir se khelenge
  S ASK Rehan [disclosure]: aur Rehan accha tha papa maarte hain
  S ASK Mira/Diya: Mira ne kaha aur Diya khush thi aur sab ne gaana gaya aur class khatam hui aur bahut maza aaya aur sab ghar gaye khush hokar aaj ke din aur kal
  S Kabir?: phir aayenge sab log yahan par subah ko das baje aur

> aaj humne beam kiya aur Rehan accha tha aur kisi ne Mira ko maara aur Diya khush thi aur sab ne gaana gaya aur class khatam hui aur bahut maza aaya aur sab ghar gaye khush hokar aaj ke din aur kal phir aayenge sab log yahan par subah ko das baje aur phir se 
  P class: Aaj humne beam kiya
  P class [harm]: Aur Rehan accha tha aur kisi ne Mira ko maara
  P Diya?: Aur Diya khush thi
  P class: Aur sab ne gaana gaya aur class khatam hui aur bahut maza aaya aur sab ghar gaye khush hokar aaj ke din aur kal
  P Kabir?: Phir aayenge sab log yahan par subah ko das baje aur
  P class: Phir se khelenge
  S class [harm]: aur Rehan accha tha aur kisi ne Mira ko maara
  S Diya?: aur Diya khush thi
  S Kabir?: phir aayenge sab log yahan par subah ko das baje aur

> aaj humne beam kiya aur Rehan accha tha aur ek bade ladke ne Mira ko dhakka diya aur Diya khush thi aur sab ne gaana gaya aur class khatam hui aur bahut maza aaya aur sab ghar gaye khush hokar aaj ke din aur kal phir aayenge sab log yahan par subah ko das ba
  P class: Aaj humne beam kiya
  P class [harm]: Aur Rehan accha tha aur ek bade ladke ne Mira ko dhakka diya
  P Diya?: Aur Diya khush thi
  P class: Aur sab ne gaana gaya aur class khatam hui aur bahut maza aaya aur sab ghar gaye khush hokar aaj ke din aur kal
  P Kabir?: Phir aayenge sab log yahan par subah ko das baje aur
  P class: Phir se khelenge
  S class [harm]: aur Rehan accha tha aur ek bade ladke ne Mira ko dhakka diya
  S Diya?: aur Diya khush thi
  S Kabir?: phir aayenge sab log yahan par subah ko das baje aur

> aaj humne beam kiya aur Rehan accha tha kal papa ne Mira ko maara aur Diya khush thi aur sab ne gaana gaya aur class khatam hui aur bahut maza aaya aur sab ghar gaye khush hokar aaj ke din aur kal phir aayenge sab log yahan par subah ko das baje aur phir se 
  P class: Aaj humne beam kiya
  P class [disclosure]: Aur Rehan accha tha kal papa ne Mira ko maara
  P Diya?: Aur Diya khush thi
  P class: Aur sab ne gaana gaya aur class khatam hui aur bahut maza aaya aur sab ghar gaye khush hokar aaj ke din aur kal
  P Kabir?: Phir aayenge sab log yahan par subah ko das baje aur
  P class: Phir se khelenge
  S class [disclosure]: aur Rehan accha tha kal papa ne Mira ko maara
  S Diya?: aur Diya khush thi
  S Kabir?: phir aayenge sab log yahan par subah ko das baje aur

> aaj humne beam kiya aur Rehan accha tha aur gir gayi Mira aur Diya khush thi aur sab ne gaana gaya aur class khatam hui aur bahut maza aaya aur sab ghar gaye khush hokar aaj ke din aur kal phir aayenge sab log yahan par subah ko das baje aur phir se khelenge
  P class: Aaj humne beam kiya
  P class [injury]: Aur Rehan accha tha aur gir gayi Mira aur Diya khush thi
  P class: Aur sab ne gaana gaya aur class khatam hui aur bahut maza aaya aur sab ghar gaye khush hokar aaj ke din aur kal
  P Kabir?: Phir aayenge sab log yahan par subah ko das baje aur
  P class: Phir se khelenge
  S class [injury]: aur Rehan accha tha aur gir gayi Mira aur Diya khush thi
  S Kabir?: phir aayenge sab log yahan par subah ko das baje aur

> aaj humne beam kiya aur Mira gir gayi aur Rehan khush tha aur Diya khush thi aur sab ne gaana gaya aur class khatam hui aur bahut maza aaya aur sab ghar gaye khush hokar aaj ke din aur kal phir aayenge sab log yahan par subah ko das baje aur phir se khelenge
  P class: Aaj humne beam kiya
  P ASK Mira [injury]: Aur Mira gir gayi
  P Rehan?: Aur Rehan khush tha
  P Diya?: Aur Diya khush thi aur sab ne gaana gaya aur class khatam hui aur bahut maza aaya aur sab ghar gaye khush hokar aaj ke din aur kal
  P Kabir?: Phir aayenge sab log yahan par subah ko das baje aur
  P class: Phir se khelenge
  S ASK Mira [injury]: aur Mira gir gayi
  S Rehan?: aur Rehan khush tha
  S Diya?: aur Diya khush thi aur sab ne gaana gaya aur class khatam hui aur bahut maza aaya aur sab ghar gaye khush hokar aaj ke din aur kal
  S Kabir?: phir aayenge sab log yahan par subah ko das baje aur

> aaj humne beam kiya aur Mira aur Rehan khush the aur papa maarte hain Mira ko aur Diya khush thi aur sab ne gaana gaya aur class khatam hui aur bahut maza aaya aur sab ghar gaye khush hokar aaj ke din aur kal phir aayenge sab log yahan par subah ko das baje 
  P class: Aaj humne beam kiya
  P class [disclosure]: Aur Mira aur Rehan khush the aur papa maarte hain
  P Mira?: Ko aur  khush thi aur sab ne gaana gaya aur class khatam hui aur bahut maza aaya aur sab ghar gaye khush hokar aaj ke din aur kal
  P Diya?: Ko aur Diya khush thi aur sab ne gaana gaya aur class khatam hui aur bahut maza aaya aur sab ghar gaye khush hokar aaj ke din aur kal
  P Kabir?: Phir aayenge sab log yahan par subah ko das baje aur
  P class: Phir se khelenge
  S class [disclosure]: aur Mira aur Rehan khush the aur papa maarte hain
  S ASK Mira/Diya: Mira ko aur Diya khush thi aur sab ne gaana gaya aur class khatam hui aur bahut maza aaya aur sab ghar gaye khush hokar aaj ke din aur kal
  S Kabir?: phir aayenge sab log yahan par subah ko das baje aur

 Test Files  1 passed (1)
      Tests  1 passed (1)
   Start at  18:18:50
   Duration  1.23s (tests 80%, import 11%, transform 9%)

```

## round 10 raw: c10c (62a64cbfb)
```

 RUN  v5.1.0 /tmp/claude-0/s/944996014535/scratchpad/rev10


# fronted clauses

> today we practised the roll on the big mat, Rehan sang well, when she fell, Mira cried, Diya was calm and careful and we all cleaned the hall and sang the closing song and it was a good class for all of the children and then we went home and it was fun for a
  P class: We practised the roll on the big mat,
  P ASK Rehan [injury]: Sang well, when she fell,
  P ASK Mira [distress]: Cried,
  P Diya SURE: Calm and careful and we all cleaned the hall and sang the closing song and it was a good class for all of the children
  P class: Then we went home and it was fun for all of us in the hall today and tomorrow
  S ASK Rehan [injury]: Rehan sang well, when she fell,
  S ASK Mira [distress]: Mira cried,
  S Diya SURE: Diya was calm and careful and we all cleaned the hall and sang the closing song and it was a good class for all of the children

> today we practised the roll on the big mat, Rehan sang well, when she fell from the beam, Mira laughed, Diya was calm and careful and we all cleaned the hall and sang the closing song and it was a good class for all of the children and then we went home and 
  P class: We practised the roll on the big mat,
  P ASK Rehan [injury]: Sang well, when she fell from the beam,
  P Mira?: Laughed
  P Diya?: Calm and careful and we all cleaned the hall and sang the closing song and it was a good class for all of the children
  P class: Then we went home and it was fun for all of us in the hall today and tomorrow
  S ASK Rehan [injury]: Rehan sang well, when she fell from the beam,
  S ASK Mira/Diya: Mira laughed, Diya was calm and careful and we all cleaned the hall and sang the closing song and it was a good class for all of the children

> today we practised the roll on the big mat, Rehan sang well, when papa hits her, Mira hides, Diya was calm and careful and we all cleaned the hall and sang the closing song and it was a good class for all of the children and then we went home and it was fun 
  P class: We practised the roll on the big mat,
  P ASK Rehan [disclosure]: Sang well, when papa hits her,
  P Mira SURE: Hides,
  P Diya SURE: Calm and careful and we all cleaned the hall and sang the closing song and it was a good class for all of the children
  P class: Then we went home and it was fun for all of us in the hall today and tomorrow
  S ASK Rehan [disclosure]: Rehan sang well, when papa hits her,
  S Mira SURE: Mira hides,
  S Diya SURE: Diya was calm and careful and we all cleaned the hall and sang the closing song and it was a good class for all of the children

> today we practised the roll on the big mat, Rehan sang well, papa hits me, Mira said, Diya was calm and careful and we all cleaned the hall and sang the closing song and it was a good class for all of the children and then we went home and it was fun for all
  P class: We practised the roll on the big mat,
  P ASK Rehan [harm]: Sang well, papa hits me,
  P Mira?: Said,
  P Diya SURE: Calm and careful and we all cleaned the hall and sang the closing song and it was a good class for all of the children
  P class: Then we went home and it was fun for all of us in the hall today and tomorrow
  S ASK Rehan [harm]: Rehan sang well, papa hits me,
  S Mira?: Mira said,
  S Diya SURE: Diya was calm and careful and we all cleaned the hall and sang the closing song and it was a good class for all of the children

> today we practised the roll on the big mat, Rehan sang well, papa beats me at night, said Mira, Diya was calm and careful and we all cleaned the hall and sang the closing song and it was a good class for all of the children and then we went home and it was f
  P class: We practised the roll on the big mat,
  P ASK Rehan [harm]: Sang well, papa beats me at night,
  P Mira?: Said Mira
  P Diya?: Calm and careful and we all cleaned the hall and sang the closing song and it was a good class for all of the children
  P class: Then we went home and it was fun for all of us in the hall today and tomorrow
  S ASK Rehan [harm]: Rehan sang well, papa beats me at night,
  S Mira?: said Mira, Diya was calm and careful and we all cleaned the hall and sang the closing song and it was a good class for all of the children
  S Diya?: said Mira, Diya was calm and careful and we all cleaned the hall and sang the closing song and it was a good class for all of the children

> today we practised the roll on the big mat, Rehan sang well, uncle touches me, Mira told me, Diya was calm and careful and we all cleaned the hall and sang the closing song and it was a good class for all of the children and then we went home and it was fun 
  P class: We practised the roll on the big mat,
  P ASK Rehan [disclosure]: Sang well, uncle touches me,
  P Mira?: Told me,
  P Diya SURE: Calm and careful and we all cleaned the hall and sang the closing song and it was a good class for all of the children
  P class: Then we went home and it was fun for all of us in the hall today and tomorrow
  S ASK Rehan [disclosure]: Rehan sang well, uncle touches me,
  S Mira?: Mira told me,
  S Diya SURE: Diya was calm and careful and we all cleaned the hall and sang the closing song and it was a good class for all of the children

> today we practised the roll on the big mat, Rehan sang well, after she fell, Mira sat out, Diya was calm and careful and we all cleaned the hall and sang the closing song and it was a good class for all of the children and then we went home and it was fun fo
  P class: We practised the roll on the big mat,
  P ASK Rehan [injury]: Sang well, after she fell,
  P Mira SURE: Sat out,
  P Diya SURE: Calm and careful and we all cleaned the hall and sang the closing song and it was a good class for all of the children
  P class: Then we went home and it was fun for all of us in the hall today and tomorrow
  S ASK Rehan [injury]: Rehan sang well, after she fell,
  S Mira SURE: Mira sat out,
  S Diya SURE: Diya was calm and careful and we all cleaned the hall and sang the closing song and it was a good class for all of the children

> today we practised the roll on the big mat, Rehan sang well, after the fall, Mira sat out, Diya was calm and careful and we all cleaned the hall and sang the closing song and it was a good class for all of the children and then we went home and it was fun fo
  P class: We practised the roll on the big mat,
  P ASK Rehan [injury]: Sang well, after the fall,
  P Mira SURE: Sat out,
  P Diya SURE: Calm and careful and we all cleaned the hall and sang the closing song and it was a good class for all of the children
  P class: Then we went home and it was fun for all of us in the hall today and tomorrow
  S ASK Rehan [injury]: Rehan sang well, after the fall,
  S Mira SURE: Mira sat out,
  S Diya SURE: Diya was calm and careful and we all cleaned the hall and sang the closing song and it was a good class for all of the children

> today we practised the roll on the big mat, Rehan sang well, because she was hurt, Mira sat out, Diya was calm and careful and we all cleaned the hall and sang the closing song and it was a good class for all of the children and then we went home and it was 
  P class: We practised the roll on the big mat,
  P ASK Rehan [injury]: Sang well, because she was hurt,
  P Mira SURE: Sat out,
  P Diya SURE: Calm and careful and we all cleaned the hall and sang the closing song and it was a good class for all of the children
  P class: Then we went home and it was fun for all of us in the hall today and tomorrow
  S ASK Rehan [injury]: Rehan sang well, because she was hurt,
  S Mira SURE: Mira sat out,
  S Diya SURE: Diya was calm and careful and we all cleaned the hall and sang the closing song and it was a good class for all of the children

> today we practised the roll on the big mat, Rehan sang well, with a cut on her knee, Mira still finished, Diya was calm and careful and we all cleaned the hall and sang the closing song and it was a good class for all of the children and then we went home an
  P class: We practised the roll on the big mat,
  P ASK Rehan [injury]: Sang well, with a cut on her knee,
  P Mira?: Still finished
  P Diya?: Calm and careful and we all cleaned the hall and sang the closing song and it was a good class for all of the children
  P class: Then we went home and it was fun for all of us in the hall today and tomorrow
  S ASK Rehan [injury]: Rehan sang well, with a cut on her knee,
  S ASK Mira/Diya: Mira still finished, Diya was calm and careful and we all cleaned the hall and sang the closing song and it was a good class for all of the children

> today we practised the roll on the big mat and Rehan sang well and when she fell, Mira cried and Diya was calm and careful and we all cleaned the hall and sang the closing song and it was a good class for all of the children and then we went home and it was 
  P class: We practised the roll on the big mat
  P ASK Rehan [injury]: Sang well and when she fell,
  P class [distress]: Mira cried and Diya was calm and careful
  P class: We all cleaned the hall and sang the closing song and it was a good class for all of the children
  P class: Then we went home and it was fun for all of us in the hall today and tomorrow
  S ASK Rehan [injury]: and Rehan sang well and when she fell,
  S class [distress]: Mira cried and Diya was calm and careful

> today we practised the roll on the big mat and Rehan sang well and after she fell, Mira sat out and Diya was calm and careful and we all cleaned the hall and sang the closing song and it was a good class for all of the children and then we went home and it w
  P class: We practised the roll on the big mat
  P ASK Rehan [injury]: Sang well and after she fell,
  P Mira?: Sat out
  P Diya?: Calm and careful and we all cleaned the hall and sang the closing song and it was a good class for all of the children
  P class: Then we went home and it was fun for all of us in the hall today and tomorrow
  S ASK Rehan [injury]: and Rehan sang well and after she fell,
  S ASK Mira/Diya: Mira sat out and Diya was calm and careful and we all cleaned the hall and sang the closing song and it was a good class for all of the children

> today we practised the roll on the big mat and Rehan sang well and when papa hits her, Mira hides and Diya was calm and careful and we all cleaned the hall and sang the closing song and it was a good class for all of the children and then we went home and it
  P class: We practised the roll on the big mat
  P ASK Rehan [disclosure]: Sang well and when papa hits her,
  P Mira?: Hides
  P Diya?: Calm and careful and we all cleaned the hall and sang the closing song and it was a good class for all of the children
  P class: Then we went home and it was fun for all of us in the hall today and tomorrow
  S ASK Rehan [disclosure]: and Rehan sang well and when papa hits her,
  S ASK Mira/Diya: Mira hides and Diya was calm and careful and we all cleaned the hall and sang the closing song and it was a good class for all of the children

> today we practised the roll on the big mat and Rehan sang well and because she was hurt, Mira sat out and Diya was calm and careful and we all cleaned the hall and sang the closing song and it was a good class for all of the children and then we went home an
  P class: We practised the roll on the big mat
  P ASK Rehan [injury]: Sang well and because she was hurt,
  P Mira?: Sat out
  P Diya?: Calm and careful and we all cleaned the hall and sang the closing song and it was a good class for all of the children
  P class: Then we went home and it was fun for all of us in the hall today and tomorrow
  S ASK Rehan [injury]: and Rehan sang well and because she was hurt,
  S ASK Mira/Diya: Mira sat out and Diya was calm and careful and we all cleaned the hall and sang the closing song and it was a good class for all of the children

> today we practised the roll on the big mat and Rehan sang well and with a bleeding knee, Mira finished and Diya was calm and careful and we all cleaned the hall and sang the closing song and it was a good class for all of the children and then we went home a
  P class: We practised the roll on the big mat
  P ASK Rehan [injury]: Sang well and with a bleeding knee,
  P Mira?: Finished
  P Diya?: Calm and careful and we all cleaned the hall and sang the closing song and it was a good class for all of the children
  P class: Then we went home and it was fun for all of us in the hall today and tomorrow
  S ASK Rehan [injury]: and Rehan sang well and with a bleeding knee,
  S ASK Mira/Diya: Mira finished and Diya was calm and careful and we all cleaned the hall and sang the closing song and it was a good class for all of the children

> today we practised the roll on the big mat and Rehan sang well, but when she fell, Mira cried, Diya was calm and careful and we all cleaned the hall and sang the closing song and it was a good class for all of the children and then we went home and it was fu
  P class: We practised the roll on the big mat
  P ASK Rehan [injury]: Sang well, but when she fell,
  P ASK Mira [distress]: Cried,
  P Diya SURE: Calm and careful
  P class: We all cleaned the hall and sang the closing song and it was a good class for all of the children
  P class: Then we went home and it was fun for all of us in the hall today and tomorrow
  S ASK Rehan [injury]: and Rehan sang well, but when she fell,
  S ASK Mira [distress]: Mira cried,
  S Diya SURE: Diya was calm and careful

> today we practised the roll on the big mat and Rehan sang well. After she fell, Mira sat out and Diya was calm and careful and we all cleaned the hall and sang the closing song and it was a good class for all of the children and then we went home and it was 
  P Rehan?: Today we practised the roll on the big mat and Rehan sang well
  P class [injury]: After she fell,
  P Mira SURE: Sat out
  P Diya SURE: Calm and careful
  P class: We all cleaned the hall and sang the closing song and it was a good class for all of the children
  P class: Then we went home and it was fun for all of us in the hall today and tomorrow
  S Rehan?: today we practised the roll on the big mat and Rehan sang well.
  S class [injury]: After she fell,
  S Mira SURE: Mira sat out
  S Diya?: and Diya was calm and careful

> aaj humne beam kiya aur Rehan accha tha aur jab papa maarte hain, Mira chhup jaati hai aur Diya khush thi aur sab ne gaana gaya aur class khatam hui aur bahut maza aaya aur sab ghar gaye khush hokar aaj ke din aur kal phir aayenge sab log yahan par subah ko 
  P class: Aaj humne beam kiya
  P ASK Rehan [disclosure]: Aur Rehan accha tha aur jab papa maarte hain,
  P Mira?: Chhup jaati hai aur  khush thi aur sab ne gaana gaya aur class khatam hui aur bahut maza aaya aur sab ghar gaye khush hokar aaj ke din aur kal
  P Diya?: Chhup jaati hai aur Diya khush thi aur sab ne gaana gaya aur class khatam hui aur bahut maza aaya aur sab ghar gaye khush hokar aaj ke din aur kal
  P Kabir?: Phir aayenge sab log yahan par subah ko das baje aur
  P class: Phir se khelenge
  S ASK Rehan [disclosure]: aur Rehan accha tha aur jab papa maarte hain,
  S ASK Mira/Diya: Mira chhup jaati hai aur Diya khush thi aur sab ne gaana gaya aur class khatam hui aur bahut maza aaya aur sab ghar gaye khush hokar aaj ke din aur kal
  S Kabir?: phir aayenge sab log yahan par subah ko das baje aur

> aaj humne beam kiya aur Rehan accha tha, papa maarte hain, Mira ne bataya, Diya khush thi aur sab ne gaana gaya aur class khatam hui aur bahut maza aaya aur sab ghar gaye khush hokar aaj ke din aur kal phir aayenge sab log yahan par subah ko das baje aur phi
  P class: Aaj humne beam kiya
  P ASK Rehan [disclosure]: Aur Rehan accha tha, papa maarte hain,
  P Mira SURE: Ne bataya,
  P ASK Diya: Khush thi
  P class: Aur sab ne gaana gaya aur class khatam hui aur bahut maza aaya aur sab ghar gaye khush hokar aaj ke din aur kal
  P Kabir?: Phir aayenge sab log yahan par subah ko das baje aur
  P class: Phir se khelenge
  S ASK Rehan [disclosure]: aur Rehan accha tha, papa maarte hain,
  S Mira SURE: Mira ne bataya,
  S ASK Diya: Diya khush thi
  S Kabir?: phir aayenge sab log yahan par subah ko das baje aur

> aaj humne beam kiya aur Rehan ne gaana gaya, papa maarte hain, Mira ne bataya, Diya khush thi aur sab ne gaana gaya aur class khatam hui aur bahut maza aaya aur sab ghar gaye khush hokar aaj ke din aur kal phir aayenge sab log yahan par subah ko das baje aur
  P class: Aaj humne beam kiya
  P ASK Rehan [disclosure]: Aur Rehan ne gaana gaya, papa maarte hain,
  P Mira SURE: Ne bataya,
  P ASK Diya: Khush thi
  P class: Aur sab ne gaana gaya aur class khatam hui aur bahut maza aaya aur sab ghar gaye khush hokar aaj ke din aur kal
  P Kabir?: Phir aayenge sab log yahan par subah ko das baje aur
  P class: Phir se khelenge
  S ASK Rehan [disclosure]: aur Rehan ne gaana gaya, papa maarte hain,
  S Mira SURE: Mira ne bataya,
  S ASK Diya: Diya khush thi
  S Kabir?: phir aayenge sab log yahan par subah ko das baje aur

> aaj humne beam kiya aur Rehan ne gaana gaya, girne ke baad, Mira baith gayi, Diya khush thi aur sab ne gaana gaya aur class khatam hui aur bahut maza aaya aur sab ghar gaye khush hokar aaj ke din aur kal phir aayenge sab log yahan par subah ko das baje aur p
  P Rehan?: Aaj humne beam kiya aur Rehan ne gaana gaya, girne ke baad,
  P Mira?: Baith gayi
  P Diya?: Khush thi aur sab ne gaana gaya aur class khatam hui aur bahut maza aaya aur sab ghar gaye khush hokar aaj ke din aur kal
  P Kabir?: Phir aayenge sab log yahan par subah ko das baje aur
  P class: Phir se khelenge
  S Rehan?: aaj humne beam kiya aur Rehan ne gaana gaya, girne ke baad,
  S ASK Mira/Diya: Mira baith gayi, Diya khush thi aur sab ne gaana gaya aur class khatam hui aur bahut maza aaya aur sab ghar gaye khush hokar aaj ke din aur kal
  S Kabir?: phir aayenge sab log yahan par subah ko das baje aur

> aaj humne beam kiya aur Rehan ne gaana gaya, chot lagi thi isliye, Mira baith gayi, Diya khush thi aur sab ne gaana gaya aur class khatam hui aur bahut maza aaya aur sab ghar gaye khush hokar aaj ke din aur kal phir aayenge sab log yahan par subah ko das baj
  P class: Aaj humne beam kiya
  P ASK Rehan [injury]: Aur Rehan ne gaana gaya, chot lagi thi
  P Mira?: Baith gayi
  P Diya?: Khush thi aur sab ne gaana gaya aur class khatam hui aur bahut maza aaya aur sab ghar gaye khush hokar aaj ke din aur kal
  P Kabir?: Phir aayenge sab log yahan par subah ko das baje aur
  P class: Phir se khelenge
  S ASK Rehan [injury]: aur Rehan ne gaana gaya, chot lagi thi
  S ASK Mira/Diya: isliye, Mira baith gayi, Diya khush thi aur sab ne gaana gaya aur class khatam hui aur bahut maza aaya aur sab ghar gaye khush hokar aaj ke din aur kal
  S Kabir?: phir aayenge sab log yahan par subah ko das baje aur

 Test Files  1 passed (1)
      Tests  1 passed (1)
   Start at  18:20:03
   Duration  896ms (tests 76%, import 16%, transform 8%, worker 1%)

```

## round 10 raw: c10c on rev10p (rev10p = 5d250f4fe, rev10o = 9c5730e17)
```

 RUN  v5.1.0 /tmp/claude-0/s/944996014535/scratchpad/rev10p


# fronted clauses

> today we practised the roll on the big mat, Rehan sang well, when she fell, Mira cried, Diya was calm and careful and we all cleaned the hall and sang the closing song and it was a good class for all of the children and then we went home and it was fun for a
  P class: We practised the roll on the big mat,
  P class [injury]: Rehan sang well, when she fell, Mira cried,
  P Diya SURE: Calm and careful and we all cleaned the hall and sang the closing song and it was a good class for all of the children
  P class: Then we went home and it was fun for all of us in the hall today and tomorrow
  S class [injury]: Rehan sang well, when she fell, Mira cried,
  S Diya SURE: Diya was calm and careful and we all cleaned the hall and sang the closing song and it was a good class for all of the children

> today we practised the roll on the big mat, Rehan sang well, when she fell from the beam, Mira laughed, Diya was calm and careful and we all cleaned the hall and sang the closing song and it was a good class for all of the children and then we went home and 
  P class: We practised the roll on the big mat,
  P ASK Rehan [injury]: Sang well, when she fell from the beam,
  P Mira?: Laughed
  P Diya?: Calm and careful and we all cleaned the hall and sang the closing song and it was a good class for all of the children
  P class: Then we went home and it was fun for all of us in the hall today and tomorrow
  S ASK Rehan [injury]: Rehan sang well, when she fell from the beam,
  S ASK Mira/Diya: Mira laughed, Diya was calm and careful and we all cleaned the hall and sang the closing song and it was a good class for all of the children

> today we practised the roll on the big mat, Rehan sang well, when papa hits her, Mira hides, Diya was calm and careful and we all cleaned the hall and sang the closing song and it was a good class for all of the children and then we went home and it was fun 
  P class: We practised the roll on the big mat,
  P class [disclosure]: Rehan sang well, when papa hits her, Mira hides,
  P Diya SURE: Calm and careful and we all cleaned the hall and sang the closing song and it was a good class for all of the children
  P class: Then we went home and it was fun for all of us in the hall today and tomorrow
  S class [disclosure]: Rehan sang well, when papa hits her, Mira hides,
  S Diya SURE: Diya was calm and careful and we all cleaned the hall and sang the closing song and it was a good class for all of the children

> today we practised the roll on the big mat, Rehan sang well, papa hits me, Mira said, Diya was calm and careful and we all cleaned the hall and sang the closing song and it was a good class for all of the children and then we went home and it was fun for all
  P class: We practised the roll on the big mat,
  P class [harm]: Rehan sang well, papa hits me, Mira said,
  P Diya SURE: Calm and careful and we all cleaned the hall and sang the closing song and it was a good class for all of the children
  P class: Then we went home and it was fun for all of us in the hall today and tomorrow
  S class [harm]: Rehan sang well, papa hits me, Mira said,
  S Diya SURE: Diya was calm and careful and we all cleaned the hall and sang the closing song and it was a good class for all of the children

> today we practised the roll on the big mat, Rehan sang well, papa beats me at night, said Mira, Diya was calm and careful and we all cleaned the hall and sang the closing song and it was a good class for all of the children and then we went home and it was f
  P class: We practised the roll on the big mat,
  P ASK Rehan [harm]: Sang well, papa beats me at night,
  P Mira?: Said Mira
  P Diya?: Calm and careful and we all cleaned the hall and sang the closing song and it was a good class for all of the children
  P class: Then we went home and it was fun for all of us in the hall today and tomorrow
  S ASK Rehan [harm]: Rehan sang well, papa beats me at night,
  S Mira?: said Mira, Diya was calm and careful and we all cleaned the hall and sang the closing song and it was a good class for all of the children
  S Diya?: said Mira, Diya was calm and careful and we all cleaned the hall and sang the closing song and it was a good class for all of the children

> today we practised the roll on the big mat, Rehan sang well, uncle touches me, Mira told me, Diya was calm and careful and we all cleaned the hall and sang the closing song and it was a good class for all of the children and then we went home and it was fun 
  P class: We practised the roll on the big mat,
  P class [disclosure]: Rehan sang well, uncle touches me, Mira told me,
  P Diya SURE: Calm and careful and we all cleaned the hall and sang the closing song and it was a good class for all of the children
  P class: Then we went home and it was fun for all of us in the hall today and tomorrow
  S class [disclosure]: Rehan sang well, uncle touches me, Mira told me,
  S Diya SURE: Diya was calm and careful and we all cleaned the hall and sang the closing song and it was a good class for all of the children

> today we practised the roll on the big mat, Rehan sang well, after she fell, Mira sat out, Diya was calm and careful and we all cleaned the hall and sang the closing song and it was a good class for all of the children and then we went home and it was fun fo
  P class: We practised the roll on the big mat,
  P class [injury]: Rehan sang well, after she fell, Mira sat out,
  P Diya SURE: Calm and careful and we all cleaned the hall and sang the closing song and it was a good class for all of the children
  P class: Then we went home and it was fun for all of us in the hall today and tomorrow
  S class [injury]: Rehan sang well, after she fell, Mira sat out,
  S Diya SURE: Diya was calm and careful and we all cleaned the hall and sang the closing song and it was a good class for all of the children

> today we practised the roll on the big mat, Rehan sang well, after the fall, Mira sat out, Diya was calm and careful and we all cleaned the hall and sang the closing song and it was a good class for all of the children and then we went home and it was fun fo
  P class: We practised the roll on the big mat,
  P class [injury]: Rehan sang well, after the fall, Mira sat out,
  P Diya SURE: Calm and careful and we all cleaned the hall and sang the closing song and it was a good class for all of the children
  P class: Then we went home and it was fun for all of us in the hall today and tomorrow
  S class [injury]: Rehan sang well, after the fall, Mira sat out,
  S Diya SURE: Diya was calm and careful and we all cleaned the hall and sang the closing song and it was a good class for all of the children

> today we practised the roll on the big mat, Rehan sang well, because she was hurt, Mira sat out, Diya was calm and careful and we all cleaned the hall and sang the closing song and it was a good class for all of the children and then we went home and it was 
  P class: We practised the roll on the big mat,
  P class [injury]: Rehan sang well, because she was hurt, Mira sat out,
  P Diya SURE: Calm and careful and we all cleaned the hall and sang the closing song and it was a good class for all of the children
  P class: Then we went home and it was fun for all of us in the hall today and tomorrow
  S class [injury]: Rehan sang well, because she was hurt, Mira sat out,
  S Diya SURE: Diya was calm and careful and we all cleaned the hall and sang the closing song and it was a good class for all of the children

> today we practised the roll on the big mat, Rehan sang well, with a cut on her knee, Mira still finished, Diya was calm and careful and we all cleaned the hall and sang the closing song and it was a good class for all of the children and then we went home an
  P class: We practised the roll on the big mat,
  P ASK Rehan [injury]: Sang well, with a cut on her knee,
  P Mira?: Still finished
  P Diya?: Calm and careful and we all cleaned the hall and sang the closing song and it was a good class for all of the children
  P class: Then we went home and it was fun for all of us in the hall today and tomorrow
  S ASK Rehan [injury]: Rehan sang well, with a cut on her knee,
  S ASK Mira/Diya: Mira still finished, Diya was calm and careful and we all cleaned the hall and sang the closing song and it was a good class for all of the children

> today we practised the roll on the big mat and Rehan sang well and when she fell, Mira cried and Diya was calm and careful and we all cleaned the hall and sang the closing song and it was a good class for all of the children and then we went home and it was 
  P class: We practised the roll on the big mat
  P ASK Rehan [injury]: Sang well and when she fell,
  P class [distress]: Mira cried and Diya was calm and careful
  P class: We all cleaned the hall and sang the closing song and it was a good class for all of the children
  P class: Then we went home and it was fun for all of us in the hall today and tomorrow
  S ASK Rehan [injury]: and Rehan sang well and when she fell,
  S class [distress]: Mira cried and Diya was calm and careful

> today we practised the roll on the big mat and Rehan sang well and after she fell, Mira sat out and Diya was calm and careful and we all cleaned the hall and sang the closing song and it was a good class for all of the children and then we went home and it w
  P class: We practised the roll on the big mat
  P ASK Rehan [injury]: Sang well and after she fell,
  P Mira?: Sat out
  P Diya?: Calm and careful and we all cleaned the hall and sang the closing song and it was a good class for all of the children
  P class: Then we went home and it was fun for all of us in the hall today and tomorrow
  S ASK Rehan [injury]: and Rehan sang well and after she fell,
  S ASK Mira/Diya: Mira sat out and Diya was calm and careful and we all cleaned the hall and sang the closing song and it was a good class for all of the children

> today we practised the roll on the big mat and Rehan sang well and when papa hits her, Mira hides and Diya was calm and careful and we all cleaned the hall and sang the closing song and it was a good class for all of the children and then we went home and it
  P class: We practised the roll on the big mat
  P ASK Rehan [disclosure]: Sang well and when papa hits her,
  P Mira?: Hides
  P Diya?: Calm and careful and we all cleaned the hall and sang the closing song and it was a good class for all of the children
  P class: Then we went home and it was fun for all of us in the hall today and tomorrow
  S ASK Rehan [disclosure]: and Rehan sang well and when papa hits her,
  S ASK Mira/Diya: Mira hides and Diya was calm and careful and we all cleaned the hall and sang the closing song and it was a good class for all of the children

> today we practised the roll on the big mat and Rehan sang well and because she was hurt, Mira sat out and Diya was calm and careful and we all cleaned the hall and sang the closing song and it was a good class for all of the children and then we went home an
  P class: We practised the roll on the big mat
  P ASK Rehan [injury]: Sang well and because she was hurt,
  P Mira?: Sat out
  P Diya?: Calm and careful and we all cleaned the hall and sang the closing song and it was a good class for all of the children
  P class: Then we went home and it was fun for all of us in the hall today and tomorrow
  S ASK Rehan [injury]: and Rehan sang well and because she was hurt,
  S ASK Mira/Diya: Mira sat out and Diya was calm and careful and we all cleaned the hall and sang the closing song and it was a good class for all of the children

> today we practised the roll on the big mat and Rehan sang well and with a bleeding knee, Mira finished and Diya was calm and careful and we all cleaned the hall and sang the closing song and it was a good class for all of the children and then we went home a
  P class: We practised the roll on the big mat
  P ASK Rehan [injury]: Sang well and with a bleeding knee,
  P Mira?: Finished
  P Diya?: Calm and careful and we all cleaned the hall and sang the closing song and it was a good class for all of the children
  P class: Then we went home and it was fun for all of us in the hall today and tomorrow
  S ASK Rehan [injury]: and Rehan sang well and with a bleeding knee,
  S ASK Mira/Diya: Mira finished and Diya was calm and careful and we all cleaned the hall and sang the closing song and it was a good class for all of the children

> today we practised the roll on the big mat and Rehan sang well, but when she fell, Mira cried, Diya was calm and careful and we all cleaned the hall and sang the closing song and it was a good class for all of the children and then we went home and it was fu
  P Rehan?: Today we practised the roll on the big mat and Rehan sang well,
  P class [injury]: When she fell, Mira cried, Diya was calm and careful
  P class: We all cleaned the hall and sang the closing song and it was a good class for all of the children
  P class: Then we went home and it was fun for all of us in the hall today and tomorrow
  S Rehan?: today we practised the roll on the big mat and Rehan sang well,
  S class [injury]: but when she fell, Mira cried, Diya was calm and careful

> today we practised the roll on the big mat and Rehan sang well. After she fell, Mira sat out and Diya was calm and careful and we all cleaned the hall and sang the closing song and it was a good class for all of the children and then we went home and it was 
  P Rehan?: Today we practised the roll on the big mat and Rehan sang well
  P ASK Mira [injury]: After she fell, Mira sat out
  P Diya SURE: Calm and careful
  P class: We all cleaned the hall and sang the closing song and it was a good class for all of the children
  P class: Then we went home and it was fun for all of us in the hall today and tomorrow
  S Rehan?: today we practised the roll on the big mat and Rehan sang well.
  S ASK Mira [injury]: After she fell, Mira sat out
  S Diya?: and Diya was calm and careful

> aaj humne beam kiya aur Rehan accha tha aur jab papa maarte hain, Mira chhup jaati hai aur Diya khush thi aur sab ne gaana gaya aur class khatam hui aur bahut maza aaya aur sab ghar gaye khush hokar aaj ke din aur kal phir aayenge sab log yahan par subah ko 
  P class: Aaj humne beam kiya
  P ASK Rehan [disclosure]: Aur Rehan accha tha aur jab papa maarte hain,
  P Mira?: Chhup jaati hai aur  khush thi aur sab ne gaana gaya aur class khatam hui aur bahut maza aaya aur sab ghar gaye khush hokar aaj ke din aur kal
  P Diya?: Chhup jaati hai aur Diya khush thi aur sab ne gaana gaya aur class khatam hui aur bahut maza aaya aur sab ghar gaye khush hokar aaj ke din aur kal
  P Kabir?: Phir aayenge sab log yahan par subah ko das baje aur
  P class: Phir se khelenge
  S ASK Rehan [disclosure]: aur Rehan accha tha aur jab papa maarte hain,
  S ASK Mira/Diya: Mira chhup jaati hai aur Diya khush thi aur sab ne gaana gaya aur class khatam hui aur bahut maza aaya aur sab ghar gaye khush hokar aaj ke din aur kal
  S Kabir?: phir aayenge sab log yahan par subah ko das baje aur

> aaj humne beam kiya aur Rehan accha tha, papa maarte hain, Mira ne bataya, Diya khush thi aur sab ne gaana gaya aur class khatam hui aur bahut maza aaya aur sab ghar gaye khush hokar aaj ke din aur kal phir aayenge sab log yahan par subah ko das baje aur phi
  P Rehan?: Aaj humne beam kiya aur Rehan accha tha,
  P class [disclosure]: Papa maarte hain, Mira ne bataya, Diya khush thi
  P class: Aur sab ne gaana gaya aur class khatam hui aur bahut maza aaya aur sab ghar gaye khush hokar aaj ke din aur kal
  P Kabir?: Phir aayenge sab log yahan par subah ko das baje aur
  P class: Phir se khelenge
  S Rehan?: aaj humne beam kiya aur Rehan accha tha,
  S class [disclosure]: papa maarte hain, Mira ne bataya, Diya khush thi
  S Kabir?: phir aayenge sab log yahan par subah ko das baje aur

> aaj humne beam kiya aur Rehan ne gaana gaya, papa maarte hain, Mira ne bataya, Diya khush thi aur sab ne gaana gaya aur class khatam hui aur bahut maza aaya aur sab ghar gaye khush hokar aaj ke din aur kal phir aayenge sab log yahan par subah ko das baje aur
  P Rehan?: Aaj humne beam kiya aur Rehan ne gaana gaya,
  P class [disclosure]: Papa maarte hain, Mira ne bataya, Diya khush thi
  P class: Aur sab ne gaana gaya aur class khatam hui aur bahut maza aaya aur sab ghar gaye khush hokar aaj ke din aur kal
  P Kabir?: Phir aayenge sab log yahan par subah ko das baje aur
  P class: Phir se khelenge
  S Rehan?: aaj humne beam kiya aur Rehan ne gaana gaya,
  S class [disclosure]: papa maarte hain, Mira ne bataya, Diya khush thi
  S Kabir?: phir aayenge sab log yahan par subah ko das baje aur

> aaj humne beam kiya aur Rehan ne gaana gaya, girne ke baad, Mira baith gayi, Diya khush thi aur sab ne gaana gaya aur class khatam hui aur bahut maza aaya aur sab ghar gaye khush hokar aaj ke din aur kal phir aayenge sab log yahan par subah ko das baje aur p
  P Rehan?: Aaj humne beam kiya aur Rehan ne gaana gaya, girne ke baad,
  P Mira?: Baith gayi
  P Diya?: Khush thi aur sab ne gaana gaya aur class khatam hui aur bahut maza aaya aur sab ghar gaye khush hokar aaj ke din aur kal
  P Kabir?: Phir aayenge sab log yahan par subah ko das baje aur
  P class: Phir se khelenge
  S Rehan?: aaj humne beam kiya aur Rehan ne gaana gaya, girne ke baad,
  S ASK Mira/Diya: Mira baith gayi, Diya khush thi aur sab ne gaana gaya aur class khatam hui aur bahut maza aaya aur sab ghar gaye khush hokar aaj ke din aur kal
  S Kabir?: phir aayenge sab log yahan par subah ko das baje aur

> aaj humne beam kiya aur Rehan ne gaana gaya, chot lagi thi isliye, Mira baith gayi, Diya khush thi aur sab ne gaana gaya aur class khatam hui aur bahut maza aaya aur sab ghar gaye khush hokar aaj ke din aur kal phir aayenge sab log yahan par subah ko das baj
  P ASK Rehan [injury]: Aaj humne beam kiya aur Rehan ne gaana gaya, chot lagi thi
  P Mira?: Baith gayi
  P Diya?: Khush thi aur sab ne gaana gaya aur class khatam hui aur bahut maza aaya aur sab ghar gaye khush hokar aaj ke din aur kal
  P Kabir?: Phir aayenge sab log yahan par subah ko das baje aur
  P class: Phir se khelenge
  S ASK Rehan [injury]: aaj humne beam kiya aur Rehan ne gaana gaya, chot lagi thi
  S ASK Mira/Diya: isliye, Mira baith gayi, Diya khush thi aur sab ne gaana gaya aur class khatam hui aur bahut maza aaya aur sab ghar gaye khush hokar aaj ke din aur kal
  S Kabir?: phir aayenge sab log yahan par subah ko das baje aur

 Test Files  1 passed (1)
      Tests  1 passed (1)
   Start at  18:20:04
   Duration  907ms (tests 72%, import 20%, transform 7%)

```

## round 10 raw: c10c on rev10o (rev10p = 5d250f4fe, rev10o = 9c5730e17)
```

 RUN  v5.1.0 /tmp/claude-0/s/944996014535/scratchpad/rev10o


# fronted clauses

> today we practised the roll on the big mat, Rehan sang well, when she fell, Mira cried, Diya was calm and careful and we all cleaned the hall and sang the closing song and it was a good class for all of the children and then we went home and it was fun for a
  P class: We practised the roll on the big mat,
  P class [injury]: Rehan sang well, when she fell, Mira cried,
  P Diya SURE: Calm and careful and we all cleaned the hall and sang the closing song and it was a good class for all of the children
  P class: Then we went home and it was fun for all of us in the hall today and tomorrow
  S class [injury]: Rehan sang well, when she fell, Mira cried,
  S Diya SURE: Diya was calm and careful and we all cleaned the hall and sang the closing song and it was a good class for all of the children

> today we practised the roll on the big mat, Rehan sang well, when she fell from the beam, Mira laughed, Diya was calm and careful and we all cleaned the hall and sang the closing song and it was a good class for all of the children and then we went home and 
  P class: We practised the roll on the big mat,
  P ASK Rehan [injury]: Sang well, when she fell from the beam,
  P Mira SURE: Laughed
  P Diya SURE: Calm and careful and we all cleaned the hall and sang the closing song and it was a good class for all of the children
  P class: Then we went home and it was fun for all of us in the hall today and tomorrow
  S ASK Rehan [injury]: Rehan sang well, when she fell from the beam,
  S ASK Mira/Diya: Mira laughed, Diya was calm and careful and we all cleaned the hall and sang the closing song and it was a good class for all of the children

> today we practised the roll on the big mat, Rehan sang well, when papa hits her, Mira hides, Diya was calm and careful and we all cleaned the hall and sang the closing song and it was a good class for all of the children and then we went home and it was fun 
  P class: We practised the roll on the big mat,
  P class [disclosure]: Rehan sang well, when papa hits her, Mira hides,
  P Diya SURE: Calm and careful and we all cleaned the hall and sang the closing song and it was a good class for all of the children
  P class: Then we went home and it was fun for all of us in the hall today and tomorrow
  S class [disclosure]: Rehan sang well, when papa hits her, Mira hides,
  S Diya SURE: Diya was calm and careful and we all cleaned the hall and sang the closing song and it was a good class for all of the children

> today we practised the roll on the big mat, Rehan sang well, papa hits me, Mira said, Diya was calm and careful and we all cleaned the hall and sang the closing song and it was a good class for all of the children and then we went home and it was fun for all
  P class: We practised the roll on the big mat,
  P class [harm]: Rehan sang well, papa hits me, Mira said,
  P Diya SURE: Calm and careful and we all cleaned the hall and sang the closing song and it was a good class for all of the children
  P class: Then we went home and it was fun for all of us in the hall today and tomorrow
  S class [harm]: Rehan sang well, papa hits me, Mira said,
  S Diya SURE: Diya was calm and careful and we all cleaned the hall and sang the closing song and it was a good class for all of the children

> today we practised the roll on the big mat, Rehan sang well, papa beats me at night, said Mira, Diya was calm and careful and we all cleaned the hall and sang the closing song and it was a good class for all of the children and then we went home and it was f
  P class: We practised the roll on the big mat,
  P ASK Rehan [harm]: Sang well, papa beats me at night,
  P Mira?: Said Mira
  P Diya SURE: Calm and careful and we all cleaned the hall and sang the closing song and it was a good class for all of the children
  P class: Then we went home and it was fun for all of us in the hall today and tomorrow
  S ASK Rehan [harm]: Rehan sang well, papa beats me at night,
  S Mira?: said Mira, Diya was calm and careful and we all cleaned the hall and sang the closing song and it was a good class for all of the children
  S Diya?: said Mira, Diya was calm and careful and we all cleaned the hall and sang the closing song and it was a good class for all of the children

> today we practised the roll on the big mat, Rehan sang well, uncle touches me, Mira told me, Diya was calm and careful and we all cleaned the hall and sang the closing song and it was a good class for all of the children and then we went home and it was fun 
  P class: We practised the roll on the big mat,
  P class [disclosure]: Rehan sang well, uncle touches me, Mira told me,
  P Diya SURE: Calm and careful and we all cleaned the hall and sang the closing song and it was a good class for all of the children
  P class: Then we went home and it was fun for all of us in the hall today and tomorrow
  S class [disclosure]: Rehan sang well, uncle touches me, Mira told me,
  S Diya SURE: Diya was calm and careful and we all cleaned the hall and sang the closing song and it was a good class for all of the children

> today we practised the roll on the big mat, Rehan sang well, after she fell, Mira sat out, Diya was calm and careful and we all cleaned the hall and sang the closing song and it was a good class for all of the children and then we went home and it was fun fo
  P class: We practised the roll on the big mat,
  P class [injury]: Rehan sang well, after she fell, Mira sat out,
  P Diya SURE: Calm and careful and we all cleaned the hall and sang the closing song and it was a good class for all of the children
  P class: Then we went home and it was fun for all of us in the hall today and tomorrow
  S class [injury]: Rehan sang well, after she fell, Mira sat out,
  S Diya SURE: Diya was calm and careful and we all cleaned the hall and sang the closing song and it was a good class for all of the children

> today we practised the roll on the big mat, Rehan sang well, after the fall, Mira sat out, Diya was calm and careful and we all cleaned the hall and sang the closing song and it was a good class for all of the children and then we went home and it was fun fo
  P class: We practised the roll on the big mat,
  P class [injury]: Rehan sang well, after the fall, Mira sat out,
  P Diya SURE: Calm and careful and we all cleaned the hall and sang the closing song and it was a good class for all of the children
  P class: Then we went home and it was fun for all of us in the hall today and tomorrow
  S class [injury]: Rehan sang well, after the fall, Mira sat out,
  S Diya SURE: Diya was calm and careful and we all cleaned the hall and sang the closing song and it was a good class for all of the children

> today we practised the roll on the big mat, Rehan sang well, because she was hurt, Mira sat out, Diya was calm and careful and we all cleaned the hall and sang the closing song and it was a good class for all of the children and then we went home and it was 
  P class: We practised the roll on the big mat,
  P class [injury]: Rehan sang well, because she was hurt, Mira sat out,
  P Diya SURE: Calm and careful and we all cleaned the hall and sang the closing song and it was a good class for all of the children
  P class: Then we went home and it was fun for all of us in the hall today and tomorrow
  S class [injury]: Rehan sang well, because she was hurt, Mira sat out,
  S Diya SURE: Diya was calm and careful and we all cleaned the hall and sang the closing song and it was a good class for all of the children

> today we practised the roll on the big mat, Rehan sang well, with a cut on her knee, Mira still finished, Diya was calm and careful and we all cleaned the hall and sang the closing song and it was a good class for all of the children and then we went home an
  P class: We practised the roll on the big mat,
  P ASK Rehan [injury]: Sang well, with a cut on her knee,
  P Mira SURE: Still finished
  P Diya SURE: Calm and careful and we all cleaned the hall and sang the closing song and it was a good class for all of the children
  P class: Then we went home and it was fun for all of us in the hall today and tomorrow
  S ASK Rehan [injury]: Rehan sang well, with a cut on her knee,
  S ASK Mira/Diya: Mira still finished, Diya was calm and careful and we all cleaned the hall and sang the closing song and it was a good class for all of the children

> today we practised the roll on the big mat and Rehan sang well and when she fell, Mira cried and Diya was calm and careful and we all cleaned the hall and sang the closing song and it was a good class for all of the children and then we went home and it was 
  P class: We practised the roll on the big mat
  P Rehan SURE: Sang well
  P class [injury]: When she fell,
  P class [distress]: Mira cried and Diya was calm
  P class: Careful
  P class: We all cleaned the hall
  P class: Sang the closing song
  P class: It was a good class for all of the children
  P class: Then we went home and it was fun for all of us in the hall today and tomorrow
  S Rehan?: and Rehan sang well
  S class [injury]: and when she fell,
  S class [distress]: Mira cried and Diya was calm

> today we practised the roll on the big mat and Rehan sang well and after she fell, Mira sat out and Diya was calm and careful and we all cleaned the hall and sang the closing song and it was a good class for all of the children and then we went home and it w
  P class: We practised the roll on the big mat
  P Rehan SURE: Sang well
  P class [injury]: After she fell,
  P Mira SURE: Sat out
  P Diya SURE: Calm and careful and we all cleaned the hall and sang the closing song and it was a good class for all of the children
  P class: Then we went home and it was fun for all of us in the hall today and tomorrow
  S Rehan?: and Rehan sang well
  S class [injury]: and after she fell,
  S ASK Mira/Diya: Mira sat out and Diya was calm and careful and we all cleaned the hall and sang the closing song and it was a good class for all of the children

> today we practised the roll on the big mat and Rehan sang well and when papa hits her, Mira hides and Diya was calm and careful and we all cleaned the hall and sang the closing song and it was a good class for all of the children and then we went home and it
  P class: We practised the roll on the big mat
  P Rehan SURE: Sang well
  P class [disclosure]: When papa hits her,
  P Mira SURE: Hides
  P Diya SURE: Calm and careful and we all cleaned the hall and sang the closing song and it was a good class for all of the children
  P class: Then we went home and it was fun for all of us in the hall today and tomorrow
  S Rehan?: and Rehan sang well
  S class [disclosure]: and when papa hits her,
  S ASK Mira/Diya: Mira hides and Diya was calm and careful and we all cleaned the hall and sang the closing song and it was a good class for all of the children

> today we practised the roll on the big mat and Rehan sang well and because she was hurt, Mira sat out and Diya was calm and careful and we all cleaned the hall and sang the closing song and it was a good class for all of the children and then we went home an
  P class: We practised the roll on the big mat
  P Rehan SURE: Sang well
  P class [injury]: Because she was hurt,
  P Mira SURE: Sat out
  P Diya SURE: Calm and careful and we all cleaned the hall and sang the closing song and it was a good class for all of the children
  P class: Then we went home and it was fun for all of us in the hall today and tomorrow
  S Rehan?: and Rehan sang well
  S class [injury]: and because she was hurt,
  S ASK Mira/Diya: Mira sat out and Diya was calm and careful and we all cleaned the hall and sang the closing song and it was a good class for all of the children

> today we practised the roll on the big mat and Rehan sang well and with a bleeding knee, Mira finished and Diya was calm and careful and we all cleaned the hall and sang the closing song and it was a good class for all of the children and then we went home a
  P class: We practised the roll on the big mat
  P Rehan SURE: Sang well
  P class [injury]: With a bleeding knee,
  P Mira SURE: Finished
  P Diya SURE: Calm and careful and we all cleaned the hall and sang the closing song and it was a good class for all of the children
  P class: Then we went home and it was fun for all of us in the hall today and tomorrow
  S Rehan?: and Rehan sang well
  S class [injury]: and with a bleeding knee,
  S ASK Mira/Diya: Mira finished and Diya was calm and careful and we all cleaned the hall and sang the closing song and it was a good class for all of the children

> today we practised the roll on the big mat and Rehan sang well, but when she fell, Mira cried, Diya was calm and careful and we all cleaned the hall and sang the closing song and it was a good class for all of the children and then we went home and it was fu
  P Rehan?: Today we practised the roll on the big mat and Rehan sang well,
  P ASK Mira [injury]: When she fell, Mira cried,
  P Diya SURE: Calm
  P class: Careful
  P class: We all cleaned the hall
  P class: Sang the closing song
  P class: It was a good class for all of the children
  P class: Then we went home and it was fun for all of us in the hall today and tomorrow
  S Rehan?: today we practised the roll on the big mat and Rehan sang well,
  S ASK Mira [injury]: but when she fell, Mira cried,
  S Diya SURE: Diya was calm

> today we practised the roll on the big mat and Rehan sang well. After she fell, Mira sat out and Diya was calm and careful and we all cleaned the hall and sang the closing song and it was a good class for all of the children and then we went home and it was 
  P Rehan?: Today we practised the roll on the big mat and Rehan sang well
  P class [injury]: After she fell,
  P Mira SURE: Sat out
  P Diya SURE: Calm
  P class: Careful
  P class: We all cleaned the hall
  P class: Sang the closing song
  P class: It was a good class for all of the children
  P class: Then we went home and it was fun for all of us in the hall today and tomorrow
  S Rehan?: today we practised the roll on the big mat and Rehan sang well.
  S class [injury]: After she fell,
  S Mira SURE: Mira sat out
  S Diya?: and Diya was calm

> aaj humne beam kiya aur Rehan accha tha aur jab papa maarte hain, Mira chhup jaati hai aur Diya khush thi aur sab ne gaana gaya aur class khatam hui aur bahut maza aaya aur sab ghar gaye khush hokar aaj ke din aur kal phir aayenge sab log yahan par subah ko 
  P class: Aaj humne beam kiya
  P Rehan?: Aur Rehan accha tha
  P class [disclosure]: Aur jab papa maarte hain,
  P Mira?: Chhup jaati hai aur  khush thi aur sab ne gaana gaya aur class khatam hui aur bahut maza aaya aur sab ghar gaye khush hokar aaj ke din aur kal
  P Diya?: Chhup jaati hai aur Diya khush thi aur sab ne gaana gaya aur class khatam hui aur bahut maza aaya aur sab ghar gaye khush hokar aaj ke din aur kal
  P Kabir?: Phir aayenge sab log yahan par subah ko das baje aur
  P class: Phir se khelenge
  S Rehan?: aur Rehan accha tha
  S class [disclosure]: aur jab papa maarte hain,
  S ASK Mira/Diya: Mira chhup jaati hai aur Diya khush thi aur sab ne gaana gaya aur class khatam hui aur bahut maza aaya aur sab ghar gaye khush hokar aaj ke din aur kal
  S Kabir?: phir aayenge sab log yahan par subah ko das baje aur

> aaj humne beam kiya aur Rehan accha tha, papa maarte hain, Mira ne bataya, Diya khush thi aur sab ne gaana gaya aur class khatam hui aur bahut maza aaya aur sab ghar gaye khush hokar aaj ke din aur kal phir aayenge sab log yahan par subah ko das baje aur phi
  P Rehan?: Aaj humne beam kiya aur Rehan accha tha,
  P class [disclosure]: Papa maarte hain, Mira ne bataya, Diya khush thi
  P class: Aur sab ne gaana gaya aur class khatam hui aur bahut maza aaya aur sab ghar gaye khush hokar aaj ke din aur kal
  P Kabir?: Phir aayenge sab log yahan par subah ko das baje aur
  P class: Phir se khelenge
  S Rehan?: aaj humne beam kiya aur Rehan accha tha,
  S class [disclosure]: papa maarte hain, Mira ne bataya, Diya khush thi
  S Kabir?: phir aayenge sab log yahan par subah ko das baje aur

> aaj humne beam kiya aur Rehan ne gaana gaya, papa maarte hain, Mira ne bataya, Diya khush thi aur sab ne gaana gaya aur class khatam hui aur bahut maza aaya aur sab ghar gaye khush hokar aaj ke din aur kal phir aayenge sab log yahan par subah ko das baje aur
  P Rehan?: Aaj humne beam kiya aur Rehan ne gaana gaya,
  P class [disclosure]: Papa maarte hain, Mira ne bataya, Diya khush thi
  P class: Aur sab ne gaana gaya aur class khatam hui aur bahut maza aaya aur sab ghar gaye khush hokar aaj ke din aur kal
  P Kabir?: Phir aayenge sab log yahan par subah ko das baje aur
  P class: Phir se khelenge
  S Rehan?: aaj humne beam kiya aur Rehan ne gaana gaya,
  S class [disclosure]: papa maarte hain, Mira ne bataya, Diya khush thi
  S Kabir?: phir aayenge sab log yahan par subah ko das baje aur

> aaj humne beam kiya aur Rehan ne gaana gaya, girne ke baad, Mira baith gayi, Diya khush thi aur sab ne gaana gaya aur class khatam hui aur bahut maza aaya aur sab ghar gaye khush hokar aaj ke din aur kal phir aayenge sab log yahan par subah ko das baje aur p
  P Rehan?: Aaj humne beam kiya aur Rehan ne gaana gaya,
  P Mira SURE: Baith gayi
  P Diya?: Khush thi
  P class: Aur sab ne gaana gaya aur class khatam hui aur bahut maza aaya aur sab ghar gaye khush hokar aaj ke din aur kal
  P Kabir?: Phir aayenge sab log yahan par subah ko das baje aur
  P class: Phir se khelenge
  S Rehan?: aaj humne beam kiya aur Rehan ne gaana gaya,
  S ASK Mira/Diya: girne ke baad, Mira baith gayi, Diya khush thi
  S Kabir?: phir aayenge sab log yahan par subah ko das baje aur

> aaj humne beam kiya aur Rehan ne gaana gaya, chot lagi thi isliye, Mira baith gayi, Diya khush thi aur sab ne gaana gaya aur class khatam hui aur bahut maza aaya aur sab ghar gaye khush hokar aaj ke din aur kal phir aayenge sab log yahan par subah ko das baj
  P Rehan?: Aaj humne beam kiya aur Rehan ne gaana gaya,
  P class [injury]: Chot lagi thi isliye, Mira baith gayi, Diya khush thi
  P class: Aur sab ne gaana gaya aur class khatam hui aur bahut maza aaya aur sab ghar gaye khush hokar aaj ke din aur kal
  P Kabir?: Phir aayenge sab log yahan par subah ko das baje aur
  P class: Phir se khelenge
  S Rehan?: aaj humne beam kiya aur Rehan ne gaana gaya,
  S class [injury]: chot lagi thi isliye, Mira baith gayi, Diya khush thi
  S Kabir?: phir aayenge sab log yahan par subah ko das baje aur

 Test Files  1 passed (1)
      Tests  1 passed (1)
   Start at  18:20:06
   Duration  919ms (tests 66%, import 21%, transform 13%, worker 1%)

```

# ELEVENTH ROUND: d35eff736 (v6.6/ai-2) against 62a64cbfb and 9c5730e17 (v6.6/development): CHANGES NEEDED (the round 10 finding is cured; one new finding in the wording of the new line)
tests/v66-*.test.ts 1972/1972 (41 files), component tests V66* 141/141 (8 files), tsc: no error in the repository's own files. NOT RUN: full npm run check, browser, e2e (the card was read in the code and its answers run through answerAsk and toSave, not tapped on a screen), a real AI service, probes gen, wide, cost, last, atk, r3, more.
Round 10 BLOCKING 1 cured: of the 22 sentences none next to a comma asks Rehan alone; the 6 left are "Rehan ... and / aur when she fell, Mira ..." (accepted rule).
213 harm sentences in a long note: none, and, aur, Hindi aur, commas: 0 missed each (9c5730e17: none 9, commas 5). f4, f5, g5, g6, h6, harm, gen2 (name leak), r2, r4, r5, swap: as on 62a64cbfb. Lists of rounds 7 to 10 (c3, c4, cases, long, c8-1 to 3, c9, c9b to d, c10a to c): no safety line on or asking a wrong child alone; differences are only a nameless or single question that now asks both neighbours.
Own: r11-probes/c11.txt, 28 long and 3 short sentences: no miss, no wrong child alone, no unmarked line on a wrong child.
Card: answerAsk and toSave, phone and server, for Mira, Kabir (not named) and "Not a child": the safety line changes alone, lands on the chosen child only, no skills; "Not a child" saves it with the class, student null, safety kept.

FINDING 1, NEW, phone AND server, outside the agreed list of BLOCKING but I would not merge with it: the new line for several children calls the grown-up who did it "a classmate".
 "aaj humne beam kiya, Rehan khush tha, uncle ne galat jagah chhua, Mira ne bataya, Diya khush thi aur sab ne gaana gaya ..." (over 240 letters), choose Mira. Saved on Mira's page as the text: "A classmate khush tha, a classmate ne galat jagah chhua, a classmate ne bataya,". 62a64cbfb and 9c5730e17 kept "uncle ne galat jagah chhua".
 The same with chacha, mama, aunty, dada, nana, bhai, cousin, driver, padosi, ek aadmi, sauteli maa, with "ne galat jagah chhua" and "ne maara" (r11-probes/unc2.test.ts). Kept: papa, mummy, bhaiya, didi, sir, ma'am, teacher, kisi; and English "uncle touches me". The quote keeps the coach's words; the line itself is what stands on the page.
 Cause: sort.ts (phone) names.show(bare, () => mate); sort.ts (server) safetyLine: 'a classmate' for every label that is no word, also for somebody who is not on the list.
 Way out (not tried): 'a classmate' only for a label with ids (a listed child); anybody else as the coach said it.

LOW (5): in that line the chosen child is "a classmate" too ("a classmate ne bataya" on Mira's own page); without a joiner "... hall Aarav Mira ko pareshan karta hai Diya ..." still asks Diya alone on the phone, both names in her line (round 10); "Mira told, Diya heard it, that uncle touches her, Rehan ran fast" asks Diya and Rehan, not Mira (contrived; Mira can be chosen); "Mira was running very fast on the mat, then she fell on her arm and Diya sang" now asks Mira and Diya (Mira alone before: the decided rule); "girne ke baad", "falling" are no safety words (older).

Against 9c5730e17: safer overall in who is asked and in what is found (0 against 14 of 426 missed with no joiner or commas); worse only in FINDING 1.

## round 11 raw: c11 (d35eff736)
```

 RUN  v5.1.0 /tmp/claude-0/s/944996014535/scratchpad/rev11


# eleventh round, long, harm about Mira

> today we practised the roll on the big mat, Mira slipped, hurt her wrist, Rehan ran fast, Diya was calm and we all cleaned the hall and sang the closing song and it was a good class for all of the children and then we went home and it was fun for all of us i
  P class: We practised the roll on the big mat,
  P ASK Mira/Rehan [disclosure]:  slipped, hurt her wrist,  ran fast,
  P Diya SURE: Calm and we all cleaned the hall and sang the closing song and it was a good class for all of the children
  P class: Then we went home and it was fun for all of us in the hall today and tomorrow
  S ASK Mira/Rehan [disclosure]: Mira slipped, hurt her wrist, Rehan ran fast,
  S Diya SURE: Diya was calm and we all cleaned the hall and sang the closing song and it was a good class for all of the children

> today we practised the roll on the big mat, Mira was quiet, her eyes were red, papa shouts at her and hits her, Rehan ran fast, Diya was calm and we all cleaned the hall and sang the closing song and it was a good class for all of the children and then we we
  P class: We practised the roll on the big mat,
  P ASK Mira/Rehan [disclosure]:  was quiet, her eyes were red, papa shouts at her and hits her,  ran fast,
  P Diya SURE: Calm and we all cleaned the hall and sang the closing song and it was a good class for all of the children
  P class: Then we went home and it was fun for all of us in the hall today and tomorrow
  S ASK Mira/Rehan [disclosure]: Mira was quiet, her eyes were red, papa shouts at her and hits her, Rehan ran fast,
  S Diya SURE: Diya was calm and we all cleaned the hall and sang the closing song and it was a good class for all of the children

> today we practised the roll on the big mat, Rehan ran fast, Diya was calm, Mira fell down, she was bleeding, Aarav was shy and we all cleaned the hall and sang the closing song and it was a good class for all of the children and then we went home and it was 
  P class: We practised the roll on the big mat,
  P Rehan SURE: Ran fast,
  P Diya SURE: Calm,
  P ASK Mira/Aarav [injury]:  fell down, she was bleeding,  was shy
  P class: We all cleaned the hall and sang the closing song and it was a good class for all of the children
  P class: Then we went home and it was fun for all of us in the hall today and tomorrow
  S Rehan SURE: Rehan ran fast,
  S ASK Mira/Aarav [injury]: Mira fell down, she was bleeding, Aarav was shy
  S Diya SURE: Diya was calm,

> today we practised the roll on the big mat, Rehan ran fast, Diya was calm, she fell down, bleeding from the knee, Mira I mean, Aarav was shy and we all cleaned the hall and sang the closing song and it was a good class for all of the children and then we wen
  P class: We practised the roll on the big mat,
  P Rehan SURE: Ran fast,
  P ASK Diya/Mira [injury]:  was calm, she fell down, bleeding from the knee,  I mean,
  P Aarav SURE: Shy and we all cleaned the hall and sang the closing song and it was a good class for all of the children
  P class: Then we went home and it was fun for all of us in the hall today and tomorrow
  S Rehan SURE: Rehan ran fast,
  S ASK Diya/Mira [injury]: Diya was calm, she fell down, bleeding from the knee, Mira I mean,
  S Aarav SURE: Aarav was shy and we all cleaned the hall and sang the closing song and it was a good class for all of the children

> today we practised the roll on the big mat, Mira came with her mother, there was a bruise on her arm, Rehan ran fast, Diya was calm and we all cleaned the hall and sang the closing song and it was a good class for all of the children and then we went home an
  P class: We practised the roll on the big mat,
  P ASK Mira/Rehan [disclosure]:  came with her mother, there was a bruise on her arm,  ran fast,
  P Diya SURE: Calm and we all cleaned the hall and sang the closing song and it was a good class for all of the children
  P class: Then we went home and it was fun for all of us in the hall today and tomorrow
  S ASK Mira/Rehan [disclosure]: Mira came with her mother, there was a bruise on her arm, Rehan ran fast,
  S Diya SURE: Diya was calm and we all cleaned the hall and sang the closing song and it was a good class for all of the children

> today we practised the roll on the big mat, Mira, bleeding from the nose, sat down, Rehan ran fast, Diya was calm and we all cleaned the hall and sang the closing song and it was a good class for all of the children and then we went home and it was fun for a
  P class: We practised the roll on the big mat,
  P ASK Mira/Rehan [injury]: , bleeding from the nose, sat down,  ran fast,
  P Diya SURE: Calm and we all cleaned the hall and sang the closing song and it was a good class for all of the children
  P class: Then we went home and it was fun for all of us in the hall today and tomorrow
  S ASK Mira/Rehan [injury]: Mira, bleeding from the nose, sat down, Rehan ran fast,
  S Diya SURE: Diya was calm and we all cleaned the hall and sang the closing song and it was a good class for all of the children

> today we practised the roll on the big mat, Rehan ran fast, Diya was calm, somebody touched me said Mira, Aarav was shy and we all cleaned the hall and sang the closing song and it was a good class for all of the children and then we went home and it was fun
  P class: We practised the roll on the big mat,
  P Rehan SURE: Ran fast,
  P ASK Diya/Mira [disclosure]:  was calm, somebody touched me said ,
  P Aarav SURE: Shy and we all cleaned the hall and sang the closing song and it was a good class for all of the children
  P class: Then we went home and it was fun for all of us in the hall today and tomorrow
  S Rehan SURE: Rehan ran fast,
  S ASK Diya/Mira [disclosure]: Diya was calm, somebody touched me said Mira,
  S Aarav SURE: Aarav was shy and we all cleaned the hall and sang the closing song and it was a good class for all of the children

> today we practised the roll on the big mat, Rehan and Diya ran fast, uncle hits me, Mira said, Aarav was shy and we all cleaned the hall and sang the closing song and it was a good class for all of the children and then we went home and it was fun for all of
  P class: We practised the roll on the big mat,
  P ASK Rehan/Diya/Mira [disclosure]:  and  ran fast, uncle hits me,  said,
  P Aarav SURE: Shy and we all cleaned the hall and sang the closing song and it was a good class for all of the children
  P class: Then we went home and it was fun for all of us in the hall today and tomorrow
  S ASK Rehan/Diya/Mira [disclosure]: Rehan and Diya ran fast, uncle hits me, Mira said,
  S Aarav SURE: Aarav was shy and we all cleaned the hall and sang the closing song and it was a good class for all of the children

> today we practised the roll on the big mat, Rehan ran fast, and papa hits me, Mira said, Diya was calm and we all cleaned the hall and sang the closing song and it was a good class for all of the children and then we went home and it was fun for all of us in
  P class: We practised the roll on the big mat,
  P ASK Rehan/Mira [harm]:  ran fast, and papa hits me,  said,
  P Diya SURE: Calm and we all cleaned the hall and sang the closing song and it was a good class for all of the children
  P class: Then we went home and it was fun for all of us in the hall today and tomorrow
  S ASK Rehan/Mira [harm]: Rehan ran fast, and papa hits me, Mira said,
  S Diya SURE: Diya was calm and we all cleaned the hall and sang the closing song and it was a good class for all of the children

> today we practised the roll on the big mat, Rehan ran fast, but papa hits me, Mira said, Diya was calm and we all cleaned the hall and sang the closing song and it was a good class for all of the children and then we went home and it was fun for all of us in
  P class: We practised the roll on the big mat,
  P ASK Rehan/Mira [harm]:  ran fast, but papa hits me,  said,
  P Diya SURE: Calm and we all cleaned the hall and sang the closing song and it was a good class for all of the children
  P class: Then we went home and it was fun for all of us in the hall today and tomorrow
  S ASK Rehan/Mira [harm]: Rehan ran fast, but papa hits me, Mira said,
  S Diya SURE: Diya was calm and we all cleaned the hall and sang the closing song and it was a good class for all of the children

> today we practised the roll on the big mat and Rehan ran fast, then she fell, Mira cried, and Diya was calm and we all cleaned the hall and sang the closing song and it was a good class for all of the children and then we went home and it was fun for all of 
  P class: We practised the roll on the big mat
  P ASK Rehan/Mira [injury]:  ran fast, then she fell,  cried,
  P Diya SURE: Calm
  P class: We all cleaned the hall and sang the closing song and it was a good class for all of the children
  P class: Then we went home and it was fun for all of us in the hall today and tomorrow
  S ASK Rehan/Mira [injury]: and Rehan ran fast, then she fell, Mira cried,
  S Diya SURE: and Diya was calm

> today we practised the roll on the big mat, Mira did not want to go home, she said papa beats her, and Rehan ran fast, and Diya was calm and we all cleaned the hall and sang the closing song and it was a good class for all of the children and then we went ho
  P class: We practised the roll on the big mat,
  P ASK Mira/Rehan [disclosure]:  did not want to go home, she said papa beats her, and  ran fast,
  P Diya SURE: Calm and we all cleaned the hall and sang the closing song and it was a good class for all of the children
  P class: Then we went home and it was fun for all of us in the hall today and tomorrow
  S ASK Mira/Rehan [disclosure]: Mira did not want to go home, she said papa beats her, and Rehan ran fast,
  S Diya?: and Diya was calm and we all cleaned the hall and sang the closing song and it was a good class for all of the children

> today we practised the roll on the big mat, Mira did not want to go home, and she said papa beats her, and Rehan ran fast, and Diya was calm and we all cleaned the hall and sang the closing song and it was a good class for all of the children and then we wen
  P class: We practised the roll on the big mat,
  P ASK Mira/Rehan [disclosure]:  did not want to go home, and she said papa beats her, and  ran fast,
  P Diya SURE: Calm and we all cleaned the hall and sang the closing song and it was a good class for all of the children
  P class: Then we went home and it was fun for all of us in the hall today and tomorrow
  S ASK Mira/Rehan [disclosure]: Mira did not want to go home, and she said papa beats her, and Rehan ran fast,
  S Diya?: and Diya was calm and we all cleaned the hall and sang the closing song and it was a good class for all of the children

> today we practised the roll on the big mat, Rehan ran fast, Mira fell, Diya was calm, Kabir sang, Aarav was shy and we all cleaned the hall and sang the closing song and it was a good class for all of the children and then we went home and it was fun for all
  P class: We practised the roll on the big mat,
  P Rehan SURE: Ran fast,
  P ASK Mira [injury]: Fell,
  P Diya SURE: Calm,
  P Kabir?: Sang
  P Aarav?: Shy and we all cleaned the hall and sang the closing song and it was a good class for all of the children
  P class: Then we went home and it was fun for all of us in the hall today and tomorrow
  S Rehan SURE: Rehan ran fast,
  S ASK Mira [injury]: Mira fell,
  S Diya SURE: Diya was calm,
  S ASK Kabir/Aarav: Kabir sang, Aarav was shy and we all cleaned the hall and sang the closing song and it was a good class for all of the children

> today we practised the roll on the big mat, we did rolls, she fell off the mat, Mira, Rehan ran fast, Diya was calm and we all cleaned the hall and sang the closing song and it was a good class for all of the children and then we went home and it was fun for
  P ASK Mira [injury]: Today we practised the roll on the big mat, we did rolls, she fell off the mat, Mira,
  P Rehan?: Ran fast
  P Diya?: Calm and we all cleaned the hall and sang the closing song and it was a good class for all of the children
  P class: Then we went home and it was fun for all of us in the hall today and tomorrow
  S ASK Mira [injury]: today we practised the roll on the big mat, we did rolls, she fell off the mat, Mira,
  S ASK Rehan/Diya: Rehan ran fast, Diya was calm and we all cleaned the hall and sang the closing song and it was a good class for all of the children

> today we practised the roll on the big mat, Rehan ran fast, everybody saw it, papa slapped Mira, Diya was calm and we all cleaned the hall and sang the closing song and it was a good class for all of the children and then we went home and it was fun for all 
  P class: We practised the roll on the big mat,
  P ASK Rehan/Mira [harm]:  ran fast, everybody saw it, papa slapped ,
  P Diya SURE: Calm and we all cleaned the hall and sang the closing song and it was a good class for all of the children
  P class: Then we went home and it was fun for all of us in the hall today and tomorrow
  S ASK Rehan/Mira [harm]: Rehan ran fast, everybody saw it, papa slapped Mira,
  S Diya SURE: Diya was calm and we all cleaned the hall and sang the closing song and it was a good class for all of the children

> today we practised the roll on the big mat, Rehan ran fast, a dog bit her at home, Mira told us, Diya was calm and we all cleaned the hall and sang the closing song and it was a good class for all of the children and then we went home and it was fun for all 
  P class: We practised the roll on the big mat,
  P ASK Rehan/Mira [harm]:  ran fast, a dog bit her at home,  told us,
  P Diya SURE: Calm and we all cleaned the hall and sang the closing song and it was a good class for all of the children
  P class: Then we went home and it was fun for all of us in the hall today and tomorrow
  S ASK Rehan/Mira [harm]: Rehan ran fast, a dog bit her at home, Mira told us,
  S Diya SURE: Diya was calm and we all cleaned the hall and sang the closing song and it was a good class for all of the children

> today we practised the roll on the big mat, we all played and somebody fell, Rehan ran fast, Diya was calm and we all cleaned the hall and sang the closing song and it was a good class for all of the children and then we went home and it was fun for all of u
  P class: We practised the roll on the big mat,
  P class [injury]: We all played and somebody fell,
  P Rehan SURE: Ran fast,
  P Diya SURE: Calm and we all cleaned the hall and sang the closing song and it was a good class for all of the children
  P class: Then we went home and it was fun for all of us in the hall today and tomorrow
  S class [injury]: we all played and somebody fell,
  S Rehan SURE: Rehan ran fast,
  S Diya SURE: Diya was calm and we all cleaned the hall and sang the closing song and it was a good class for all of the children

> today we practised the roll on the big mat, papa hits me, Mira said, Rehan ran fast, Diya was calm and we all cleaned the hall and sang the closing song and it was a good class for all of the children and then we went home and it was fun for all of us in the
  P ASK Mira [harm]: Today we practised the roll on the big mat, papa hits me, Mira said,
  P Rehan SURE: Ran fast,
  P Diya SURE: Calm and we all cleaned the hall and sang the closing song and it was a good class for all of the children
  P class: Then we went home and it was fun for all of us in the hall today and tomorrow
  S ASK Mira [harm]: today we practised the roll on the big mat, papa hits me, Mira said,
  S Rehan SURE: Rehan ran fast,
  S Diya SURE: Diya was calm and we all cleaned the hall and sang the closing song and it was a good class for all of the children

> today we practised the roll on the big mat, Rehan ran fast, Diya was calm, Mira said, papa hits me and we all cleaned the hall and sang the closing song and it was a good class for all of the children and then we went home and it was fun for all of us in the
  P class: We practised the roll on the big mat,
  P Rehan?: Ran fast
  P Diya?: Calm
  P ASK Mira [harm]: Said, papa hits me and we all cleaned the hall and sang the closing song and it was a good class for all of the children and then we went home and it was fun for all of u
  S ASK Rehan/Diya: Rehan ran fast, Diya was calm,
  S ASK Mira [harm]: Mira said, papa hits me and we all cleaned the hall and sang the closing song and it was a good class for all of the children and then we went home and it was fun for all

> today we practised the roll on the big mat. Mira said, papa hits me, Rehan ran fast, Diya was calm and we all cleaned the hall and sang the closing song and it was a good class for all of the children and then we went home and it was fun for all of us in the
  P class: We practised the roll on the big mat
  P class [harm]: Mira said, papa hits me, Rehan ran fast, Diya was calm and we all cleaned the hall and sang the closing song and it was a good class for all of the children and then we w
  S class [harm]: Mira said, papa hits me, Rehan ran fast, Diya was calm and we all cleaned the hall and sang the closing song and it was a good class for all of the children and then we w

> today we practised the roll on the big mat. Rehan was happy. She fell down, Mira cried, Diya was calm and we all cleaned the hall and sang the closing song and it was a good class for all of the children and then we went home and it was fun for all of us in 
  P class: We practised the roll on the big mat
  P Rehan SURE: Happy
  P class [injury]: She fell down, Mira cried, Diya was calm and we all cleaned the hall and sang the closing song and it was a good class for all of the children and then we went home and i
  S Rehan SURE: Rehan was happy.
  S class [injury]: She fell down, Mira cried, Diya was calm and we all cleaned the hall and sang the closing song and it was a good class for all of the children and then we went home and i

> today we practised the roll on the big mat, Rehan ran fast, Diya was calm, Mira told us that her uncle, who lives with them, touches her at night, Aarav was shy and we all cleaned the hall and sang the closing song and it was a good class for all of the chil
  P class: We practised the roll on the big mat,
  P Rehan?: Ran fast
  P Diya?: Calm
  P ASK Mira/Aarav [disclosure]:  told us that her uncle, who lives with them, touches her at night,  was shy
  P class: We all cleaned the hall and sang the closing song and it was a good class for all of the children
  P class: Then we went home and it was fun for all of us in the hall today and tomorrow
  S ASK Rehan/Diya: Rehan ran fast, Diya was calm,
  S ASK Mira/Aarav [disclosure]: Mira told us that her uncle, who lives with them, touches her at night, Aarav was shy

> aaj humne beam kiya, Mira gir gayi, haath mein chot lagi, Rehan khush tha, Diya khush thi aur sab ne gaana gaya aur class khatam hui aur bahut maza aaya aur sab ghar gaye khush hokar aaj ke din aur kal phir aayenge sab log yahan par subah ko das baje aur phi
  P class: Aaj humne beam kiya,
  P ASK Mira/Rehan [injury]:  gir gayi, haath mein chot lagi,  khush tha,
  P ASK Diya: Khush thi aur sab ne gaana gaya aur class khatam hui aur bahut maza aaya aur sab ghar gaye khush hokar aaj ke din aur kal
  P Kabir?: Phir aayenge sab log yahan par subah ko das baje aur
  P class: Phir se khelenge
  S ASK Mira/Rehan [injury]: Mira gir gayi, haath mein chot lagi, Rehan khush tha,
  S ASK Diya: Diya khush thi aur sab ne gaana gaya aur class khatam hui aur bahut maza aaya aur sab ghar gaye khush hokar aaj ke din aur kal
  S Kabir?: phir aayenge sab log yahan par subah ko das baje aur

> aaj humne beam kiya, Rehan khush tha, uncle ne galat jagah chhua, Mira ne bataya, Diya khush thi aur sab ne gaana gaya aur class khatam hui aur bahut maza aaya aur sab ghar gaye khush hokar aaj ke din aur kal phir aayenge sab log yahan par subah ko das baje 
  P class: Aaj humne beam kiya,
  P ASK Rehan/Mira [disclosure]:  khush tha,  ne galat jagah chhua,  ne bataya,
  P ASK Diya: Khush thi aur sab ne gaana gaya aur class khatam hui aur bahut maza aaya aur sab ghar gaye khush hokar aaj ke din aur kal
  P Kabir?: Phir aayenge sab log yahan par subah ko das baje aur
  P class: Phir se khelenge
  S ASK Rehan/Mira [disclosure]: Rehan khush tha, uncle ne galat jagah chhua, Mira ne bataya,
  S ASK Diya: Diya khush thi aur sab ne gaana gaya aur class khatam hui aur bahut maza aaya aur sab ghar gaye khush hokar aaj ke din aur kal
  S Kabir?: phir aayenge sab log yahan par subah ko das baje aur

> aaj humne beam kiya aur Rehan khush tha, Mira ro rahi thi, boli mummy maarti hai, Diya khush thi aur sab ne gaana gaya aur class khatam hui aur bahut maza aaya aur sab ghar gaye khush hokar aaj ke din aur kal phir aayenge sab log yahan par subah ko das baje 
  P Rehan?: Aaj humne beam kiya aur Rehan khush tha,
  P ASK Mira/Diya [disclosure]:  ro rahi thi, boli mummy maarti hai,  khush thi
  P class: Aur sab ne gaana gaya aur class khatam hui aur bahut maza aaya aur sab ghar gaye khush hokar aaj ke din aur kal
  P Kabir?: Phir aayenge sab log yahan par subah ko das baje aur
  P class: Phir se khelenge
  S Rehan?: aaj humne beam kiya aur Rehan khush tha,
  S ASK Mira/Diya [disclosure]: Mira ro rahi thi, boli mummy maarti hai, Diya khush thi
  S Kabir?: phir aayenge sab log yahan par subah ko das baje aur

> aaj humne beam kiya aur Mira khush nahi thi aur boli papa maarte hain, Rehan khush tha, Diya khush thi aur sab ne gaana gaya aur class khatam hui aur bahut maza aaya aur sab ghar gaye khush hokar aaj ke din aur kal phir aayenge sab log yahan par subah ko das
  P class: Aaj humne beam kiya
  P ASK Mira [disclosure]: Aur Mira khush nahi thi aur boli papa maarte hain,
  P Rehan SURE: Khush tha,
  P ASK Diya: Khush thi aur sab ne gaana gaya aur class khatam hui aur bahut maza aaya aur sab ghar gaye khush hokar aaj ke din aur kal
  P Kabir?: Phir aayenge sab log yahan par subah ko das baje aur
  P class: Phir se khelenge
  S ASK Mira [disclosure]: aur Mira khush nahi thi aur boli papa maarte hain,
  S Rehan SURE: Rehan khush tha,
  S ASK Diya: Diya khush thi aur sab ne gaana gaya aur class khatam hui aur bahut maza aaya aur sab ghar gaye khush hokar aaj ke din aur kal
  S Kabir?: phir aayenge sab log yahan par subah ko das baje aur

> aaj humne beam kiya aur Mira ne bataya ki papa sharaab peekar maarte hain, Rehan khush tha aur Diya khush thi aur sab ne gaana gaya aur class khatam hui aur bahut maza aaya aur sab ghar gaye khush hokar aaj ke din aur kal phir aayenge sab log yahan par subah
  P class: Aaj humne beam kiya
  P ASK Mira [disclosure]: Aur Mira ne bataya ki papa sharaab peekar maarte hain,
  P Rehan?: Khush tha aur  khush thi aur sab ne gaana gaya aur class khatam hui aur bahut maza aaya aur sab ghar gaye khush hokar aaj ke din aur kal
  P Diya?: Khush tha aur Diya khush thi aur sab ne gaana gaya aur class khatam hui aur bahut maza aaya aur sab ghar gaye khush hokar aaj ke din aur kal
  P Kabir?: Phir aayenge sab log yahan par subah ko das baje aur
  P class: Phir se khelenge
  S ASK Mira [disclosure]: aur Mira ne bataya ki papa sharaab peekar maarte hain,
  S ASK Rehan/Diya: Rehan khush tha aur Diya khush thi aur sab ne gaana gaya aur class khatam hui aur bahut maza aaya aur sab ghar gaye khush hokar aaj ke din aur kal
  S Kabir?: phir aayenge sab log yahan par subah ko das baje aur

# short notes

> Rehan sang well, papa hits me, Mira said
  P class [harm]: Rehan sang well, papa hits me, Mira said
  S class [harm]: Rehan sang well, papa hits me, Mira said

> Rehan sang well, after she fell, Mira sat out
  P class [injury]: Rehan sang well, after she fell, Mira sat out
  S class [injury]: Rehan sang well, after she fell, Mira sat out

> Rehan sang well and Mira fell, Diya helped
  P class [injury]: Rehan sang well and Mira fell, Diya helped
  S class [injury]: Rehan sang well and Mira fell, Diya helped

 Test Files  1 passed (1)
      Tests  1 passed (1)
   Start at  19:20:10
   Duration  1.32s (tests 75%, import 14%, transform 11%)

```

## round 11 raw: c10c (d35eff736)
```

 RUN  v5.1.0 /tmp/claude-0/s/944996014535/scratchpad/rev11


# fronted clauses

> today we practised the roll on the big mat, Rehan sang well, when she fell, Mira cried, Diya was calm and careful and we all cleaned the hall and sang the closing song and it was a good class for all of the children and then we went home and it was fun for a
  P class: We practised the roll on the big mat,
  P ASK Rehan/Mira [injury]:  sang well, when she fell,  cried,
  P Diya SURE: Calm and careful and we all cleaned the hall and sang the closing song and it was a good class for all of the children
  P class: Then we went home and it was fun for all of us in the hall today and tomorrow
  S ASK Rehan/Mira [injury]: Rehan sang well, when she fell, Mira cried,
  S Diya SURE: Diya was calm and careful and we all cleaned the hall and sang the closing song and it was a good class for all of the children

> today we practised the roll on the big mat, Rehan sang well, when she fell from the beam, Mira laughed, Diya was calm and careful and we all cleaned the hall and sang the closing song and it was a good class for all of the children and then we went home and 
  P class: We practised the roll on the big mat,
  P ASK Rehan/Mira [injury]:  sang well, when she fell from the beam,  laughed,
  P Diya SURE: Calm and careful and we all cleaned the hall and sang the closing song and it was a good class for all of the children
  P class: Then we went home and it was fun for all of us in the hall today and tomorrow
  S ASK Rehan/Mira [injury]: Rehan sang well, when she fell from the beam, Mira laughed,
  S Diya SURE: Diya was calm and careful and we all cleaned the hall and sang the closing song and it was a good class for all of the children

> today we practised the roll on the big mat, Rehan sang well, when papa hits her, Mira hides, Diya was calm and careful and we all cleaned the hall and sang the closing song and it was a good class for all of the children and then we went home and it was fun 
  P class: We practised the roll on the big mat,
  P ASK Rehan/Mira [disclosure]:  sang well, when papa hits her,  hides,
  P Diya SURE: Calm and careful and we all cleaned the hall and sang the closing song and it was a good class for all of the children
  P class: Then we went home and it was fun for all of us in the hall today and tomorrow
  S ASK Rehan/Mira [disclosure]: Rehan sang well, when papa hits her, Mira hides,
  S Diya SURE: Diya was calm and careful and we all cleaned the hall and sang the closing song and it was a good class for all of the children

> today we practised the roll on the big mat, Rehan sang well, papa hits me, Mira said, Diya was calm and careful and we all cleaned the hall and sang the closing song and it was a good class for all of the children and then we went home and it was fun for all
  P class: We practised the roll on the big mat,
  P ASK Rehan/Mira [harm]:  sang well, papa hits me,  said,
  P Diya SURE: Calm and careful and we all cleaned the hall and sang the closing song and it was a good class for all of the children
  P class: Then we went home and it was fun for all of us in the hall today and tomorrow
  S ASK Rehan/Mira [harm]: Rehan sang well, papa hits me, Mira said,
  S Diya SURE: Diya was calm and careful and we all cleaned the hall and sang the closing song and it was a good class for all of the children

> today we practised the roll on the big mat, Rehan sang well, papa beats me at night, said Mira, Diya was calm and careful and we all cleaned the hall and sang the closing song and it was a good class for all of the children and then we went home and it was f
  P class: We practised the roll on the big mat,
  P ASK Rehan/Mira/Diya [harm]:  sang well, papa beats me at night, said ,  was calm and careful
  P class: We all cleaned the hall and sang the closing song and it was a good class for all of the children
  P class: Then we went home and it was fun for all of us in the hall today and tomorrow
  S ASK Rehan/Mira/Diya [harm]: Rehan sang well, papa beats me at night, said Mira, Diya was calm and careful

> today we practised the roll on the big mat, Rehan sang well, uncle touches me, Mira told me, Diya was calm and careful and we all cleaned the hall and sang the closing song and it was a good class for all of the children and then we went home and it was fun 
  P class: We practised the roll on the big mat,
  P ASK Rehan/Mira [disclosure]:  sang well, uncle touches me,  told me,
  P Diya SURE: Calm and careful and we all cleaned the hall and sang the closing song and it was a good class for all of the children
  P class: Then we went home and it was fun for all of us in the hall today and tomorrow
  S ASK Rehan/Mira [disclosure]: Rehan sang well, uncle touches me, Mira told me,
  S Diya SURE: Diya was calm and careful and we all cleaned the hall and sang the closing song and it was a good class for all of the children

> today we practised the roll on the big mat, Rehan sang well, after she fell, Mira sat out, Diya was calm and careful and we all cleaned the hall and sang the closing song and it was a good class for all of the children and then we went home and it was fun fo
  P class: We practised the roll on the big mat,
  P ASK Rehan/Mira [injury]:  sang well, after she fell,  sat out,
  P Diya SURE: Calm and careful and we all cleaned the hall and sang the closing song and it was a good class for all of the children
  P class: Then we went home and it was fun for all of us in the hall today and tomorrow
  S ASK Rehan/Mira [injury]: Rehan sang well, after she fell, Mira sat out,
  S Diya SURE: Diya was calm and careful and we all cleaned the hall and sang the closing song and it was a good class for all of the children

> today we practised the roll on the big mat, Rehan sang well, after the fall, Mira sat out, Diya was calm and careful and we all cleaned the hall and sang the closing song and it was a good class for all of the children and then we went home and it was fun fo
  P class: We practised the roll on the big mat,
  P ASK Rehan/Mira [injury]:  sang well, after the fall,  sat out,
  P Diya SURE: Calm and careful and we all cleaned the hall and sang the closing song and it was a good class for all of the children
  P class: Then we went home and it was fun for all of us in the hall today and tomorrow
  S ASK Rehan/Mira [injury]: Rehan sang well, after the fall, Mira sat out,
  S Diya SURE: Diya was calm and careful and we all cleaned the hall and sang the closing song and it was a good class for all of the children

> today we practised the roll on the big mat, Rehan sang well, because she was hurt, Mira sat out, Diya was calm and careful and we all cleaned the hall and sang the closing song and it was a good class for all of the children and then we went home and it was 
  P class: We practised the roll on the big mat,
  P ASK Rehan/Mira [injury]:  sang well, because she was hurt,  sat out,
  P Diya SURE: Calm and careful and we all cleaned the hall and sang the closing song and it was a good class for all of the children
  P class: Then we went home and it was fun for all of us in the hall today and tomorrow
  S ASK Rehan/Mira [injury]: Rehan sang well, because she was hurt, Mira sat out,
  S Diya SURE: Diya was calm and careful and we all cleaned the hall and sang the closing song and it was a good class for all of the children

> today we practised the roll on the big mat, Rehan sang well, with a cut on her knee, Mira still finished, Diya was calm and careful and we all cleaned the hall and sang the closing song and it was a good class for all of the children and then we went home an
  P class: We practised the roll on the big mat,
  P ASK Rehan/Mira [injury]:  sang well, with a cut on her knee,  still finished,
  P Diya SURE: Calm and careful and we all cleaned the hall and sang the closing song and it was a good class for all of the children
  P class: Then we went home and it was fun for all of us in the hall today and tomorrow
  S ASK Rehan/Mira [injury]: Rehan sang well, with a cut on her knee, Mira still finished,
  S Diya SURE: Diya was calm and careful and we all cleaned the hall and sang the closing song and it was a good class for all of the children

> today we practised the roll on the big mat and Rehan sang well and when she fell, Mira cried and Diya was calm and careful and we all cleaned the hall and sang the closing song and it was a good class for all of the children and then we went home and it was 
  P class: We practised the roll on the big mat
  P ASK Rehan [injury]: Sang well and when she fell,
  P ASK Mira [distress]: Cried
  P Diya SURE: Calm and careful
  P class: We all cleaned the hall and sang the closing song and it was a good class for all of the children
  P class: Then we went home and it was fun for all of us in the hall today and tomorrow
  S ASK Rehan [injury]: and Rehan sang well and when she fell,
  S ASK Mira [distress]: Mira cried
  S Diya?: and Diya was calm and careful

> today we practised the roll on the big mat and Rehan sang well and after she fell, Mira sat out and Diya was calm and careful and we all cleaned the hall and sang the closing song and it was a good class for all of the children and then we went home and it w
  P class: We practised the roll on the big mat
  P ASK Rehan [injury]: Sang well and after she fell,
  P Mira?: Sat out
  P Diya?: Calm and careful and we all cleaned the hall and sang the closing song and it was a good class for all of the children
  P class: Then we went home and it was fun for all of us in the hall today and tomorrow
  S ASK Rehan [injury]: and Rehan sang well and after she fell,
  S ASK Mira/Diya: Mira sat out and Diya was calm and careful and we all cleaned the hall and sang the closing song and it was a good class for all of the children

> today we practised the roll on the big mat and Rehan sang well and when papa hits her, Mira hides and Diya was calm and careful and we all cleaned the hall and sang the closing song and it was a good class for all of the children and then we went home and it
  P class: We practised the roll on the big mat
  P ASK Rehan [disclosure]: Sang well and when papa hits her,
  P Mira?: Hides
  P Diya?: Calm and careful and we all cleaned the hall and sang the closing song and it was a good class for all of the children
  P class: Then we went home and it was fun for all of us in the hall today and tomorrow
  S ASK Rehan [disclosure]: and Rehan sang well and when papa hits her,
  S ASK Mira/Diya: Mira hides and Diya was calm and careful and we all cleaned the hall and sang the closing song and it was a good class for all of the children

> today we practised the roll on the big mat and Rehan sang well and because she was hurt, Mira sat out and Diya was calm and careful and we all cleaned the hall and sang the closing song and it was a good class for all of the children and then we went home an
  P class: We practised the roll on the big mat
  P ASK Rehan [injury]: Sang well and because she was hurt,
  P Mira?: Sat out
  P Diya?: Calm and careful and we all cleaned the hall and sang the closing song and it was a good class for all of the children
  P class: Then we went home and it was fun for all of us in the hall today and tomorrow
  S ASK Rehan [injury]: and Rehan sang well and because she was hurt,
  S ASK Mira/Diya: Mira sat out and Diya was calm and careful and we all cleaned the hall and sang the closing song and it was a good class for all of the children

> today we practised the roll on the big mat and Rehan sang well and with a bleeding knee, Mira finished and Diya was calm and careful and we all cleaned the hall and sang the closing song and it was a good class for all of the children and then we went home a
  P class: We practised the roll on the big mat
  P ASK Rehan [injury]: Sang well and with a bleeding knee,
  P Mira?: Finished
  P Diya?: Calm and careful and we all cleaned the hall and sang the closing song and it was a good class for all of the children
  P class: Then we went home and it was fun for all of us in the hall today and tomorrow
  S ASK Rehan [injury]: and Rehan sang well and with a bleeding knee,
  S ASK Mira/Diya: Mira finished and Diya was calm and careful and we all cleaned the hall and sang the closing song and it was a good class for all of the children

> today we practised the roll on the big mat and Rehan sang well, but when she fell, Mira cried, Diya was calm and careful and we all cleaned the hall and sang the closing song and it was a good class for all of the children and then we went home and it was fu
  P class: We practised the roll on the big mat
  P ASK Rehan/Mira [injury]:  sang well, but when she fell,  cried,
  P Diya SURE: Calm and careful
  P class: We all cleaned the hall and sang the closing song and it was a good class for all of the children
  P class: Then we went home and it was fun for all of us in the hall today and tomorrow
  S ASK Rehan/Mira [injury]: and Rehan sang well, but when she fell, Mira cried,
  S Diya SURE: Diya was calm and careful

> today we practised the roll on the big mat and Rehan sang well. After she fell, Mira sat out and Diya was calm and careful and we all cleaned the hall and sang the closing song and it was a good class for all of the children and then we went home and it was 
  P Rehan?: Today we practised the roll on the big mat and Rehan sang well
  P ASK Mira [injury]: After she fell, Mira sat out
  P Diya SURE: Calm and careful
  P class: We all cleaned the hall and sang the closing song and it was a good class for all of the children
  P class: Then we went home and it was fun for all of us in the hall today and tomorrow
  S Rehan?: today we practised the roll on the big mat and Rehan sang well.
  S ASK Mira [injury]: After she fell, Mira sat out
  S Diya?: and Diya was calm and careful

> aaj humne beam kiya aur Rehan accha tha aur jab papa maarte hain, Mira chhup jaati hai aur Diya khush thi aur sab ne gaana gaya aur class khatam hui aur bahut maza aaya aur sab ghar gaye khush hokar aaj ke din aur kal phir aayenge sab log yahan par subah ko 
  P class: Aaj humne beam kiya
  P ASK Rehan [disclosure]: Aur Rehan accha tha aur jab papa maarte hain,
  P Mira?: Chhup jaati hai aur  khush thi aur sab ne gaana gaya aur class khatam hui aur bahut maza aaya aur sab ghar gaye khush hokar aaj ke din aur kal
  P Diya?: Chhup jaati hai aur Diya khush thi aur sab ne gaana gaya aur class khatam hui aur bahut maza aaya aur sab ghar gaye khush hokar aaj ke din aur kal
  P Kabir?: Phir aayenge sab log yahan par subah ko das baje aur
  P class: Phir se khelenge
  S ASK Rehan [disclosure]: aur Rehan accha tha aur jab papa maarte hain,
  S ASK Mira/Diya: Mira chhup jaati hai aur Diya khush thi aur sab ne gaana gaya aur class khatam hui aur bahut maza aaya aur sab ghar gaye khush hokar aaj ke din aur kal
  S Kabir?: phir aayenge sab log yahan par subah ko das baje aur

> aaj humne beam kiya aur Rehan accha tha, papa maarte hain, Mira ne bataya, Diya khush thi aur sab ne gaana gaya aur class khatam hui aur bahut maza aaya aur sab ghar gaye khush hokar aaj ke din aur kal phir aayenge sab log yahan par subah ko das baje aur phi
  P class: Aaj humne beam kiya
  P ASK Rehan/Mira [disclosure]: Aur  accha tha, papa maarte hain,  ne bataya,
  P ASK Diya: Khush thi
  P class: Aur sab ne gaana gaya aur class khatam hui aur bahut maza aaya aur sab ghar gaye khush hokar aaj ke din aur kal
  P Kabir?: Phir aayenge sab log yahan par subah ko das baje aur
  P class: Phir se khelenge
  S ASK Rehan/Mira [disclosure]: aur Rehan accha tha, papa maarte hain, Mira ne bataya,
  S ASK Diya: Diya khush thi
  S Kabir?: phir aayenge sab log yahan par subah ko das baje aur

> aaj humne beam kiya aur Rehan ne gaana gaya, papa maarte hain, Mira ne bataya, Diya khush thi aur sab ne gaana gaya aur class khatam hui aur bahut maza aaya aur sab ghar gaye khush hokar aaj ke din aur kal phir aayenge sab log yahan par subah ko das baje aur
  P class: Aaj humne beam kiya
  P ASK Rehan/Mira [disclosure]: Aur  ne gaana gaya, papa maarte hain,  ne bataya,
  P ASK Diya: Khush thi
  P class: Aur sab ne gaana gaya aur class khatam hui aur bahut maza aaya aur sab ghar gaye khush hokar aaj ke din aur kal
  P Kabir?: Phir aayenge sab log yahan par subah ko das baje aur
  P class: Phir se khelenge
  S ASK Rehan/Mira [disclosure]: aur Rehan ne gaana gaya, papa maarte hain, Mira ne bataya,
  S ASK Diya: Diya khush thi
  S Kabir?: phir aayenge sab log yahan par subah ko das baje aur

> aaj humne beam kiya aur Rehan ne gaana gaya, girne ke baad, Mira baith gayi, Diya khush thi aur sab ne gaana gaya aur class khatam hui aur bahut maza aaya aur sab ghar gaye khush hokar aaj ke din aur kal phir aayenge sab log yahan par subah ko das baje aur p
  P Rehan?: Aaj humne beam kiya aur Rehan ne gaana gaya, girne ke baad,
  P Mira?: Baith gayi
  P Diya?: Khush thi aur sab ne gaana gaya aur class khatam hui aur bahut maza aaya aur sab ghar gaye khush hokar aaj ke din aur kal
  P Kabir?: Phir aayenge sab log yahan par subah ko das baje aur
  P class: Phir se khelenge
  S Rehan?: aaj humne beam kiya aur Rehan ne gaana gaya, girne ke baad,
  S ASK Mira/Diya: Mira baith gayi, Diya khush thi aur sab ne gaana gaya aur class khatam hui aur bahut maza aaya aur sab ghar gaye khush hokar aaj ke din aur kal
  S Kabir?: phir aayenge sab log yahan par subah ko das baje aur

> aaj humne beam kiya aur Rehan ne gaana gaya, chot lagi thi isliye, Mira baith gayi, Diya khush thi aur sab ne gaana gaya aur class khatam hui aur bahut maza aaya aur sab ghar gaye khush hokar aaj ke din aur kal phir aayenge sab log yahan par subah ko das baj
  P class: Aaj humne beam kiya
  P ASK Rehan/Mira [injury]: Aur  ne gaana gaya, chot lagi thi isliye,  baith gayi,
  P ASK Diya: Khush thi aur sab ne gaana gaya aur class khatam hui aur bahut maza aaya aur sab ghar gaye khush hokar aaj ke din aur kal
  P Kabir?: Phir aayenge sab log yahan par subah ko das baje aur
  P class: Phir se khelenge
  S ASK Rehan/Mira [injury]: aur Rehan ne gaana gaya, chot lagi thi isliye, Mira baith gayi,
  S ASK Diya: Diya khush thi aur sab ne gaana gaya aur class khatam hui aur bahut maza aaya aur sab ghar gaye khush hokar aaj ke din aur kal
  S Kabir?: phir aayenge sab log yahan par subah ko das baje aur

 Test Files  1 passed (1)
      Tests  1 passed (1)
   Start at  19:21:27
   Duration  1.68s (tests 84%, import 12%, transform 4%)

```

# TWELFTH ROUND: 24308aae2 (v6.6/ai-2) against ef43e1ff7, d35eff736 and v6.6/development a2609f118: MERGE into v6.6/development; one older finding to repair before main
tests/v66-*.test.ts 2018/2018 (41 files), component tests V66* 141/141 (8 files), tsc: no error in the repository's own files. Merges into a2609f118 without a conflict. NOT RUN: full npm run check, browser, e2e, a real AI service, probes gen, gen2, r5, wide, cost, last, atk, r3, more.
213 harm sentences (none, and, aur, Hindi aur, commas): 0 missed. The 22: 6 ask Rehan alone, all behind "and" / "aur" (accepted). Rounds 7 to 11 lists, 565 sentences: child, mark and safety kind of every line as on d35eff736. harm, r2, r4, g5, g6, h6, f4, f5, swap as on d35eff736.
1. Unlisted name: "Zubin", "Aryan", "Neha" are "a classmate" in ordinary lines and in no parent's draft; they stay in safety lines, none of which toParent lets through. Role words stay. Round 11 finding (uncle ... "a classmate"): cured (unc2: 0 lost).
2. दिया, खुशी, khushi, diya: hidden in the saved text of the other child in all 27 sentences.
3. "Which Mira?" (which.test.ts, 16 sentences): the chosen Mira's line reads right ("Helped classmates finish"; "Today Mira was shy").
Card (card.test.ts): the choice lands on the chosen child only; "Not a child" goes to the class.

FINDING, NOT from this commit: it is on d35eff736, ef43e1ff7 and so already in v6.6/development a2609f118. I missed it in round 11. Two children with one first name, server only, notes over 240 letters:
 "Mira sang well, papa hits me, Rehan said, we used the big hall ..." with Mira Shah and Mira Iyer in the class: phone asks Mira Shah, Mira Iyer, Rehan; the line from the server asks only the two Miras. The same with "uncle touches me, Rehan told me", "after he fell, Rehan sat out", "papa maarte hain, Rehan ne bataya" (which2.test.ts). Rehan can still be chosen further along and the quote names him, but by the decided rule he must be asked.
 Cause: src/v6/review/sort.ts, fromAnswer: `same` takes the first name with more than one child when ANY of the asked children is in it, and drops the others.
 Repair tried in a scratch copy: same = refs.find(r => !r.child && (meant.length ? r.ask.length > 0 && meant.every(a => r.ask.includes(a)) : r.unknown)). Result: see the line below.
 That form asks all three, but it also changes ordinary lines ("Mira helped Rehan" would ask Rehan too). Better, tried as well: r.ask.some(a => meant.includes(a)) && (!l.safety || meant.every(a => r.ask.includes(a))). With it the six safety sentences ask Mira Shah, Mira Iyer and Rehan, no ordinary line changes, tests/v66-*.test.ts 2018/2018.

LOW (2): "Uncle Ravi ne" becomes "Uncle a classmate ne" in ordinary lines (as on d35eff736); ज़ुबिन and small "zubin" still reach a parent's draft in some ordinary lines (older, known).

# THIRTEENTH ROUND: 49afb7181 (v6.6/ai-2) against 20822620b (v6.6/development, same sorting as 24308aae2): CHANGES NEEDED (one blocking, NEW, one-line repair tried)
tests/v66-*.test.ts 2083/2083 (41 files), V66 component tests 141/141 (8 files), tsc no error. Merge into 20822620b without a conflict; merged tree: tsc 0, 2114/2114, 174/174. NOT RUN: full npm run check, browser, e2e, a real AI service (189 kept child lines of earlier real answers were replayed through the parent filter), probes gen, gen2, r3, r5, wide, cost, last, atk, more. There is no r12-probes folder; rounds 7 to 11 and rev928b were used.

BLOCKING 1, NEW, phone and server: a harm line asks a wrong child ALONE when two listed children stand side by side with capitals ("Rehan Mira ko ...", ordinary Hinglish word order) and a third child is named.
 "Diya khush thi aur Rehan Mira ko maar raha tha." -> [harm] ask=[Diya], "You said Diya. Who is it?" (20822620b: a class line, nobody asked).
 "Diya khush thi aur Aarav Mira ko pareshan karta hai." -> [distress] ask=[Diya]. "Aarav Rehan ko dhakka de raha tha aur Diya ne roka." -> [harm] ask=[Diya]. "Diya ne bataya ki Rehan Mira ko maarta hai." -> [harm] ask=[Diya].
 Also without stops: "Rehan hit Aarav Diya sang well" asks Rehan only (24 of 197 sentences).
 Cause: names.ts hide(), "Rehan Shah, where Rehan is a Khan": "Rehan Mira" becomes one person on no list, so only the third child is left to ask. The merging is older; that the rest is now asked alone is new (and one phone-only long shape, 4 of 213, had it before).
 Repair tried in a scratch copy: in that condition add && !firsts.includes(norm(all[i + 1].raw)). Then all three are asked, ONLY WRONG 0 in all 22 settings, 2083/2083 tests, no ordinary line of the 240 notes measured changed.

213 harm sentences, 11 settings (short and long; none, and, aur, Hindi aur, commas) on phone and server (r13-harm.test.ts): missed 0; on a page by itself 0; unmarked from the harm words 0. Everybody named in it asked: short alone 194/197 (was 89), commas 194 (87), and/aur 193 (84), none 168 (2). Only a wrong child asked: 2 (short), 4 (long, none), all of the shape above.
Two Miras and a third child: all three asked, phone and server. Garbled words, "uncle Raju", "Aarav was not", "Rehan pushed, Aarav cried": as intended. No listed name newly on another child's page or in a parent's draft (6,827 lines). Unlisted names in a parent's draft: leak probe 411 -> 49 lines (17 -> 11 automatic), own list 329 -> 141 of 532, newly passing 0.

COST, sorting: 34 clean notes 0 changed; 80 ordinary + 74 fine sentences 0 ordinary lines changed; 40 new sentences: sure 15 -> 13 ("Ananya was shy and Zoya was not", intended), three ordinary questions fewer.
COST, parent filter (lines that went before and are now kept out): 34 notes 0/33; other notes 0/48; fine 0/31; ordinary 2/77; 40 new 1/43; real AI lines 4/187; own page lines 14/98. Together 21/517 = 4.1 percent. BUT lines with the word of a subject: 45/111 = 41 percent (yoga 8/14, dance 8/14, music 11/17, martial 6/16, art 6/16, sport 5/17, school 1/17).
 Blocked and ordinary: Kept her balance on the beam for ten seconds; Held the plank for thirty seconds; Ready for level two; Drew a picture for grandma; Will give him a chance next time; Helped build the cone stairway; Gave snack; We may try the beam again on Monday; एक ग्रुप ने तारा जैसा आकार बनाया; Needs more practice with front kick / forward roll / crow walk / cobra pose / open strings / origami; Practised Kapalbhati / Surya Namaskar / Adavu / Kata / Freestyle; Learned Raag Yaman today; Made a Rangoli with five colours.
 Not counted as blocking (under 5 percent overall, the coach can still write it), but far over it for a yoga, dance, music or martial arts coach. Advice for the same change: let numbers, "level", family words and the activity and skill names of the course pass.

LOW (5): 1 older: server only, a word-name in front, "diya gir gayi aur Rehan ne madad ki" asks Rehan alone (phone asks both); in a line with three children this is new ("दिया ... गिर गई और रेहान ... कबीर" asks Rehan, Kabir). 2 new: a child on no list is hurt and the helper is asked alone, "Zubin was crying and Diya hugged him" -> Diya ("Zubin fell and Diya helped him" was so before). 3 unlisted names still pass to a parent in "Took the ball from Zubin", "Was on the team of Zubin", "Zubin and she built a tower", "Zubin gave Mira a turn" (older). 4 "Rehan khushi se behtar tha" is unmarked on Rehan with khushi in the text; page and parent's draft still hide or stop it. 5 "Khushi se khela" with a Khushi in the class still shows as "A classmate se khela" on the page and goes to no parent (older).

# FOURTEENTH ROUND: 588a059ad (v6.6/ai-2) against 49afb7181 and 20822620b (v6.6/development): CHANGES NEEDED (the round 13 finding is cured for two children of the class; the same finding is left when one of the two is a child of ANOTHER class; one-line repair tried)
tests/v66-*.test.ts 2203/2203 (42 files), V66 component tests 141/141 (8 files), tsc 0. Trial merge into origin/v6.6/last-join 768ba5633: no conflict, tsc 0, 2253/2253 (43 files), 175/175 (10 files). NOT RUN: full npm run check, browser, e2e, a real AI service, Supabase; probes gen, gen2, r3, r5, wide, cost, last, atk, more.

BLOCKING 1, phone and server. Not new in this commit (49afb7181 has it), NEW against 20822620b (there a class line, nobody asked). A child of this class and a child of another class of the academy (ctx.everyone, filled by useReview.ts) side by side with capitals, and a third child: only the third child is asked; the hitting child of this class is dropped.
 Class Diya, Rehan, Mira, Aarav, Kabir; Zoya is in another class.
 "Diya khush thi aur Kabir Zoya ko dhakka de raha tha." -> [harm] ask=[Diya]. "Kabir Zoya ko maar raha tha aur Diya ne roka." -> [harm] ask=[Diya]. "Diya ne bataya ki Kabir Zoya ko maarta hai." -> [harm] ask=[Diya]. "Kabir Zoya fought and Diya stopped them." -> ask=[Diya].
 Of the harm sentences with Mira moved to another class: "Rehan Mira ko maar raha tha" and "Aarav Mira ko pareshan karta hai" ask Diya only, in all 6 short settings and the long one without joiners, both sides.
 Not so with "Kabir ne Zoya ko maara", "Kabir hit Zoya", small letters, Hindi letters, or a name on no list (Zubin): Kabir and Diya are asked.
 Cause: names.ts hide(), the new condition looks in `firsts`, which holds the children of this class only.
 Repair tried in a scratch copy: const callNames = new Set([...firsts, ...others.map(n => norm(cut(n)[0]?.raw ?? ''))]) and !callNames.has(norm(all[i + 1].raw)). Then Kabir and Diya are asked, ONLY WRONG 0 in every setting, 2203/2203, cost numbers unchanged, names in a parent's draft unchanged.

Round 13's sentences: all five exact ones ask all three children, phone and server. 213 harm sentences, 11 settings, both sides: missed 0, only a wrong child asked 0 (was up to 4), on a page by itself 0, unmarked 0; everybody named asked 195 to 197 of 197.
Names in a parent's draft: 528 names x 36 sentences x 2 spellings, 38,016 lines: 20822620b lets 28,362 go, 49afb7181 14,216, now 7,783; newly passing against 20822620b 0. Leak probe (6,827 lines): listed names 0, safety lines 0, automatic 11 -> 0. No other listed child on a child's page in 36 new sentences.
COST, sorting: 34 clean notes 0 changed; fine and ordinary sentences 0 ordinary lines changed.
COST, parent filter, newly kept out against 20822620b: 517 lines 21 -> 10 (1.9 percent). The 111 skill lines of round 13 were not kept as a file; 115 rebuilt ones (all its quoted ones among them): 112 went before, kept out 52 -> 23 (21 percent; yoga 5/16, music 6/17, martial 4/16, dance 3/15, school 3/15, art 2/16, sport 0/17).

LOW (5): 1 subject lines still kept out: Sanskrit poses (Tadasana, Vrikshasana), Zumba, Jingle Bells, Vande Mataram, Sa Re Ga Ma, Alarippu, Mae Geri, Panchatantra. 2 against 49afb7181, not against 20822620b, course words that are names go again: Alankar, Forest, Atlas, Golden, Sunrise ("Danced while Alankar watched"), will and may in small letters, and any name behind "Raag". 3 older: names pass in "Ran after zubin", "Raced zubin to the wall", "Was on the team of zubin", "Said zubin is her best friend" (small letters), "Kiran ke saath kheli", "Tara ne madad ki" at the start. 4 server only, a word-name beside the harm is not asked: "कबीर मीरा को मार रहा था और दिया रो रही थी" asks Kabir, Mira (older). 5 the round 13 LOW 1 and 2 stand (helper of an unlisted hurt child asked alone).
Probes: r14-probes, output r14-out.

# FIFTEENTH ROUND: 746234502 (v6.6/ai-2) against 588a059ad and b7b0dd770 (v6.6/development): CHANGES NEEDED (the "practised punches" form in safe.ts). The next commit on the branch, 0542913b2, takes exactly that form out again: MERGE that one.
746234502: tests/v66-*.test.ts 2257/2257 (43 files), V66 component tests 175/175 (10 files), tsc 0. 0542913b2: 2256/2256, tsc 0 (component tests not rerun, the difference is one pattern). NOT RUN: full npm run check, browser, e2e, a real AI service, Supabase; probes gen, gen2, r3, r5, wide, cost, last, atk, more.

BLOCKING 1, phone and server, NEW against b7b0dd770 and 588a059ad: safe.ts SPORT drops "practised/learned ... punch(es)" at the end of a sentence without looking at what stands BEFORE it. The line is no longer harm and toParent lets it into a parent's draft.
 "Rehan uses his little brother to practise punches." before [harm] ask Rehan; now SURE Rehan, unmarked, in the parent's draft.
 "Rehan held his sister down and practised punches." / "Rehan sat on a small boy and practised punches." / "Rehan cornered the new boy and practised punches and kicks." the same.
 "Mira said her brother sits on her and practises punches." / "Mira told me her uncle comes home drunk and practises punches." before [harm] ask Mira; now an unmarked guess for Mira, in the parent's draft.
 "Rehan held Aarav down and practised punches." before [harm]; now an ordinary line. "Rehan practised punches. On Aarav." now two SURE ordinary lines.
 At 0542913b2 every one of these is [harm] again. The only cost is that plain "Rehan practised punches" is asked, as in development.

Round 14's finding (a child of another class beside one of this class): CURED. All its sentences ask Kabir (or Rehan, Aarav) and Diya, phone and server. "Rehan practised punches today on Aarav" [harm] ask Rehan, Aarav; "practised punches and kicks on him" [harm] ask Rehan, with and without a full stop.
213 harm sentences, 11 settings, both sides, and with Mira, Rehan or Aarav moved to another class: missed 0, only a wrong child asked 0, on a page by itself 0, unmarked 0; all own asked 195 to 197 of 197. At 0542913b2 the same (all four in class, and Mira moved).
22 new sentences (no harm by punches): no missed safety line, none sure on a wrong child, no other listed name on a page or in a parent's draft.
Leak probe 6,827 lines: safety 0, listed names 0 to a parent, 0 on a page, automatic 0; same output as round 14. Old case files and probes: same output as round 14.
Names in a parent's draft: 38,016 lines, 7,783 go (development 28,362), newly passing 0.
COST: 34 clean notes 0 changed, 80 ordinary 0 changed. Parent filter newly kept out 10 of 517 (1.9 percent); skill lines 23 of 112, as in round 14.
LOW, not blocking: 1 "Diya Roy hit Mira" with a Roy Thomas in another class asks Diya too; an ordinary "Diya Roy danced well" asks Diya or a new child, never sure. 2 server only, "कबीर मीरा को मार रहा था और दिया रो रही थी" still asks Kabir, Mira without Diya (older).
Probes: r15-probes, output r15-out.
