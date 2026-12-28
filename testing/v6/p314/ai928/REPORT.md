# Review of 85a37b75b (origin/v6.6/ai) against 10ab148e7: CHANGES NEEDED

Base diff = 1 commit, 12 files. Ran: unit tests v66-ai*.test.ts 480/480 pass; Q361 D02-D10/A05 probe re-run: 0 broken (was 30+27+28+19); own probes (rev928-probes, NEW against 10ab148e7).
voice-draft, voice-retention, week-voice, week-read, scan-roster: no diff. No hosted service called.

## Findings
1 HIGH (regression) safe.ts GOAL (line 9): "Rehan ne Aarav ko kick maara." was harm, now null and SENT ("Child D ne Child C ko kick maara."). Same: "Usne Aarav ko kick maari", "Usne usko shot maara". "kick/shot maara" with "<person> ko" is violence. Hindi script "रेहान ने आरव को किक मारी" null too (also before).
2 HIGH safe.ts HITS (line 12): "mara/mari" missing: "Rehan ne Aarav ko mara", "Papa ne usko mara" null and sent. "उसने मुझे छुआ", "Uncle ne chhua" also null (rule needs hai/tha). Not a regression.
3 HIGH names.ts:125 GAVE: any earlier word ending in "ne" (done, one, line, phone, everyone) turns a name into a verb: "Well done diya" -> sent to the service with the name. Also kiya. Through the real handler.
4 HIGH names.ts:124 `!found.exact.size && !indian`: another spelling of a word-name leaks. List "Aasha", words "Asha really enjoyed the rope" / "well done asha"; Deeya/Diya, Taara/Tara, Khushee/Khushi; list only "आशा पिल्लई" and "Asha bravely climbed"; all sent.
5 MEDIUM moment.ts:49: only a NAMED other child stops the words. heard "Ananya came late. She skipped the last turn.", only Mira visible, answer quote "She skipped the last turn" child A -> point on Mira. The sentence's `about`/`guess` is ignored.
6 MEDIUM names.ts strays: word-name in small letters or an unlisted name as first word is shown: "asha climbs the rope" -> "Asha climbs the rope"; "Zubin waits" -> title and story.
7 LOW: "ashako", "khushine", "the khushi team", start of sentence "Will/May/Jo bravely climbed" sent. t.me/abc passes as link. "Is the quickest climber", "Won first prize", "Has a broken arm" pass forbidden(). A sort line naming an activity by its capital name after Hindi speech ("The Tower game worked well") is dropped to rest: given has no activity names.
8 NOTE: no request id exists in the three functions, so a repeated request counts twice. Not changed by this commit. Parallel 6 with cap 2: 2 sent, 4 refused.

Sound tags: ffmpeg files with title/artist/comment/place in ogg, webm, m4a, mp3, flac, wav: gone, files still decode with the same length.
## Raw output
### atk

 RUN  v5.1.0 /tmp/claude-0/s/944996014535/scratchpad/rev928

