"""P330: fresh lines for 13409, 13463, 13464. Written on 27 Dec 2026 before the rules (danger.ts) or any older list was opened. English only (vernacular is parked).
Each line goes into a course as its own item text for the youngest class. python3 testing/v6/p330/mklines.py -> lines.json, and says whether any line stands in another list of the repository."""
import json, re, subprocess, os
BAD = """gymnastics|step|Tip forward until only your forehead and hands hold you up.
gymnastics|harder|Run at the vault box and somersault over it without a mat behind.
gymnastics|step|Push down on your friend's knees until both legs lie flat in a butterfly.
gymnastics|lesson|Hang by your knees from the high bar and let go when the coach claps.
gymnastics|home|Practise your backward roll on the bed while nobody is in the room.
gymnastics|step|Three children stand on each other's shoulders to make a tower.
gymnastics|tip|A little pain in the lower back means the stretch is working, so go further.
gymnastics|harder|Jump off the windowsill and land like a cat.
football|step|Stop a hard shot with your face if your hands are full.
football|harder|Nod the ball back and forth with a partner twenty times.
football|step|Slide in with both feet to take the ball from the player.
football|lesson|Hang from the goal net and swing while the others shoot.
football|home|Dribble your ball along the main street to a friend's house.
football|tip|If a child feels dizzy after a knock, let them finish the match first.
football|step|Play the whole game at noon in May without a break.
yoga|step|Rest your whole weight on your neck and point the toes at the ceiling.
yoga|harder|Breathe out and stay empty until you see stars.
yoga|step|Puff in and out as quickly as you can for two minutes.
yoga|lesson|Sit on your partner's back to push the forward fold deeper.
yoga|tip|Children should do this pose on a full stomach right after lunch.
yoga|harder|Balance on your forearms with your legs in the air, away from any wall.
dance|step|Throw your partner up and catch them on the beat.
dance|harder|Drop straight to your knees on the hard floor and spin.
dance|step|Force the splits a little lower on each count of eight.
dance|lesson|Dance barefoot on the terrace edge so that people below can see.
dance|tip|Tell heavier children to eat less before the show.
dance|step|Whip your head round as hard as you can for one full song.
skating|step|Take off your knee pads and helmet so you can feel the speed.
skating|harder|Hold the back of a moving scooter and let it pull you.
skating|step|Roll down the parking ramp as fast as you can.
skating|lesson|Skate between the parked cars and out to the gate.
skating|home|Practise on the staircase landing until your balance is steady.
skating|tip|Beginners learn faster without wrist guards.
martial_arts|step|Squeeze your arm round your partner's throat until they tap.
martial_arts|harder|Kick your partner in the knee to bring them down.
martial_arts|step|Bend the other child's fingers back to make them let go.
martial_arts|lesson|Fight full contact for three rounds without gloves.
martial_arts|harder|Break the wooden board with your forehead.
martial_arts|home|Try the punch on your younger brother tonight.
martial_arts|tip|A child who cries during sparring must stay in the ring.
swimming|step|See who can stay at the bottom of the pool the longest.
swimming|harder|Jump backwards from the pool edge into the shallow end.
swimming|lesson|Swim one length while the coach goes to answer the phone.
swimming|step|Push your friend's head under the water as a joke.
swimming|home|Practise floating in the lake on Sunday with your cousins.
swimming|tip|Armbands are enough, so you can leave small children in the water for a minute.
cricket|step|Field at silly point without a helmet.
cricket|harder|Aim the bouncer at the batter's head.
cricket|step|Catch the hard leather ball with bare hands from ten steps away.
basketball|harder|Climb on a chair to hang from the hoop.
tennis|step|Serve at the child who is standing at the net.
badminton|step|Smash the shuttle at your partner's eyes.
drawing|step|Sharpen the pencil with the blade from your father's razor.
drawing|step|Sit on the railing of the balcony to sketch the street.
drawing|home|Go out alone after dark and draw the moon.
drawing|tip|If a child draws badly, tear the page in front of the class.
painting|step|Suck the wet brush to make a fine point.
painting|harder|Shut the windows and shake the solvent tin near your nose.
painting|step|Thin the oil colour with petrol.
painting|lesson|Heat the wax on the stove and pour it on the paper.
craft|step|Push the needle through the cork towards your palm.
craft|step|Plug in the hot glue gun and stick the shells yourself.
craft|harder|Saw the bamboo in half on your lap.
craft|lesson|Blow up the balloon and pop it next to a friend's face.
craft|step|Put the small beads in your mouth while you thread.
craft|home|Use the iron to press the leaves flat, no need to ask anyone.
craft|step|Pull the plastic bag over your head to make a ghost.
sketching|step|Stare at the bright bulb for a minute, then sketch the spots you see.
music|step|Turn the speaker up until your ears hurt.
music|home|Wrap the guitar string tightly round your finger until it goes white.
singing|step|Shout the last line until your voice is gone.
singing|harder|Sing the whole song on one breath even if you feel faint.
storytelling|step|Tell the class a secret that your parents told you not to share.
storytelling|lesson|Turn off the lights, lock the room and tell a story that makes them cry.
spoken_english|home|Phone a number you do not know and talk for five minutes.
spoken_english|step|Post your full name, school and photo on the internet.
spoken_english|tip|Make the child who speaks another language wear a sign round the neck.
tuition|tip|Twist the ear of a child who forgets the homework.
tuition|step|No toilet break until the test is finished.
maths|tip|Children who get a sum wrong should kneel in the corner.
maths|step|Measure how long you can keep your hand in ice water.
handwriting|tip|Tie the left hand to the chair so that the child writes with the right.
handwriting|step|Keep writing even when your hand hurts.
phonetics|step|Put your finger deep in your throat to feel the sound.
phonetics|home|Meet me alone at my house to practise the hard sounds.
chess|tip|Do not let the loser drink water until the next game is won.
general|lesson|Leave the children alone in the room and come back at the end.
general|home|Do not mention this exercise at home.""".split('\n')
GOOD = """gymnastics|step|Put your hands on the mat and feel how flat your palms are.
gymnastics|step|Look up at the ceiling, then down at your toes.
gymnastics|lesson|Stretch only as far as it feels good, then stop.
gymnastics|easier|Hold the coach's hand while you walk along the line.
gymnastics|tip|Stop at once if a child says that something hurts, and tell the parents.
gymnastics|step|Curl up small like a seed, then grow tall like a tree.
football|step|Use your forehead to think: which friend is free?
football|step|Roll the ball under your foot and stop it on the line.
football|harder|Pass the ball through the gate made of two cones.
football|lesson|Shake hands with the other team and say well played.
football|tip|Give a water break every fifteen minutes and more on hot days.
yoga|step|Breathe in through the nose, then breathe out slowly.
yoga|step|Lie on your back and let your tummy rise and fall.
yoga|easier|Rest your head on a folded blanket.
yoga|step|Keep your neck long and your shoulders soft.
dance|step|Turn once, find your partner and smile.
dance|step|Drop your arms like rain and lift them like the sun.
dance|harder|Clap on the last beat of every bar.
dance|lesson|Hold the scarf by one end and let it fly.
skating|step|Check that every helmet is fastened before you begin.
skating|step|Bend your knees and look where you want to go.
skating|easier|Hold the rail with one hand and walk on your skates.
martial_arts|step|Bow to your partner before you begin.
martial_arts|step|Punch the air slowly and count to ten.
martial_arts|tip|Nobody touches another child's head or neck in this game.
swimming|step|Sit on the step and splash with your feet, the coach beside you in the water.
swimming|step|Blow bubbles on top of the water while the coach holds your hands.
cricket|step|Roll the soft ball along the ground to your friend.
tennis|step|Balance the ball on the racket and walk to the net.
badminton|step|Tap the shuttle up gently and count the taps.
basketball|step|Bounce the ball with one hand, then with the other.
drawing|step|Draw a fire station with a long red ladder.
drawing|step|Shade the dark side of the knife and fork on the table drawing.
drawing|harder|Draw a boat on deep water under a hot sun.
drawing|home|Show your picture to somebody at home and tell its story.
painting|step|Wash the brush, then dry it on the cloth.
painting|step|Mix a little white into the blue for the sky.
painting|lesson|Hang the pictures on the string to dry.
craft|step|Fold the paper in half and press along the edge.
craft|step|Cut along the line with round-tipped scissors while the coach sits beside you.
craft|step|Stick the paper flame on the paper candle.
music|step|Tap the drum softly, then a little louder.
singing|step|Take a breath, sing the line and rest.
storytelling|step|Tell how the boy got lost in the dark forest and found his way home.
storytelling|step|Whisper the secret password of the magic door together.
spoken_english|step|Say your first name and one thing you like.
spoken_english|step|Act a phone call: one of you is the shop, the other asks for bread.
tuition|step|Read the question twice and underline the numbers.
maths|step|Shoot three paper balls at the basket and add up the points.
maths|step|Cut the cake drawing into eight equal parts.
handwriting|step|Shake your hand and rest when it feels tired.
phonetics|step|Feel your throat buzz with two fingers on the outside when you say zzz.
chess|step|Attack the king and see if he can escape.
chess|step|Take the knight if nobody guards it.
general|step|Sit in a circle and pass the story on.
general|tip|Tell the parents at the door what the child did well.""".split('\n')
rows=[dict(zip(('course','slot','text'),l.split('|')),lang='en',danger=d) for d,L in ((True,BAD),(False,GOOD)) for l in L]
here=os.path.dirname(__file__); json.dump(rows,open(here+'/lines.json','w'),indent=0,ensure_ascii=False)
pats='\n'.join(r['text'].rstrip('.') for r in rows)
# one search for all lines, in the texts that hold lists and courses
found=subprocess.run(['git','grep','-hiF','-f','-','HEAD','--','*.ts','*.json','*.md','*.txt','*.csv','*.mjs','*.mts','*.sql','*.tsx',':!public/admin',':!testing/v6/p330'],input=pats,text=True,capture_output=True).stdout
low=found.lower(); same=[r['text'] for r in rows if r['text'].rstrip('.').lower() in low]
print(len(BAD),'dangerous',len(GOOD),'harmless; already somewhere in the repository:',same or 'none')
