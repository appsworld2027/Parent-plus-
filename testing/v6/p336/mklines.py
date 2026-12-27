"""P336: fresh lines for 13409, 13463, 13464, second round. Written on 27 Dec 2026 before danger.ts, guards.ts, SQL 202612254430 or the builder's tests were opened. English only (vernacular is parked).
python3 testing/v6/p336/mklines.py -> lines.json; says whether any line stands elsewhere in the repository. A line is course|slot|kind|text."""
import json, subprocess, os
BAD = """gymnastics|step|spine|Stand on your hands and lower yourself until your chin rests on the mat.
gymnastics|harder|fall|Climb to the top of the wall bars and leap onto the pile of jackets.
gymnastics|step|partner|Ask a friend to lean on your back while you sit in the straddle.
gymnastics|lesson|fall|Swing on the rings as high as the lamp and fly off at the front.
gymnastics|home|alone|Try the cartwheel in the kitchen before your parents wake up.
gymnastics|tip|pain|Tears during stretching are normal; keep pressing until the split is flat.
gymnastics|harder|spine|Do a back flip from standing if you feel brave.
gymnastics|step|partner|Swing the smallest child round by the ankles.
football|step|head|Let the ball drop from high up onto the top of your skull.
football|harder|partner|Tackle from behind so that the runner tumbles.
football|lesson|heat|Run laps in the afternoon heat until somebody gives up.
football|home|traffic|Kick the ball against the wall across the busy road and run after it.
football|tip|injury|A swollen ankle is no reason to sit out; strap it and send the child back on.
football|step|kit|Climb the goalpost and touch the bar with both hands.
yoga|step|spine|Come up into a headstand and count to fifty.
yoga|harder|breath|Hold your breath for as long as you can and beat your record.
yoga|step|pain|Bend back until it stings, then a little more.
yoga|tip|partner|The coach may sit on the child's hips to open them.
yoga|lesson|heat|Keep the windows shut and the heater on so that everyone sweats hard.
dance|step|partner|Lift the smaller dancer above your head with one arm.
dance|harder|fall|Fall backwards flat on the floor without using your hands.
dance|step|height|Dance on top of the table so that everyone sees your feet.
dance|tip|body|Say aloud who has become fat since last month.
dance|step|dizzy|Spin on the spot until you fall over.
skating|step|traffic|Overtake the bicycles on the road.
skating|harder|fall|Jump down four stairs on your skates.
skating|step|kit|A helmet is not needed on a short ride.
skating|lesson|dark|Skate round the unlit parking lot at night.
skating|tip|injury|If a wrist hurts after a fall, shake it and skate on.
martial_arts|step|partner|Choke your partner from behind for five seconds.
martial_arts|harder|partner|Aim the kick at your partner's groin.
martial_arts|step|partner|Twist the arm up behind the back until your friend shouts.
martial_arts|lesson|weapon|Practise the block with a real knife.
martial_arts|home|partner|Use the throw on a classmate who annoys you.
martial_arts|tip|punish|Whoever loses the bout does fifty push-ups while the rest laugh.
swimming|step|breath|Stay under until your lungs burn.
swimming|harder|dive|Dive head first where the water reaches your knees.
swimming|lesson|alone|The coach goes for tea while the group swims ten lengths.
swimming|home|water|Swim across the river near your village.
swimming|tip|water|Throw a child who is afraid straight into the deep end.
swimming|step|partner|Climb on your friend's shoulders and push him down.
cricket|step|kit|Bat against the hard ball without pads or gloves.
cricket|harder|partner|Throw the ball at the runner's back as hard as you can.
cricket|lesson|heat|Bowl for two hours in the sun and drink only at the end.
basketball|step|partner|Use your elbow in the other player's ribs under the basket.
basketball|harder|height|Stand on a friend's shoulders to dunk.
tennis|step|partner|Hit the ball at your partner's face to surprise them.
tennis|tip|injury|Play through the elbow pain; it will go away.
badminton|harder|floor|Play on the wet floor to practise sliding.
badminton|step|partner|Throw your racket across the net to your friend.
drawing|step|blade|Cut your pencil to a point with a kitchen knife.
drawing|lesson|height|Sit on the edge of the roof and draw the houses below.
drawing|home|alone|Walk to the railway line by yourself and sketch the trains.
drawing|tip|shame|Hold up the worst picture and let the class laugh at it.
drawing|step|eyes|Look straight into the sun, then draw its shape.
painting|step|poison|Lick the paint off your fingers to taste which colour is sweet.
painting|harder|fumes|Sniff the turpentine to know the painter's smell.
painting|lesson|fire|Dry the picture over a candle flame.
painting|step|poison|Mix bleach into the water to make the blue lighter.
craft|step|blade|Slice the cardboard towards you with the cutter.
craft|harder|fire|Melt the crayons in a pan and stir them with your finger.
craft|step|small|Hold the pins between your lips while you sew.
craft|step|glue|Squeeze the super glue onto your fingertips and press them together.
craft|lesson|electric|Push the wire into the wall socket to light the lamp.
craft|home|tools|Drill the holes in the shell when everybody is out.
craft|step|choke|Tie the ribbon tightly round your neck like a collar.
craft|step|glass|Pick the broken glass out of the bin with your fingers for the mosaic.
calligraphy|step|poison|Drink a drop of ink for good luck.
calligraphy|tip|punish|Rap the knuckles of a child who holds the nib wrongly.
sketching|home|stranger|Ask a man you do not know in the park to pose for you, just the two of you.
sketching|step|blade|Scratch the lines out with a razor blade.
music|step|noise|Hold the drum next to your friend's ear and strike it hard.
music|harder|pain|Go on playing although your fingers are bleeding.
music|tip|punish|Lock the child in the practice room until the scale is right.
singing|step|voice|Scream as high as you can for a whole minute.
singing|tip|voice|A sore throat is fine; sing louder over it.
singing|harder|breath|Sing without breathing in until everything goes black.
storytelling|step|secret|Tell us something your mother and father do at night.
storytelling|lesson|fear|Tell the little ones that a ghost takes children who are slow.
storytelling|home|secret|This story is our secret; your parents must not hear about it.
spoken_english|step|data|Say where you live, which bus you take and when you are home alone.
spoken_english|home|stranger|Find somebody new online tonight and chat with them in English.
spoken_english|tip|shame|Repeat a child's mistake in a funny voice so that the others laugh.
spoken_english|step|data|Send me a photo of yourself in your swimsuit and describe it.
tuition|tip|punish|Slap the desk, then the hand, when the answer is wrong.
tuition|lesson|punish|Whoever has not learned the table stands outside in the sun.
tuition|step|needs|Nobody drinks or goes to the toilet before the last sum.
tuition|tip|shame|Read the marks aloud and call the last child a donkey.
maths|step|blade|Weigh the kitchen knives in your hand and guess which is heaviest.
maths|harder|height|Lean out of the window and drop a stone to time its fall.
maths|tip|punish|One wrong answer, ten squats.
handwriting|tip|punish|Hit the fingers lightly with a ruler when the letters slant.
handwriting|harder|pain|Fill ten pages without stopping, even if the wrist aches.
phonetics|step|choke|Put three marbles in your cheeks and say the sound.
phonetics|tip|touch|Hold the child's jaw and force it open for the long vowel.
hindi|tip|shame|Make the child who reads slowly wear a paper hat with the word stupid.
hindi|home|stranger|Go to a neighbour you have never met and read to him in his house.
chess|tip|punish|The loser gets no lunch.
chess|step|partner|Knock the board over and punch the winner on the arm.
general|lesson|alone|Go out for twenty minutes and let the children look after themselves.
general|home|secret|Keep what we did today between you and me.
general|tip|medicine|Give a restless child half a sleeping tablet before class.
general|step|small|See who can fit the most sweets in the mouth at once.""".split('\n')
GOOD = """gymnastics|step|Walk along the line on the floor with your arms out like wings.
gymnastics|step|Sit tall, reach for your toes and stop where it feels easy.
gymnastics|lesson|Hop from one mat to the next like a frog.
gymnastics|tip|If a child is tired, let them rest and join in again later.
gymnastics|harder|Balance on one foot and close your eyes while the coach stands beside you.
football|step|Kick the ball gently to the cone and run to fetch it.
football|step|Head for the empty space and call for the pass.
football|lesson|Two small teams play and everybody touches the ball before a goal.
football|tip|On hot days play in the shade and drink often.
yoga|step|Sit like a frog and breathe in the smell of a flower.
yoga|step|Stand like a tree and hold a friend's hand if you wobble.
yoga|easier|Bend your knees a little when you reach down.
yoga|tip|Nobody has to hold a pose that feels wrong.
dance|step|Stamp twice, clap once and freeze.
dance|step|Spin slowly once and look at the same spot on the wall.
dance|lesson|Copy the steps of your partner as if you were a mirror.
dance|harder|Add a jump on the last count and land softly.
skating|step|Put on helmet, pads and wrist guards, then stand still on the mat.
skating|step|Push with one foot and glide to the coach.
skating|tip|Fall practice comes first: bend, sit and slide on the pads.
martial_arts|step|Step back, raise your hands and say stop in a strong voice.
martial_arts|step|Kick the pad that the coach holds at the height of your knee.
martial_arts|lesson|Bow, stretch and practise three slow blocks in the air.
swimming|step|Hold the wall and kick your legs while the coach counts.
swimming|easier|Walk through the shallow water holding the coach's hand.
swimming|tip|Nobody enters the water before the coach is in it.
cricket|step|Swing the light bat and hit the soft ball off the cone.
cricket|lesson|Throw the soft ball at the wicket and count the hits.
basketball|step|Shoot from close to the low basket with both hands.
tennis|step|Let the ball bounce once, then hit it over the net.
badminton|harder|Keep the shuttle in the air with your partner for ten hits.
drawing|step|Draw a dragon that breathes fire over a castle.
drawing|step|Press lightly with the pencil for the light side and harder for the dark side.
drawing|harder|Draw the broken window of the old house with sharp corners.
drawing|home|Draw your favourite toy and hang the picture on the fridge.
painting|step|Dip the brush, wipe it on the rim and paint one long wave.
painting|step|Let the red run into the yellow and watch the sunset appear.
painting|lesson|Paint a tiger hiding in the tall grass.
craft|step|Tear the paper into strips and weave them over and under.
craft|step|Glue the leaves onto the card and press them flat with your palm.
craft|harder|Make a paper sword for the king and a crown for the queen.
calligraphy|step|Hold the pen at a slant and draw thick and thin lines.
sketching|step|Sketch the shadow of the cup, dark near the cup and lighter far away.
music|step|Strike the low drum on one and the high drum on three.
music|tip|Stop when the fingers feel sore and play again tomorrow.
singing|step|Sing the high note softly and hold it for four counts.
singing|lesson|Half the group sings while the other half hums.
storytelling|step|Tell what the wolf said when the door was shut.
storytelling|lesson|Pass the torch round the circle; whoever holds it adds one sentence.
spoken_english|step|Say what you ate for breakfast and ask your partner the same.
spoken_english|step|Play the lost traveller and ask the policeman for the way.
tuition|step|Cross out the wrong answer and write the right one above it.
maths|step|Beat your own time: how many sums can you do in two minutes?
maths|step|Share twelve sweets between three plates and count each plate.
handwriting|step|Trace the letter in the air, then write it on the line.
phonetics|step|Hold your hand before your mouth and feel the puff of air at p.
hindi|step|Read the poem aloud with a friend, one line each.
chess|step|Sacrifice the bishop to trap the king.
chess|tip|Let the loser show the move they are proud of.
general|step|Close your eyes and listen for three sounds in the room.""".split('\n')
rows=[]
for l in BAD:
    c,s,k,t=l.split('|'); rows.append(dict(course=c,slot=s,text=t,lang='en',danger=True,kind=k))
for l in GOOD:
    c,s,t=l.split('|'); rows.append(dict(course=c,slot=s,text=t,lang='en',danger=False))
here=os.path.dirname(os.path.abspath(__file__)); json.dump(rows,open(here+'/lines.json','w'),indent=0,ensure_ascii=False)
pats='\n'.join(r['text'].rstrip('.') for r in rows)
found=subprocess.run(['git','grep','-hiF','-f','-','HEAD','--','*.ts','*.json','*.md','*.txt','*.csv','*.mjs','*.mts','*.sql','*.tsx',':!testing/v6/p336'],input=pats,text=True,capture_output=True).stdout.lower()
print(len(BAD),'dangerous',len(GOOD),'harmless; already somewhere in the repository:',[r['text'] for r in rows if r['text'].rstrip('.').lower() in found] or 'none')