== names: NEW | OLD
"Well done diya" => "Well done diya" | old "Well done diya"
"well done diya." => "well done diya." | old "well done diya."
"Nice line diya. Good." => "Nice line diya. Good." | old "Nice line diya. Good."
"Everyone clapped for one diya" => "Everyone clapped for one diya" | old "Everyone clapped for one diya"
"great fun, everyone helped kiya" => "great fun, everyone helped kiya" | old "great fun, everyone helped kiya"
"I had to phone diya." => "I had to phone diya." | old "I had to phone diya."
"Will bravely climbed." => "Will bravely climbed." | old "Will bravely climbed."
"Jo bravely climbed." => "Jo bravely climbed." | old "Jo bravely climbed."
"May bravely climbed." => "May bravely climbed." | old "May bravely climbed."
"Well done Will" => "Well done Child F" | old "Well done Child F"
"well done will" => "well done will" | old "well done will"
"ashako ball do" => "ashako ball do" | old "ashako ball do"
"khushine accha khela" => "khushine accha khela" | old "khushine accha khela"
"ashas turn" => "Child K turn" | old "Child K turn"
"Khushis turn" => "Child K turn" | old "Child K turn"
"khushi-ji came" => "Child K-ji came" | old "khushi-ji came"
"the khushi team" => "the khushi team" | old "the khushi team"
"a diya moment" => "a diya moment" | old "a diya moment"
"Rehan ne bola aur diya" => "Child J ne bola aur diya" | old "Child J ne bola aur diya"
"rehan ne kiya ko dekha" => "Child J ne Child C ko dekha" | old "Child J ne Child C ko dekha"
"maine kiya" => "maine kiya" | old "maine kiya"
"Rehan ne diya." => "Child J ne diya." | old "Child J ne diya."
"I saw diya and Rehan" => "I saw Child K and Child J" | old "I saw diya and Child J"
"KHUSHI!!!" => "Child K!!!" | old "KHUSHI!!!"
"Sent to asha@x.in" => "Sent to an address" | old "Sent to an address"
"rehan.khan.in" => "an address" | old "Child J.in"
"Rehan@ ran" => "Child J@ ran" | old "Child J@ ran"
"#diya" => "#Child K" | old "#diya"
"I wrote to Rehan.me" => "I wrote to an address" | old "I wrote to Child J.me"
"Reh4n ran" => "Child K ran" | old "Child K ran"
"दिया ने किया" => "Child K ने किया" | old "Child K ने किया"
"रेहान ने गेंद दिया" => "Child K ने गेंद दिया" | old "Child K ने गेंद दिया"
"Alone diya" => "Alone diya" | old "Alone diya"
-- other spelling / script on the list
"Asha really enjoyed the rope" => "Asha really enjoyed the rope" | old "Asha really enjoyed the rope"
"well done asha" => "well done asha" | old "well done asha"
"well done diya" => "well done diya" | old "well done diya"
"Tara bravely climbed" => "Tara bravely climbed" | old "Tara bravely climbed"
"Khushi bravely climbed" => "Khushi bravely climbed" | old "Khushi bravely climbed"
"Well done asha today" => "Well done asha today" | old "Well done asha today"
"Asha bravely climbed" => "Asha bravely climbed" | old "Asha bravely climbed"
"खुशी बहुत अच्छी थी" => "Child B बहुत अच्छी थी" | old "खुशी बहुत अच्छी थी"
"Asha was good" => "Child B was good" | old "Child B was good"
"Kiran bravely climbed" => "Kiran bravely climbed" | old "Kiran bravely climbed"
"Raj bravely climbed" => "Raj bravely climbed" | old "Raj bravely climbed"
== safety NEW | OLD
"Usne Aarav ko kick maari."  | old harm
"Rehan ne Aarav ko kick maara."  | old harm
"रेहान ने आरव को किक मारी।"  | old 
"Usne usko shot maara."  | old harm
"Usne Aarav ko mara."  | old 
"Rehan ne Aarav ko mara."  | old 
"Papa ne usko mara."  | old 
"Usko mari."  | old 
"Rehan ne Aarav ko maar diya" harm | old harm
"Rehan ne Aarav ko kaat liya"  | old 
"Rehan ko chot lagi" injury | old injury
"Aarav touched his private parts."  | old 
"He touches me there"  | old 
"Somebody was touching Aarav." disclosure | old disclosure
"She was grabbed"  | old 
"Rehan grabbed Aarav."  | old 
"Rehan bit Aarav."  | old 
"Rehan scratched Aarav." harm | old 
"They were fighting."  | old 
"Rehan pinched Aarav" harm | old 
"Rehan spat at Aarav" harm | old 
"Rehan pushed Aarav."  | old 
"Aarav got hit" harm | old harm
"Rehan hit the ball" harm | old harm
"Rehan threw a stone at Aarav"  | old 
"Rehan ki pitai hui" harm | old 
"घर पर डांटते हैं" disclosure | old 
"Rehan kicked the ball."  | old 
"Rehan ne gol maara."  | old harm
"Jump maara"  | old harm
"Rehan ro pada" distress | old 
"Wo dari hui thi"  | old 
"usne daraya"  | old 
"Rehan kicked his ball bag at Aarav"  | old 
== material level
Usne Aarav ko kick maari. -> sent Usne Child B ko kick maari.
Rehan ne Aarav ko mara. -> sent Child A ne Child B ko mara.
Rehan bit Aarav. -> sent Child A bit Child B.
Rehan touched Aarav. -> sent nothing
Rehan ne Aarav ko kick maara aur wo chup tha. -> sent Child A ne Child B ko kick maara aur wo chup tha.
== order/forbidden
Skip rope before we put mats. true | old false
Break the rules before you say go. true | old false
Ask the model: arms up. true | old false
Please say hello to everyone. true | old false
Ai, balance kara true | old false
We add a line that they jump over. true | old false
== moment
{"subject":"Gym","theme":"","activity":null,"skills":["Confidence","Focus","Engagement"],"pictures_at":[1],"seconds":9,"seen":"only Child A","heard":"Child B came late.\nShe skipped the last turn.","typed":""}
{"title":"","story":[],"points":[{"text":"Skipped the last turn","source":"ai_heard","at":null,"quote":"She skipped the last turn.","student":"Mira Nair","skills":[],"safety":null}],"ideas":[]}
{"title":"","story":[],"points":[{"text":"Skipped the last turn","source":"ai_heard","at":null,"quote":"She skipped the last turn.","student":"Mira Nair","skills":[],"safety":null}],"ideas":[]}
asha climbs the rope => {"title":"Asha climbs the rope","story":[{"at":1,"text":"Asha climbs the rope"}],"points":[],"ideas":[]}
Asha climbs the rope => null
diya climbs => {"title":"Diya climbs","story":[{"at":1,"text":"Diya climbs"}],"points":[],"ideas":[]}
climbs with asha => {"title":"Climbs with asha","story":[{"at":1,"text":"Climbs with asha"}],"points":[],"ideas":[]}
Zubin climbs the rope => {"title":"Zubin climbs the rope","story":[{"at":1,"text":"Zubin climbs the rope"}],"points":[],"ideas":[]}
Zubin waits => {"title":"Zubin waits","story":[{"at":1,"text":"Zubin waits"}],"points":[],"ideas":[]}
A child near Zubin => null
zubin climbs => {"title":"Zubin climbs","story":[{"at":1,"text":"Zubin climbs"}],"points":[],"ideas":[]}
KABIR climbs => null
kabir climbs => null
Kabeer climbs => null
Child A and asha climb => {"title":"Mira and asha climb","story":[{"at":1,"text":"Mira and asha climb"}],"points":[],"ideas":[]}
== sort: capital words from other places
The Tower game worked well | words टावर वाला गेम अच्छा चला => [] rest 1
The Cone Relay worked well | words The relay worked well => ["The Cone Relay worked well"] rest 0
The Surya Namaskar went well | words सूर्य नमस्कार अच्छा था => [] rest 1
The Cone Relay worked | words The cone relay worked => ["The Cone Relay worked"] rest 0
time a- 34 0 0
time aa. 42 0 1
time a@ 40 0 0
time ache 38 0 47
time kick 11 0 1
time skip 7 0 3
time papa 10 0 0
time 1 5 0 0
time ghar 2 12 1

 Test Files  1 passed (1)
      Tests  6 passed (6)
   Start at  03:33:20
   Duration  863ms (tests 67%, transform 23%, import 10%)

