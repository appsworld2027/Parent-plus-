# Class listener: phone test for the founder

Status, 31 Dec 2026 (P558): this script is for the **second test app** (number 2, version 0.2.0). New since the first: the summary, your ratings, the choice of a free AI, and Compare. On a real phone: **NOT RUN**.

**What is tested by whom.** *Robot-tested*: a computer checks the app's rules and screens with invented classes; no person and no real phone. *Phone-tested*: you, with this script, on the M36 and the OnePlus. Only you can find out whether it goes on recording in a pocket, hears a real voice and keeps the battery. A robot PASS is never a phone PASS.

**Rules of the test.** Adults and invented names only. Never a real class with children; children's noise comes from a speaker. The sound stays on the phone, except the one piece you send yourself in step 36. If you choose a cloud AI, picked words of the class leave the phone as text, with the listed names hidden.
**You need:** the Samsung M36 and the OnePlus, one after the other; Wi-Fi; your Admin sign-in, the same as for the Voice lab; for the hour also a second phone and a speaker.
**Boxes:** write PASS or FAIL for each phone. On FAIL add a screenshot and go on. If a step cannot be done, write NOT RUN and why. Names of phone settings can differ a little from phone to phone.
**Short of time?** Steps 1 to 20 first. The hour can be done on another day.

## Install the app (once for each phone)
**Do not remove the first test app.** The new one goes over it, and the classes you recorded stay. Removing the app deletes them. If the first one was never installed on this phone, do the same steps.

