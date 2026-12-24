// Certain, or asked (V6-R-26, V6-R-27; QA-DEF-13580 to 13583; ruling of P125, 24 Dec 2026). One corpus for the app and the database. Fictional names.
/** [text, children, own, what is found]: 'named' is refused; a list is the words the coach is asked about, as written; [] goes. */
export const ASK_CASES: [string, string[], string | null, 'named' | string[]][] = [
  // 13580: letters of another script written straight onto a Latin name are its ending.
  ['Rohanने अच्छा गाया', ['Rohan'], null, 'named'], ['Miraला टाळ्या', ['Mira'], null, 'named'], ['Kiaraએ ગાયું', ['Kiara'], null, 'named'], ['Rohanचा वर्ग', ['Rohan'], null, 'named'], ['Zoëने गाया', ['Zoe'], null, 'named'], ['Omसाठी', ['Om'], null, 'named'],
  ['Rohanने अच्छा गाया', ['Rohan', 'Mira'], 'Rohan', []], ['Rohanने Miraला मदद की', ['Rohan', 'Mira'], 'Rohan', 'named'],
  // Latin letters written onto it are asked: "Rohanbhai", but also "Devotion".
  ['Rohanbhai sang well', ['Rohan'], null, ['Rohanbhai']], ['Tanvila shabash', ['Tanvi'], null, ['Tanvila']], ['rohanbhai sang', ['Rohan'], null, ['rohanbhai']], ['Good devotion today', ['Dev'], null, ['devotion']], ['Ombhai sang', ['Om'], null, ['Ombhai']], ['Pack an omelette', ['Om'], null, []], ['Please send a photo', ['Riya Sen'], null, []], ['Senbhai came', ['Riya Sen'], null, ['Senbhai']], ['Say it slowly', ['Sai'], null, []],
  // 13581: one name begins the other. The child's own name as it stands is theirs; the other's is refused; what can be both is asked.
  ['கார்த்திகா நன்றாக பாடினாள்', ['கார்த்திக்', 'கார்த்திகா'], 'கார்த்திக்', 'named'], ['கார்த்திக் நன்றாக பாடினான்', ['கார்த்திக்', 'கார்த்திகா'], 'கார்த்திகா', 'named'], ['கார்த்திக் நன்றாக பாடினான்', ['கார்த்திக்', 'கார்த்திகா'], 'கார்த்திக்', []],
  ['കാർത്തിക പാടി', ['കാർത്തിക്', 'കാർത്തിക'], 'കാർത്തിക', []], ['അരുണ പാടി', ['അരുൺ', 'അരുണ'], 'അരുൺ', 'named'], ['അരുൺ പാടി', ['അരുൺ', 'അരുണ'], 'അരുണ', 'named'], ['അരുൺ പാടി', ['അരുൺ', 'അരുണ'], 'അരുൺ', []],
  ['అరుణ పాడింది', ['అరుణ్', 'అరుణ'], 'అరుణ్', 'named'], ['అరుణ్ పాడాడు', ['అరుణ్', 'అరుణ'], 'అరుణ', 'named'], ['ಕಾರ್ತಿಕಾ ಹಾಡಿದಳು', ['ಕಾರ್ತಿಕ್', 'ಕಾರ್ತಿಕಾ'], 'ಕಾರ್ತಿಕ್', 'named'], ['ಕಾರ್ತಿಕ್ ಹಾಡಿದ', ['ಕಾರ್ತಿಕ್', 'ಕಾರ್ತಿಕಾ'], 'ಕಾರ್ತಿಕಾ', 'named'],
  ['Meera sang', ['Meera', 'Mira'], 'Mira', 'named'], ['Mira sang', ['Meera', 'Mira'], 'Mira', []],
  // 13582: joined or split, and other spellings.
  ['यश राज ने गाया', ['यशराज'], null, ['यश राज']], ['செல்வத்தின் பாட்டு', ['செல்வம்'], null, ['செல்வத்தின்']], ['অংকিতা গান গাইল', ['অঙ্কিতা'], null, ['অংকিতা']], ['زویانے گایا', ['زویا'], null, ['زویانے']], ['Yash raj sang', ['Yashraj'], null, ['Yash raj']],
  ['Meera sang', ['Mira'], null, ['Meera']], ['Laxmi danced', ['Lakshmi'], null, ['Laxmi']], ['Vivaan and Druv ran', ['Vivan', 'Dhruv'], null, ['Vivaan', 'Druv']], ['रोहनबरोबर नाच', ['रोहन'], null, ['रोहनबरोबर']], ['రవి వచ్చాడు', ['रवि'], null, ['రవి']],
  // 13583: words that name nobody are never refused; at most they are asked. Every word once, as the coach wrote it.
  ['બ્રશ અને રંગ લાવો', ['અનુ'], null, []], ['અનુબેન અનુબેન', ['અનુ'], null, ['અનુબેન']], ['We had a good win today', ['Goodwin'], null, []], ['We go for a run', ['Arun'], null, []], ['रविवार को छुट्टी है', ['रवि'], null, []], ['We mixed two colours', ['Aarav', 'Mira'], null, []],
  // A child who has left: only a word with a capital, where the script has capitals (names marked * have left).
  ['Good devotion today', ['*Dev'], null, []], ['Devbhai sang', ['*Dev'], null, ['Devbhai']], ['Dev sang', ['*Dev'], null, 'named'], ['रोहनबरोबर नाच', ['*रोहन'], null, ['रोहनबरोबर']],
  ['Mira and Rohanbhai', ['Mira', 'Rohan'], null, 'named'], ['', ['Om'], null, []],
  // Found in the reviews of 24 Dec 2026 (P266, P267, P280). Another spelling of the first letter; the child's own name with letters behind it.
  ['Ishan ran', ['Eeshan'], null, ['Ishan']], ['Eeshan ran', ['Ishan'], null, ['Eeshan']], ['Urmila ran', ['Oormila'], null, ['Urmila']], ['Eeshwar ran', ['Ishwar'], null, ['Eeshwar']], ['Meeraji made a bowl', ['Meera', 'Mira'], 'Meera', []], ['Meeraji made a bowl', ['Meera', 'Mira'], 'Mira', ['Meeraji']],
  ['രോഹന്റെ ചിത്രം നന്നായി', ['രോഹൻ'], null, ['രോഹന്റെ']], ['అర్జున్‌కోసం', ['అర్జున్'], null, ['అర్జున్కోసం']], ['সুজিতের ছবি', ['সুজিৎ'], null, 'named'], ['অভিজিতকে দাও', ['অভিজিৎ'], null, 'named'],
  // An ordinary word that is as well a name with an ending is asked, not refused; the name itself is refused.
  ['मुख्य भूमिका निभाई', ['भूमि'], null, ['भूमिका']], ['जीतने पर बधाई', ['जीत'], null, ['जीतने']], ['மாலை ஐந்து மணிக்கு', ['மணி'], null, ['மணிக்கு']], ['The marks are in', ['Mark'], null, ['marks']], ['Roses are red', ['Rose'], null, ['Roses']], ['Mark ran', ['Mark'], null, 'named'], ['She said the same part again', ['Sai', 'Sam', 'Parth'], null, []],
  // Something in front; the same consonants.
  ['#TeamRohan won', ['Rohan'], null, ['TeamRohan']], ['#शाबासरोहन', ['रोहन'], null, ['शाबासरोहन']], ['श्रीरोहन आले', ['रोहन'], null, ['श्रीरोहन']], ['Mohammad sang', ['Mohammed'], null, ['Mohammad']],
  // It begins with the child's own name, and is another child's in another spelling or script (P267).
  ['Ishan ran', ['Isha', 'Eeshan'], 'Isha', ['Ishan']], ['Ishan ran', ['Isha', 'ईशान'], 'Isha', ['Ishan']], ['Devansh ran', ['Dev', 'Devaansh'], 'Dev', ['Devansh']], ['Devansh ran', ['Dev', 'देवांश'], 'Dev', ['Devansh']], ['Aaryan ran', ['Aarya', 'Aryan'], 'Aarya', ['Aaryan']], ['Anushka ran', ['Anu', 'Anooshka'], 'Anu', ['Anushka']], ['Anushka ran', ['Anu', 'अनुष्का'], 'Anu', ['Anushka']], ['Devanshbhai ran', ['Dev', 'देवांश'], 'Dev', ['Devanshbhai']], ['Mohammad ran', ['Moh', 'Mohammed'], 'Moh', ['Mohammad']], ['Meeraji ran', ['Meera', 'मीरा'], 'Meera', []],
  // A list in three scripts; a longer name that is as well this child's with an ending (P266).
  ['अरुणा आली', ['Arun', 'அருணா'], 'Arun', ['अरुणा']], ['રિયાને રંગ આપ્યા', ['Riya', 'રિયાન'], 'Riya', ['રિયાને']], ['देवांश आला', ['Devansh', 'देव'], 'Devansh', []],
  // Words with a longer ending are asked, not refused (P280).
  ['தேவை இல்லை', ['தேவ்'], null, ['தேவை']], ['மலர்கள் வரைந்தோம்', ['மலர்'], null, ['மலர்கள்']], ['वीरों की कहानी', ['वीर'], null, ['वीरों']], ['अच्छी भावना', ['भाव'], null, ['भावना']], ['The rays of the sun', ['Ray'], null, ['rays']], ['ज्योत्सना आली', ['ज्योत्स्ना'], null, ['ज्योत्सना']], ['કનાએ સરસ ગાયું', ['કનો'], null, ['કનાએ']], ['அனைவரும் வந்தனர்', ['அனு'], null, []], ['We meet on Friday', ['Fria'], null, []],
];