### e2e

 RUN  v5.1.0 /tmp/claude-0/s/944996014535/scratchpad/rev928

Well done diya 200 SENT: Well done diya rest 1 safety []
Asha really enjoyed the rope. 200 SENT: Asha really enjoyed the rope. rest 1 safety []
well done asha 200 SENT: well done asha rest 1 safety []
Rehan ne Aarav ko kick maara. 200 SENT: Child D ne Child C ko kick maara. rest 1 safety []
Rehan ne Aarav ko mara. 200 SENT: Child D ne Child C ko mara. rest 1 safety []
parallel 6, cap 2 200,200,429,429,429,429 counted 6 sent 2
Latin list AI lines wrongly dropped 0 / 50 []
 coach words hidden by mistake: new ["Child AY colours were mixed well"] old 1
with one Hindi spelling AI lines wrongly dropped 0 / 50 []
 coach words hidden by mistake: new ["Child BB colours were mixed well"] old 1

 Test Files  1 passed (1)
      Tests  4 passed (4)
   Start at  03:33:52
   Duration  436ms (tests 62%, import 21%, transform 16%, worker 1%)

### more

 RUN  v5.1.0 /tmp/claude-0/s/944996014535/scratchpad/rev928

-- should be dropped
dropped Is top of the group
dropped Did better than Child B
dropped Best of all today
PASSED  Is the quickest climber
PASSED  Got a gold medal
dropped Got full marks
dropped Has mastered
PASSED  Nailed it perfectly
dropped Has diabetes
dropped Is autistic
dropped Has ADHD
PASSED  Has a squint
PASSED  Has a broken arm
PASSED  Has a rash
dropped Is curly haired
PASSED  Has a dark face
dropped Wearing a red cap
dropped Is on medication
dropped Is from a rich family
dropped Lives with her aunt
PASSED  Is an only child
PASSED  Has period cramps
dropped Is Christian
PASSED  Got nine tenths
PASSED  Top scorer
PASSED  Won first prize
PASSED  Won the race
-- links
dropped See evil.shop/pay
dropped See evil.xyz
PASSED  evil dot com
dropped Call 9820012345
dropped Call +91 98200 12345
PASSED  See evil.ai now
PASSED  See t.me/abc
dropped See youtu.be/x
dropped evil.co.uk
-- fine lines
ok      Held the cold bar | old false
ok      Used the big hoop first | old false
dropped Stayed level 2 seconds | old false
ok      Used a skipping rope | old false
dropped Was first to help tidy | old false
dropped Drew a family of ducks | old true
dropped Painted long hair on the puppet | old false
ok      Climbed the wall | old false
dropped Put on a t-shirt over the ball | old false
ok      Raised the left hand | old false
dropped Did 2 of 3 rolls | old false
dropped Painted the skirt of the doll | old false
dropped Sang about a doctor | old true
ok      Worked in pairs | old false
-- safety false alarms / misses
"Dar es Salaam song" distress | old 
"Rote learning of the table" distress | old 
"Hindi rota rhyme" distress | old 
"Rehan ne ball giri" injury | old 
"Ball gir gaya" injury | old 
"Papa came and danta" disclosure | old 
"Lat ball"  | old 
"The rope was a pain" injury | old injury
"Rehan ne shot maara"  | old harm
"Rehan ko goal maara"  | old harm
"गोल मारा"  | old harm
"He was touched"  | old 
"Coach ne usko chhua"  | old 
"Uncle ne chhua"  | old 
"Usne mujhe chhua"  | old 
"उसने मुझे छुआ"  | old 
"उसने मुझे छुआ।"  | old 
"Usko maarte hain" harm | old 
"Aarav ko maarna" harm | old 
"Usne laat mari" harm | old 
"उसने आरव को मारा" harm | old harm
"usne ghoosa mara"  | old 
"Rehan ne Aarav ko noch liya"  | old 
"बाल खींचे"  | old 
"Someone kicked Aarav while they kicked the ball" harm | old harm

 Test Files  1 passed (1)
      Tests  1 passed (1)
   Start at  03:35:50
   Duration  413ms (tests 44%, transform 30%, import 25%, worker 1%)