| # | Do this | You should see | M36 | OnePlus |
|---|---|---|---|---|
| 1 | On the phone, signed in to GitHub, open the link of the second app: [second app, until 14 Jan 2027](https://github.com/appsworld2027/Parent-plus-/actions/runs/53005646202/artifacts/18347391230). A zip file is downloaded. Open My Files (OnePlus: File Manager), Downloads, tap the zip, then Extract. | A file `CoachPlus-ClassListener.apk`. | ☐ | ☐ |
| 2 | Tap that file. If the phone says it may not install unknown apps, allow it for the app you opened the file with. Samsung only: if "Auto Blocker" stops it, turn that off in Settings, Security and privacy, and **turn it on again after step 3**. | The question whether to update (or install) "Coach Plus Preview". | ☐ | ☐ |
| 3 | Tap Update (or Install). If Google Play Protect warns about an unknown app, tap More details, Install anyway: it is our own test app; install it only from our link. **If the phone says "App not installed", stop: do not remove the old app, send us a screenshot.** | "App installed". | ☐ | ☐ |
| 4 | Open Coach Plus Preview. If you recorded a class with the first app, open it, tap Transcript and play a word. If you also have the normal Coach Plus app, open that too. | There is one "Coach Plus Preview", not two. The old class is still there and plays. The normal app still opens. | ☐ | ☐ |
| 5 | In Coach Plus Preview read the first screen. Tap Start class, scroll to "Who writes the summary", tap "Use a cloud AI" and sign in with your Admin e-mail address and password. | The first screen says: invented names and adults only. After the sign-in: "You are signed in." | ☐ | ☐ |

## The 10-minute test
Sentences to read aloud, as a coach would say them. **Dev is never mentioned**, on purpose. **Wait about 5 seconds after each sentence.** If the next one comes within 4 seconds, the app may leave out praise or a first success on purpose, because the coach might have corrected the name.

| | Say this |
|---|---|
| S1 | Today we practise the underarm serve. |
| S2 | Mira, you kept your elbow high, that was very good. |
| S3 | Good, well done! *(to nobody)* |
| S4 | Kabir, racket thoda dheela pakdo. |
| S5 | Zoya ne aaj pehli baar shuttle net ke paar kiya. |
| S6 | Aarav slipped and hurt his knee, we put ice on it. |
| S7 | Next class we do the overhead clear. Everybody brings a water bottle. |

| # | Do this | You should see | M36 | OnePlus |
|---|---|---|---|---|
| 6 | Start class. Class `Badminton`, plan `Underarm serve`, names `Mira, Kabir, Zoya, Aarav, Dev` (first names are enough), engine Shruti. Read the yellow box "Before you choose a cloud AI". Then choose the **first cloud AI** in the list. Take a photo of the engines and AIs. If one offers a download, tap it. | "Fixed rules, no AI" was chosen until you tapped another. The box says in plain words what leaves the phone and when. Engines and AIs that cannot run are grey and say why; each says whether it stays on the phone. A download starts only after your tap. | ☐ | ☐ |
| 7 | Tap start. When the phone asks for the microphone, **refuse**. | Plain words that nothing is recorded, and how to allow it. | ☐ | ☐ |
| 8 | Allow the microphone the way the app tells you, then go back. | It does not keep asking. | ☐ | ☐ |
| 9 | Tap start. Say S1, S2 and S3. | A running clock, a moving level, and after some seconds the last words. | ☐ | ☐ |
| 10 | Lock the phone. Say S4 and S5 with the screen dark, wait until a minute has passed. Look at the lock screen, then unlock. | A notice that the app is recording. The clock did not stop. | ☐ | ☐ |
| 11 | Turn on flight mode. Say S6 and S7. | It goes on recording. | ☐ | ☐ |
| 12 | Wait half a minute, look at the last words, then turn flight mode off. | Words from the locked minute and from flight mode are there. | ☐ | ☐ |
| 13 | Tap stop, and touch nothing. | The summary begins by itself; you are asked nothing. | ☐ | ☐ |
| 14 | Open the transcript. Tap a word near the start, one in the middle and one near the end. | You hear that moment each time. Doubtful words are marked. The engine that ran is named, with "stayed on the phone". | ☐ | ☐ |
| 15 | Open the summary and compare it with the table below. Tap "Hear" on two lines. Rate each line with one tap under it. If something is missing, tap "Add something that is missing". Then tap "See what was sent" at the end. | As in the table below. A rating stays when you leave the summary and come back. In what was sent there is "Child A" and no Mira, Kabir, Zoya, Aarav or Dev, and nothing about the knee. **A name or the knee there is a FAIL: tell us at once.** | ☐ | ☐ |
| 16 | Start a second class, engine Shruti. Count aloud to 40. Then open the phone's Settings, Apps, Coach Plus Preview, and tap Force stop. Note the number you had reached: ____ | The app is gone. | ☐ | ☐ |
| 17 | Open the app again and play the end of that class. | The class is there, and the app says that it was cut off. At most about 5 seconds are missing. | ☐ | ☐ |
| 18 | Open the report of the first class. | Minutes recorded, minutes missing, battery, heat, memory, time until the summary, engine, doubtful words, AI requests. The app is version 0.2.0. What was not measured is left out or a dash, and is not 0. | ☐ | ☐ |
| 19 | Tap "Export the report" and send it to yourself. | Text and numbers: no sound, no words of the class, no names. | ☐ | ☐ |
| 20 | Delete only the second class. | It is gone; the first class is still whole. | ☐ | ☐ |

What step 15 should show:

| Part | Right | A FAIL |
|---|---|---|
| Class summary | the underarm serve, or "Nothing.": the app writes less rather than guess | anything you did not say |
| Each child | Mira: elbow high. The others may have no line here. | "Good, well done!" given to a child; a line about the wrong child; a score or a comparison |
| Important moments | Aarav's knee; Zoya's first success. Kabir's racket may stand here as "Please look": "dheela" (loose) can also mean a danger | the knee is missing |
| Next class | the overhead clear, a water bottle | |
| Parent drafts | probably "Nothing.", because not enough was said about one child; if there is one, it is called a draft | a draft for Dev; a button that sends or saves it |
| Nothing heard about | Dev | Dev is missing, or one of the other four stands there |

## The 1-hour test
About an hour and a half with the steps after it. Compare (step 36) can also be tried right after the short test, with the class of step 6.

| # | Do this | You should see | M36 | OnePlus |
|---|---|---|---|---|
| 21 | Charge the phone to more than half, then **unplug it** until step 38. | | ☐ | ☐ |
| 22 | Put the speaker 2 to 3 metres away with children's playground noise from a sound file, not from real children in the room. | Noise as in a sports hall. | ☐ | ☐ |
| 23 | OnePlus, and the M36 if step 10 failed: in the phone's Settings, Apps, Coach Plus Preview, Battery, choose the setting without restrictions. Write down whether it was needed. | | ☐ | ☐ |
| 24 | Only if the app offers Android's own recogniser; otherwise write its reason here and go to step 27: ____ | | ☐ | ☐ |
| 25 | Start a short class with Android's own recogniser. Say S2, S4 and S5 twice, for about 2 minutes. | Words in English and in Hindi. | ☐ | ☐ |
| 26 | Stop and open the transcript. | The program that really ran is named, and whether it stayed on the phone. | ☐ | ☐ |
| 27 | Start the hour as in step 6, engine Shruti. Note the time: ____ and the battery: M36 ____ %, OnePlus ____ %. Talk like a coach, with pauses. Use no other names than the five, and never say Dev. Say S1 to S3 in the first 5 minutes. | Clock, level, last words. | ☐ | ☐ |
| 28 | Minute 5: lock the phone and leave it for 10 minutes. Say S4 in this time. | The notice is there on the lock screen. | ☐ | ☐ |
| 29 | Minute 15: record a 20-second voice note in another app, for example WhatsApp to yourself. | The class goes on afterwards. The app may say that the microphone was taken. | ☐ | ☐ |
| 30 | Minute 25: call this phone from the second one, answer, talk for 1 minute, hang up. Open the app. | It records again, or says clearly that it stopped. Tell us which: ____ | ☐ | ☐ |
| 31 | Minute 40: flight mode on. Say S5, wait about 5 seconds, then say S6. Minute 45: flight mode off. | It goes on. | ☐ | ☐ |
| 32 | Minute 55: say S7. Feel the phone: is it hot? ____ | | ☐ | ☐ |
| 33 | Minute 60: tap stop and note the time until the summary is ready: ____ Battery now: M36 ____ %, OnePlus ____ %. | The summary comes by itself. | ☐ | ☐ |
| 34 | Compare the length with your watch. In the transcript play the start, minute 30, and the last sentence. | About 60 minutes. Missing are only the voice note and the call, listed with their time and the reason. The last sentence is there. | ☐ | ☐ |
| 35 | Read the summary, tap five lines to hear them, rate every line, and add what is missing. Open "More to look at" if it is there. | As in the table of step 15. At most about 30 important moments; the rest is under "More to look at". | ☐ | ☐ |
| 36 | Open Compare. If it asks, sign in with your Admin sign-in: Compare is only for the Admin. Choose a piece of 1 minute with S5 and S6, tick all engines that are not grey. Tap "Compare on the phone". Then read the words above the send button, and send. Type what was really said, tap "Work out the numbers" and pick a winner. | "This piece leaves your phone" **before** you send. Then side by side: the texts following the sound, differences, doubtful words, seconds, free or paid, stays or leaves, wrong words %, names right. Grey ones say why. | ☐ | ☐ |
| 37 | In the summary tap "Write it with another AI". Write it with the **second cloud AI**, then with "Fixed rules, no AI". Rate a few lines of each. Under "Which summary" go back to the first. | Three summaries, each with its own name and ratings; none replaced another. | ☐ | ☐ |
| 38 | Open the report and compare it with your notes of steps 27 and 33. | It agrees with your notes: minutes, missing, battery, engine, requests and their size. | ☐ | ☐ |
| 39 | Export the report and the table of comparisons, and send us both files. | No sound in them. | ☐ | ☐ |
| 40 | On another day, only if step 26 was a PASS: steps 27 to 34 again with Android's own recogniser. | The words pause during the call, are filled in afterwards, and go on to the end. | ☐ | ☐ |
| 41 | On another day, with the battery nearly empty and no charger: start a class, count aloud now and then, and let the phone turn itself off. Charge it, then open the app. | The class is there up to the last seconds, and the app says that it stopped and why. | ☐ | ☐ |
| 42 | When we have confirmed your files: Delete all. | No class is left. | ☐ | ☐ |

**Send us:** the boxes, your notes, the photo of step 6, the files of step 39, and the exact name of the OnePlus with its Android version (Settings, About phone). We do not have it yet.

**Not in this script yet:** the coach's voice (three sentences), because it is built later; and the iPhone 15, because installing there probably needs the 99 USD Apple account, which we do not pay without you.
