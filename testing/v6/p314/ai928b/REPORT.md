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