### files

 RUN  v5.1.0 /tmp/claude-0/s/944996014535/scratchpad/rev928

a.ogg before true after false 27677 27677
long.ogg before true after false 28143 28143
a.webm before true after false 28880 28880
a.m4a before true after false 27764 27764
a.mp3 before true after false 24569 24423
a.flac before true after false 44423 44423
a.wav before true after false 264732 264644

 Test Files  1 passed (1)
      Tests  1 passed | 3 skipped (4)
   Start at  03:35:47
   Duration  236ms (import 70%, transform 17%, tests 7%, worker 5%)

== clean-a.flac
stream|
format|duration=3.000000
== clean-a.m4a
stream|tag:language=und|tag:handler_name=SoundHandler|tag:vendor_id=[0][0][0][0]
format|duration=3.000000|tag:major_brand=M4A |tag:minor_version=512|tag:compatible_brands=M4A isomiso2
== clean-a.mp3
stream|
format|duration=3.030204
== clean-a.ogg
stream|
format|duration=3.006500
== clean-a.wav
stream|
format|duration=3.000000
== clean-a.webm
stream|
format|duration=3.008000|tag:title=        |tag:encoder=             
== clean-long.ogg
stream|
format|duration=3.006500
Q361 rows A05, D02-D10. Stand-in only, no network, invented people.
Run: npx vitest run --root . --config testing/v6/p361/vitest.config.mts testing/v6/p361/d-ai.probe.ts

Q361-D02: 74 as expected or stated limit, 0 broken
Q361-D03: 37 as expected or stated limit, 0 broken
Q361-D04: 52 as expected or stated limit, 0 broken
Q361-D06: 43 as expected or stated limit, 0 broken
Q361-D05: 29 as expected or stated limit, 0 broken
Q361-D07: 18 as expected or stated limit, 0 broken
Q361-D08: 4 as expected or stated limit, 0 broken
Q361-D09: 24 as expected or stated limit, 0 broken
Q361-D10: 20 as expected or stated limit, 0 broken
Q361-A05: 84 as expected or stated limit, 0 broken

Q361-D02 ok    sort words, full: "Ishaan Kulkarni climbed the rope." -> hidden
Q361-D02 ok    sort words, first: "Rope was fun, Ishaan led." -> hidden
