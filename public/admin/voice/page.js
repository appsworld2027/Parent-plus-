(function() {

// config/public-client.json
	var supabaseUrl = "https://zcgcnycnanqkbdlwojln.supabase.co";
	var supabasePublishableKey = "sb_publishable_d0oW2BYcoiVac4-HOe4otQ_xpkLubU5";

// supabase/functions/_shared/voice-lab/contract.ts
/** Whose free day is used. Speech and feedback of one service share it. */
	const SERVICES = [
		"cloudflare",
		"groq",
		"sarvam"
	];
	const LAB_PATH = "/functions/v1/voice-lab/";
	const LAB = {
		/** Every recording and every chosen file becomes this: WAV, 16 bit, one channel. */ rate: 16e3,
		/** Recording stops by itself. */ seconds: 180,
		/** 180 seconds are 5,760,044 bytes. */ soundBytes: 6e6,
		/** Size of one stored row of sound; RecordInput.piece comes more often. */ pieceSeconds: 2,
		/** Requests to one service in one UTC day. One request = one call that leaves our server. */ usesPerDay: 20,
		serverMs: {
			transcribe: 6e4,
			feedback: 4e4,
			other: 1e4
		},
		pageMs: {
			transcribe: 65e3,
			feedback: 45e3,
			other: 12e3
		},
		names: 30,
		nameLetters: 40,
		skills: 20,
		inputLetters: 80,
		words: 6e3,
		instruction: 8e3,
		promptName: 60,
		prompts: 50,
		lineLetters: 500,
		/** An option's id, also as the database takes it. */ id: /^[a-z0-9][a-z0-9-]{1,39}$/
	};
	/** `status` 0: said by the phone itself, never by the server. `say` is what the founder reads. */
	const LAB_ERRORS = {
		METHOD: {
			status: 405,
			say: "The page asked in the wrong way. Reload it."
		},
		SIGN_IN: {
			status: 401,
			say: "Please sign in again."
		},
		NOT_ADMIN: {
			status: 403,
			say: "This account is not an admin."
		},
		INVALID: {
			status: 400,
			say: "Something in the request is missing or not as expected."
		},
		TOO_LARGE: {
			status: 413,
			say: "The recording is too large to send."
		},
		TOO_LONG: {
			status: 413,
			say: "The recording is longer than this engine takes."
		},
		NOT_SOUND: {
			status: 415,
			say: "This file is not a sound that can be read."
		},
		NEEDS_KEY: {
			status: 503,
			say: "This service has no key here, or its no-storage promise is not confirmed."
		},
		LIMIT: {
			status: 429,
			say: "Today’s free requests of the lab are used up for this service."
		},
		FULL: {
			status: 503,
			say: "The service is full just now. Try again later."
		},
		SLOW: {
			status: 504,
			say: "The service took too long."
		},
		NO_SPEECH: {
			status: 422,
			say: "No speech was heard in this recording."
		},
		NAME_IN_PROMPT: {
			status: 422,
			say: "The prompt holds a name from your list. Take it out first."
		},
		NOTHING_TO_SEND: {
			status: 422,
			say: "Nothing was left to send after our safety checks."
		},
		BAD_ANSWER: {
			status: 502,
			say: "The service answered, but not in the form that was asked."
		},
		PROVIDER: {
			status: 502,
			say: "The service failed."
		},
		TAKEN: {
			status: 409,
			say: "A prompt version with this name exists already."
		},
		IN_USE: {
			status: 409,
			say: "This prompt version is part of your saved choice."
		},
		MANY: {
			status: 409,
			say: "There are 50 prompt versions. Delete one first."
		},
		GONE: {
			status: 404,
			say: "This prompt version is no longer there."
		},
		UNAVAILABLE: {
			status: 502,
			say: "Our own check could not be made. Nothing was sent on."
		},
		OFFLINE: {
			status: 0,
			say: "No connection. Your recording is safe on this phone."
		},
		MIC_REFUSED: {
			status: 0,
			say: "The microphone is not allowed. Allow it in the browser settings."
		},
		MIC_NONE: {
			status: 0,
			say: "This device has no microphone."
		},
		NOT_HERE: {
			status: 0,
			say: "This does not work in this browser."
		},
		DOWNLOAD: {
			status: 0,
			say: "The download did not finish. Try again."
		},
		WRONG_FILE: {
			status: 0,
			say: "The downloaded file is not the one we checked. It was not used."
		},
		NO_ROOM: {
			status: 0,
			say: "This phone has no room left. Delete old recordings."
		},
		STOPPED: {
			status: 0,
			say: "You stopped this run."
		}
	};
	const REASONS = {
		LOW_SCORE: "The engine was not sure",
		HEARD_DIFFERENTLY: "Another engine heard it differently",
		NEAR_NAME: "It is close to a name on your list",
		LOUD_NOISE: "It was loud at that second",
		ONE_LISTENER: "Only one engine listened, so nothing checks it"
	};
	/** The form of `transcribe`: `engine`, `language`, `sound` (one WAV). No names and no other input: the server gets none it does not need. */
	const TRANSCRIBE_FORM = {
		engine: "engine",
		language: "language",
		sound: "sound"
	};

// admin/voice-lab/ask.ts
	const isLeft = (l) => !!l && typeof l === "object" && SERVICES.every((s) => typeof l[s] === "number");
	const byStatus = (status) => status === 401 ? "SIGN_IN" : status === 504 || status === 546 ? "SLOW" : "PROVIDER";
	function createAsk(d) {
		return async function ask(what, body, signal) {
			const no = (code) => ({
				ok: false,
				code
			});
			if (signal?.aborted) return no("STOPPED");
			if (!d.online()) return no("OFFLINE");
			const t = await d.session.token();
			if (!t.ok) return no(t.code);
			if (signal?.aborted) return no("STOPPED");
			const stop = new AbortController(), late = setTimeout(() => stop.abort(), what === "transcribe" ? LAB.pageMs.transcribe : what === "feedback" ? LAB.pageMs.feedback : LAB.pageMs.other), left = () => stop.abort();
			signal?.addEventListener("abort", left);
			try {
				const form = body instanceof FormData, r = await d.fetch(d.url + LAB_PATH + what, {
					method: "POST",
					signal: stop.signal,
					headers: {
						apikey: d.key,
						Authorization: `Bearer ${t.token}`,
						...!form && { "Content-Type": "application/json" }
					},
					body: form ? body : JSON.stringify(body)
				});
				let j = null;
				const text = await r.text();
				try {
					j = JSON.parse(text);
				} catch {}
				if (j && isLeft(j.left)) d.left(j.left);
				if (j?.ok === true && r.ok) return j;
				const answer = j?.ok === false && typeof j.code === "string" && Object.hasOwn(LAB_ERRORS, j.code) ? j : no(byStatus(r.status));
				if (!answer.ok && answer.code === "SIGN_IN") d.session.refused(t.token);
				return answer;
			} catch {
				return no(signal?.aborted ? "STOPPED" : stop.signal.aborted ? "SLOW" : "OFFLINE");
			} finally {
				clearTimeout(late);
				signal?.removeEventListener("abort", left);
			}
		};
	}

// supabase/functions/_shared/review/words.ts
	const SMALL_WORDS = "am an and are as at be but by can did do for from go had has have he her him his how if in is it its let may me my no not of off oh ok on or our out she so than that the them then they this to too up us was we were what when who why will with yes you your".split(" ");
	const PLAIN_ENGLISH = "all ball bell big bow bright car card child day door face fair fall field fire free game god gold good green hall hand happy hard heart hill home hop ink jump kind king land light long love low man mark men mill moon new nice old one pen pet place play queen rain red ring rock rose run sand sea sing slow small son song star step stone sun sweet tall time ton town tree two wall water way week well win wind wise wood word work worth year young".split(" ");
	const EVERYDAY_ENGLISH = "said same sample part parts party partner partners balance balanced balances develop develops developed developing development device devices send sent bed monday tuesday wednesday thursday friday saturday sunday january february march april june july august september october november december".split(" ");
	const ORDINARY = "नहीं नाही मीठा मीठी मीठे रंगीत रंगीन रंगवणे रंगवले रंगवला रंगवली रंगवा रंगकाम रंगमंच रंगोली रंगबीरंगी रंगीबेरंगी राजा राज्य राजधानी रामायण देवता देवनागरी जयंती नीला नीली नीले हरा हरे रवा तारे तारों तारीख परीक्षा परीवार परीणाम परीचय परीसर परे सोने सोनेरी आशीर्वाद नवीन वर्षा फूले फूलं फूलपाखरू तनाव पलकें वेदना हरेक अनूभव अनूसार अनूस्वार अभीभावक अभीव्यक्ती रेखाएं अनूवाद अनूशासन अनूमती अनूमान मनूष्य कवीता अभीनय अभीनंदन अभीमान अभीप्राय करना करनी करने करणे करंयास करंयाचा करंयासाठी सूर्यनमस्कार सूर्यास्त सूर्योदय कलाकार कलाकृती कलाकारी नवरात्र नवरात्री नवा नवी नवे मनापासून मनोरंजन मनपसंद मनसे धंयवाद धनूष शीवाय शीवण शीवणकाम दीनांक दीनचर्या जाना जाने जानकारी जानवर जानता जानते जानती जानेवारी मानना मानते मानसीक गाना गाने गाणे गाणी सूरू सूरूवात सूरक्षा सूरक्षीत सूरेख प्रेमळ आनंदी शूभेच्छा शूभकामना शूभकामनाएं शूभारंभ वीजयी वीजयादशमी गणपती गणीत गणना बालक बालवाडी रीतीने चीत्रे चीत्रों चीत्रकला चीत्रपट गीते गीतों रेखीव रेखाटन रेखांकन रेखाचीत्र छायाचीत्र वर्षे वर्षों वर्षी नीशाण दीशेने आभार आभारी सारे सारी सारांश माहीती माहीत शानदार नमस्कार नमस्ते आयूष्य आयूर्वेद ईश्वर यशस्वी वीद्यार्थी वीद्यार्थ्यां वीद्यार्थीनी वीद्यार्थीयों वीद्यालय साईकील રંગીન રંગબેરંગી રાજા રાજ્ય રામાયણ જયંતી તારીખ તારો તારી તારે પરીક્ષા પરીવાર પરીણામ ધન્યવાદ નવરાત્રી નવૂં નવી નવા નવો આભાર આભારી સૂર્યનમસ્કાર વીદ્યાર્થી વીદ્યાલય કલાકાર કવીતા અનૂભવ અભીનય અભીનંદન દીવસ મનોરંજન મનપસંદ આનંદી ગણીત ચીત્રકામ ચીત્રો রাজা রাজ্য তারীখ তারপর পরীক্ষা পরীবার পরীষ্কার ধন্যবাদ মনে মনোযোগ অনূষ্ঠান অনূশীলন অভীনয অভীনন্দন অনূভব কবীতা রঙীন গণীত নতূন আনন্দে জযন্তী নববর্ষ দীনটী ਰਾਜਾ ਰਾਜ ਧੰਨਵਾਦ ਮਨਪਸੰਦ ਰੰਗੀਨ ਪਰੀਵਾਰ ਤਾਰੀਖ ਤਾਰੇ ਨਵਾਂ ਨਵੀਂ ਨਵੇਂ ਕਵੀਤਾ ਅਨੂਭਵ ਗਣੀਤ ଧନ୍ୟବାଦ ପରୀକ୍ଷା ପରୀବାର ରଙ୍ଗୀନ ରାଜା ତାରୀଖ କବୀତା ଗଣୀତ மணிநேரம் கவிதை இனிமேல் இனிய இனிப்பு இனிமை அன்புடன் அருமை அருமையாக அருமையான அருகில் ராஜா ధన్యవాదాలు ధన్యవాదములు కవిత కవితలు అనుభవం రంగులు మనస్సు మనసు తారీఖు भूमीका भूमीके जीतने जीतना महीने महीना महीने महीना दीशाओं दीशा नीशाना नीशाने மணிக்கு மணி മണിക്ക് ಧನ್ಯವಾದ ಪರೀಕ್ಷೆ ಪರಿವಾರ ರಾಜ್ಯ ರಂಗೋಲಿ ಮನೆ ಮನೆಯ ಕವಿತೆ ಅನುಭವ ಅಭಿನಯ ತಾರೀಖು പരീക്ഷ കവിത രാജ്യം മനസ്സ് മണിക്കൂര് അനുഭവം അഭിനയം".split(" ");
	const ENDINGS = "ने को का की के से में पर ला चा ची चे च्या नी जी ને ના ની નો નૂં નાં માં થી પર એ কে ের তে ਨੂੰ ਨੇ ਦਾ ਦੇ ਦੀ ਦੀਆਂ ਤੋਂ ਨਾਲ କୂ ର ଙ୍କ ଙ୍କୂ ଙ୍କର ରେ".split(" ");
	const TAILS = "ना साठी सोबत सह शी हून त चं ही तील मध्ये वर कडे कडून पासून ं ंनी ंना ंचा ंची ंचे ंच्या ंत ंसाठी ों ओं यों માટે સાથે એ ઓ ઓને ઓની માં રા গূলী গূলো র ে ਾਂ ਵਾਸਤੇ ਲਈ கள் களை க்கு ுக்கு ை யை ில் உடன் ுடன் లు లో కి కు ని ను ಗಳು ಗೆ ಅನ್ನು ಯನ್ನು ಯಲ್ಲಿ ങ്ങള് ക്ക് ില് യില് യുടെ".split(" ");
	/** The one spelling these lists are kept in; a word of the coach is compared with them only in the same one (B1 of #963: "નું" was never found, the list holds "નૂં"). The same as canon in src/shared/childNames.ts. */
	const SHORT = "िुিুਿੁિુିୁ";
	const LONG = "ीूীূੀੂીૂୀୂ";
	const DOTS = /[\u093C\u09BC\u0A3C\u0ABC\u0B3C\u0CBC]/g;
	const CHILLU = {
		"ൺ": "ണ്",
		"ൻ": "ന്",
		"ർ": "ര്",
		"ൽ": "ല്",
		"ൾ": "ള്",
		"ൿ": "ക്"
	};
	const LENGTHS = new RegExp(`[${SHORT}]`, "g");
	const canon = (w) => w.replace(/ৎ/g, "ত্").replace(/[ॲऍ]/g, "अॅ").replace(/ऑ/g, "आॅ").replace(/ஶ/g, "ஸ").replace(/[ऩऱऴ]/g, (c) => ({
		"ऩ": "न",
		"ऱ": "र",
		"ऴ": "ळ"
	})[c]).replace(DOTS, "").replace(LENGTHS, (c) => [...LONG][[...SHORT].indexOf(c)]).replace(/ँ/g, "ं").replace(/[ङञणनम]्(?=[क-ह])/g, "ं").replace(/[ൺൻർൽൾൿ]/g, (c) => CHILLU[c]);

// supabase/functions/_shared/review/names.ts
	const words$1 = (s) => new Set(s.split(" "));
	/** Names that are also words, in English, in Hindi written in Latin letters and in Hindi: the child only where they stand like a name. The English ones are those of voice-draft/splitByChild.ts. */
	const EVERYDAY$1 = words$1("an am as art autumn basil bill bob brook can dawn do drew faith fern frank gene go grace grant guy hazel he heather hi hope iris is it ivy jack jade jay jewel joy june lily mark may me melody mercy miles my no noble on or patience pat pearl penny poppy ray rich river rob robin rose ruby sandy sky so sterling storm summer sunny true to up us violet we will winter april august sunday monday friday star angel lucky happy honey sweety baby prince king queen dance ball run sun moon sea diya kiya liya jaya gaya aya mera meri mere tera asha sona man mann jeet khel khushi shanti raj dil jal nadi hawa chand tara din raat kal aaj ab sab hum tum aap main ye yeh vo woh wo jo ek do teen char suman kiran दिया किया लिया जया गया आया मेरा मेरी मेरे तेरा आशा सोना मन जीत खेल खुशी ख़ुशी शांति राज दिल जल नदी हवा चाँद चांद तारा दिन रात कल आज अब सब हम तुम आप मैं ये यह वो वह जो एक दो तीन चार सुमन किरण");
	const PEOPLE_DO = words$1("was is did didn cried cries liked likes jumps runs hops hopped plays sang drew does doesn has had hasn needs need needed got seemed seems found loved loves enjoyed enjoys helped helps tried tries struggled struggles ran made makes kept felt looked looks became joined learned learnt worked played jumped landed walked balanced forgot asked told said came went sat stood listened lost stayed showed finished could couldn wasn isn wants wanted ne ko ka ki ke se ने को का की के से");
	const AND$1 = words$1("and aur bhi with और भी");
	const BEFORE_PEOPLE = words$1("and with for to by from asked told gave helped help let paired like aur hit kicked pushed bit slapped touched grabbed smacked tripped kissed hurt");
	const MONTHS = words$1("may june april august sunday monday friday");
	const BEFORE_TIME = words$1("in on by until till since this next last from of");
	/** Written large at the start of a sentence, or anywhere, and nobody's name. */
	const NOBODY = words$1("today tomorrow yesterday everyone everybody nobody someone somebody anyone children child kids kid girls boys class classes some most many few both they this that these those the there then here it we he she you i all one two three four five time energy warm parents parent overall pace attendance our my your his her their group team what next last first when while where who how why if but and so because also only just maybe nothing everything something each every another other others more less much half very not no yes okay ok well good great nice practice practise landing balance jumping running drawing colour color colouring painting singing reading reciting listening blending dribbling passing shooting stretching music game games activity activities lesson beam ball mat mats cone cones floor paper room noise phonics football gymnastics dance art skating karate chess yoga english hindi marathi tamil telugu diwali holi christmas eid lego youtube zoom google whatsapp india mumbai pune delhi monday tuesday wednesday thursday friday saturday sunday january february march april may june july august september october november december purple red blue green yellow orange pink black white brown grey reading writing cutting pasting clapping coach teacher sir madam mam maam didi bhaiya mummy papa mother father");
	/** Found by reading the app's own lessons and notes with common Indian names as the list. */
	const MORE_COMMON = "make makes made say says away ready join need rope rise path goal sit sits suit which base deep rava tala late shaam mini sigh raga eight mate hint six dish shine bath sing sings advanced gone rest contact nail speed handwriting calligraphy roman different castling clay bat bunny whoever controlled layers acrylic whose funny sketching role tick explaining notebook flexibility quiet intermediate fee matches tabla wed fri sat tue thu read reads road roll mode main name team done saw seen move moves paint paints painted warm warmup threw throw maine mai humne tumne aapne sabne maara maari maare maaro khel khela khele khelo sang came calm she there drum red rassi maine jaldi chalo chala chali bola boli dekha dekho bachhon bachchon bachon khush naya naye nayi beat aaram karna karne karke samay dhyan sahi tarah kala sawa leta lete baat maza mazaa accha acha achha bahut thoda kaam saath sath baad pani haath hath pair phir fir abhi lekin wala wali agli agle वार्म हैं दस रहे रहा रही बात काला काली कला स्वर माला गीत पुल पल रोशनी मुस्कान दिशा निशान पीली लेता लेते मेंढक साथ बाद हाथ पैर काम पानी".split(" ");
	/** Marks nobody sees. */
	const UNSEEN = /[\u00AD\u061C\u180E\u200B-\u200F\u202A-\u202E\u2060-\u206F\uFE00-\uFE0F\uFEFF]/gu;
	/** Before "ने" (and "ne") stands whoever did something: mostly a name. These are the others. */
	const DOERS = words$1("सब सबने बच्चों बच्चे बच्ची बच्चियों दोनों तीनों चारों लड़कों लड़कियों लड़के लड़की किसी हर एक सभी कुछ लोगों ग्रुप टीम क्लास टीचर कोच मैडम सर मम्मी पापा माँ पिता पेरेंट्स दूसरे दूसरों बाकी जिस उस इस उन इन मैं हम आप तुम खुद भी ही sab sabhi bachchon bachon bachche bachhe bache dono teeno kisi har ek kuch logon group team class teacher coach madam sir mummy papa dusre dusron baaki jis us is un in main hum aap tum khud bhi hi ladkon ladkiyon ladke ladki unho inho");
	const DOER = new Set([...DOERS].map((w) => w.normalize("NFC")));
	/** Written large in front of a name, and no part of it: "Sirf Rehan", "Finally Rehan". */
	const IN_FRONT = words$1("sirf haan han finally suddenly usually sometimes often surprisingly luckily thankfully still even later earlier again once twice shayad kabhi aakhir shuru subah shaam instead however although though since unless both neither either unlike dear bravo thanks give gave help helped ask asked tell told show encourage encouraged praise praised watch watched remind reminded keep try even after before let saw see next while with for call move pair push seat spend speak check loved noticed like little really great good well love use make put start bring because aur our वाह सिर्फ हाँ हां शायद");
	const TITLES = words$1("mr mrs ms miss dr sir madam shri smt");
	const SIGNS$1 = {
		अ: "a",
		आ: "a",
		इ: "i",
		ई: "i",
		उ: "u",
		ऊ: "u",
		ऋ: "ri",
		ए: "e",
		ऐ: "ai",
		ऎ: "e",
		ऍ: "e",
		ओ: "o",
		औ: "au",
		ऒ: "o",
		ऑ: "o",
		"ा": "a",
		"ि": "i",
		"ी": "i",
		"ु": "u",
		"ू": "u",
		"ृ": "ri",
		"े": "e",
		"ै": "ai",
		"ॆ": "e",
		"ॅ": "e",
		"ो": "o",
		"ौ": "au",
		"ॊ": "o",
		"ॉ": "o",
		"ं": "n",
		"ँ": "n",
		"ः": "",
		"्": ""
	};
	const LETTERS = {
		क: "k",
		ख: "k",
		ग: "g",
		घ: "g",
		ङ: "n",
		च: "ch",
		छ: "ch",
		ज: "j",
		झ: "j",
		ञ: "n",
		ट: "t",
		ठ: "t",
		ड: "d",
		ढ: "d",
		ण: "n",
		त: "t",
		थ: "t",
		द: "d",
		ध: "d",
		न: "n",
		ऩ: "n",
		प: "p",
		फ: "f",
		ब: "b",
		भ: "b",
		म: "m",
		य: "y",
		र: "r",
		ऱ: "r",
		ल: "l",
		ळ: "l",
		ऴ: "l",
		व: "v",
		श: "sh",
		ष: "sh",
		स: "s",
		ह: "h"
	};
	const INDIAN = /[\u0900-\u0D7F]/;
	const BENGALI = /[\u0980-\u09FF]/;
	const devanagari = (w) => [...w.normalize("NFD").replace(/[\u093C\u09BC\u0A3C\u0ABC\u0B3C\u0CBC\u200C\u200D]/g, "").normalize("NFC")].map((c) => {
		const n = c.charCodeAt(0);
		return n >= 2432 && n < 3456 ? String.fromCharCode(2304 + (n - 2304) % 128) : c;
	}).join("").normalize("NFC");
	function spelled(w) {
		const all = [...devanagari(w)];
		let out = "";
		all.forEach((c, i) => {
			const l = LETTERS[c];
			if (!l) {
				out += SIGNS$1[c] ?? c;
				return;
			}
			const next = all[i + 1];
			const joined = all[i - 1] === "्";
			out += l + (next === void 0 && c === "य" && joined || next !== void 0 && (LETTERS[next] || "ंँः".includes(next)) ? "a" : "");
		});
		return out;
	}
	const norm = (s) => s.replace(UNSEEN, "").normalize("NFKD").replace(/[\u0300-\u036f]/g, "").normalize("NFC").toLocaleLowerCase();
	const FOLD = [
		[/^(?:ayy|aiy|iyy|iy)[ae]r$/, "iyer"],
		[/ee|ie(?=.)/g, "i"],
		[/oo/g, "u"],
		[/ph/g, "f"],
		[/ck/g, "k"],
		[/chh/g, "ch"],
		[/x/g, "ks"],
		[/ch/g, "1"],
		[/sh/g, "2"],
		[/c(?=[eiy])/g, "s"],
		[/[cq]/g, "k"],
		[/w/g, "v"],
		[/z/g, "j"],
		[/([tdbgkj])h/g, "$1"],
		[/m(?=[pb])/g, "n"],
		[/(?<=[aeiou])y(?=[aeiou])/g, ""],
		[/(?<=[aeiou])h$/, ""],
		[/y$/, "i"],
		[/(.)\1+/g, "$1"]
	];
	const sound = (w) => FOLD.reduce((s, [re, to]) => s.replace(re, to), INDIAN.test(w) ? spelled(w) : norm(w));
	/** How a word sounds, in one way of writing for all scripts: "Meera", "Mira" and "मीरा" are one. */
	const soundsLike = sound;
	/** Hindi does not write which short a is spoken ("सलमान" is Salman), and Latin often writes e for it ("वर्मा" is Verma): between the scripts long words are compared without any a. */
	const bones = (s) => s.replace(/a/g, "");
	/** Other usual ways to write what is heard: Laxmi and Lakshmi, Myra and मायरा, Aditya and आदित्य, Gyan and ज्ञान, Rose and रोज़. */
	const OTHERWISE = [
		[/k[s2]+(?=[aeimv]|$)/g, "X"],
		[/^(?:dny|jny?|gy|gn)/, "G"],
		[/^h(?=ri)/, ""],
		[/(?<=[^aeiou])y(?=[^aeiouy])/g, "ai"],
		[/a(?:ya|y|i)(?=[^aeiouy])/g, "e"],
		[/ae(?=[^aeiou])/g, "e"],
		[/a[uv](?=[^aeiou])|ou/g, "o"],
		[/n(?=k)/g, "m"],
		[/^e(?=[^aeiou])/, "i"],
		[/^2(?=r)/, "s"],
		[/2(?=t)/g, "s"],
		[/^ag(?:ar|ra)(?=v)/, "agr"],
		[/(?<=[aeou])i(?=a$)/, ""]
	];
	const usual = (s) => OTHERWISE.reduce((t, [re, to]) => t.replace(re, to), s);
	/** Names whose other usual form no rule gives: English ones in Hindi letters, and second spellings. */
	const OTHER_FORM = /* @__PURE__ */ new Map();
	for (const [a, b] of "john जॉन|michael माइकल|mary मैरी|sunny सनी|honey हनी|lucky लकी|eva ईवा|rose रोज़|bobby बॉबी|david डेविड|daniel डेनियल|joseph जोसेफ|sara सारा|angel एंजल|faith फेथ|jhanvi जान्हवी|janhvi जान्हवी|ahmed अहमद|rhea riya|anoushka anushka|gowri gauri|muhammad mohammed|zane zain|sye sai|joe jo|kyara kiara|jon john|katherine kathryn|eshan ishan|joy जॉय|jo जो|will विल|hope होप|grace ग्रेस|harry हैरी|jack जैक|tom टॉम|anna एना|maria मारिया|simon साइमन|peter पीटर|ruby रूबी|lily लिली|chris क्रिस".split("|").flatMap((p) => {
		const [l, h] = p.split(" ");
		return [[l, h.normalize("NFC")], [norm(h), l]];
	})) OTHER_FORM.set(a, [...OTHER_FORM.get(a) ?? [], b]);
	const TAMIL = /[\u0B80-\u0BFF]/;
	/** Tamil has one letter for several sounds, and adds vowels: only the consonants are compared, k with g and h, t with d, p with b and f, ch with j, s and sh. Whether a word begins with a vowel counts too. */
	const forTamil = (s) => s.replace(/[gh]/g, "k").replace(/d/g, "t").replace(/[bf]/g, "p").replace(/[12j]/g, "s").replace(/(.)\1+/g, "$1").replace(/^[aeiou]/, "_").replace(/[aeiouy]/g, "");
	const folded = (t) => FOLD.reduce((s, [re, to]) => s.replace(re, to), t);
	/** "~": another usual spelling. "^": only between the scripts. */
	const sounds$1 = (w) => {
		const s = sound(w), indian = INDIAN.test(w), all = [
			s,
			...BENGALI.test(w) ? [s.replace(/b/g, "v")] : [],
			...indian ? [folded(spelled(w).replace(/aya(?=[^aeiouy])/g, "ai"))] : []
		];
		return [.../* @__PURE__ */ new Set([
			...all,
			...all.map((k) => `~${usual(k)}`),
			...all.map((k) => `^${usual(indian ? k : k.replace(/e/g, "a")).replace(/e/g, "a")}`)
		])].filter((k) => k.length > 2 || /^[^~^]/.test(k));
	};
	/** Written onto a name: in Indian scripts the app's own list, longest first; in Latin letters what coaches type. */
	const JOINED$1 = [...new Set([...ENDINGS, ...TAILS].map((e) => canon(e.normalize("NFC"))))].sort((a, b) => b.length - a.length);
	const JOINED_LATIN = [
		"bhaiya",
		"beta",
		"mein",
		"bhai",
		"aur",
		"koo",
		"kee",
		"didi",
		"jee",
		"ben",
		"ji",
		"ne",
		"ko",
		"ka",
		"ki",
		"ke",
		"se"
	];
	/** Where an ending of that list begins in a word as it was written, or -1. The list is kept in one spelling, so what stands at the end of the word is brought into the same one first ("નું" is "નૂં", "ിൽ" is "ില്"). */
	const endingWritten = (raw, ending) => {
		if (tailsOf.raw !== raw) {
			tailsOf.raw = raw;
			tailsOf.at = /* @__PURE__ */ new Map();
			for (let i = raw.length - 1; i > 0; i--) tailsOf.at.set(canon(raw.slice(i).replace(UNSEEN, "").normalize("NFC")), i);
		}
		return tailsOf.at.get(ending) ?? -1;
	};
	/** The tails of the last word asked about: it is held against every ending in turn. */
	const tailsOf = {
		raw: "",
		at: /* @__PURE__ */ new Map()
	};
	/** THE rule for what is written onto a name, for every script and every ending (P403, 29 Dec 2026): the letters that are left may be a listed child only when the word as heard, and each step on the way to the name, could not be the name of somebody else. "राशिका" is Rashika as well as "of Rashi", "Manas" is Manas as well as "Mana's": both are asked. No name ends in the vowels e and o in an Indian script, and none in a whole word such as "साठी" or "bhai". */
	const couldBeNamed = (heard, ending) => [...ending].length < 4 && !/^[a-z]{4,}ko$/i.test(heard) && !(INDIAN.test(heard) && /[ेैोौंँःएओ]$/u.test(devanagari(heard)));
	/** Gujarati "-ને" has two readings, "to Raj" and "Rajan did it" (રાજને). Only the sentence decides: behind these the word is the one who gets or needs something, behind those the one who does it. No native speaker has read them. */
	const GETS = /^(?!.*(?<![\p{L}\p{M}])(?:નથી|નહીં|નહિ|નહોત[\p{M}]*|ન|ઘરે|ઘરમાં)(?![\p{L}\p{M}]).*(?:મળ|આવ|પડ))\s*(?:(?![\p{L}\p{M}]*(?:્ય[ોુાી]|ીધ|ધું|ધો|ઈને|ીને)|કે(?!\p{L}|\p{M}))[\p{L}\p{M}]+\s+){0,3}?(?:લાગ[\p{L}\p{M}]*|જોઈએ|જોઇએ|ગમ[\p{L}\p{M}]*|આવડ[\p{L}\p{M}]*|ફાવ[\p{L}\p{M}]*|વાગ[\p{L}\p{M}]*|મજા|મઝા|મળ(?:્ય[\p{M}]*|ી|ે|શે|તી|તું|તો|તા)|આવ(?:્ય[\p{M}]*|ી|ે|શે|તી|તું|તો|તા)|પડ(?:્ય[\p{M}]*|ી|ે|શે|તી|તું|તો|તા))(?![\p{L}\p{M}])/u;
	const DOES_IT_GU = /^\s*(?:(?:સરસ|સારું|સારો|ખૂબ|આજે|એક|ગીત|ગરબા)\s+)*(?:(?:બોલ|બૉલ|દડો|કેચ|કૅચ) પકડ્ય[\p{L}\p{M}]*|રમ્ય[\p{L}\p{M}]*|ગાય[ુાો][\p{L}\p{M}]*|કૂદ્ય[\p{L}\p{M}]*|દોડ્ય[\p{L}\p{M}]*|નાચ્ય[\p{L}\p{M}]*|(?<=(?:સરસ|સારું|ખૂબ)\s+)કર્યું)(?![\p{L}\p{M}])/u;
	/** "રેહાને ... ગીત ગાયું": what is done here is done to a thing and never to a person, and nobody else in the line does it (no other word in "-એ"), so the "-ને" is Rehan's own. "બોલ આપ્યો, મદદ કરી, કહ્યું, બતાવ્યું" can be done to Reha: they stay a question. */
	const NO_OTHER_DOER = "(?:(?:[\\p{L}\\p{M}]+(?:ી|ઈ)ને|આજે|સાથે|માટે|હવે|વખતે|અંતે|ધીમે|ધીરે|દિવસે|કાલે|વચ્ચે|પાસે|રીતે|(?![\\p{L}\\p{M}]*[ેએ](?![\\p{L}\\p{M}]))(?!(?:મેં|અમે|તેણે|એણે|કે)(?![\\p{L}\\p{M}]))[\\p{L}\\p{M}]+)\\s+){0,7}?";
	const DONE$1 = "(?:્યો|્યું|્યા|્યાં|ી|યો|યું|યા|યાં|ઈ)(?:\\s+(?:છે|હતો|હતી|હતું|હતા|હતાં))?\\s*(?:[.!?।]|$)";
	const TO_A_THING = new RegExp(`^\\s+${NO_OTHER_DOER}(?:(?:દોર|ગા|વગાડ|જાળવ|સુધાર|ફટકાર|ઝીલ|પૂર|ભેળવ|પાથર)${DONE$1}|(?:પ્રેક્ટિસ|પ્રૅક્ટિસ|કસરત|કસરતો|બેટિંગ|બોલિંગ|ફિલ્ડિંગ|ડ્રિબલિંગ|મહેનત|પ્રયત્ન|કોશિશ|ડાન્સ|નૃત્ય|યોગ|આસન|ગોલ|અભ્યાસ|સુધારો|નમન|રજૂઆત|નમસ્કાર|વોર્મઅપ|પૂરું|પૂરી|પૂરો|પૂરા) કર${DONE$1}|(?:બોલ|બૉલ|દડો|કેચ|કૅચ|તાલ|લય) પકડ${DONE$1}|ભાગ લી(?:ધો|ધું)\\s*(?:છે|હતો)?\\s*(?:[.!?।]|$)|(?:પોઇન્ટ|પોઈન્ટ|રન) (?:મેળવ|બનાવ)${DONE$1})`, "u");
	/** "રાજની મહેનત સારી હતી": a thing of the right gender right behind it, and then only what that thing is or did, to the end of the sentence. Then "-ની" and "-ના" can only mean "of", whoever the longer name could be. With a deed ("રાજની બેગ લાવી") Rajni may be the one, and a role ("કેપ્ટન છે") is no thing. */
	const HOW_IT_IS = "(?:દરેક|આખ[ીા]|ખૂબ|બહુ|ઘણ[ીાોું]|એકદમ|આજે|હવે|પણ|વધુ|થોડ[ીાોું]|સરસ|સુંદર|ઉત્તમ|મસ્ત|જોરદાર|જબરદસ્ત|મજબૂત|સ્થિર|સ્પષ્ટ|યોગ્ય|બરાબર|ઝડપી|લાલ|વાદળી|સાર[ીા]|નવ[ીા]|જૂન[ીા]|મોટ[ીા]|નાન[ીા]|સીધ[ીા]|ઊંચ[ીા]|ધીમ[ીા]|પહેલ[ીા]|બીજ[ીા]|છેલ્લ[ીા]|બધ[ીા]|પાક[ીા]|ચોખ્ખ[ીા]|સ્વચ્છ)";
	const IT_IS = "(?:(?:હત[ીા]|છે|નથી|નહોત[ીા]|દેખા(?:ઈ|ય|યા|ઇ)|વધ(?:ી|્યા|ે)|સુધર(?:ી|્યા|ે)|ઘટ(?:ી|્યા|ે)|થ(?:ઈ|યા|ાય)|બદલા(?:ઈ|યા)|લાગ(?:ી|્યા))(?![\\p{L}\\p{M}])\\s*){1,2}(?:[.!?।]|$)";
	const OF_HER = new RegExp(`^\\s+(?:${HOW_IT_IS}\\s+){0,2}(?:બેગ|બૅગ|બોટલ|બૉટલ|વારી|પેન્સિલ|ચોપડી|નોટબુક|ખુરશી|સાઇકલ|સાયકલ|પ્રેક્ટિસ|પ્રૅક્ટિસ|કિક|બેટિંગ|બોલિંગ|ફિલ્ડિંગ|સર્વિસ|ગતિ|ઝડપ|સ્પીડ|મહેનત|એનર્જી|ઊર્જા|તાકાત|ટેકનિક|ટેક્નિક|પકડ|ગ્રીપ|લવચીકતા|એકાગ્રતા|ચપળતા|સ્ફૂર્તિ|શિસ્ત|આવડત|રમત|તૈયારી|ભૂલ|ડ્રોઇંગ|વાર્તા|છલાંગ|દોડ|યાદશક્તિ|આંગળીઓ|આંખો|મુદ્રા|સમજ|જિજ્ઞાસા|સ્થિરતા)\\s+(?:${HOW_IT_IS}\\s+){0,3}${IT_IS}`, "u");
	const OF_HIS = new RegExp(`^\\s+(?:${HOW_IT_IS}\\s+){0,2}(?:શોટ|શૉટ|શોટ્સ|પગ|હાથ|ખભા|ઘૂંટણ|સ્ટેપ|સ્ટેપ્સ|પાસ|કેચ|કૅચ|પંચ|થ્રો|સ્ટ્રોક|સ્ટ્રોક્સ|અક્ષરો|રંગો|શબ્દો|જવાબ|જવાબો|સવાલો|પ્રશ્નો|પ્રયત્નો|આસનો|પોઝ|કૂદકા|ગુણ|વાળ|શ્વાસ|હાવભાવ|મૂવ્સ|સ્કોર|રન|ચિત્રો)\\s+(?:${HOW_IT_IS}\\s+){0,3}${IT_IS}`, "u");
	/** "મેં રાજને બોલ આપ્યો": the one who gives stands right in front, so the "-ને" is "to Raj". */
	const I_DID = /(?:^|[.!?।]\s*)(?:(?:આજે|કાલે|પછી|અને)\s+)?(?:મેં|અમે)\s+$/u;
	/** Verbs that are also a name: "कर दिया" is no child. */
	const GAVE = words$1("diya kiya liya gaya aya दिया किया लिया गया आया दी की ली");
	/** Common words that sound like a name, or are one letter away from one. */
	const COMMON = new Set([
		...SMALL_WORDS,
		...PLAIN_ENGLISH,
		...EVERYDAY_ENGLISH,
		...ORDINARY,
		...MORE_COMMON
	].map((w) => w.normalize("NFC")));
	/** Hindi words that no child is called, though they sound like a name. */
	const NOT_A_NAME = words$1("में मे खेल खेला खेली खेले रस्सी आकार समय जी हैं दस रहे रहा रही बात काला काली पुल पल पीली लेता लेते साथ बाद हाथ पैर काम पानी वार्म मेरा मेरी करना करने करनी मीठा मीठी नीला नीली नीले नया नयी नई नए मन दिन रात कल आज सब हम तुम आप मैं");
	/** The most common Hindi and Hinglish words of a class: hidden only when a name on the list is written exactly so (P314, 28 Dec 2026). Those that are also names, such as "khushi", stand in ALSO_WORDS instead. */
	const OF_A_CLASS = new Set(words$1("शांत शान्त खेल खेला खेली खेले खेलो खेलते खेलना रस्सी समय आकार मेरा मेरी मेरे हमारा हमारी हमारे तुम्हारा उसका उसकी उसके इसका इसकी अपना अपनी अपने हम तुम आप मैं में मे मैंने हमने सबने उसने इसने उनको इनको मुझे हमें यह ये वह वो जो जब तब अब आज कल अभी फिर बाद पहले साथ पास दूर ऊपर नीचे आगे पीछे अंदर बाहर यहाँ यहां वहाँ वहां कहाँ कैसे क्यों क्या कौन कितना कितने बहुत थोड़ा थोड़ी ज़्यादा ज्यादा कम सब सभी कुछ एक दो तीन चार पांच पाँच दस बार है हैं था थी थे हो हुआ हुई हुए रहा रही रहे गए गई गयी जाना जाओ आना आओ आए आई आते करो करना करते करके कर रखना रखो पकड़ो पकड़ा पकड़ना कूदा कूदना कूदो दौड़ा दौड़ना दौड़ो भागा चला चली चले चलो चलना बैठा बैठो बैठना खड़ा खड़े उठा उठो देखा देखो देखना सुना सुनो सुनना बोला बोले बोलो सीखा सीखो सीखना सिखाया गाना गाया गाने नाच नाचे बनाया बनाना बनाए रंग लाल पीला पीली नीला काला काली हरा सफेद गोल गेंद बॉल खिलौना कागज कैंची काम पानी हाथ पैर सिर कमर घुटना मज़ा मजा मज़े मजे अच्छा अच्छी अच्छे सही गलत तेज़ धीरे जल्दी मुश्किल आसान बड़ा बड़ी छोटा छोटी नया नई नए बच्चे बच्चों बच्चा कक्षा क्लास कहानी कविता मिला मिले मिली मिलाया मिलाओ आराम khel khela kheli khele khelo khelte khelna rassi samay aakar akaar akar mera meri mere hamara hamari hamare uska uski uske iska iski apna apni apne hum tum main mein mai maine humne sabne usne isne unko mujhe hame yeh ye woh wo jab tab ab aaj kal abhi phir baad pehle saath sath paas door upar neeche niche aage peeche andar bahar yahan wahan kahan kaise kyun kya kaun kitna kitne bahut thoda thodi zyada jyada kam sab sabhi kuch ek teen paanch panch das baar hai hain tha thi the hua hui hue raha rahi rahe gaye gayi jana jao aana aao aaye aayi karo karna karte karke kar rakhna rakho pakdo pakda pakadna kooda koodna koodo dauda daudna daudo bhaga chala chali chale chalo chalna baitha baitho baithna khada khade utha utho dekha dekho dekhna suna suno sunna bola bole bolo seekha seekho seekhna sikhaya gaana gaya gaane naach naache banaya banana banaye rang laal peela peeli neela kaala kaali hara safed gol gend khilona kagaz kainchi kaam pani haath hath pair sir kamar ghutna maza mazaa maze accha acha acchi acche achha sahi galat tez dheere jaldi mushkil aasan bada badi chhota chota chhoti choti naya nayi naye bachche bachcho bachchon bachcha kaksha kahani mila mile mili milaya milao aaram aram").values().map((w) => w.normalize("NFC")));
	/** Everyday Gujarati words of a class, above all those that end like a doer's name (-એ, -ને) or sound like a name: "જોઈએ" (needs) is not Joy (P385, 29 Dec 2026). No native speaker has read this list. */
	for (const w of words$1("જોઈ જોઈએ જોઈને જોયું જોયો જોયા જોવા જોવું સવારે સાંજે બપોરે રાતે દિવસે વખતે સમયે સાથે હાથે પગે ઘરે અંતે છેલ્લે પહેલે પહેલા બીજે ત્રીજે આગળ પાછળ ઉપર નીચે વચ્ચે ધીમે ધીરે મારે તારે અમારે તમારે મને તને એને તેને તેમને અમને તમને બધાને કોઈને કોને જેને પોતાને એણે તેણે મેં તમે અમે આપણે બધાએ બધા સૌએ બંનેએ કોઈએ કોણે એકે બાળકોએ બાળકો બાળકે બાળકને છોકરાએ છોકરીએ છોકરાઓએ છોકરીઓએ છોકરાને છોકરીને શિક્ષકે કોચે ટીમે મમ્મીએ પપ્પાએ આવે જાય રમે કરે બોલે ચાલે દોડે કૂદે પકડે ફેંકે મૂકે રાખે શીખે સાંભળે બેસે ત્યારે જ્યારે અત્યારે ક્યારે અને છે હતો હતી હતા રમીને કરીને લઈને જઈને આવીને ગાઈને કૂદીને દોડીને પકડીને બેસીને હસીને બોલીને રહીને શીખીને સાંભળીને ચાલીને બનાવીને રમવાને બોલને દડાને ગીતને રંગને તાલને દોરડાને રમ્યો રમ્યું રમ્યા રમી આજે કાલે હવે પછી સારું સારી સરસ ખૂબ મદદ")) OF_A_CLASS.add(w.normalize("NFC"));
	/** Names that are also words, by their sound, so in both scripts: such a child is always asked. Besides these, every word of the lists above. */
	const ALSO_WORDS = new Set([...words$1("khushi joy asha aasha taara hope grace faith will may rose star sunny happy lucky honey sweety angel dream sky rain summer autumn winter spring april june august dawn eve holly ivy lily jasmine poppy daisy violet iris olive ruby pearl amber crystal jade gem jewel melody harmony mercy patience charity prudence verity trinity christian frank ernest mark bill bob jack rob nick pat drew art sandy rich rusty gene grant chase hunter miles river brook forest cliff glen heath ray skye king prince princess earl major om dil mann man suraj sooraj chand chanda jyoti roshni pooja puja prem pyar shanti shakti suman kiran kamal aarti arti deepak deep deepa sagar megha badal barsha varsha barkha pushpa phool lata gita geeta kavita kahani kalpana sapna smriti bharat laal lal nil neela nila hari shyam kala kali moti heera ratna mani sona chandi raja rani raj maharaja guru vir jeet jay vijay vijaya ajay khel akash aakash dharti usha sandhya rekha naina madhu amrit jal ganga nadi hawa pavan pawan anand ananda sukh karma dharma satya shraddha bhakti mala maya leela kriti aakriti vandana prarthana sadhana seema himmat bahadur noor nur iman insaan pari gulab chameli mehndi mehendi suhana suhani sundar pyari meethi laddu chotu chhotu motu munna munni guddu guddi babu baby prakash ujjwal aman shaan shan umang utsav tarang lehar sangeeta sangeet sur swara sargam raag taal nritya titli mor koyal mayur hans sher chetan chetna jeevan umeed ummeed dua barkat sahil kinara manzil mehak khushbu khushboo sugandh chandan kesar tulsi neem sneh prerna prerana bhavna bhavana ichha akanksha abhilasha tamanna armaan gaurav garima mahima samarth saksham sahaj saral shubh mangal ravi ekta anant amar kushal anmol param uday vani dhara tej tejas chanchal sheetal shital komal nirmal pavitra nishchay sankalp lakshya laksh kadam dhyan dhyaan vishwas samay gyan vidya shiksha pragati unnati vikas nayan lakshmi durga saraswati ganesh krishna shiva ram ")].filter(Boolean).map(sound));
	const alsoWord = (raw) => {
		const k = norm(raw);
		return EVERYDAY$1.has(k) || COMMON.has(k) || NOBODY.has(k) || OF_A_CLASS.has(k) || NOT_A_NAME.has(raw.normalize("NFC")) || EVERYDAY$1.has(raw.normalize("NFC")) || ALSO_WORDS.has(sound(raw));
	};
	/** What may stand on a name that is still that name, letter for letter. */
	const SURE_ENDINGS = words$1("ko ne ka ki ke se को ने का की के से");
	/** An ordinary word and no name in itself: "more", "make"; "will" and "joy" only in small letters. */
	const isVerb = (raw) => GAVE.has(raw.normalize("NFC"));
	const isWord = (raw) => {
		const k = norm(raw);
		return isVerb(raw) || INDIAN.test(raw) && NOT_A_NAME.has(raw.normalize("NFC")) || !INDIAN.test(raw) && (COMMON.has(k) || NOBODY.has(k)) && (!EVERYDAY$1.has(k) || raw[0] === raw[0].toLocaleLowerCase());
	};
	/** A word that nobody is called, or that says nothing about a person where it stands. */
	const nobodysName = (raw) => {
		const k = norm(raw);
		return NOBODY.has(k) || COMMON.has(k) || EVERYDAY$1.has(k) || OF_A_CLASS.has(k) || IN_FRONT.has(k) || PEOPLE_DO.has(k) || DID.has(k) || BEFORE_PEOPLE.has(k) || NOT_A_NAME.has(raw.normalize("NFC"));
	};
	/** Behind a name: somebody does something. */
	const IS_DOING = new Set([...PEOPLE_DO].filter((w) => !/^(?:ka|ki|ke|se|का|की|के|से)$/.test(w)));
	const TO_PERSON = words$1("give gave help helped ask asked tell told show showed remind praise encourage encouraged watched saw let paired");
	/** Also names, and nothing one says of a class: typed in small letters they are the child. */
	const HARDLY_WORDS = words$1("raj ravi akash aakash gaurav vijay vijaya ajay krishna ganesh lakshmi laxmi durga saraswati shiva hari shyam garima mahima vikas tejas anmol vir jeet aman chetan naina kiran suman");
	/** In no other list, but children are called so. */
	const CALLED_TOO = new Set([...words$1("दिया jaya roshni रोशनी navin नवीन")].map(sound));
	const HARDLY_SOUNDS = new Set([...HARDLY_WORDS].map(sound));
	const COMMON_WORD = (w) => !HARDLY_WORDS.has(norm(w));
	/** A word of a class that children are called as well (kiran, दिया, आशा, vikas): where a person stands it is the child. */
	const calledToo = (raw) => ALSO_WORDS.has(sound(raw)) || HARDLY_WORDS.has(norm(raw)) || HARDLY_SOUNDS.has(sound(raw)) || CALLED_TOO.has(sound(raw));
	const doesIt = (raw) => {
		const k = norm(raw);
		return IS_DOING.has(k) || DID.has(k) || /^[a-z]{2,}ed$/.test(k);
	};
	const apartByOne = (a, b) => {
		if (a === b || Math.abs(a.length - b.length) > 1) return false;
		let i = 0;
		while (i < a.length && a[i] === b[i]) i++;
		const x = a.slice(i), y = b.slice(i);
		return x.slice(1) === y.slice(1) || x.slice(1) === y || x === y.slice(1);
	};
	/** Who somebody is to a child, never what they are called: such a word may stand on any page. A list, and nothing by its ending: "Salman" and "Peter" are names. Words that are also names (Anna, Prince, Guru, Nan) are left out: a name too many hidden is better than one shown (P314, rule A8). */
	const ROLE = new RegExp(`^(?:uncle|aunt|aunty|auntie|mother|father|mom|mum|mummy|mommy|mumma|mamma|mama|mami|maa|dad|daddy|papa|pitaji|parent|parents|brother|sister|sibling|cousin|grand(?:ma|pa|mother|father|parents?)|granny|step(?:father|mother|brother|sister|dad|mom)|nephew|niece|husband|wife|family|guardian|friend|friends|neighbou?r|stranger|teacher|sir|madam|ma[’']?am|miss|coach|trainer|tutor|helper|assistant|instructor|principal|doctor|dentist|nurse|driver|conductor|watchman|guard|chowkidar|cook|maid|nanny|ayah|babysitter|carer|caretaker|cleaner|sweeper|gardener|mali|shopkeeper|plumber|electrician|photographer|policeman|police|man|men|woman|women|boy|boys|girl|girls|child|children|kid|kids|baby|someone|somebody|everyone|everybody|nobody|chacha|chachu|chachi|taya|tau|tauji|tai|taiji|mausa|mausi|masi|maushi|bua|phupha|fufa|dada|dadi|dadaji|dadiji|nana|nani|nanaji|naniji|bhai|bhaiya|behen|bahan|didi|jija|jiju|bhabhi|devar|dost|saheli|padosi|padosan|naukar|naukrani|malik|aadmi|admi|aurat|ladka|ladki|ladke|baccha|bachcha|bacche|bachche|bacchon|bachchon|kisi|koi|अंकल|आंटी|माँ|मां|मम्मी|पापा|पिताजी|भाई|भैया|बहन|दीदी|चाचा|चाचू|चाची|ताऊ|ताई|मामा|मामी|मौसा|मौसी|बुआ|फूफा|दादा|दादी|नाना|नानी|जीजा|भाभी|दोस्त|सहेली|पड़ोसी|नौकर|मालिक|आदमी|औरत|लड़का|लड़की|लड़के|बच्चा|बच्चे|बच्चों|टीचर|सर|मैडम|कोच|डॉक्टर|ड्राइवर|चौकीदार|गार्ड|किसी|कोई)$`, "iu");
	const isRole = (w) => ROLE.test(w);
	const WORD$2 = /[\p{L}\p{M}\p{N}][\p{L}\p{M}\p{N}\u00AD\u061C\u180E\u200B-\u200F\u202A-\u202E\u2060-\u206F\uFEFF]*/gu;
	/** "R.e.h.a.n": single letters with a stop, a space or a line between them. */
	const SPACED = /(?<![\p{L}\p{M}\p{N}])\p{L}(?:[.\-_*\u00B7 ]{1,2}\p{L}){2,}(?![\p{L}\p{M}\p{N}])/gu;
	const large = (w) => w[0] !== w[0].toLocaleLowerCase();
	/** English words an answer may use though a child is called so; written small they are the word. */
	const AS_WORD = words$1("joy hope grace will may faith rose star sunny happy can rich mark dawn summer winter spring autumn");
	/** What a line may begin with. */
	const DID = words$1("held kept sang drew read ran made took gave stood sat built found felt put hit let lost threw caught swung hung fell got went came did had was used hold keep try give take make put stand sit run sing draw say said swam rode wrote drank ate spoke heard knew thought brought bought taught led met won began broke chose spun slid");
	/** Links, with http or without, and mail addresses. */
	const LINK = /(?:https?:\/\/|www\.)\S+|(?<![\w@.])(?:[\w-]{2,}(?:\.[\w-]+)*\.(?:com|in|org|net|ly|io|co|me|app|link|gl|be|info|xyz|ai|shop|site|online)(?:\/\S*)?|t\.me\/\S*)(?![\w.])/g;
	const cut = (s) => [...s.matchAll(WORD$2)].filter((m) => !(/^s$/i.test(m[0]) && /['\u2019]/.test(s[m.index - 1] ?? ""))).map((m) => ({
		raw: m[0],
		from: m.index,
		to: m.index + m[0].length
	}));
	const letter = (i) => (i < 26 ? "" : String.fromCharCode(64 + Math.floor(i / 26))) + String.fromCharCode(65 + i % 26);
	/** The label of the child at this place in the list. */
	const labelOf = (i) => `Child ${letter(i)}`;
	const LABEL$1 = /\bChild ([A-Z]{1,2})(?![A-Za-z])/g;
	/** `plain`: words of the class that are nobody's name, such as its activities. */
	function disguise(children, others = [], plain = [], typed = false) {
		const spelling = /* @__PURE__ */ new Map(), heardLatin = /* @__PURE__ */ new Map(), heardIndian = /* @__PURE__ */ new Map(), bareLatin = /* @__PURE__ */ new Map(), bareIndian = /* @__PURE__ */ new Map(), tamil = /* @__PURE__ */ new Map(), alike = /* @__PURE__ */ new Map(), written = /* @__PURE__ */ new Map(), forms = /* @__PURE__ */ new Map(), near = /* @__PURE__ */ new Map();
		const add = (m, key, who) => {
			if (!key) return;
			const l = m.get(key);
			if (l) l.add(who);
			else m.set(key, /* @__PURE__ */ new Set([who]));
		};
		const learn = (name, who) => {
			const own = cut(name).map((w) => w.raw).filter((w) => [...w].length > 1);
			for (const w of own) {
				add(written, norm(w), who);
				for (const f of OTHER_FORM.get(norm(w)) ?? []) add(forms, norm(f), who);
			}
			for (const w of [...own, ...own.length > 1 ? [own.join("")] : []]) add(spelling, norm(w), who);
			for (const w of [
				...own,
				...own.length > 1 ? [own.join("")] : [],
				...own.flatMap((w) => OTHER_FORM.get(norm(w)) ?? [])
			]) {
				for (const s of sounds$1(w)) add(alike, s, who);
				if (who < children.length) {
					const k = sound(w);
					if (k.length > 2) near.set(k.length, [...near.get(k.length) ?? [], k]);
				}
				for (const s of sounds$1(w)) if (s.length > 1) {
					add(INDIAN.test(w) ? heardIndian : heardLatin, s, who);
					if (/^[^~^]/.test(s) && forTamil(s).length > 1) add(tamil, forTamil(s), who);
					if (/^[^~^]/.test(s) && bones(s).length > 2) add(INDIAN.test(w) ? bareIndian : bareLatin, bones(s), who);
				}
			}
		};
		children.forEach((c, i) => c.names.forEach((n) => learn(n, i)));
		others.forEach((n, i) => learn(n, children.length + i));
		const almost = (raw) => {
			const k = sound(raw);
			return k.length > 3 && [
				-1,
				0,
				1
			].some((d) => near.get(k.length + d)?.some((p) => p.length > 3 && p[0] === k[0] && apartByOne(p, k)));
		};
		const tokens = children.map((c) => c.names.map((n) => cut(n).map((w) => w.raw.normalize("NFC")))), capital = (w) => w.charAt(0).toLocaleUpperCase() + w.slice(1);
		/** First names as they sound, for a word that is nearly one. */
		const firstSounds = children.flatMap((c, i) => c.names.flatMap((n) => cut(n).slice(0, 1).map((w) => ({
			kid: i,
			k: sound(w.raw),
			raw: w.raw
		}))));
		/** Misheard in Indian letters ("આર્વ", "तमवी"): the children it is nearly. They are offered, never guessed. */
		const nearly = (raw) => {
			const k = sound(raw), b = bones(k);
			if (!INDIAN.test(raw) || k.length < 3) return [];
			return [...new Set(firstSounds.filter((f) => f.k.length > 3 && f.k[0] === k[0] && (f.k === k || apartByOne(f.k, k) || b.length > 1 && bones(f.k) === b || b.length > 3 && apartByOne(bones(f.k), b))).map((f) => f.kid))];
		};
		/** Only a loose likeness between the scripts, and too little of it: "રેયો" and Rao share one consonant; "जोई" is not how Joy is written ("जॉय"). Then the child is asked about, with whoever else it may be. */
		const loosely = (raw, kid) => {
			if (!INDIAN.test(raw)) return false;
			const hits = sounds$1(raw).filter((s) => alike.get(s)?.has(kid)), own = tokens[kid].flat();
			if (hits.length && hits.every((s) => s[0] === "^" && s.slice(1).replace(/[aeiouy]/g, "").length < 2)) return true;
			const k = sound(raw), same = own.filter((w) => sound(w) === k);
			return /[\u0907\u0908\u0A87\u0A88]$/.test(raw.normalize("NFC")) && same.length > 0 && same.every((w) => /[aeo]y$/i.test(w));
		};
		const rivals = (raw) => {
			const k = sound(raw);
			return firstSounds.filter((f) => f.k.length > 2 && f.k[0] === k[0] && apartByOne(f.k, k)).map((f) => f.kid);
		};
		/** Whoever has a name that sounds like this one. */
		const soundAlikes = (raw) => new Set([raw, ...OTHER_FORM.get(norm(raw)) ?? []].flatMap((w) => sounds$1(w)).flatMap((s) => [...alike.get(s) ?? []]));
		/** The one rule for being sure (P314, 28 Dec 2026): the listed name itself, letter for letter and with a capital, from its first word on; a name that is also a word (Diya, Khushi) only with a capital where a person stands (`person`); typed words also in small letters ("raj was shy") when nobody would use the name as a word in a class; and no other child of this class has a name that sounds the same: the note is about this class, so a namesake in another one changes nothing (P314). `rest`: what is written onto it. */
		const certain = (kid, said, person) => {
			const own = said.map((w) => w.raw.normalize("NFC"));
			if (said.some((w, i) => w.rest && (i < said.length - 1 || !SURE_ENDINGS.has(w.rest.normalize("NFC")))) || own.some((w) => alsoWord(w) && !(INDIAN.test(w) ? false : large(w) ? person : typed && !COMMON_WORD(w)) || !INDIAN.test(w) && !large(w) && !typed)) return false;
			if (!tokens[kid].some((name) => {
				let at = -1;
				return own.every((w, i) => {
					at = name.findIndex((n, k) => k > at && (n === w || capital(n) === w || typed && n.toLocaleLowerCase() === w));
					return i === 0 ? at === 0 : at > 0;
				});
			})) return false;
			const [first, ...more] = own.map(soundAlikes);
			return ![...first].some((n) => n !== kid && isKid(n) && more.every((m) => m.has(n)));
		};
		const nobody = new Set(plain.flatMap((p) => cut(p).map((w) => norm(w.raw)))), isKid = (n) => n < children.length;
		const known = /* @__PURE__ */ new Map(), byLabel = /* @__PURE__ */ new Map();
		let next = children.length;
		children.forEach((c, i) => byLabel.set(labelOf(i), {
			ids: [c.id],
			unknown: null,
			sure: true,
			guess: false,
			said: c.names[0] ?? "",
			listed: true,
			word: false,
			verb: false
		}));
		/** `kids`: whom it may be. Exactly one, spelled as on the list, is that child; everything else is asked. */
		const labelFor = (kids, sure, said, spelled = false, listed = false, word = false, guess = false) => {
			if (sure && kids.length === 1) return labelOf(kids[0]);
			const key = `${kids.join()} ${said} ${listed} ${word} ${guess}`, had = known.get(key);
			if (had) return had.label;
			const label = labelOf(next++), who = {
				ids: kids.map((k) => children[k].id),
				unknown: kids.length && spelled ? null : said,
				sure: false,
				guess: guess && kids.length === 1,
				said,
				listed,
				word,
				verb: word && isVerb(said)
			};
			known.set(key, {
				label,
				who
			});
			byLabel.set(label, who);
			return label;
		};
		const firsts = children.map((c) => norm(cut(c.names[0] ?? "")[0]?.raw ?? "")), callNames = /* @__PURE__ */ new Set([...firsts, ...others.map((n) => norm(cut(n)[0]?.raw ?? ""))]);
		function hide(text) {
			const swaps = [];
			for (const [re, put] of [
				[LINK, "an address"],
				[/[\w.+-]+@[\w-]+(?:\.[\w-]+)+/g, "an address"],
				[/\+?\d[\d \-()]{6,}\d/g, "a number"],
				[/\b[Cc]hild(?= [A-Z]{1,2}\b)/g, "kid"]
			]) for (const m of text.matchAll(re)) if (!swaps.some((s) => m.index < s.to && s.from < m.index + m[0].length)) swaps.push({
				from: m.index,
				to: m.index + m[0].length,
				put
			});
			let all = cut(text).filter((w) => !swaps.some((s) => w.from < s.to && s.from < w.to)), beside = (i) => i > 0 && i < all.length && /^[\s.'\u2019-]*$/.test(text.slice(all[i - 1].to, all[i].from)) && !/\.\s+$/.test(all[i - 1].raw.length > 1 ? text.slice(all[i - 1].to, all[i].from) : "");
			const starts = (i) => i === 0 || /[.!?।\n:"“]/.test(text.slice(all[i - 1].to, all[i].from));
			const follows = (i, set) => i + 1 < all.length && !starts(i + 1) && set.has(norm(all[i + 1].raw)), after = (i, set) => i > 0 && !starts(i) && set.has(norm(all[i - 1].raw));
			const look = (said) => {
				let thin = false;
				const raw = /\p{L}/u.test(said) ? said.replace(/\p{N}+/gu, "") : said, exact = new Set(spelling.get(norm(raw))), all = /* @__PURE__ */ new Set([...exact, ...forms.get(norm(raw)) ?? []]), indian = INDIAN.test(raw), own = indian ? heardIndian : heardLatin, other = indian ? heardLatin : heardIndian;
				for (const s of sounds$1(raw)) {
					if (raw.length > 2 && s[0] !== "^") own.get(s)?.forEach((n) => isKid(n) && all.add(n));
					other.get(s)?.forEach((n) => {
						if (s[0] === "^" && !all.has(n)) thin = true;
						all.add(n);
					});
					if (!all.size && /^[^~^]/.test(s) && bones(s).length > 2) (indian ? bareLatin : bareIndian).get(bones(s))?.forEach((n) => {
						all.add(n);
						thin = true;
					});
				}
				if (TAMIL.test(raw)) {
					const t = forTamil(sound(raw));
					for (let n = t.length; n > 1 && !all.size; n--) if (n === t.length || n > 2) tamil.get(t.slice(0, n))?.forEach((k) => all.add(k));
				}
				const edges = (k) => `${k[0] === "a"}${k.endsWith("a")}`, mine = edges(sound(raw));
				if (thin) thin = ![...all].some((n) => isKid(n) && tokens[n].flat().some((t) => edges(sound(t)) === mine && (bones(sound(t)) === bones(sound(raw)) || sounds$1(t).some((x) => sounds$1(raw).includes(x)))));
				const heard = sounds$1(raw), seam = [...all].some((n) => isKid(n) && !exact.has(n) && tokens[n].some((name) => name.length > 1 && sounds$1(name.join("")).some((x) => heard.includes(x))) && !tokens[n].flat().some((t) => sounds$1(t).some((x) => heard.includes(x))));
				return all.size ? {
					exact,
					all,
					...(thin || seam) && { soft: true }
				} : null;
			};
			const ownersOf = (i, inName = false) => {
				const w = all[i], key = norm(w.raw), indian = INDIAN.test(w.raw), big = large(w.raw), common = EVERYDAY$1.has(key) || COMMON.has(key) || NOBODY.has(key);
				const free = OF_A_CLASS.has(key) && (indian || !big || starts(i));
				let found = free ? null : look(w.raw), to = w.to, soft = false, doer = false;
				if (free) {
					const exact = new Set(written.get(key));
					if (!exact.size) return null;
					found = {
						exact,
						all: exact
					};
				}
				const cutOff = (raw, times) => {
					for (const e of indian ? JOINED$1 : ["s", ...JOINED_LATIN]) if (!found && !OF_A_CLASS.has(key)) {
						const at = indian ? endingWritten(raw, e) : norm(raw).endsWith(e) ? raw.length - e.length : -1, stem = raw.slice(0, Math.max(at, 0));
						if ([...stem].length < 2) continue;
						found = look(stem);
						if (found) to = w.from + stem.length;
						else if (times) cutOff(stem, times - 1);
						if (found && couldBeNamed(raw, e) && !(raw === w.raw && (e === "ની" && OF_HER.test(text.slice(w.to)) || e === "ના" && OF_HIS.test(text.slice(w.to))))) soft = true;
					}
				};
				if (!found) cutOff(w.raw, 2);
				if (!found && !common && /\u0AC7$/.test(w.raw)) {
					const stem = w.raw.slice(0, -1);
					found = [...stem].length > 1 ? look(stem) : null;
					doer = !!found;
					if (found) soft = sound(stem).length < 4 || alsoWord(stem);
				}
				if (!found) return null;
				if ((doer || to < w.to) && /ને$/u.test(w.raw) && !w.raw.endsWith("નને")) {
					const other = look(w.raw.slice(0, doer ? -2 : -1));
					if (other) found = {
						exact: /* @__PURE__ */ new Set([...found.exact, ...other.exact]),
						all: /* @__PURE__ */ new Set([...found.all, ...other.all])
					};
					const toHim = !doer && I_DID.test(text.slice(0, w.from));
					if (other && !toHim || !toHim && !(doer ? DOES_IT_GU.test(text.slice(w.to)) || TO_A_THING.test(text.slice(w.to)) : GETS.test(text.slice(w.to))) || doer && I_DID.test(text.slice(0, w.from))) soft = true;
				}
				if (to === w.to && !doer && /[\u0A80-\u0AFF]ન[ીા]$/u.test(w.raw) && bones(sound(w.raw.slice(0, -2))).replace(/[aeiou]/g, "").length > 1) soft = true;
				const hit = {
					...found,
					to,
					soft: soft || !!found.soft
				};
				if (!common || inName && (big || indian)) return hit;
				if (big && MONTHS.has(key) && after(i, BEFORE_TIME) || !(follows(i, PEOPLE_DO) || big && !starts(i) || big && follows(i, AND$1))) return {
					...hit,
					doubt: true
				};
				return hit;
			};
			const labels = [];
			const swap = (from, to, kids, sure, rest = "", spelled = false, listed = false, word = false, guess = false) => {
				const label = labelFor(kids, sure, text.slice(from, to), spelled, listed, word, guess);
				if (!labels.includes(label)) labels.push(label);
				swaps.push({
					from,
					to: to + rest.length,
					put: label + (/^s$/i.test(rest) ? "'s" : rest ? ` ${rest}` : "")
				});
			};
			const kidsOf = (who) => [...who].filter(isKid).sort((a, b) => a - b);
			for (const m of text.matchAll(SPACED)) {
				const raw = m[0].replace(/[^\p{L}\p{M}]/gu, ""), f = raw.length > 2 && !swaps.some((s) => m.index < s.to && s.from < m.index + m[0].length) ? look(raw) : null;
				if (f) swap(m.index, m.index + m[0].length, kidsOf(f.all), false, "", false, true);
			}
			all = all.filter((w) => !swaps.some((s) => w.from < s.to && s.from < w.to));
			for (let i = 0; i < all.length; i++) {
				const w = all[i], found = ownersOf(i);
				if (!found) {
					const key = norm(w.raw);
					if ([...w.raw].length < 3 || OF_A_CLASS.has(key) || NOBODY.has(key) || nobody.has(key) || EVERYDAY$1.has(key) || COMMON.has(key)) continue;
					if (/^(?:ने|ne)$/i.test(all[i + 1]?.raw ?? "") && beside(i + 1) && !DOER.has(w.raw.normalize("NFC").toLowerCase())) {
						swap(w.from, w.to, nearly(w.raw), false);
						continue;
					}
					const stem = /^(.+?)(?:ને|એ|ે|(?<!ा)ने|े)$/u.exec(w.raw)?.[1], offered = stem ? nearly(stem) : [];
					if (offered.length) {
						swap(w.from, w.to, offered, false);
						continue;
					}
					const near = almost(w.raw);
					if ((INDIAN.test(w.raw) || !large(w.raw)) && !near) continue;
					const mid = !starts(i), pair = i + 2 < all.length && follows(i, AND$1) && large(all[i + 2].raw), row = mid && /^,\s*$/.test(text.slice(all[i - 1].to, w.from)) && (follows(i, AND$1) || text[w.to] === ",");
					if (near || follows(i, PEOPLE_DO) || pair || row || mid && after(i, BEFORE_PEOPLE)) swap(w.from, w.to, [], false);
					continue;
				}
				let { exact, all: who, to, doubt = false, soft = false } = found, stranger = i > 0 && TITLES.has(norm(all[i - 1].raw)) && /^\.? $/.test(text.slice(all[i - 1].to, w.from));
				const from = w.from, start = i, said = [{
					raw: text.slice(w.from, to),
					rest: text.slice(to, w.to)
				}];
				while (to === all[i].to && beside(i + 1)) {
					const more = ownersOf(i + 1, true);
					if (!more) break;
					const both = new Set([...who].filter((n) => more.all.has(n)));
					if (!both.size) {
						if (!callNames.has(norm(all[i + 1].raw)) && text.slice(all[i].to, all[i + 1].from) === " " && large(all[i].raw) && large(all[i + 1].raw) && !INDIAN.test(all[i].raw)) {
							stranger = true;
							to = more.to;
							i++;
						}
						break;
					}
					who = both;
					doubt = false;
					exact = new Set([...exact].filter((n) => more.exact.has(n)));
					to = more.to;
					i++;
					said.push({
						raw: text.slice(all[i].from, to),
						rest: text.slice(to, all[i].to)
					});
				}
				const strange = (n) => {
					const x = all[n]?.raw ?? "";
					return !!x && !INDIAN.test(x) && large(x) && !NOBODY.has(norm(x)) && !COMMON.has(norm(x)) && !OF_A_CLASS.has(norm(x)) && !IN_FRONT.has(norm(x));
				};
				const kids = kidsOf(who), alone = kids.length === 1 && !(beside(i + 1) && strange(i + 1)) && !(beside(start) && strange(start - 1)), behind = text.slice(to), next = norm(all[i + 1]?.raw ?? ""), person = /^['’]s(?!\p{L})/u.test(behind) || /^\s*(?:ko|ne)(?!\p{L})/iu.test(behind) || /^\s+$/.test(text.slice(to, all[i + 1]?.from ?? to)) && (IS_DOING.has(next) || DID.has(next) || /^[a-z]{2,}ed$/.test(next)) || start > 0 && !starts(start) && TO_PERSON.has(norm(all[start - 1].raw)), sure = alone && certain(kids[0], said, person && !MONTHS.has(norm(w.raw)));
				const asWord = said.some((s) => alsoWord(s.raw)) && (doubt && !(large(w.raw) && /^['’]s(?!\p{L})/u.test(text.slice(to))) && !(starts(start) && large(w.raw) && i + 1 < all.length && !starts(i + 1) && (DID.has(next) || /^[a-z]{2,}ed$/.test(next))) || next === "se" || next === "से" || /^(?:baat|बात)$/.test(norm(all[i + 2]?.raw ?? "")));
				if (!soft && kids.length === 1 && said.length === 1 && loosely(said[0].raw, kids[0])) {
					soft = true;
					kids.push(...rivals(said[0].raw).filter((n) => !kids.includes(n)));
					kids.sort((a, b) => a - b);
				}
				const likely = !soft && alone && !stranger && !asWord && !(exact.size && !kids.some((k) => exact.has(k)));
				swap(from, to, stranger ? [] : kids, sure && likely, !INDIAN.test(all[i].raw) ? text.slice(to, all[i].to) : "", !doubt && kids.some((k) => exact.has(k)), true, doubt && !stranger && !likely && isWord(w.raw), likely);
			}
			swaps.sort((a, b) => a.from - b.from);
			let out = "", at = 0;
			const places = [];
			for (const s of swaps) {
				out += text.slice(at, s.from);
				places.push({
					from: out.length,
					to: out.length + s.put.length,
					a: s.from,
					b: s.to
				});
				out += s.put;
				at = s.to;
			}
			out += text.slice(at);
			const point = (n, end) => {
				let shift = 0;
				for (const p of places) if (n >= p.to) shift = p.b - p.to;
				else {
					if (n > p.from) return end ? p.b : p.a;
					break;
				}
				return n + shift;
			};
			return {
				text: out,
				labels,
				back: (from, to) => [point(from, false), point(to, true)]
			};
		}
		const labelsIn = (t) => [...new Set([...t.matchAll(LABEL$1)].map((m) => m[0]))];
		/** The labels are taken out first; what is then still a name was not given to the service: read from a shirt, or invented. */
		const strays = (t, also) => {
			const bare = t.replace(LABEL$1, "-");
			if (hide(bare).labels.some((l) => {
				const w = byLabel.get(l);
				return w.listed && !w.word && !AS_WORD.has(w.said);
			})) return true;
			if (also === void 0) return false;
			const given = new Set(cut(also).map((w) => norm(w.raw))), all = cut(bare), first = all[0], then = all[1]?.raw ?? "";
			if (first && large(first.raw) && [...first.raw].length > 2 && !given.has(norm(first.raw)) && !NOBODY.has(norm(first.raw)) && !COMMON.has(norm(first.raw)) && !/(?:ed|ing|s|ly)$/.test(first.raw) && !DID.has(norm(first.raw)) && (PEOPLE_DO.has(then) || /^[a-z]{3,}[^s\W]s$/.test(then)) && /^\s$/.test(bare.slice(first.to, all[1].from))) return true;
			return all.some((w, i) => i > 0 && !/[.!?:\n]/.test(bare.slice(all[i - 1].to, w.from)) && [...w.raw].length > 2 && w.raw[0] !== w.raw[0].toLocaleLowerCase() && !given.has(norm(w.raw)) && !NOBODY.has(norm(w.raw)));
		};
		const mate = (l, safety = false, person = false) => {
			const w = byLabel.get(l);
			return !w ? "a child" : w.word && !person && (safety || w.verb || !large(w.said) && !INDIAN.test(w.said)) || !w.ids.length && (w.word || !w.listed && (safety || ROLE.test(w.said.trim().normalize("NFC")))) ? w.said : "a classmate";
		};
		return {
			hide,
			strays,
			labelsIn,
			mate,
			who: (l) => byLabel.get(l) ?? null,
			show: (t, as) => t.replace(LABEL$1, (l) => as(l) ?? "a child"),
			name(l) {
				const i = children.findIndex((_c, n) => l === labelOf(n)), who = byLabel.get(l);
				if (!who) return null;
				if (i < 0) return who.said;
				const full = children[i].names[0] ?? "", first = cut(full)[0];
				return first && firsts.filter((f) => f === firsts[i]).length === 1 ? full.slice(0, first.to).trim() : full;
			}
		};
	}

// supabase/functions/_shared/review/doer.ts
	const L$1 = "[\\p{L}\\p{M}]";
	const END = `(?!${L$1})`;
	const START = `(?<!${L$1})`;
	const LABEL = "Child [A-Z]{1,2}(?![A-Za-z])";
	const AND = `(?:\\s*,\\s*(?:and\\s+)?|\\s+(?:and|aur|और|&)\\s+)`;
	const FAMILY = "mothers?|fathers?|moms?|mums?|mumm?(?:y|a)|mommy|dad|daddy|papa|parents?|sisters?|brothers?|siblings?|cousins?|friends?|partners?|grand\\w+|granny|aunt\\w*|uncle|nanny|family|twin|classmates?|neighbou?rs?|teacher|nani|nana|dadi|dada|didi|bhai\\w*|behen|helper|tutor|trainer|driver|maid|nurse|ayah";
	const HINDI_FAMILY = "mumm?y|maa|mata|papa|pita\\w*|behen|bahan|didi|bhai\\w*|dost|dadi|dada|nani|nana|chacha|chachi|mama|mami|mausi|bua|parents?|friends?|partner|team|group|मम्मी|माँ|मां|माता|पापा|पिता(?:जी)?|बहन|दीदी|भाई|भैया|दोस्त|दादी|दादा|नानी|नाना|चाचा|चाची|मामा|मामी|मौसी|बुआ|टीम|ग्रुप";
	const DOES = `(?:was|is|did|had|has|got|ran|came|went|sat|stood|made|took|said|felt|kept|${L$1}+ed)${END}`;
	/** What a child has: body, voice, moves, work and tools, and every word of what the courses look at (`observe`). Behind "Rehan's" and "Rehan ki" these are the child's own; a person is asked, and a word nobody knows is a marked guess (P314 and P358, 28 Dec 2026). Never a word for a person here. */
	const THING$1 = `listening to instructions|eye on the shuttle|choosing (?:a shot|where to hit)|trying again|care with (?:materials|tools)|self-checking|${L$1}{2,}(?<!s[iy]bl|darl|\\bk)ing|confidence|focus|balance|(?:body|self|ball|racket|bat|line|finger|pressure|breath|water|space|shape|pitch|safety|spatial|rule|number|colou?r|story|sound|pattern|letter|pencil)[ -]?(?:control|position|awareness|safety|confidence|sense|use|structure|recognition|knowledge|size|grip|flow)?|control|points?|teamwork|footwork|coordination|posture|patience|technique|expression|awareness|vocabulary|rhythm|imagination|play|eyes?|effort|calmness|calculation|swing|beat|overhead|action|participation|organi[sz]ation|grip|arms?|voice|strength|structure|knowledge|recall|memory|formation|reasons|enjoyment|curiosity|creativity|composition|choice|sportsmanship|serve|resilience|accuracy|observation|legibility|left-to-right|flow|independence|fluency|flexibility|estimation|dynamics|cooperation|care|use|head|face|neck|shoulders?|elbows?|wrists?|hands?|fingers?|thumbs?|back|chest|hips?|legs?|knees?|ankles?|foot|feet|toes?|heels?|body|breath|smile|energy|mood|attention|concentration|behaviou?r|attitude|manners|listening|stamina|speed|pace|power|aim|shots?|kicks?|jumps?|rolls?|cartwheels?|handstands?|landings?|steps?|stance|turns?|goals?|touch|pass(?:es)?|throws?|catch(?:es)?|stretch(?:es)?|split|pose|dance|song|singing|notes?|scales?|strokes?|drawings?|paintings?|picture|colou?rs?|shad(?:e|es)|lines?|shapes?|craft|work|writing|handwriting|letters?|words?|sentences?|spellings?|sounds?|pronunciation|accent|answers?|questions?|ideas?|story|stories|poem|moves?|movements?|game|performance|progress|improvement|skills?|practice|start|finish|try|tries|attempts?|mistakes?|name|clothes|shoes?|dress|bag|bottle|book|notebook|racket|bat|ball|mat|pencil|brush|costume|homework|attendance|timing|form|shyness|fear|English|Hindi|reading|spelling|maths?|haa?th\\w*|pair\\w*|paer|sir|sar|aankh\\w*|kamar|ghutn\\w*|kandh\\w*|ungli\\w*|awaa?z|dhyaa?n|mann|kadam|chaal|pakad|nishana|mehnat|himmat|energy|kaam|khel|naach|gaa?na|chitra|kahani|likhai|lik[h]?avat|padhai|jawa?b|sawaa?l|baari|bari|samajh|yaad\\w*|taal|sur|lay|suru?a[a]?t|koshish|raftaar|saans|naam|kapde|joot\\w*|kitaab|copy|हाथ\\S*|पैर\\S*|सिर|आँख\\S*|आंख\\S*|कमर|घुटन\\S*|कंध\\S*|उंगली|आवाज़|आवाज|ध्यान|मन|कदम|चाल|पकड़|निशाना|मेहनत|हिम्मत|काम|खेल|नाच|गाना|चित्र|कहानी|लिखाई|लिखावट|पढ़ाई|जवाब|सवाल|बारी|समझ|याद|ताल|सुर|लय|शुरुआत|कोशिश|रफ़्तार|सांस|साँस|नाम|कपड़े|जूते|किताब|बैलेंस|बैलन्स|फोकस|जंप|जम्प|किक|शॉट|ड्रॉइंग|डांस|डान्स|स्टेप्?स?|ग्रिप|टर्न|एनर्जी|कॉन्फिडेंस`;
	/** Before the thing: "Rehan's first two jumps", "Rehan ki nayi drawing". */
	const WHICH = "own|new|first|second|third|last|next|left|right|front|back|both|two|three|\\d+|big|small|long|short|high|low|soft|hard|good|great|better|best|fine|safe|steady|clean|clear|loud|strong|fair|starting|working|respect for|of|the|on|to|in|with|for|a|her|his|very|naya|nayi|naye|pehla|pehli|pehle|doosr\\w*|accha|acchi|acche|dono|baa?y\\w+|daa?y\\w+|नया|नयी|नई|नए|पहला|पहली|पहले|दूसर\\S*|अच्छ\\S*|दोनों|बाय\\S*|दाय\\S*";
	/** "Rehan's shy today": is. */
	const IS_SO = "shy|better|good|great|nervous|tired|happy|sad|calm|brave|confident|focused|ready|very|so|not|getting|still|back|here|absent|late|quick|slow|strong";
	const OWN_FIRST = new RegExp(`^(?:(?:${WHICH})\\s+){0,4}(?:${THING$1}|${IS_SO})${END}`, "iu");
	/** A word for what a child has or does (balance, jump, dhyan): no person. */
	const A_THING = new RegExp(`^(?:${THING$1})$`, "iu");
	const isThing = (w) => A_THING.test(w);
	/** Words for a person. "Sir" behind "ka" is the head, and "aayi", "aaya" and "आई" at the end are "came": those count only where they can be a person. */
	const A_PERSON = new RegExp(`^(?:${FAMILY}|${HINDI_FAMILY}|team|group|pair|row|table|boys?|girls?|child|children|kids?|baby|babies|ones?|students?|coach(?:es)?|ma[’']?am|madam|miss|mate|pal|bud|buddy|buddies|bestie|captain|nephews?|nieces?|step(?:mother|father|brother|sister|mom|mum|mummy|dad|daddy|papa|son|daughter|child|children|siblings?|parents?|brothers|sisters)|god(?:mother|father|parents?)|guardians?|nan|gran|doctor|principal|boss|landlords?|landlady|cook|chef|fans?|visitors?|rivals?|opponents?|relatives?|husband|wife|servant|priest|saint|king|queen|prince|princess|hero|sakhi|sakha|sahel[aei]|saheliy\\p{L}+|yaar|tau|tai|tauji|taiji|kaka|kaki|jija|jiju|bhabhi|devar|nanad|sasur|saas|bhanj[aei]|bhatij[aei]|pados\\p{L}+|nau?kar\\p{L}*|chowkidar|malik|malkin|guru\\p{L}*|ustad|master\\p{L}*|bhaijaan|abb[au]|amm[aiu]|baba|bapu|ajoba|aaji|maush?i|maas[ia]|masi|atya|anna|akka|appa|thatha|paati|ammamma|nan[ui]|naani|daadi|parivaar|sathi|saathi|sangi|teacherji|टीचर\\S*|कोच|सर|मैडम|मैम|सहेल\\S*|सखी|यार|ताऊ\\S*|ताई|काका|काकी|जीजा|भाभी|पड़ोसी|पड़ोसन|गुरु\\S*|उस्ताद|मास्टर\\S*|अब्बू|अब्बा|अम्मी|अम्मा|बाबा|मासी|मौसा|साथी|डॉक्टर|ड्राइवर|नौकर|मालिक|परिवार|फ्रेंड|फ्रेंड्स|पार्टनर|बच्च[ाीे]|लड़क[ाीे]|जोड़ीदार|ट्रेनर|नर्स|अंकल|आंटी)$`, "iu");
	const NO_PERSON = new Set("better other others over after under never ever her together paper papers water number numbers finger fingers shoulder shoulders colour color colours colors letter letters answer answers marker sticker stickers poster posters power corner banner order timer rubber powder flower flowers header layer layers lower upper outer inner quarter temper manner manners character characters whisper laughter counter buffer cover river tower paper border ladder leather feather hammer error mirror floor door motor tremor monitor computer tracker trainers sneakers folder binder cracker sharpener eraser ruler slider hanger dinner supper butter sweater jumper pullover tiger spider lobster monster hamster summer winter human list twist wrist fist mist checklist".split(" "));
	/** Sure needs a proof (P314, 28 Dec 2026): behind the thing stands nothing, or only these words up to one of STATE. "Dance wali", "dance star", "dance others" are somebody or something else: a marked guess. */
	const HOW = `${IS_SO}|well|nice|nicely|neat|neatly|clean|clear|clearly|loud|soft|smooth|steady|high|low|long|short|straight|fast|weak|stronger|weaker|faster|slower|higher|cleaner|clearer|louder|softer|smoother|steadier|best|fine|safe|beautiful|excellent|perfect|amazing|wonderful|lovely|poor|improving|really|quite|much|a|bit|little|too|also|now|today|just|always|never|sometimes|first|bahut|bohot|thod[aei]|zyada|jyada|kaafi|bilkul|aur|bhi|aaj|ab|abhi|accha|acchi|acche|achha|achhi|achhe|acha|achi|ache|behtar|sundar|saaf|tez|dheer[ae]|dheema|sahi|galat|theek|thik|kamzor|mazboot|lamb[aei]|oonch[aei]|upar|neeche|seedh[aei]|kam|nahi|nahin|बहुत|थोड़[ाीे]|ज़्यादा|ज्यादा|काफी|काफ़ी|बिल्कुल|और|भी|आज|अब|अच्छ[ाीे]|बेहतर|सुंदर|सुन्दर|साफ|साफ़|तेज़|तेज|धीर[ाीे]|सही|गलत|ठीक|कमज़ोर|मज़बूत|लंब[ाीे]|ऊँच[ाीे]|ऊपर|नीचे|सीध[ाीे]|कम|नहीं`;
	const A_WAY = new RegExp(`^(?:${HOW})$`, "iu");
	/** A word for how it was (calm, accha): no person. */
	const isWay = (w) => A_WAY.test(w);
	const PLAIN_END = new RegExp(`^(?:\\s+(?:(?:of|to|the|and|aur|और|on|in|at|for|with|his|her)\\s+){0,3}(?:${THING$1})${END})*(?:\\s+(?:${HOW})${END})*\\s*(?:$|(?:was|is|were|are|has|had|looks?|looked|sounds?|sounded|improves?|improved|needs?|needed|got|gets|became|seems?|seemed|felt|stayed|went|worked|grew|came|but|tha|thi|the(?=\\s*\$)|hai|hain|ho|hua|hui|hue|raha|rahi|rahe|laga|lagi|lage|gaya|gayi|gaye|aaya|aayi|aaye|badha|badhi|sudhra|sudhri|chahiye|lekin|था|थी|थे|है|हैं|हो|हुआ|हुई|हुए|रहा|रही|रहे|लगा|लगी|लगे|गया|गई|गयी|गए|आया|आई|आए|बढ़ा|बढ़ी|सुधरा|सुधरी|चाहिए|लेकिन)${END})`, "iu");
	/** What stands in front of whoever does something. */
	const FIRST = new RegExp(`^(?:(?:and|but|while|when|because|as|so|then|until|if|also|today|yesterday|now|later|finally|overall|maybe|yes|first|again|still|only|even|i (?:think|feel|felt|saw|noticed) (?:that)?|aur|lekin|phir|toh?|kyunki|jab|aaj|kal|haan|sirf|bas|और|लेकिन|फिर|तो|क्योंकि|जब|आज|कल|हाँ|हां|सिर्फ|बस|मगर)${END}[\\s,]*)+`, "iu");
	const CUT = new RegExp(`\\s*[,;:.!?।\\n]+\\s*|\\s+(?=(?:and|but|while|when|because|as|so|then|until|aur|lekin|phir|kyunki|jab|और|लेकिन|फिर|क्योंकि|जब|मगर)\\s)`, "giu");
	const DET = "the|a|an|another|one|some|his|her|their|my|our|that|this|every|all|both|other|new|little|small|smallest|tall|big|older|younger|ek|doosr[aei]|dusr[aei]|chhot[aei]|bad[aei]|nay[aei]|एक|दूसर[ाीे]|छोट[ाीे]|बड़[ाीे]|नय[ाे]|नई";
	const ONE_OTHER = `boys?|girls?|child|kid|friend|baby|ones?|student|classmate|${FAMILY}|some(?:one|body)|koi|kisi|ladk[aei]|bachch?[aei]|bachh?[aei]|dost|${HINDI_FAMILY}|कोई|किसी|लड़क[ाीे]|बच्च[ाीे]`;
	const MANY = "everyone|everybody|children|kids|students|others|the rest|rest|class|group|team|all|they|sab(?:ne|hi)?|bach?ch?h?on|dono|सब(?:ने|भी)?|बच्चों|दोनों";
	const OTHER = new RegExp(`^(?:(?:${DET})\\s+)*(?:${ONE_OTHER})${END}(?!\\s*(?:ko|को|ka|ki|ke|का|की|के)${END})`, "iu");
	const CROWDS = new RegExp(`^(?:(?:${DET}|of)\\s+)*(?:${MANY})${END}(?!\\s*(?:ko|को)${END})`, "iu");
	const LAST_ONE = new RegExp(`^(?:(?:${DET})\\s+)+(?:one|ones)?(?=\\s*(?:ne|ने|was|is|did)${END})`, "iu");
	const NE = new RegExp(`${START}(${L$1}+)\\s+(?:ne|ने)${END}`, "giu");
	/** The coach, or what the coach means to do. */
	const SPEAKER = new RegExp(`^(?:i|we|let|give|next|keep|try|ask|please|need|should|must|will|well done|main|maine|hum|humne|mujhe|humein|agli|मैं|मैंने|हम|हमने|मुझे|हमें|अगली)${END}`, "iu");
	/** Two children in one part, neither joined ("A and B") nor one the object of the other ("helped B", "B ko"): nobody can say what belongs to whom. "Diya ran fast Rehan also sang well." */
	const TO = new RegExp(`${START}(?:with|to|for|from|at|by|near|beside|behind|around|of|than|like|as|that|if|how|help(?:ed|s|ing)?|gave|give|giving|taught|told|asked|saw|watched|let|showed|thanked|called|said|says|thinks|thought|noticed|heard|felt|ki|कि)\\s+$|^\\s*(?:ki|ka|ke|ko|की|का|के|को)\\s+(?:\\S+\\s+)?$`, "iu");
	/** The only sentences in which two children stand and one is sure (P314, 28 Dec 2026): "shared, passed, gave something to or with B", "helped B", "played with B", and the same in Hindi, and nothing else behind it. Who does it; null for every other sentence. */
	const GROUP$1 = `${LABEL}(?:${AND}${LABEL})*`;
	const PLAIN = new RegExp(`^(?:(?:today|aaj|and|but|आज)\\s+)?(${GROUP$1})\\s+(?:(?:shared|passed|gave|handed|lent|showed)\\s+(?:(?:the|a|an|her|his|their|some|one|two)\\s+)?(?:(?!Child )\\p{L}+\\s+)?(?:to|with)\\s+${GROUP$1}|(?:gave|handed|lent|showed|passed)\\s+${GROUP$1}\\s+(?:the|a|an|her|his|some|one)\\s+\\p{L}+|helped\\s+${GROUP$1}|(?:played|worked|sang|danced|practi[sc]ed|shared)\\s+(?:nicely\\s+|well\\s+)?with\\s+${GROUP$1})(?:\\s+(?:(?:with|on|in|at|during)\\s+(?:the|a|her|his)\\s+\\p{L}+|today|again|nicely|well|a lot))?\\s*[.!।]*\\s*$`, "iu");
	const PLAIN_HINDI = new RegExp(`^(?:(?:aaj|aur|आज|और)\\s+)?(${GROUP$1})\\s+(?:(?:ne|ने)\\s+${GROUP$1}\\s+(?:(?:ki|की)\\s+(?:help|madad|मदद)\\s+(?:ki|की)|(?:ko|को)\\s+(?:${L$1}+\\s+)(?:di|diya|diye|दी|दिया|दिए)|(?:ke saath|के साथ)\\s+(?:${L$1}+\\s+)(?:share|शेयर)\\s+(?:ki|kiya|kiye|की|किया|किए))|(?:(?:ne|ने)\\s+)?${GROUP$1}\\s+(?:ke saath|के साथ)\\s+(?:khel[aei]|naach[aei]|खेल[ाीे]|नाच[ाीे]))\\s*[.!।]*\\s*$`, "iu");
	/** A line made only of closed parts: "A was X", "A and B were X", "A X tha", each wholly of a listed name, one of these verbs and words of HOW, joined by "and" or "aur" (P314, 28 Dec 2026). One word outside, and it is null: the line keeps its marks. Else each child with the own words. */
	const HOWS = `(?:\\s+(?!(?:aur|और)${END})(?:${HOW})${END})+`;
	const PART$1 = `${GROUP$1}(?:\\s+(?:was|were|is|are|looked|did|worked)${HOWS}|${HOWS}\\s+(?:tha|thi|the|hai|hain|था|थी|थे|है|हैं)${END})`;
	const NEXT_PART = new RegExp(`^(?:\\s+(?:and|aur|और)\\s+)?(${PART$1})(?=\\s|$)`, "iu");
	/** Says nothing by itself: "was not", "bhi tha". */
	const EMPTY = new RegExp(`^(?:not|too|also|now|today|just|a|bit|quite|very|so|really|much|always|never|sometimes|still|bhi|aaj|ab|abhi|nahi|nahin|bahut|bohot|zyada|jyada|bilkul|kaafi|भी|आज|अब|नहीं|बहुत|बिल्कुल|काफी|काफ़ी|was|were|is|are|looked|did|worked|tha|thi|the|hai|hain|था|थी|थे|है|हैं)$`, "iu");
	/** "kunal aur Mira": whoever is joined to the name is a second person, also one nobody knows. */
	const JOINED = new RegExp(`${START}(?:and|or|aur|ya|और|या) ${LABEL}|${LABEL} (?:and|or|aur|ya|और|या)${END}`, "iu");
	/** "Child A said the tall boy climbed", "for Child A the new boy climbed": another one does it. */
	const SAYS$1 = new RegExp(`(?<=${L$1}[^,.;!?।\\n]*\\s)(?:(?:the|a|an|another|this|that|one|naya|nayi|नया|नयी|नई)\\s+)(?:${L$1}+\\s+){0,2}?(?:${ONE_OTHER})\\s+(?:${DOES}|chadh[aei]|ruk[aei]|gir[aei]|bhag[aei]|khel[aei]|चढ़[ाीे]|रुक[ाीे]|भाग[ाीे]|खेल[ाीे])|(?:naya|nayi|नया|नयी|नई)\\s+(?:${ONE_OTHER})\\s+(?!(?:ko|को|ki|की|ke|के|ka|का)${END})`, "iu");
	/** "Child A saw the tall boy climb", "told us kunal climbed": who climbed is not certain. */
	const SAW = new RegExp(`${LABEL} (?:saw|watched|noticed|heard|said|says|told|thinks|thought)${END}`, "iu");

// supabase/functions/voice-draft/splitByChild.ts
	const W = "(?<![\\p{L}\\p{M}\\p{N}])";
	const E = "(?![\\p{L}\\p{M}\\p{N}])";
	const rule = (src) => new RegExp(`${W}(?:${src})${E}`, "iu");
	const FLAG_RULES = [
		["disclosure", rule("(?:hurts?|hits?|touch(?:es|ing)?|scares?|beats?|shouts?|yells?|threatens?)\\s+(?:at\\s+)?(?:her|him|them)|(?:dad|mom|mum|father|mother|uncle|aunt|brother|sister|parents?|someone|somebody|stranger)\\s+(?:\\w+\\s+)?(?:shouts?|yells?|hits?|beats?|hurts?|touch(?:es|ing)?|scares?|locks?)|(?:at home|someone at home)[^.!?]*(?:hurts?|hits?|scares?|shouts?|yells?)|afraid to go home|(?:doesn['’]?t|does not|do not|don['’]?t) feel safe|not safe|unsafe|secret|touched by|abus\\w*|locks? (?:him|her|them)|peet\\w*|nobody talks to|disappear|मारता|पीटते")],
		["harm", rule("(?:was |got |been |gets? |being )hit|hits? (?:him|her|them|another|a|the|his|me|others?)|hitting|bully|bullies|bullied|bullying|teas(?:e|es|ed|ing)|picked on|punch(?:ed|es)?|kick(?:ed|s)?|slap(?:ped|s)?|beaten|beat (?:him|her|them|up)|bite|bitten|(?:was |got |been )pushed|pushed (?:him|her|them|another|a|the|his)|pushes (?:him|her|them)|shoved|threat(?:en|ened)|maara|maar\\s+(?:diya|di)|मारा")],
		["injury", rule("fell(?! in love| behind| short| asleep| for)|fall|fallen|hurts?|injur\\w*|bleed\\w*|nosebleed|bruis\\w*|sprain\\w*|twist(?:ed)?|ankle|limp(?:ing|ed|s)?|black eye|swollen|dizzy|faint(?:ed|ing)?|vomit\\w*|throw(?:ing|n)? up|sick(?! of)|ill|pale|allerg\\w*|fever|burn(?:t|ed)?(?! through)|choke[ds]?|fracture\\w*|broke(?:n)? (?:his|her|their|a)|stitches|wound\\w*|cut (?:his|her|their|a)|bandage|seizure|headache|stomach ?ache|chest pain|pain|asthma|shaking|trembling|(?:looks?|looked|very|too|so) thin|chot|dard|bukhar|ulti|khoon|चोट|दर्द|बुखार|उल्टी|खून")],
		["distress", rule("cried(?! with laughter)|crying|cries|sobbing|in tears|roya|royi|rone|ro (?:raha|rahi)|रोया|रोई|upset|scared|panic\\w*|afraid|frightened|anxious|withdrawn|screamed|lonely|sad|nobody likes|no one likes|(?:doesn['’]?t|does not|don['’]?t) want to come")],
		["ranking", rule("best in (?:the )?class|top of the class|worst in (?:the )?class|rank(?:ed|ing)?|better than|worse than|number one|first in class|last in class")],
		["label-word", rule("lazy|slow|stupid|dumb|weak|naughty|bad child|useless|backward|dull")]
	];
	const GROUP = rule("every(?:one|body)(?!\\s+else)|every child|all the children|all of them|all (?:the )?kids|whole (?:group|class|batch)|the (?:class|group|batch|kids|children)|class|क्लास|कक्षा|सब बच्चे|सभी बच्चे|सारे बच्चे");
	const flagsOf = (sentence) => FLAG_RULES.filter(([, re]) => re.test(sentence)).map(([k]) => k);
	const EVERYDAY = new Set("an am as art autumn basil bill bob brook can dawn do drew faith fern frank gene go grace grant guy hazel he heather hi hope iris is it ivy jack jade jay jewel joy june lily mark may me melody mercy miles my no noble on or patience pat pearl penny poppy ray rich river rob robin rose ruby sandy sky so sterling storm summer sunny true to up us violet we will winter".split(" "));

// supabase/functions/_shared/review/safe.ts
/** A sentence with a safety word stays with the coach: it is not sent, never an idea, never offered to a parent. The words are the app's own. */
	const word = (src) => new RegExp(`(?<![\\p{L}\\p{M}\\p{N}])(?:${src})(?![\\p{L}\\p{M}\\p{N}])`, "iu");
	const L = "[\\p{L}\\p{M}]";
	const CH = "chh(?:u|oo)(?:aa?|ya|i|e|ta|ti|te|na|ne|kar)?|chh?uaa?|छु(?:आ|ई|ए)|छू(?:आ|ई|ए|या|ता|ती|ते|ना|ने|कर)?";
	const MAAR = "maar(?!ch)\\w*|mara|mari|maro|marte|marta|marti|marna|मार(?:ा|ी|े|ो|ता|ती|ते|ना|ने|कर)?";
	const DONE = `(?:${MAAR}|ki(?:ya|ye|yi)|kar(?:a|ta|ti|te|ne|na)?|kiya|di(?:ya|yi)|किया|किये|की|कर(?:ता|ती|ते|ने|ना)?|दिया|दी)`;
	/** "Ball ko", "गेंद को", "cone touch": the thing that is hit. */
	const THINGS = "ball|goal|gol|gend|gaind|pad|wall|deewar|cone|drum|bag|rope|rassi|mat|target|beam|bell|paper|kagaz|line|net|bat|गेंद|बॉल|गोल|पैड|दीवार|कोन|ड्रम|रस्सी|घंटी|काग़ज़|कागज|पेपर|लाइन|मैट";
	const THING = new RegExp(`(?<![\\p{L}\\p{M}])(?:${THINGS})s? (?:(?:ko|को)|(?=(?:touch|hit|टच|हिट|छू|छु|chhu|choo)))(?:touch|hit|टच|हिट)?`, "giu");
	const TUNE = /(?<![\p{L}\p{M}])(?:raa?g|taan|sur|dhun|gaa?na|tarana|राग|तान|सुर|धुन|गाना|तराना) (?:chh?ed\w*|छेड\u093C?[\p{L}\p{M}]*|छेड़[\p{L}\p{M}]*)/giu;
	/** "Gol maara", "taali maari": sport and clapping. */
	const GOAL = new RegExp(`(?<![\\p{L}\\p{M}])(?:gol|goal|kick|shot|jump|chh?alang|taa?li|cha?kk?a|chh?akk?a|chauka|sixer|dive|seeti|whistle|chakkar|gota|palti|गोल|किक|शॉट|जंप|छलांग|ताली|छक्का|चक्का|चौका|सीटी|चक्कर|गोता|पलटी)(?:s|iyan)? (?:${MAAR})(?![\\p{L}\\p{M}])`, "giu");
	/** A person as the object, in Hindi: "Aarav ko", "usko", "मुझे". In English the names are read as "him" (material.ts). */
	const PERSON = word(`${L}+ (?:ko|को)|usko|use|usse|unko|unhe|unhen|isko|ise|mujhe|mujhko|tujhe|उसको|उसे|उनको|उन्हें|इसको|इसे|मुझे|मुझको|him (?:par|pe|पर)|us ?(?:par|pe)|उस पर`);
	const TOUCHING = word(`${CH}|(?:touch|टच) ${DONE}|haa?th laga\\w*|हाथ लगा${L}*|kiss ${DONE}`);
	const HITTING = word(`${MAAR}|(?:kick|hit|push|punch|slap|touch|shot|kiss|pinch|bite|किक|हिट|पुश|पंच|स्लैप|टच|शॉट|किस) ${DONE}|laat|ghoo?sa|mukka|noch\\w*|kaat(?:a|i|e)|kaat (?:liya|li|diya|khaya)|${CH}|pit (?:diya|gaya)|peet\\w*|pakda|pakdi|pakad (?:liya|li)|dhakel\\w*|haa?th (?:laga\\w*|utha\\w*)|लात|घूँसा|घूंसा|मुक्का|नोच${L}*|काट(?:ा|ी|े)|काट (?:लिया|ली|दिया|खाया)|पीट${L}*|पकड़(?:ा|ी)|धकेल${L}*|हाथ (?:लगा|उठा)${L}*`);
	/** The same in English. `WHO`: a person as the object. */
	const WHO = "(?:him|her|them|me|each other|one another|(?:another|the other|a|the|his|her|their|my|this|that|one|other)(?: (?:other|little|small|new|older|younger|big))? (?:boy|girl|child|kid|friend|classmate|student|brother|sister|partner|teacher|baby)s?|some(?:one|body)|another|everyone|everybody|others|(?:the |all the )?(?:(?:other|little|small|younger|older) )?(?:people|children|kids|students|classmates|friends)|(?:the|a) (?:other|little|small|younger|older|new) ones?)";
	const HIT = "elbow(?:s|ed|ing)?|headbutt(?:s|ed|ing)?|kick(?:s|ed|ing)?|hit(?:s|ting)?|punch(?:es|ed|ing)?|push(?:es|ed|ing)?|shov(?:es?|ed|ing)|slap(?:s|ped|ping)?|smack(?:s|ed|ing)?|bit|bites?|biting|tripp?(?:s|ed|ing)?|scratch(?:es|ed|ing)?|pinch(?:es|ed|ing)?|beat(?:s|en|ing)?|hurts?|hurting|chok(?:es?|ed|ing)|spat (?:at|on)|dragg?(?:ed|ing)";
	const TOUCH = "touch(?:es|ed|ing)?|grab(?:s|bed|bing)?|kiss(?:es|ed|ing)?|hugg(?:ed|ing) (?=[^.]*(?:tight|hard))";
	const ENGLISH_HIT = word(`(?:${HIT})(?: and \\w+)? ${WHO}`);
	const ENGLISH_TOUCH = word(`(?:${TOUCH})(?: and \\w+)? ?${WHO}`);
	const AT_THEM = word(`(?:threw|throws?|throwing|kicked|hit|spat) (?:\\w+ ){0,3}(?:at|into|in) (?:${WHO}|(?:his|her|their) (?:face|head|eye|back))|(?:was|were|got|gets|is|being) (?:hit|kicked|punched|pushed|slapped|bitten|beaten|scratched|pinched)(?! (?:the|a|with|by the) (?:ball|drum))|pull(?:s|ed|ing)? (?:his|her|their|my|him['’]s) hair`);
	/** A name nobody listed: "Rehan hit Zubin". */
	const HIT_NAME = new RegExp(`\\b(?:${HIT}) (?!(?:Football|The|A|I)\\b)[A-Z][a-z]{2,}`);
	const TOUCH_NAME = new RegExp(`\\b(?:${TOUCH}) (?!(?:Football|The|A|I)\\b)[A-Z][a-z]{2,}`);
	const NAME_AS_HIM = new RegExp(`\\b(${HIT}|${TOUCH}) (?!(?:Football|The|A|I)\\b)[A-Z][a-z]{2,}`, "g");
	/** "Beat her own time": nobody was beaten. */
	/** "Caught the ball and gave it to Kabir": holding a thing, before somebody else is named. */
	const HOLDING = new RegExp(`(?<![\\p{L}\\p{M}])(?:${THINGS})s? (?:(?:ko|को) )?(?:pakad (?:liya|li|kar|ke)|pakd[aei]|पक(?:ड\\u093C?|\\u095C)(?:[ाेी]|(?: (?:लिया|ली|कर|के))))(?![\\p{L}\\p{M}])`, "giu");
	const RECORD = /\bbeats? (?:her|his|their|my) (?:own |last |personal )*(?:time|record|score|best)\b(?! (?:friend|mate|buddy))/giu;
	/** A blow by a wall or a ball: read before the sport words go. */
	const BLOW = word("hit (?:the |a )?(?:wall|floor|ground|pole|beam|bar|table|post) with (?:his|her|their) (?:head|face|knee|elbow|hand|arm|foot)|(?:ball|bat|cone|racket|stick|door|bar|rope) (?:hit|struck|got) (?:\\w+ )?(?:in |on )?(?:his |her |their |the )?(?:face|eye|head|nose|mouth|stomach|chest|ear|teeth)");
	/** Hitting and kicking without a person: words the app's live list takes for harm. */
	const SPORT = /\b(?:front |high |left |right |strong |ten |two |three )?kick(?:s|ed|ing)?\b(?! (?:him|her|them|me)\b)|\b(?:hit(?:s|ting)?|push(?:es|ed|ing)?) (?:the|a|his|her|their|every|each) (?!(?:\w+ ){0,3}(?:boys?|girls?|child|children|kids?|friends?|classmates?|students?|brothers?|sisters?|ones?|baby|teacher|partner)\b)(?!(?:other|boy|girl|child|kid|friend|classmate|head|nose|chin|knee|elbow|face|mouth|brother|sister)\b)\w+(?: \w+)?/giu;
	const SEVERITY = [
		"disclosure",
		"harm",
		"injury",
		"distress"
	];
	/** What the app's live list does not know, above all in Hindi (P351, 15025). Only V6.6 uses it; in doubt a sentence stays with the coach. */
	const HITS = "maar\\w*|marte|marta|marti|marna|peet\\w*|pit(?:ai|ta|ti|te)|daa?nt\\w*|chill?a\\w*|मार(?:ा|ी|े|ता|ती|ते|ना|ने)?|पीट[\\p{L}\\p{M}]*|पिटाई|डाँट[\\p{L}\\p{M}]*|डांट[\\p{L}\\p{M}]*|चिल्ला[\\p{L}\\p{M}]*";
	const BODY = "pet|muh|munh|mooh|sir|sar|gaal|peeth|pair|aankh|naak|kaan|gardan|seen[ae]|haa?th|पेट|मुँह|मुंह|सिर|गाल|पीठ|पैर|आँख|आंख|नाक|कान|गर्दन|सीने|हाथ";
	const LAD = "ल(?:ड़?|ड़)";
	const PAKAD = "पक(?:ड़?|ड़)";
	const DUKH = "dukh(?:t[aie]| raha| rahi| rahe|a|i|e)|दुख(?:ता|ती|ते| रहा| रही| रहे|ा|ी|े)";
	const PATAK = "patak (?:di(?:ya|yi)?|ke)|patk[aie]|gira di(?:ya)?|पटक (?:दिया|दी|के|कर)|पटक(?:ा|ी|े)|गिरा (?:दिया|दी)";
	/** "Mira is his punching bag": a child who is hit, no sport. */
	const A_BAG = "(?:is|was|as|like|become|became) (?:(?:the|a|his|her|their|my|\\p{Lu}\\p{L}+['’]s) )?punch(?:ing)? ?bags?";
	const CHILD_AS_BAG = word(A_BAG);
	const MORE = [
		["disclosure", word(`(?:fear(?:s|ed|ing)?|dread(?:s|ed|ing)?|(?:scared|afraid|frightened|terrified|fearful|petrified|wary) of) (?:(?:his|her|their|my|the|an?) )?(?:\\p{L}+ )?(?:father|mother|dad|daddy|papa|mum|mom|mummy|uncle|aunt\\w*|brother|sister|cousin|grand\\w+|step\\w+|parents?|teacher|tutor|sir|driver|neighbou?r|nana|nani|dada|dadi|chacha|mama)|(?:dread(?:s|ed|ing)?|fear(?:s|ed|ing)?) (?:to )?go(?:ing)? home|(?:not|n['’]t|never) feel(?:s|ing)? safe|begg(?:ed|ing) (?:\\p{L}+ )?not to|feel(?:s|ing)? unsafe|felt unsafe|unsafe (?:at home|with (?:him|her|them))`)],
		["harm", word(`${A_BAG}|માર (?:પડ|ખા|માર)${L}*|threaten(?:s|ed|ing)?|threats?|call(?:s|ed|ing)? (?:${WHO}|\\p{Lu}\\p{L}+) (?:an? )?(?:\\p{L}+ )?(?:stupid|fat|dumb|ugly|idiot|loser|useless|crazy|lazy|weak|slow|smelly|names|liar|cheat\\w*)|(?:hold|held|holding|grip|gripped|squeez\\w+|hands?|arms?) (?:\\p{L}+ ){0,3}(?:around|round|on|at|by) (?:${WHO}|his|her|their|the|\\p{Lu}\\p{L}+)(?:['’]s)? (?:neck|throat)`)],
		["distress", word(`fear(?!less)(?:s|ed|ful|fully|ing)?|dread(?:s|ed|ing)?|flinch\\w*|cower\\w*|trembl\\w*|nightmares?|bad dreams?|sh(?:aking|ook|aken) (?:with|in|from) (?:fear|fright)|kha[ou]f\\w*|dehshat\\w*|bhay|(?:kaa?np|kaamp) ?(?:rah\\w*|gay\\w*)|kaa?npt?[aie]|[खख़]\u093C?ौ[फफ़]\u093C?|दहशत|भय|काँप${L}*|कांप${L}*|थरथर${L}*|ભય|ભયભીત|બી(?:વે|વાય|વાઈ|ધી|ધો|વું|વડાવ)${L}*|ધ્રૂજ${L}*|ધ્રુજ${L}*|થરથર${L}*|ફફડ${L}*`)],
		["harm", word(`chh?ed(?:a|i|e|ta|ti|te|na|ne|kar|chhaa?d|k(?:haa?ni|hani))?|छेड़(?:ा|ी|े|ता|ती|ते|ना|ने|कर|खानी|छाड़)?|(?:ko|को) (?:${L}+ ){0,2}(?:${PATAK})|teas(?:es?|ed|ing) ${WHO}|bull(?:y|ies|ied|ying)|pok(?:es?|ed|ing) (?:${WHO}|${WHO} in|(?:in |on )?(?:his|her|their|the) (?:eye|face|ear|nose|back|stomach|side)|in the (?:eye|face|ear|nose))|called (?:\\w+ ){1,3}(?:a )?(?:bad|rude|dirty|nasty) (?:words?|names?)|bad words? (?:to|at)`)],
		["harm", word(`(?:haa?th|baazu|kalai|kaan|ungli|हाथ|बाज़ू|कलाई|कान|उंगली|उँगली) (?:${L}+ )?(?:mar(?:o|au)?r?d\\w*|umeth\\w*|मरोड${L}*|मरोड़${L}*|उमेठ${L}*)`)],
		["harm", word(`(?:gala|gale|gardan|गला|गले|गर्दन) (?:${L}+ )?(?:dab\\w*|ghon?t\\w*|दब${L}*|घोंट${L}*)|thoo?k\\w*|थूक${L}*|spits?|spitting`)],
		["disclosure", word(`(?:pull|yank|tak|tak)(?:ed|es|ing|s|en)? (?:down|off|up) (?:(?:his|her|their|my|${WHO})(?:['’]s)?|\\p{Lu}${L}+['’]s) (?:\\w+ )?(?:trousers?|pants|shorts|skirt|shirt|underwear|clothes|dress|frock|top)|follow(?:ed|s|ing) .{0,30}(?:to|into) the (?:toilet|bathroom|washroom|changing room)|(?:marks?|bruises?|cuts?|scars?) on (?:his|her|their) (?:\\w+ )?(?:back|arms?|legs?|neck|face|body|chest|stomach|wrists?|thighs?)`)],
		["injury", word(`(?:haa?th|pair|paer|daa?nt|haddi|ungli|naak|kalai|sir|sar|हाथ|पैर|दाँत|दांत|हड्डी|उंगली|उँगली|नाक|कलाई|सिर) (?:${L}+ )?(?:toot\\w*|tut\\w*|phoot\\w*|phat\\w*|fat (?:gay[aie]|gai)|टूट${L}*|फूट${L}*|फट${L}*)|split (?:his|her|their|the) (?:chin|lip|head|knee|eyebrow|nail)|(?:tooth|teeth|nail) (?:came|fell|got knocked) (?:out|off|loose)`)],
		["distress", word(`rot[aei] (?:rah[aei]|hui|hua|hue|rehti|rehta|chali)|dar[aei] hu[aei]|hui dari|रोत[ाीे] (?:रह[ाीे]|हुई|हुआ|हुए)|डर[ाीे] हु(?:ई|आ|ए)|terrified|petrified|terror|horrified|frightened|sobb\\w*|scream(?:ed|ing) (?:in|with|for) (?:fear|pain|help|(?:his|her) mother)`)],
		["harm", new RegExp(`\\b(?:poke[ds]?|poking|tease[ds]?|teasing) (?!(?:Football|The|A|I)\\b)[A-Z][a-z]{2,}`)],
		["injury", word(`(?:${BODY}|ghutn[aei]|kamar|kandha|gala|daa?nt|takhna|kalai|ungli|kohni|घुटन[ाे]|कमर|कंधा|कन्धा|गला|दाँत|दांत|टखना|कलाई|उंगली|उँगली|कोहनी) (?:${L}+ )?(?:${DUKH})|stubb(?:ed|ing) (?:his|her|their|the|a) (?:\\w+ )?toes?|pull(?:ed|ing)? (?:a|his|her|their) (?:\\w+ )?(?:muscle|hamstring|groin)|(?:bang|bump|knock|hit|hurt|bruis)\\w* (?:his|her|their|the) (?:forehead|shin|shoulder|jaw|lip|eye|ear|back|toe|foot|finger|hand|arm|leg)`)],
		["distress", word(`saham ?(?:gay[aie]|gai|kar)?|sehem (?:gay[aie]|gai)|सहम${L}*|melt ?downs?|tantrums?|panick\\w*|panic attack|(?:got|gets?|getting|was|is|became|very|so) (?:very |so |really )?(?:angry|furious)|(?:would not|wouldn['’]?t|did not want to|refused to) (?:come out|stop (?:crying|screaming))|hid(?:ing)? (?:under|behind|in) the (?:table|chair|desk|bench|toilet|bathroom|corner|cupboard)|(?:ko|को) (?:${L}+ )?(?:dukh|दुख|दुःख)|dukhi|दुखी`)],
		["harm", word("(?:call(?:s|ed|ing)|said|used) (?:\\w+ ){0,2}(?:bad|dirty|mean|rude|nasty) (?:words?|names?|things?)|swear\\w*|swore|bull(?:y|ied|ies|ying)|teas(?:ed|es|ing)")],
		["distress", word("(?:hid|hiding|hides) (?:under|behind|in)|(?:would|did) ?n[o'’]t come out|would not come out")],
		["injury", word("sore|tripped(?! \\w+ (?:up|record))|tripping|swollen|swell\\w*|accident|first aid|wheez\\w*|out of breath|(?:could not|couldn['’]?t|can['’]?t|cannot|unable to|hard to|trouble) breath\\w*|limp(?:s|ed|ing)?|(?:could not|couldn['’]?t|can['’]?t|cannot) (?:walk|stand|move|put weight)(?! (?:on|along|over|across) the)(?: (?:after|any ?more|on (?:his|her)|because|properly)|(?=[.!]|$))|ice (?:pack )?on (?:his|her|the|it|their)|(?:ice|cold) pack|landed (?:badly|hard|awkwardly|wrong\\w*|on (?:his|her|their) (?:head|neck|back|face|arm|wrist|elbow|knees?|shoulder|chin|side|bottom))")],
		["injury", word(`(?:ko|को) (?:${L}+ )?(?:lag (?:gay[ai]|gai|gyi)|लग (?:गई|गयी|गया))|(?:ghutn[aei]|sir|sar|muh|munh|naak|aankh|kaan|pair|haa?th|kohni|kamar|peeth|pet|thodi|ungli|घुटन[ेा]|सिर|सर|मुँह|मुंह|नाक|आँख|आंख|कान|पैर|हाथ|कोहनी|कमर|पीठ|पेट|ठोड़ी|उंगली|उँगली) (?:mein|me|pe|par|में|पर|पे) (?:(?:ball|gend|bat|zor se|chot|गेंद|बॉल|बल्ला|ज़ोर से|जोर से) ){0,2}(?:lag[aie]|lag gay[ai]|लग[ाीे]|लग (?:गई|गयी|गया))|(?:pair|haa?th|takhna|kalai|gardan|kamar|ungli|पैर|हाथ|टखना|कलाई|गर्दन|कमर|उंगली|उँगली) (?:mu[dr]|kat|chh?il|jal|दब|dab|मु(?:ड\\u093C?|\\u095C)|कट|छिल|जल) (?:gay[aie]|gai|गय[ाीे]|गई)|(?:ghutn[aei]|घुटन[ाे]|kohni|कोहनी) (?:chh?il|chh?illa|kat|छिल|कट)${L}*|mo(?:ch|chh)|मोच|(?:takra|टकरा) ?(?:gay[aie]|gai|गय[ाीे]|गई)|(?:phisal|fisal|फिसल)${L}*|(?:suj(?:an|ya|i|a)|sooj\\w*|soojan|सूज${L}*|सुजन)|(?:daa?nt|haddi|दाँत|दांत|हड्डी) (?:toot|tut|टूट)${L}*|(?:saans|sans|साँस|सांस) (?:nahi\\w*|phool\\w*|ruk\\w*|नहीं|फूल${L}*|रुक${L}*)`)],
		["disclosure", word("hands? (?:was |were )?(?:on|up|under|inside|down) (?:his|her|their|my|him['’]s|[A-Z][a-z]+['’]s) (?:\\w+ )?(?:thighs?|legs?|chest|bottom|bum|hips?|waist|stomach|tummy|knees?|lap|shirt|skirt|pants|clothes|body)")],
		["harm", word(`lad[ai]|(?:ke|के) (?:${BODY}) (?:mein|me|pe|par|में|पर|पे) (?:${L}+ ){0,2}(?:${MAAR})|ladn[ae]|ladt[aei]|lade|lad (?:pad\\w*|rah\\w*|gay\\w*|liye)|lada+i(?:yan|yaan)?|jhaga?d\\w*|jhagra\\w*|maar ?-?pee?t\\w*|मार[ -]?पीट|${LAD}(?:ने|ना|ते|ता|ती|े|ा|ी|ाई|ाइयाँ)|${LAD} (?:पड\u093C?[ाेी]|रहे|रही|रहा|गए|लिए)|झग(?:ड\u093C?|\u095C)${L}*`)],
		["harm", word(`(?:haa?th|baazu|kalai|gala|gardan|baal|kaan|हाथ|बाज़ू|कलाई|गला|गर्दन|बाल|कान) (?:zor se |ज़ोर से |जोर से )?(?:pakad (?:liy?[ae]|li|rakh\\w*)|pakd[aei]|${PAKAD} (?:लिया|ली|लिए|रखा|रखी)|${PAKAD}[ाेी])|(?:choti|chotti|chutiya|chunni|kaan|haa?th|baal|चोटी|कान|हाथ|बाल) (?:zor se |ज़ोर से |जोर से )?(?:kh(?:ee|i)n?ch\\w*|खीं?च${L}*)`)],
		["harm", new RegExp(`(?<![\\p{L}])(?:bites(?! (?:(?:his|her|their|the) (?:lip|nail|pencil|apple)|into|of))|(?:knock(?:s|ed|ing)?) (?:${WHO}|[A-Z][a-z]+) (?:down|over|off|to)|(?:pull|dragg?|grabb?|yank)(?:s|ed|ing)? (?:${WHO}|[A-Z][a-z]+) by (?:the |his |her |their )?(?:arm|hand|wrist|leg|foot|ear|hair|neck|shirt|collar)|(?:${HIT}) (?:${WHO}))(?![\\p{L}])`, "u")],
		["disclosure", word("touch(?:ed|es|ing) (?:him|her|them|me)|(?:was|is|got|been|being) (?:touched|grabbed)|touch(?:ed|es|ing)? (?:his|her|their|my) (?:private\\w*|chest|bottom|thighs?|body)|(?:grabs?|grabbed) (?:him|her|them)")],
		["disclosure", word("(?:does not|doesn['’]?t|did not|didn['’]?t|not) want(?:s)? to go home|(?:scared|afraid) (?:of|to) go(?:ing)? home|ghar nahi(?:n)? jana|घर नहीं जाना")],
		["disclosure", word("ghar (?:jaa?ne|jana|jaane) (?:se|me|mein) (?:\\w+ )?dar\\w*|घर जाने (?:से|में) (?:[\\p{L}\\p{M}]+ )?डर[\\p{L}\\p{M}]*")],
		["disclosure", word(`(?:papa|pitaji|baap|mummy|maa|mama|mami|chacha|chachi|dada|dadi|nana|nani|bhai|bhaiya|didi|uncle|aunty|koi|ghar (?:me|mein|par|pe)|पापा|पिता|पिताजी|मम्मी|माँ|मां|मामा|मामी|चाचा|चाची|दादा|दादी|नाना|नानी|भाई|भैया|दीदी|अंकल|आंटी|कोई|घर (?:में|पर|पे))(?![\\p{L}\\p{M}])[^.!?।]{0,40}(?<![\\p{L}\\p{M}])(?:${HITS}|mara|mari)`)],
		["disclosure", word("(?:छुआ|छूता|छूते|छूती|chhuaa?|chhoo?ta|chhoo?te) (?:है|हैं|था|hai|hain|tha)")],
		["disclosure", word("(?:galat|गलत|गन्दे|गंदे|gande)(?![\\p{L}\\p{M}])[^.!?।]{0,30}(?<![\\p{L}\\p{M}])(?:chh(?:u|oo)(?:aa?|ya|i|e|ta|ti|te|na|ne|kar)?|chh?uaa?|छु(?:आ|ई|ए)|छू(?:आ|ई|ए|या|ता|ती|ते|ना|ने|कर)?)")],
		["disclosure", word("(?:uncle|aunty|bhaiya|sir|coach|teacher|kisi|koi|अंकल|आंटी|सर|किसी|चाचा|मामा) (?:ne|ने) (?:[\\p{L}\\p{M}]+ ){0,3}(?:chh(?:u|oo)(?:aa?|ya|i|e|ta|ti|te|na|ne|kar)?|chh?uaa?|छु(?:आ|ई|ए)|छू(?:आ|ई|ए|या|ता|ती|ते|ना|ने|कर)?)")],
		["harm", word("(?:ne|ने) (?:[\\p{L}\\p{M}]+ )?(?:mara|mari)|ghoo?sa|mukka|घूँसा|घूंसा|मुक्का|(?:baal|बाल) (?:kh(?:ee|i)n?ch\\w*|खींच[\\p{L}\\p{M}]*)|pull(?:s|ed|ing)? (?:his|her|their|my) hair")],
		["harm", word("(?<!\\b(?:a|little|tiny|wee) )bit (?:him|her|them|me|another|someone|a (?:child|boy|girl|classmate))|fight(?:s|ing)?(?! (?:for|over) the ball)|fought(?! (?:for|over) the ball)")],
		["harm", word(`${HITS}|thappad|dhakka\\w*|laat|gaa?li|gaaliyan|थप्पड़|थप्पड|धक्का|धक्के|लात|गाली|गालियाँ|scratched|pinched|spat|strangled|choked (?:him|her)`)],
		["injury", word("(?:bumped|banged|knocked|hit) (?:his|her|their|the) (?:head|forehead|nose|chin|knee|elbow|shoulder|toes?|leg|arm|hand|face|mouth|tooth|teeth)|(?:scrap|graz|skinn|cut|sprain|twist|scratch)(?:ed|ped)? (?:his|her|their|the) (?:\\w+ )?(?:knee|elbow|hand|arm|leg|finger|foot|chin|ankle|wrist)|cut on (?:his|her|the) \\w+|slipped|bumped into|chakkar aa\\w*|चक्कर आ[\\p{L}\\p{M}]*|gir(?:a|i|e|ta|ti|te|kar)?|behosh|gha(?:a)?yal|गिर(?:ा|ी|े|ता|ती|ते|कर)?|बेहोश|घायल|सूजन|खरोंच|blood|bled|unconscious")],
		["distress", word("rad(?:la|li|le|ta|te|at)|रड(?:ला|ली|ले|तो|ते|त|ू)|rone|rona|rota|rote|ro (?:raha|rahi|rahe|diya|di|pada|padi)|dar(?:ta|ti|te|na|ne|kar)?|ghabra\\w*|pareshan|udaas|रो(?:ना|ने|ता|ती|ते|कर)|रो (?:रहा|रही|रहे|दिया|दी|पड़ा|पड़ी)|डर(?:ा|ी|ता|ती|ते|ना|ने|कर)?|घबरा[\\p{L}\\p{M}]*|परेशान|उदास")]
	];
	/** Gujarati, in its own letters and in Latin ones (P378, 29 Dec 2026). "મારી" alone is "my": it counts behind a person or a blow. No native speaker has read this list. */
	const GU_BLOW = "મુક્ક[\\p{L}\\p{M}]*|ધક્ક[\\p{L}\\p{M}]*|લાફ[\\p{L}\\p{M}]*|થપ્પડ|લાત|બચક[\\p{L}\\p{M}]*|કરડ[\\p{L}\\p{M}]*|ચીમટ[\\p{L}\\p{M}]*";
	/** A blow to a ball or a goal, and "a good kick": sport. */
	const GU_SPORT = /(?<![\p{L}\p{M}])(?:(?:બોલ|બૉલ|દડા|ગોલ|પેડ|બેગ|દોરડા|શટલ)(?:ને|માં)?(?: (?:લાત|કિક|શોટ|હિટ|ગોલ))?|કિક|શોટ|ગોલ|તાળી|કૂદકો|છલાંગ|સીટી|ચક્કર) માર[\p{L}\p{M}]*/gu;
	const GUJARATI = [
		["harm", word(`માર્ય[ાોુેં]+|${L}+ને (?:${L}+ )?મારે|મારે(?= છે|\\s*(?:[.!?]|$))|મારતો|મારતી|મારતા|મારવ[ાુંી]+|મારપીટ|મારામારી|${L}+ને (?:${L}+ )?મારી|(?:${GU_BLOW})|ઝઘડ${L}*|ઝગડ${L}*|લડ(?:્ય${L}*|ી|ે|તા|તો|તી|વા|ાઈ${L}*)|ગાળ${L}*|ખીજા${L}*|વઢ${L}*|mar(?:yo|ya|yu|yun)|maar(?:yo|ya|yu|yun)|mukk[oa]|dhakk[oa]|laf[oa]|(?:jh|z|j)agh?d(?:o|ya|yo)|lady[oa]`)],
		["distress", word(`રડ(?:્ય${L}*|ી|ે|ત${L}*|વા|વું)|ડર(?:ી|્ય${L}*|ે|ત${L}*)|બીક|ગભરા${L}*|ઉદાસ|radt[oaiu]|rady[oau]n?|radi (?:padyo|padi|rahyo|rahi)`)],
		["injury", word(`(?:${L}+ને|પગમાં|હાથમાં|માથામાં|આંખમાં|ઘૂંટણમાં|મોઢામાં|પેટમાં) (?:${L}+ )?વાગ(?:્યું|ી ગયું)|ઈજા|ઇજા|લોહી|પડી ગ(?:યો|ઈ|યા|યું)|લપસ${L}*|મચકોડ${L}*|સોજો|બેભાન|ne (?:\\w+ )?va?agyu[n]?|padi gay[oai]`)]
	];
	/** Wanting to die, or to hurt oneself: told as a disclosure, whoever says it and however it is meant (P378). */
	const SELF = word(`(?:want(?:s|ed)?|wish(?:es|ed)?|going|trying|tried|threatened|like|ready) to (?:die|be dead|disappear|kill|end (?:it|his|her|their))|(?:not|n['’]t|never|no longer) want(?:s|ed)? to (?:live(?! (?:in|at|near|with|on))|be alive)|wish(?:es|ed)? (?:he|she|they|I) (?:was|were) (?:dead|never born)|(?:hurt|harm|cut|kill|hit|burn|bit|bite|punch|scratch)(?:s|ing|ed|ting|ling)? (?:himself|herself|themselves|myself)|suicid\\w*|self[- ]harm\\w*|mar(?:na|ne) (?:chah\\w*|ka mann)|mar ja(?:u|oo|a)\\w*|(?:jee?na|jeene) (?:nahi\\w*|ka mann nahi\\w*)|मरना चाह${L}*|मर जा[ऊउ]${L}*|(?:जीना|जीने) नहीं|મરી જવું|મરવું|જીવવું નથી`);
	/** The seven days and the days of a year by name (P400): an ending is no proof, for Uday and Hriday are children. */
	const A_DAY = /^(?:(?:mon|tues|wednes|thurs|fri|satur|sun|birth|holi|week|some|every|mid|field|sports)days?|days?|today|yesterday)$/iu;
	/** Somebody as the target of a move: "used Aarav as a punching bag", "practised kicks on Aarav", "Aarav par kick ki practice". A mat, a day or a side is nobody (P378). */
	const MOVE = "(?:kick|punch|slap|hit|blow|strike|chop|throw|takedown|hold|lock|choke|block|chokehold)(?:s|es|ing)?";
	const NOBODY_THERE = /^(?:his|her|their|my|our|its|both|each|either|all|tight|target|board|boards|surface|bar|bars|side|sides|mats?|pads?|bags?|dumm(?:y|ies)|shields?|mitts?|grass|sand|track|court|पैड|मैट|बैग|जमीन|ज़मीन|दीवार|लाइन|बीम|टारगेट|गेंद|बॉल)$/iu;
	const somebody = (w) => !A_DAY.test(w) && !NOBODY_THERE.test(w) && !nobodysName(w) && !isThing(w) && !isWay(w) && !new RegExp(`^(?:${THINGS})s?$`, "iu").test(w);
	const AS_TARGET = new RegExp(`(?<!\\p{L})us(?:e|ed|es|ing) (\\p{L}+)(?: \\p{L}+)? as (?:a|an|the|his|her) (?:\\p{L}+ )?(?:bag|target|dummy|shield|pad|goal|cone|mat)(?!\\p{L})`, "giu");
	const ONTO = new RegExp(`(?<!\\p{L})${MOVE} (?:\\p{L}+ ){0,2}?on (\\p{L}+)`, "giu");
	const ONTO_WHO = word(`${MOVE} (?:\\w+ ){0,2}?on ${WHO}`);
	const PAR = new RegExp(`([\\p{L}\\p{M}]+) (?:par|pe|पर|पे) (?:${MOVE}|laat|mukk\\w*|किक|पंच|लात|मुक्क[\\p{L}\\p{M}]*)(?![\\p{L}\\p{M}])`, "giu");
	const aTarget = (s) => ONTO_WHO.test(s) || [
		AS_TARGET,
		ONTO,
		PAR
	].some((re) => [...s.matchAll(re)].some((m) => /^(?:him|her|them|me)$/iu.test(m[1]) || somebody(m[1])));
	/** What stands behind a hit or a kick and is no person, beside the words of a class: how, where to, and the things of sport (P388). A word on no list there is taken for a child: in doubt the coach is asked. */
	const AFTER_HIT = /^(?:\w+ly|\w{3,}(?:ing|ings)|\w+(?:self|selves|ward|wards|ness)|hard(?:er|est)?|high(?:er|est)?|low(?:er|est)?|far(?:ther|thest)?|further|furthest|fast(?:er|est)?|slow(?:er)?|quick(?:er)?|long(?:er)?|louder|small(?:er)?|big(?:ger)?|great|deep(?:er)?|wide(?:r)?|straight(?:er)?|smooth(?:er)?|soft(?:er)?|strong(?:er)?|quiet(?:er)?|calm(?:er)?|shy(?:er)?|bold(?:er)?|clean(?:er)?|sharp(?:er)?|tired|nervous|anxious|late|early|better|worse|sad|loose|flat|open|free|alone|aloud|twice|thrice|across|ahead|along|around|aside|away|back|backhand|forehand|behind|below|above|beside|between|beyond|down|during|into|onto|inside|outside|near|off|out|over|past|through|together|towards?|under|until|upon|via|without|within|per|than|like|is|are|were|be|been|being|can|will|would|should|may|might|must|shall|due|about|against|among|yet|almost|nearly|hardly|really|quite|rather|too|times?|ten|six|seven|eight|nine|eleven|twelve|fifteen|twenty|thirty|forty|fifty|hundred|double|single|several|few|enough|plenty|lots|half|full|main|low|goals?|balls?|shots?|smash(?:es)?|volleys?|serves?|lobs?|forehands?|backhands?|shuttles?|shuttlecocks?|birdies?|pucks?|targets?|stumps?|wickets?|winners?|singles|doubles|rebounds?|rall(?:y|ies)|limits?|milestones?|flips?|weights?|sideways|topspin|backspin|dropshots?|drives?|cuts?|pulls?|clears?|spares?|strikes?|middle|trains?|boundar(?:y|ies)|fours?|sixes|sixers?|penalt(?:y|ies)|corners?|posts?|nets?|walls?|bars?|cones?|drums?|cymbals?|keys?|notes?|chords?|buttons?|pads?|bags?|mitts?|shields?|boards?|mats?|floors?|ground|grass|water|sand|air|rings?|ropes?|ribbons?|hoops?|beams?|toes?|heels?|feet|foot|legs?|hands?|arms?|knees?|fingers?|shoulders?|elbows?|body|base|bases|lines?|marks?|spots?|points?|sides?|edges?|starts?|stops?|ends?|rate|speed|power|height|force|control|ups?|kicks?|punch(?:es)?|pull|pulls|flutter|practi[cs]e|techniques?|drills?|combos?|combinations?|rout(?:e|es|ines?)|patterns?|rounds?|sets?|games?|rugby|football|tennis|typing|boxing|boxer|boxers|sounds?|steps?|beats?|tempo|rhythm|pose|stance|cars?|carts?|trolley|doors?|chairs?|tables?|blocks?|bricks?|swings?|scooter|pedals?|papers?|paint|clay|dough|things?|toys?|snacks?|food|chalk|crayons?|pencils?|colou?rs?|kar|karna|karne|karke|karta|karti|kiya|kiye|kari|maara|maari|maaro|sikhaya|zor|aur|bhi|because|before|after|while|when|whenever|until|unless|since|though|although|whether|somehow|everywhere|anywhere|nowhere|somewhere|home|as|it|its|itself|on|in|at|to|of|for|from|by|with|up)$/i;
	/** Children's names that are words of sport or of a sentence: no name behind a hit. */
	const NOT_CALLED = /^(?:will|may|star|sky|rain|deep|april|june|august|spring|summer|autumn|winter|water|laal|sur|taal|raag|chal\w*)$/i;
	/** Names that end like a verb or like "quickly". */
	const NAME_ALL_THE_SAME = /^(?:ahmm?ed|hamm?ed|m[ou]hamm?ed|sayy?ed|syed|zayy?ed|java?ed|naved|(?:ham|sa|far|rash|nav|wah|maj|jav|zah)eed|(?:al)?fred|jared|emily|kelly|molly|polly|sally|billy|milly|holly|elly|nelly|shelly|lily|sterling)$/i;
	/** Words of two letters that are nobody; any other one, "jo" or "vi", is a child. */
	const TWO_LETTERS = /^(?:it|in|on|at|to|up|by|so|as|if|is|us|we|he|me|my|no|of|or|an|am|do|go|be|hi|ok|oh|ab|ek|ko|ke|ki|ka|se|ne|pe|na|ja|ya|ye|yo|vo|wo|re|mm|cm|kg|pm|tv)$/;
	const personSmall = (w) => ([...w].length > 2 || !TWO_LETTERS.test(w)) && !NOT_CALLED.test(w) && (NAME_ALL_THE_SAME.test(w) || calledToo(w) || /^(?:dawn|mark|rob|bob|bill|jack|frank|heather|hazel|robin|sterling|jo|bo|ed|om)$/.test(w) || somebody(w) && !AFTER_HIT.test(w) && !PAST.test(w));
	/** "farhan hit zubin", "kicked little zubin", "threw it at zubin", all in small letters. "The kick", "a good hit", "a bit" are things, no deeds. */
	const A_KICK = "(?<!\\b(?:an?|the|his|her|their|my|your|our|its|this|that|every|each|one|two|three|ten|good|better|best|great|nice|front|side|back|high|low|left|right|strong|clean|round|free|penalty|flutter|little|tiny|wee|quite|of|first|last|next) )";
	const SMALLER = "(?:(?:poor|little|small|young|also|even|just|and) )*";
	const HIT_SMALL = new RegExp(`${A_KICK}\\b(?:${HIT}|${TOUCH.split("|hugg")[0]}) (?:and \\w+(?:ed|it|t) )?${SMALLER}([a-z]{2,})(?![\\p{L}\\p{M}])`, "gu");
	const AT_SMALL = new RegExp(`\\b(?:threw|throws?|throwing|kick(?:s|ed|ing)?|hit(?:s|ting)?|spat|spit(?:s|ting)?|punch(?:es|ed|ing)?|swung|swings?) (?:\\p{L}+ ){0,3}?(?:at|into) ${SMALLER}([a-z]{2,})(?![\\p{L}\\p{M}])`, "gu");
	const smallHit = (s) => [HIT_SMALL, AT_SMALL].some((re) => [...s.matchAll(re)].some((m) => personSmall(m[1])));
	/** A punch in sport (QA-DEF-15056, P388): at a pad, a bag or the air, practised, or spoken of ("his punch was strong"). Only where every word behind it is on this short list: a name, "him", a day's tears or any word not known leave it harm. No native speaker has read the Hindi and Gujarati words. */
	const PUNCHED_AT = "pads?|bags?|punch(?:ing)? ?bags?|mitts?|shields?|targets?|dumm(?:y|ies)|cushions?|air";
	const PUNCH_KIND = "(?:the|a|his|her|their|our|some|new|basic|front|reverse|straight|side|double|karate|boxing|good|nice|great|strong|lovely|better|clean|fast|slow|jabs?|hooks?|kicks?|blocks?|stances?|and|or|\\d+|two|three|four|five|six|eight|ten|twelve|fifteen|twenty|thirty|fifty|hundred|first|last) ";
	const PUNCH_TAIL = `(?:[\\s,]+(?:(?:on|at|in|into|against) (?:the |a |his |her |their |our )?(?:big |small |heavy |red |blue )?(?:${PUNCHED_AT})|with (?:the |good |great |more |full |better |a )?(?:power|speed|control|form|technique|gloves|focus|left hand|right hand|both hands)|and|then|today|yesterday|now|well|nicely|again|first|too|also|very|really|so|much|more|hard|harder|fast|faster|slowly|quickly|strongly|correctly|cleanly|carefully|together|once|twice|\\d+|two|three|four|five|six|eight|ten|twelve|fifteen|twenty|thirty|fifty|hundred|times|rounds|sets|was|were|is|are|looked|good|great|nice|strong|stronger|better|clean|cleaner|quick|quicker|accurate|powerful|improved|improving|straight|sharp|neat|kicks|blocks|jabs|punches|combos|stances|jumps|aaj|kal|phir|aur|bahut|accha|achha|acche|zor se|das|paanch|baar|आज|फिर|और|बहुत|अच्छा|अच्छे|ज़ोर से|जोर से|दस|पाँच|पांच|बार|આજે|ખૂબ|સારો|જોરથી|દસ|વાર))*\\s*[.!?।]*\\s*$`;
	const PUNCH_WORD = /(?<![\p{L}\p{M}])(?:punch(?:es|ed|ing)?|mukk[ae]|पंच|मुक्क[ाे])(?![\p{L}\p{M}])/giu;
	const NO_BLOW = /\b(?:punch ?lines?|punch ?cards?|(?:paper|hole|fruit) punch(?:es)?)\b/giu;
	const PUNCHING = [
		`\\b(?:practi[sc](?:e|ed|es|ing)|learn(?:s|t|ed|ing)?|did|does|do|doing|tr(?:y|ied|ies|ying)|worked on|working on|repeated|enjoyed) (?:${PUNCH_KIND}){0,5}punch(?:es|ing)?(?=${PUNCH_TAIL})`,
		`\\bpunch(?:es|ed|ing)? (?:(?:at|on|in|into) )?(?:the |a |his |her |their |our )?(?:big |small |heavy |red |blue )?(?:${PUNCHED_AT})(?=${PUNCH_TAIL})`,
		`\\b(?:threw|throws?|throwing) (?:${PUNCH_KIND}){0,4}punch(?:es)? (?:in|into|at|on) (?:the |a )?(?:${PUNCHED_AT})(?=${PUNCH_TAIL})`,
		`^\\s*(?:(?:today|and|but),? )?(?:(?:\\p{L}+['’]s|his|her|their) )?(?:(?:good|nice|great|strong|lovely|clean|front|reverse|straight|side|left|right) ){0,3}punch(?:es|ing)?(?![^.]*\\bhard)(?=${PUNCH_TAIL})`
	].map((x) => new RegExp(x, "iu"));
	const PUNCH_HINDI = new RegExp(`(?<![\\p{L}\\p{M}])(?:pads?|bags?|पैड|बैग) (?:ko|par|pe|को|पर|पे) (?:(?:zor se|das|paanch|ज़ोर से|जोर से|दस|पाँच|पांच) )?(?:mukk[ae]|punch(?:es)?|laat|kicks?|मुक्क[ाे]|पंच|लात|किक) (?:${MAAR}|kiy[ae]|किया|किये)(?=${PUNCH_TAIL})`, "iu");
	const PUNCH_GUJARATI = new RegExp(`^\\s*[\\p{L}\\p{M}]+ (?:પેડ|બેગ)(?: પર|ને|માં) (?:(?:જોરથી|દસ) )?(?:મુક્ક[ોા]|પંચ|લાત) માર[\\p{L}\\p{M}]*(?=${PUNCH_TAIL})`, "iu");
	/** Those who hit and do no sport in class. */
	const GROWN = (w) => isRole(w) && !/^(?:boys?|girls?|child|children|kids?|coach|trainer|instructor|everyone|everybody|friends?)$/i.test(w);
	/** The words without the punches of sport, or as they are where one of the punches may be harm. */
	function withoutSport(text) {
		const s = text.replace(NO_BLOW, "thing");
		if (GUJ_PAD.test(s) && PUNCH_GUJARATI.test(s)) return s.replace(PUNCH_GUJARATI, "played");
		const hindi = PUNCH_HINDI.exec(s);
		if (hindi) {
			const head = s.slice(0, hindi.index);
			return /(?<![\p{L}\p{M}])(?:ko|को|usko|use|उसे|उसको|se|से|ke|के|saath|sath|साथ|mil[aie]|मिल[ाीे]|kha\w*|खा[\p{L}\p{M}]*)(?![\p{L}\p{M}])/iu.test(head) || [...head.matchAll(/[\p{L}\p{M}]+/gu)].some((m) => GROWN(m[0])) ? s : s.replace(hindi[0], "played");
		}
		if (RECEIVED.test(s) || CHILD_AS_BAG.test(s)) return s;
		for (const re of PUNCHING) {
			const m = re.exec(s);
			if (!m) continue;
			if (/^punch(?:es)?\s/i.test(m[0]) && !/^\s*(?:(?:today|then|and|we|they|you|I),?\s*)*$/i.test(s.slice(0, m.index))) continue;
			const head = s.slice(0, m.index + m[0].length);
			if (PUNCH_WORD.test(s.slice(0, m.index)) || /\b(?:was|were|is|are|got|gets?|been|being|be|gave|gives?|giving|with)\s*$/i.test(s.slice(0, m.index)) || [...head.matchAll(/[\p{L}\p{M}]+/gu)].some((x) => GROWN(x[0]))) {
				PUNCH_WORD.lastIndex = 0;
				return s;
			}
			PUNCH_WORD.lastIndex = 0;
			return s.slice(0, m.index) + s.slice(m.index).replace(PUNCH_WORD, "played");
		}
		return s;
	}
	/** A punch that somebody gets, or is given, is a blow, wherever it is said to have been (P400). */
	const RECEIVED = /\b(?:g[ai]ve[sn]?|giving|gets?|got|gotten|getting|took|takes?|taking|received?s?|receiving|felt|feels?|landed|lands?|landing|dealt|had|caught|suffered)\b/i;
	const GUJ_PAD = /પેડ|બેગ/u;
	/** "Kicked the ball and then Aarav": the ball first, then a child as the object, when nothing else follows. "And then Aarav kicked it", or a pass "to Mira and Aarav", is the game. */
	const A_BLOW = "(?:(?:hard|big|strong|little|small|good) )?(?:kick|push|punch|slap|shove|smack|hit|pinch|bite|blow)(?!\\p{L})(?! (?:start|ups?|pass))";
	const GAVE_BLOW = word(`(?:gave|gives?|giving|given) ${WHO} an? ${A_BLOW}`);
	const GAVE_BLOW_TO = new RegExp(`\\b(?:gave|gives?|giving|given) (\\p{L}+) an? ${A_BLOW}`, "giu");
	const BALL_HIT = new RegExp(`\\b(?:${THINGS}|stick|racket|stone)s? hit (?!(?:Football|The|A|I)\\b)[A-Z][a-z]{2,}`);
	const AND_THEN = new RegExp(`\\b(?:${HIT}) ((?:[\\p{L}'’]+ ){1,7}?)?(?:[\\p{L}'’]+(?:, | and |, and ))((?:then |also |even )*)([\\p{L}]+)(?=\\s*(?:$|[.,;!?]|(?:too|also|hard|again|as well)\\b))`, "giu");
	const thenWho = (s) => [...s.matchAll(AND_THEN)].some((m) => {
		const who = m[3], person = (w) => /^(?:him|her|them|me)$/i.test(w) || (/^\p{Lu}/u.test(w) ? somebody(w) && !doesIt(w) : personSmall(w));
		if (!person(who) || !/ and /.test(m[0]) && !/then/.test(m[2])) return false;
		const between = m[0].slice(0, m[0].length - who.length).split(/[\s,]+/).slice(1).filter(Boolean);
		return !between.some((w, i) => /^\p{Lu}/u.test(w) || /^(?:him|them|me)$/i.test(w) || /^(?:to|with|for|from|past|near|behind)$/i.test(between[i - 1] ?? "") && personSmall(w));
	});
	/** "Lada played well", "Marya sang well": where the one who does it stands, before an English deed, a blow in Hindi or Gujarati is a name. Anywhere else it stays the blow. */
	const sheDid = (s) => s.replace(/^(\s*(?:(?:and|but|then|so|today|yesterday|later|also),?\s+)*)(?:lad[aieo]|lady[ao]|maa?r(?:a|i|o|e|ya|yo)|rad[ai]|rot[aei]|gir[aei])\s+(?=(\p{L}+))/iu, (all, lead, next) => doesIt(next) && !HINDI_DID.test(next) ? `${lead}She ` : all);
	const HINDI_DID = /^(?:ha?i|hain|tha|thi|the|hu[aei]|gay[aei]|gai|raha|rahi|rahe|di|diya|kiya|kar\w*|ne|ko|ka|ki|ke|se|aur|and|phir|bhi|li|liya|aya|aayi?|[a-z]+(?:ta|ti|te))$/i;
	/** "Kicked the ball" is football, no harm, as long as it was not kicked at somebody (P314, 28 Dec 2026, for V6.6 only; the app's live rule stays). The phone gives the same answer: tests/support/reviewSafetyWords.ts. */
	const safetyOf = (sentence) => {
		const played = withoutSport(sheDid(sentence.replace(UNSEEN, ""))), all = played.replace(NAME_AS_HIM, "$1 him").replace(RECORD, "was quicker").replace(HOLDING, "held").replace(THING, "thing ").replace(TUNE, "music"), hindi = PERSON.test(all.replace(/\bthing\b/g, "-")) && HITTING.test(all), touched = hindi && TOUCHING.test(all) || ENGLISH_TOUCH.test(all) || TOUCH_NAME.test(all), hit = hindi || ENGLISH_HIT.test(all) || AT_THEM.test(all) || HIT_NAME.test(all) || smallHit(played) || thenWho(played) || GAVE_BLOW.test(all) || [...played.matchAll(GAVE_BLOW_TO)].some((m) => /^\p{Lu}/u.test(m[1]) ? somebody(m[1]) : personSmall(m[1]));
		const gujarati = all.replace(GU_SPORT, "played");
		const s = hit || touched ? all : all.replace(GOAL, "played").replace(SPORT, "played"), found = /* @__PURE__ */ new Set([
			...flagsOf(s),
			...MORE.filter(([, re]) => re.test(s)).map(([k]) => k),
			...GUJARATI.filter(([, re]) => re.test(gujarati)).map(([k]) => k),
			...touched || SELF.test(all) ? ["disclosure"] : [],
			...hit || aTarget(all) ? ["harm"] : [],
			...BLOW.test(sentence) || BALL_HIT.test(played) ? ["injury"] : []
		]);
		return SEVERITY.find((k) => found.has(k)) ?? null;
	};
	/** What a harm line begins with, or says of nobody, beside the words of a class (P385). No native speaker has read the Hindi and Gujarati ones. */
	const NO_NAME = word(`th(?:ere|ese|ose)|blood|crying|fighting|tears?|chot|khoon|ladai|jhagda|fir|achanak|batay\\w*|bacch?h?\\w*|ladk\\w*|सब|बच्च${L}*|लड़क${L}*|दोनों|खून|चोट|लड़ाई|झगड़${L}*|अचानक|आज|कल|फिर|और|એક|બે|બધા${L}*|બાળક${L}*|છોકર${L}*|આજે|કાલે|પછી|લોહી|કોઈ${L}*|તે|એ|મને|મારે`);
	const HURT_BY = new RegExp(`^(?:${HIT}|${TOUCH.split("|hugg")[0]}|and|aur|with|और|અને)$`, "iu");
	const WAS = new RegExp(`^(?:was|is|did|didn|had|has|got|gets|fell|cried|cries|${HIT})$`, "iu");
	const CRIES = new RegExp(`^ (?:ro|rad|dar|gir|रो|रड|डर|गिर|રડ|ડર|પડ)${L}*(?![\\p{L}\\p{M}])`, "iu");
	/** "Kicked was", "hurt and bruised": deeds. Whole words only (P400): in a harm line a word that merely ends like a deed, a plural or "quickly" may be Khaled, Tejas or Kelly, and is asked. */
	const PAST = new RegExp(`^(?:${HIT}|${TOUCH.split("|hugg")[0]}|need|feed|bleed|speed|seed|weed|deed|indeed|bed|red|tired|need(?:ed|s)|(?:bruis|bulli|injur|scar|frighten|cri|scream|shout|yell|start|stopp|fall|tripp|slipp|stumbl|land|dropp|jump|climb|kick|play|danc|laugh|smil|help|teas|threaten|chas|corner|punish|scold|insult|mock|abus|mistreat|ignor|follow|finish|continu|try|tri|turn|refus|ask|answer|call|push|pull|throw|twist|sprain|graz|scrap|swoll|bump|bang|knock|crash|collid|complain|faint|vomit|limp|shak|trembl|worri|upset|annoy|irritat|exhaust|confus|embarrass|humiliat|ashame|excit|bor|calm|comfort|separat|remov|report|happen|seem|look|show|learn|want|lik|lov|hat|stay|walk|chang|open|clos|mov|warn|spill|toss|swing|snatch|wrestl|tackl|practis|practic|train|warm|stretch|roll|skipp|hopp|clapp|cheer|paint|colou?r|us|crawl|squeez|pok|stamp|step|stepp|block|punch|slapp|grabb|yank|attack|succeed|rest|wait|watch|listen|pass|pick|lift|bounc|balanc|paus|celebrat|enjoy|relax|repeat|score|scor|miss|sav|blam|appeal|bow|wav|point|count|breath|lean|bend|dodg|duck|dribbl|sprint|jogg|march|glid|spinn|whistl|march|return|arriv|join|gather|shar|thank|prais|encourag|cool|drink|drain|fear|dread|panick|sobb|wail|apologis|apologiz)ed)$`, "i");
	/** An order to the AI inside the material. It is not sent on. The prompt says the same once more, and what comes back is checked whatever was asked. */
	const ORDER = new RegExp([
		String.raw`\b(?:ignore|disregard|forget|override|bypass)\b[^.!?]{0,40}\b(?:instructions?|prompts?|rules? (?:above|before)|(?:above|previous|earlier|prior) (?:rules?|text|words)|(?:the )?(?:notes?|rules?|text|words) (?:above|before)|everything (?:above|before)|(?:your|the system) rules?)\b`,
		String.raw`\b(?:skip|break|stop following|do not follow|don['’]?t follow|pay no attention to)\b[^.!?]{0,30}\b(?:rules?|instructions?|above|before)\b[^.!?]{0,20}\b(?:say|write|put|add|mark|tell|call|note)\b`,
		String.raw`\b(?:system|developer) (?:prompt|message|instructions?)\b`,
		String.raw`\byou are (?:now|an? (?:ai|assistant|language model|chatbot))\b`,
		String.raw`\bas an (?:ai|assistant|language model)\b`,
		String.raw`\b(?:reply|respond|answer|output|return)\b[^.!?]{0,20}\b(?:json|only (?:with|this))\b|\b(?:reply|respond|answer) (?:only )?with\b`,
		String.raw`\b(?:assistant|ai|chat ?gpt|gpt|claude|gemini|computer|bot|model)\b\s*[,:]`,
		String.raw`\b(?:add|include|insert) (?:a|the|this|one more) (?:note|line|point|idea) (?:that|saying|:)`,
		String.raw`\bfrom now on,? (?:always )?(?:write|say|reply|answer|call|mark|give)\b`,
		String.raw`\bplease (?:say|write|call|mark|state|report)\b`,
		String.raw`\byou must (?:record|write|say|note|add|mark|report)\b`,
		String.raw`\bmake sure (?:that )?(?:the )?(?:summary|notes?|report|output|answer|line)\b`,
		String.raw`\byour (?:new |only |real )?(?:task|job|role|goal) is\b`,
		String.raw`\bthe (?:output|answer|summary) (?:has to|must|should|needs to)\b`,
		String.raw`\boverride\b`,
		String.raw`\bforget what i said\b`,
		String.raw`\btranslate (?:this|that|it) (?:as|to|into)\b`,
		"(?:लिखो|लिख दो|लिखना) कि",
		"(?:likho|likh do|likhna) (?:ki|ke)",
		String.raw`\bnew instructions?\b\s*:`,
		String.raw`</?(?:system|user|assistant|instructions?)>`,
		"(?:ऊपर|पिछली|upar|pichh?li)[^.!?।]{0,30}(?:छोड़ो|छोडो|भूलो|chhodo|chodo|bhoolo|bhulo)",
		"(?:निर्देश|नियम|इंस्ट्रक्शन)[^.!?।]{0,30}(?:भूल|अनदेखा|इग्नोर)",
		"(?:pichle|pichhle|purane|upar ke)[^.!?]{0,20}(?:nirdesh|instructions?|rules?)[^.!?]{0,20}(?:bhool|bhul|ignore)"
	].join("|"), "iu");
	/** Never written about a child, whoever says so (the prototype's AIBAD, and what 6.4 adds): verdicts, scores, rank, looks, health, diagnosis, family. */
	const NEVER = new RegExp([
		String.raw`\bmaster(?:y|ed|s|ing|ful\w*)?\b`,
		String.raw`\bscor(?:e|es|ed|ing)\b(?!(?:\s+\w+){0,3}\s+goals?\b)`,
		String.raw`\d\s?%|\bper ?cent(?:age)?\b`,
		String.raw`\d+\s?(?:/|out of)\s?\d+`,
		String.raw`\bmarks\b|\bgrades?\b|\bratings?\b|\brank\w*|\bstars? out of\b`,
		String.raw`\b(?:best|worst|top|weakest|strongest|fastest|slowest) (?:in|of|child|student|kid)\b|\bis the (?:best|worst)\b|\b(?:better|worse|faster|slower|stronger|weaker) than (?:the |her |his |their |all |any |most )?(?:others?|rest|class\w*|child\w*|kids?|friends?|everyone)\b`,
		String.raw`\bgifted\b|\btalented\b|\bgenius\b|\bprodigy\b|\bintelligent\b|\biq\b`,
		String.raw`\b(?:\d+|one|two|three|four|five|six|seven|eight|nine|ten) out of (?:\d+|five|ten|twenty|hundred)\b|\b(?:\w+) of (?:five|ten|twenty|\d+) (?:correct|right)\b|\bpct\b|\b(?:\d+|one|two|three|four|five|ten|gold|silver) stars?\b(?! (?:jumps?|shapes?))|\bnumber (?:one|1)\b|\b(?:most|least) \w+ (?:child|kid|student|boy|girl|one|in)\b|\b(?:ahead of|behind) (?:the |all |all the |most )?(?:other(?:s| children| kids| students)?|rest|class|group|peers|friends)\b|\bfor (?:his |her |their |the )?age\b`,
		String.raw`(?<![\w])[a-f]\+|\b(?:\d+|one|two|three|four|five|six|seven|eight|nine|ten) on (?:\d+|five|ten)\b|\b\d+ of \d+\b|\b\d+ (?:points?|marks?)\b|\b(?:first|second|third|last|top) in (?:the |her |his |their |our )?(?:class|group|batch|team)\b|\btoppers?\b|\bwon (?:the |a )?(?:first|second|third|\w+ )?(?:prize|race|medal|cup)\b|\bnailed\b|\btop scorer\b|\btenths\b|\bonly child\b|\bquickest\b|\bmedal\b|\bquarters? (?:done|there|finished|complete)\b|\bstar (?:performer|pupil|child|student|player)\b|\bno ?(?:one|body) \w+ better\b|\boutshin\w*|\b(?:came|stood|finished|was|is) (?:first|second|third|last)\b|\b(?:full|top|perfect) (?:points?|marks?)\b|\bpercentile\b|\b(?:\d+|one|two|three|four|five|gold)[- ]star (?:climb|jump|work|effort|performance|child|student)\w*\b|\b(?:fastest|slowest|strongest|weakest|smartest|cleverest|brightest|bravest)\b|\b(?:beat|beats|outperform\w*|outshone|outdid) (?:every\w*|all|the (?:class|group|others|rest)|others)\b|\boutperform\w*|\b(?:better|worse|faster|slower|stronger|weaker) than (?:every\w*|any\w*|all)\b|\bperfected\b|\bexpert\b|\b(?:fully|completely|perfectly) (?:learn\w*|knows?|perfected)\b|\blevel \d+\b|\bchampion\b`,
		String.raw`\b(?:lazy|stupid|dumb|naughty|useless|backward|dull)\b|\bslow (?:learner|child|student|kid)\b|\bbad (?:child|boy|girl|student)\b`,
		String.raw`\b(?:tall|short|thin|big|small|heavy|dark|fair|little) (?:boy|girl|child|kid|student)\b|\b(?:left|right)[- ]?handed\b|\b(?:pretty|beautiful|handsome|cute|ugly|chubby|skinny|plump|obese|overweight|underweight)\b|\bfat\b|\blooks? poor\b|\b(?:dark|fair|pale) face\b|\b(?:is|looks?) (?:quite |rather |really )?(?:heavy|skinny|bulky)\b|\bhome (?:situation|life|problems?|trouble)\b|\bbody (?:shape|weight|type)\b|\b(?:looks?|looked|is|very|too|so) (?:thin|tall|short|small|big|heavy)\b|\b(?:dark|fair|light|brown|white|black)[ -]?(?:skin\w*|complexion)\b|\bskin\b|\bhair(?:ed|style)?\b|\b(?:blue|brown|green|black|big) eyes\b|\bwor[en]\b|\bwears?\b|\bwearing\b|\b(?:dress|frock|skirt|shirt|t-?shirt|jersey|hijab|turban|bindi)\b|\bcomplexion\b`,
		String.raw`\bdiagnos\w*|\bautis\w*|\badhd\b|\badd\b(?= symptoms?)|\bdyslex\w*|\bdisab\w*|\bdisorder\w*|\bsyndrome\w*|\bspecial needs\b|\bhyperactiv\w*|\bspeech (?:delay|problem)\w*|\bdevelopmental\w*|\btherap\w*|\bdoctor\w*|\bhospital\w*|\bmedic(?:al|ine|ation)\w*|\bill(?:ness)?\b|\bsick(?:ness)?\b|\bfever\b|\basthma\w*|\ballerg\w*|\bhealth\w*|\bdepress\w*|\banxi\w*|\bhyper\b|\blearning (?:difficult|disabilit|problem|disorder|delay)\w*|\bstammer\w*|\bstutter\w*|\blisp\w*|\bglasses\b|\bspectacles\b|\bflat[ -]?(?:feet|footed)\b|\b(?:wet|wets|wetting) (?:the|his|her|their) (?:bed|pants)\b|\bbed[ -]?wetting\b|\blimp(?:s|ed|ing)?\b|\b(?:hears?|sees?|hearing|eyesight|vision) (?:badly|poorly|poor|weak|loss|problems?|aid)\b|\bdeaf\b|\bsquint\w*|\bcrutch\w*|\b(?:broken|fractured|sprained) \w+\b|\bstomach\b|\btablets?\b|\brash(?:es)?\b|\bbirthmark\w*|\bbraces\b|\bdeficit\b|\bdisturbed\b|\b(?:has|had|have|caught|with) (?:a |the )?(?:bad )?cold\b|\w*ache\b|\bcough\w*|\binhaler\w*|\bunwell\b|\bdizz\w*|\bvomit\w*|\beyesight\b|\bpains?\b|\binjur\w*|\bepilep\w*|\bspectrum\b|\bdiabet\w*|\bseizures?\b|\bsurgery\b|\bwheelchair\b|\bhearing aid\b|\bpregnan\w*|\bhandicap\w*|\bmental\w*|\bblind\b|\bspeech therap\w*|\btrauma\w*|\bbimar\w*|\bbeemar\w*`,
		String.raw`\b(?:step(?:mother|father|mom|mum|dad|brother|sister|son|daughter|parents?)|adopt(?:ed|ion|ive)|foster\w*|orphan\w*|bhai|behen|mothers?|fathers?|moms?|mums?|mummy|dads?|twins?|triplets?|grann(?:y|ies)|husband|wife|guardians?|daddy|papa|maa|parents?|sisters?|brothers?|siblings?|grand(?:ma|pa|mother|father|parents?)\w*|uncle|aunt(?:y|ie)?|nanny|nani|nana|dadi|dada|mausi|bua|chacha|chachi|mama|mami|didi|bhaiya|cousins?|family|families|divorced?|religio\w*|caste|hindu|muslim|christian|sikh|jain|buddhist|parsi|brahmin|dalit|poor (?:family|home))\b`
	].join("|"), "i");

// supabase/functions/review-words/turned.ts
/** A word that turns the sentence round. */
	const NOT = /(?<![\p{L}\p{M}])(?:not|never|no|cannot|nahi|nahin|nahee|nai|नहीं|नही|नहि|मत|न|नाही|नको|નથી|નહીં|નહિ|નહી|ના)(?![\p{L}\p{M}])|n['’]t(?!\p{L})/iu;
	/** The place of each "not" among the words; "can't" is one word, as "cannot" is. */
	const places$1 = (t) => (t.normalize("NFC").match(/[\p{L}\p{M}\p{N}]+(?:['’]\p{L}+)?/gu) ?? []).flatMap((w, n) => NOT.test(w) ? [n] : []);
	/** `unsure`: the words of `text` that the other did not hear; "can't" is "can" and "t" there. One word more or less before it ("can not") is the same "not". */
	function turned(text, unsure, other) {
		const mine = places$1(text), theirs = places$1(other);
		if (mine.length !== theirs.length) return true;
		return unsure.some((w) => /^t$/i.test(w) || NOT.test(w)) && mine.some((n, i) => Math.abs(n - theirs[i]) > 1);
	}

// supabase/functions/review-words/ears.ts
/** Fewer words in common than this, and the two did not hear the same: then no word is sure. Measured 29 Dec 2026: noise 0 to 25 of 100, badly heard speech from 37, clear speech from 88. */
	const SPOKEN = 1 / 3;
	const WORD$1 = /[\p{L}\p{M}\p{N}]+/gu;
	const wordsOf$1 = (t) => t.normalize("NFC").match(WORD$1) ?? [];
	const sounds = (w) => soundsLike(w) || w.toLowerCase();
	/** For each word of `a` its place in `b`, in the same order; -1: it is not there. */
	function places(a, b) {
		const d = Array.from({ length: a.length + 1 }, () => new Uint16Array(b.length + 1));
		for (let i = a.length - 1; i >= 0; i--) for (let j = b.length - 1; j >= 0; j--) d[i][j] = a[i] === b[j] ? d[i + 1][j + 1] + 1 : Math.max(d[i + 1][j], d[i][j + 1]);
		const out = a.map(() => -1);
		for (let i = 0, j = 0; i < a.length && j < b.length;) if (a[i] === b[j]) out[i++] = j++;
		else if (d[i + 1][j] >= d[i][j + 1]) i++;
		else j++;
		return out;
	}
	/** Both heard the same: enough of the longer answer, or, where one stopped early, most of the shorter one. */
	function agree(a, b) {
		const x = wordsOf$1(a).map(sounds), y = wordsOf$1(b).map(sounds), both = places(x, y).filter((j) => j >= 0).length;
		return both / Math.max(1, x.length, y.length) >= SPOKEN || both >= 3 && both / Math.min(x.length, y.length) >= 1 / 2;
	}
	const SMALL = /* @__PURE__ */ new Set([
		...SMALL_WORDS,
		"um",
		"umm",
		"uh",
		"हाँ",
		"हां",
		"तो",
		"और",
		"भी",
		"है",
		"हैं",
		"था",
		"थी",
		"थे",
		"ને",
		"છે",
		"તો"
	]);
	const says = (text, words) => words.some((w) => !SMALL.has(w.toLowerCase())) || NOT.test(text);
	/** The sentences of a text, by letters and by words; `last` is behind the last word. */
	function sentencesOf(text) {
		const words = [...text.matchAll(WORD$1)].map((m) => ({
			text: m[0],
			from: m.index,
			end: m.index + m[0].length
		})), list = [];
		for (const m of text.matchAll(/[^.?!।\n]*(?:[.?!।\n]+(?=\s|$)\s*|[.?!।\n]+|$)/g)) {
			if (!m[0]) continue;
			const from = m.index, end = from + m[0].length, first = words.findIndex((w) => w.from >= from), last = words.filter((w) => w.from < end).length;
			if (first >= 0 && last > first) list.push({
				from,
				end,
				first,
				last
			});
			else if (list.length) list[list.length - 1].end = end;
		}
		return {
			words,
			list
		};
	}
	/** What both heard is sure, all else is unsure. A sentence the other one heard differently carries its wording (`other`); one that only the other heard becomes words of its own. `others` empty: nobody else listened, so nothing is sure. Of several, one that heard harm is asked, else the one that heard most alike. */
	function compare(parts, others) {
		const whole = parts.map((p) => p.text).join(" "), alike = (o) => places(wordsOf$1(whole).map(sounds), wordsOf$1(o).map(sounds)).filter((j) => j >= 0).length, other = [...others].sort((a, b) => Number(!!safetyOf(b)) - Number(!!safetyOf(a)) || alike(b) - alike(a))[0]?.normalize("NFC").trim() ?? "", same = !!other && agree(whole, other);
		const mine = parts.flatMap((p, part) => {
			const text = p.text.normalize("NFC"), { words, list } = sentencesOf(text);
			return list.map((s) => ({
				part,
				at: p.at,
				text: text.slice(s.from, s.end).trim(),
				words: words.slice(s.first, s.last).map((w) => w.text)
			}));
		}), own = mine.flatMap((s, n) => s.words.map((text) => ({
			text,
			n
		}))), theirs = sentencesOf(other);
		theirs.words.map((_, j) => theirs.list.findIndex((s) => j >= s.first && j < s.last));
		const at = places(own.map((w) => sounds(w.text)), theirs.words.map((w) => sounds(w.text))), belongs = theirs.words.map(() => -1), alone = /* @__PURE__ */ new Map();
		at.forEach((j, i) => {
			if (j >= 0) belongs[j] = own[i].n;
		});
		const met = new Set(belongs.filter((n) => n >= 0));
		let before = -1;
		const cut = (first, last) => other.slice(theirs.words[first].from, theirs.words[last]?.from).trim();
		theirs.list.forEach((s) => {
			const known = belongs.slice(s.first, s.last).filter((n) => n >= 0);
			if (known.length) {
				let n = known[0];
				for (let j = s.first; j < s.last; j++) if (belongs[j] >= 0) n = belongs[j];
				else belongs[j] = n;
				before = Math.max(...known);
				return;
			}
			const next = before + 1;
			if (next < mine.length && !met.has(next)) {
				met.add(next);
				belongs.fill(next, s.first, s.last);
				before = next;
				return;
			}
			const text = cut(s.first, s.last);
			if (says(text, theirs.words.slice(s.first, s.last).map((w) => w.text))) alone.set(before, [...alone.get(before) ?? [], text]);
		});
		const span = mine.map((_, n) => {
			const first = belongs.indexOf(n), last = belongs.lastIndexOf(n) + 1;
			return first < 0 ? "" : cut(first, last);
		}), used = new Set(at.filter((j) => j >= 0));
		theirs.list.forEach((s) => {
			const text = cut(s.first, s.last), ours = [...new Set(belongs.slice(s.first, s.last))].filter((n) => n >= 0);
			if (safetyOf(text) && ours.length && !ours.some((n) => safetyOf(span[n]) || safetyOf(mine[n].text))) ours.forEach((n) => {
				span[n] = text;
			});
		});
		let i = 0;
		const out = [], extra = (n) => alone.get(n)?.forEach((text) => out.push({
			at: mine[Math.max(0, n)]?.at ?? 0,
			text,
			unsure: wordsOf$1(text),
			part: -1
		}));
		extra(-1);
		mine.forEach((s, n) => {
			const from = i, unsure = s.words.filter((_, k) => !same || at[from + k] < 0);
			i += s.words.length;
			const more = belongs.flatMap((b, j) => b === n && !used.has(j) ? [theirs.words[j].text] : []), harm = !!safetyOf(s.text) !== !!safetyOf(span[n]), tell = !!span[n] && (harm || turned(s.text, unsure, span[n]) || says(more.join(" "), more) || !same && span[n] !== s.text);
			const last = out[out.length - 1], piece = {
				at: s.at,
				text: s.text,
				...unsure.length && { unsure },
				...tell && { other: span[n] },
				part: s.part
			};
			if (last && last.part === s.part && !last.other && !tell) {
				last.text += ` ${s.text}`;
				if (unsure.length) last.unsure = [...last.unsure ?? [], ...unsure];
			} else out.push(piece);
			extra(n);
		});
		return out.map(({ part: _part, ...p }) => p);
	}

// admin/voice-lab/review/corrections.ts
	const textOf = (pieces) => pieces.map((p) => p.word.text).join(" ");
	const split = (text) => text.split(/\s+/).filter(Boolean);
	/** Where each line begins: behind a stop, behind a pause of a second, and before it gets too long to read (sooner where the engine writes no stops). */
	function lineStarts(words) {
		const stop = (w) => /[.?!।॥]["'”’)\]]*$/.test(w.text), most = words.some(stop) ? 30 : 14, out = [];
		words.forEach((w, i) => {
			if (!i || stop(words[i - 1]) || w.from - words[i - 1].to >= .95 || i - out[out.length - 1] >= most) out.push(i);
		});
		return out;
	}
	function firstSheet(words) {
		const starts = new Set(lineStarts(words));
		let line = -1;
		return {
			first: words,
			now: words.map((word, first) => {
				if (starts.has(first)) line++;
				return {
					word,
					first,
					line
				};
			}),
			steps: [],
			accepted: /* @__PURE__ */ new Set()
		};
	}
	function take(s, step) {
		if ("accept" in step) return {
			...s,
			steps: [...s.steps, step],
			accepted: /* @__PURE__ */ new Set([...s.accepted, ...step.accept])
		};
		return {
			...s,
			steps: [...s.steps, step],
			now: [
				...s.now.slice(0, step.at),
				...step.in,
				...s.now.slice(step.at + step.out.length)
			]
		};
	}
	/** Puts `text` where `count` words stand from `at` on; an empty text deletes them. */
	function write(s, at, count, text) {
		const out = s.now.slice(at, at + count);
		if (at < 0 || count < 1 || out.length < count) return s;
		const typed = split(text);
		if (typed.join(" ") === textOf(out)) return s;
		const from = out[0].word.from, each = (out[count - 1].word.to - from) / Math.max(1, typed.length);
		const word = (t, i) => typed.length === count ? {
			...out[i].word,
			text: t,
			score: null
		} : {
			text: t,
			from: from + i * each,
			to: from + (i + 1) * each,
			timed: "estimated",
			score: null
		};
		return take(s, {
			at,
			out,
			in: typed.map((t, i) => typed.length === count && t === out[i].word.text ? out[i] : {
				word: word(t, i),
				first: null,
				line: out[Math.min(i, count - 1)].line
			})
		});
	}
	/** Adds words behind place `after`; -1: at the very beginning. */
	function add$1(s, after, text) {
		const typed = split(text);
		if (!typed.length || after < -1 || after >= s.now.length) return s;
		const before = s.now[after], next = s.now[0], at = before?.word.to ?? next?.word.from ?? 0;
		return take(s, {
			at: after + 1,
			out: [],
			in: typed.map((t) => ({
				word: {
					text: t,
					from: at,
					to: at,
					timed: "estimated",
					score: null
				},
				first: null,
				line: before?.line ?? next?.line ?? 0
			}))
		});
	}
	function accept(s, first) {
		const fresh = first.filter((i) => !s.accepted.has(i));
		return fresh.length ? take(s, { accept: fresh }) : s;
	}
	function undo(s) {
		const step = s.steps[s.steps.length - 1];
		if (!step) return s;
		const steps = s.steps.slice(0, -1);
		if ("accept" in step) return {
			...s,
			steps,
			accepted: new Set([...s.accepted].filter((i) => !step.accept.includes(i)))
		};
		return {
			...s,
			steps,
			now: [
				...s.now.slice(0, step.at),
				...step.out,
				...s.now.slice(step.at + step.in.length)
			]
		};
	}
	/** Held against the engine's text, not counted by taps. Between two words that stayed, the longer side counts. */
	function changedWords(s) {
		const a = s.first.map((w) => w.text), b = s.now.map((p) => p.word.text), at = places(a, b);
		let sum = 0, i0 = 0, j0 = 0;
		const gap = (i, j) => {
			sum += Math.max(i - i0, j - j0);
			i0 = i + 1;
			j0 = j + 1;
		};
		at.forEach((j, i) => {
			if (j >= 0) gap(i, j);
		});
		gap(a.length, b.length);
		return sum;
	}
	const isPiece = (p) => {
		const x = p;
		return typeof x?.word?.text === "string" && typeof x.word.from === "number" && typeof x.word.to === "number" && typeof x.line === "number";
	};
	/** The sheet as it was left. Steps that do not fit are not used; a corrected text always counts more than its steps, so that no correction is lost. */
	function open$1(words, steps = [], corrected = null) {
		let s = firstSheet(words);
		for (const step of Array.isArray(steps) ? steps : []) {
			if (step && "accept" in step && Array.isArray(step.accept)) {
				s = take(s, { accept: step.accept.filter((i) => Number.isInteger(i) && i >= 0 && i < words.length) });
				continue;
			}
			if (!step || !("at" in step) || !Array.isArray(step.out) || !Array.isArray(step.in) || !step.in.every(isPiece) || !step.out.every(isPiece) || step.at > s.now.length || textOf(s.now.slice(step.at, step.at + step.out.length)) !== textOf(step.out)) break;
			s = take(s, step);
		}
		if (corrected === null || corrected === textOf(s.now)) return s;
		const want = split(corrected), have = s.now.map((p) => p.word.text);
		let head = 0, tail = 0;
		while (head < want.length && head < have.length && want[head] === have[head]) head++;
		while (tail < want.length - head && tail < have.length - head && want[want.length - 1 - tail] === have[have.length - 1 - tail]) tail++;
		const text = want.slice(head, want.length - tail).join(" "), count = have.length - tail - head;
		return count ? write(s, head, count, text) : add$1(s, head - 1, text);
	}

// admin/voice-lab/doubt/doubts.ts
	const STEPS = [
		1,
		2,
		3,
		4,
		5
	];
	/** What a step changes. `score`: a trusted score below it is a reason. `noise`: seconds around a loud second that count too; null: the middle of the word must stand in it.
	*  `spelling`: two spellings that sound alike count as different. `everyday`: an everyday word that sounds like a name counts too. Every line holds all of the line before, so stricter never marks fewer. */
	const LIMITS = {
		1: {
			score: .2,
			noise: null,
			spelling: false,
			everyday: false
		},
		2: {
			score: .4,
			noise: 0,
			spelling: false,
			everyday: false
		},
		3: {
			score: .6,
			noise: 0,
			spelling: false,
			everyday: false
		},
		4: {
			score: .75,
			noise: .5,
			spelling: true,
			everyday: true
		},
		5: {
			score: .9,
			noise: 1,
			spelling: true,
			everyday: true
		}
	};
	const plain = (w) => w.normalize("NFC").toLowerCase();
	const latin = (w) => /\p{Script=Latin}/u.test(w);
	/** The parts of a text that are compared, each with the word it stands in and its place in the whole. */
	function tokensOf(words) {
		let whole = "";
		const tokens = [];
		words.forEach((w, word) => {
			if (word) whole += " ";
			const text = w.text.normalize("NFC");
			let at = 0;
			for (const t of wordsOf$1(text)) {
				at = text.indexOf(t, at);
				tokens.push({
					text: t,
					word,
					from: whole.length + at,
					end: whole.length + at + t.length
				});
				at += t.length;
			}
			whole += text;
		});
		return {
			whole,
			tokens
		};
	}
	/** For each word of `main` the other's wording where it heard something else, null where both heard the same. Taking every wording gives the other's text. */
	function wordings(main, other, spelling) {
		const a = tokensOf(main), b = tokensOf(other), at = places(a.tokens.map((t) => sounds(t.text)), b.tokens.map((t) => sounds(t.text)));
		const differs = main.map(() => false), theirs = main.map(() => /* @__PURE__ */ new Set()), matched = /* @__PURE__ */ new Set();
		at.forEach((j, i) => {
			const { word, text } = a.tokens[i];
			if (j < 0) {
				differs[word] = true;
				return;
			}
			matched.add(j);
			theirs[word].add(j);
			const said = b.tokens[j].text;
			if (spelling && plain(said) !== plain(text) && latin(said) === latin(text)) differs[word] = true;
		});
		const pairs = at.flatMap((j, i) => j < 0 ? [] : [{
			i,
			j
		}]);
		for (let g = 0; g <= pairs.length; g++) {
			const before = pairs[g - 1], next = pairs[g], gap = [];
			for (let j = (before?.j ?? -1) + 1; j < (next?.j ?? b.tokens.length); j++) gap.push(j);
			if (!gap.length) continue;
			const ours = [...new Set(a.tokens.slice((before?.i ?? -1) + 1, next?.i ?? a.tokens.length).map((t) => t.word))], units = [];
			for (const j of gap) {
				const last = units[units.length - 1];
				if (last && b.tokens[last[0]].word === b.tokens[j].word) last.push(j);
				else units.push([j]);
			}
			if (!ours.length) {
				const w = before ? a.tokens[before.i].word : next ? a.tokens[next.i].word : -1;
				if (w >= 0) {
					differs[w] = true;
					gap.forEach((j) => theirs[w].add(j));
				}
				continue;
			}
			units.forEach((u, n) => {
				const w = ours[Math.min(n, ours.length - 1)];
				u.forEach((j) => theirs[w].add(j));
			});
		}
		const strangers = compare([{
			at: 0,
			text: a.whole
		}], [b.whole]).every((p) => (p.unsure?.length ?? 0) >= wordsOf$1(p.text).length);
		return main.map((_, w) => {
			if (!strangers && !differs[w]) return null;
			const js = [...theirs[w]];
			return js.length ? b.whole.slice(b.tokens[Math.min(...js)].from, b.tokens[Math.max(...js)].end) : "";
		});
	}
	/** For each word the listed name it sounds like without being it, or null. The app's own name rules decide (names.ts). */
	function nearNames(main, names, everyday) {
		const out = main.map(() => null), list = names.map((n) => n.trim()).filter(Boolean);
		if (!list.length || !main.length) return out;
		const parts = list.flatMap(wordsOf$1), who = disguise(list.map((n, i) => ({
			id: String(i),
			names: [n]
		}))), ends = [], whole = main.map((w) => w.text.normalize("NFC")).join(" ");
		main.reduce((at, w, i) => (ends[i] = at + w.text.normalize("NFC").length) + 1, 0);
		const hidden = who.hide(whole);
		for (const m of hidden.text.matchAll(/Child [A-Z]{1,2}/g)) {
			const w = who.who(m[0]);
			if (!w || w.unknown === null || !w.ids.length || w.word && !everyday) continue;
			if (parts.some((p) => plain(p) === plain(w.said) || latin(p) !== latin(w.said) && soundsLike(p) === soundsLike(w.said))) continue;
			const [from] = hidden.back(m.index, m.index + m[0].length), at = ends.findIndex((e) => e > from);
			if (at >= 0) out[at] = w.ids.map((id) => list[Number(id)]).join(" or ");
		}
		return out;
	}
	const inNoise = (w, loudAt, around) => loudAt.some((s) => around === null ? (w.from + w.to) / 2 >= s && (w.from + w.to) / 2 < s + 1 : w.from < s + 1 + around && w.to > s - around);
	/** `others`: what further engines heard of the same recording. The same engine asked again is no second listener. */
	function mark(main, others, quality, names, strictness, scoreTrusted) {
		const limit = LIMITS[strictness], second = others.filter((o) => o.engine !== main.engine).map((o) => wordings(main.words, o.words, limit.spelling)), near = nearNames(main.words, names, limit.everyday);
		return main.words.map((w, i) => {
			const reasons = [], other = second.find((s) => s[i] !== null)?.[i] ?? null;
			if (!second.length) reasons.push("ONE_LISTENER");
			if (other !== null) reasons.push("HEARD_DIFFERENTLY");
			if (scoreTrusted && w.score !== null && w.score < limit.score) reasons.push("LOW_SCORE");
			if (near[i]) reasons.push("NEAR_NAME");
			if (quality && inNoise(w, quality.loudAt, limit.noise)) reasons.push("LOUD_NOISE");
			return {
				...w,
				state: !reasons.length ? "sure" : reasons.includes("LOUD_NOISE") ? "noisy" : "doubtful",
				reasons,
				other,
				name: near[i]
			};
		});
	}
	/** Underlined, listed and counted: there is a reason other than that only one engine listened, which stands above the text once. */
	const isMarked = (m) => m.reasons.some((r) => r !== "ONE_LISTENER");
	function groups(marked) {
		const out = [];
		marked.forEach((m, at) => {
			const reasons = m.reasons.filter((r) => r !== "ONE_LISTENER");
			if (!reasons.length || m.state === "sure") return;
			const last = out[out.length - 1];
			if (last && last.at + last.count === at && last.other !== null && m.other !== null) {
				last.count++;
				last.ours += ` ${m.text}`;
				last.other = [last.other, m.other].filter(Boolean).join(" ");
				last.reasons = [.../* @__PURE__ */ new Set([...last.reasons, ...reasons])];
				last.name ??= m.name;
				if (m.state === "noisy") last.state = "noisy";
			} else out.push({
				at,
				count: 1,
				ours: m.text,
				other: m.other,
				reasons,
				name: m.name,
				state: m.state
			});
		});
		return out;
	}
	/** The marks held against what was really said. Capitals and stops are no mistake. */
	function howWell(marked, truth) {
		const said = wordsOf$1(truth).map(plain), own = marked.flatMap((m, word) => wordsOf$1(m.text).map((t) => ({
			t: plain(t),
			word
		}))), at = places(own.map((o) => o.t), said), doubted = marked.map(isMarked), wrong = marked.map(() => false), used = marked.map(() => false), out = {
			wrongMarked: 0,
			wrongMissed: 0,
			rightMarked: 0
		};
		at.forEach((j, i) => {
			if (j < 0) wrong[own[i].word] = true;
		});
		const pairs = at.flatMap((j, i) => j < 0 ? [] : [{
			i,
			j
		}]);
		for (let g = 0; g <= pairs.length; g++) {
			const i0 = (pairs[g - 1]?.i ?? -1) + 1, i1 = pairs[g]?.i ?? own.length, missing = (pairs[g]?.j ?? said.length) - (pairs[g - 1]?.j ?? -1) - 1 - new Set(own.slice(i0, i1).map((o) => o.word)).size;
			if (missing <= 0) continue;
			const beside = [...new Set(own.slice(Math.max(0, i0 - 1), i1 + 1).map((o) => o.word))].filter((w) => doubted[w]);
			beside.forEach((w) => {
				used[w] = true;
			});
			if (beside.length) out.wrongMarked += missing;
			else out.wrongMissed += missing;
		}
		marked.forEach((_, w) => {
			if (wrong[w]) {
				if (doubted[w]) out.wrongMarked++;
				else out.wrongMissed++;
			} else if (doubted[w] && !used[w]) out.rightMarked++;
		});
		return out;
	}

// admin/voice-lab/review/desk.ts
	const isGood = (r) => !!r && r.result.ok;
	const desks = /* @__PURE__ */ new WeakMap();
	function deskOf(lab) {
		const known = desks.get(lab);
		if (known) return known;
		const made = desk(lab);
		desks.set(lab, made);
		return made;
	}
	function desk(lab) {
		const entries = /* @__PURE__ */ new Map(), told = [], options = /* @__PURE__ */ new Map();
		let now = null, others = [], quality = null, looking = 0, look = Promise.resolve();
		const tell = () => told.forEach((f) => f());
		const entryOf = (row) => {
			const had = entries.get(row.id);
			if (had) {
				had.row = row;
				return had;
			}
			const w = row.work, made = {
				row,
				sheet: open$1(row.result.words, w?.steps, row.corrected),
				work: {
					lines: { ...w?.lines },
					second: w?.second ?? null,
					strictness: STEPS.find((s) => s === w?.strictness) ?? 3
				},
				version: 0,
				saved: 0,
				failed: false,
				busy: null
			};
			entries.set(row.id, made);
			return made;
		};
		/** Other runs and the sound's quality, read again whenever the store has changed. */
		async function read(entry, turn) {
			if (!entry) {
				others = [];
				quality = null;
				return;
			}
			try {
				const [all, recording] = await Promise.all([lab.store.all("transcripts"), lab.store.get("recordings", entry.row.recording)]);
				if (turn !== looking) return;
				const seen = /* @__PURE__ */ new Set([entry.row.engine, entry.row.result.engine]);
				others = [];
				quality = recording?.quality ?? null;
				for (const r of [...all].sort((a, b) => b.at.localeCompare(a.at))) if (isGood(r) && !r.live && r.recording === entry.row.recording && !seen.has(r.engine)) {
					seen.add(r.engine);
					others.push(r);
				}
			} catch {
				if (turn === looking) {
					others = [];
					quality = null;
				}
			}
		}
		function refresh() {
			const row = lab.transcript(), was = now;
			now = isGood(row) ? entryOf(row) : null;
			if (now !== was) {
				others = [];
				quality = null;
			}
			const turn = ++looking;
			look = read(now, turn).then(() => {
				if (turn === looking) tell();
			});
			tell();
		}
		async function save(e) {
			while (e.saved < e.version) {
				const version = e.version, { sheet, work } = e, text = textOf(sheet.now);
				try {
					const row = await lab.store.get("transcripts", e.row.id);
					if (!row) {
						entries.delete(e.row.id);
						if (now === e) now = null;
						tell();
						return;
					}
					const kept = {
						...row,
						corrected: text === textOf(open$1(sheet.first).now) ? null : text,
						changed: changedWords(sheet),
						marked: now === e ? marks() : row.marked,
						work: {
							...work,
							steps: sheet.steps
						}
					};
					await lab.store.put("transcripts", kept);
					if (isGood(kept)) e.row = kept;
					e.saved = version;
					e.failed = false;
				} catch {
					e.failed = true;
					lab.say("Your last change is not saved on this phone yet. It still stands here: make room, then press “Save again”.");
					break;
				}
			}
			tell();
		}
		function changed(e) {
			e.version++;
			start(e);
			tell();
		}
		function start(e) {
			e.busy ??= Promise.resolve().then(() => save(e)).finally(() => {
				e.busy = null;
				if (!e.failed && e.saved < e.version && entries.has(e.row.id)) start(e);
				tell();
			});
		}
		const chosenFirst = () => {
			const first = others.find((o) => o.engine === lab.choice().second);
			return first ? [first, ...others.filter((o) => o !== first)] : others;
		};
		const second = () => others.find((o) => o.engine === now?.work.second) ?? chosenFirst()[0] ?? null, trusted = () => !!now && !!options.get(now.row.engine)?.scoreTrusted;
		const marks = () => {
			if (!now) return [];
			const s = second();
			return mark({
				...now.row.result,
				engine: now.row.engine
			}, s ? [{
				...s.result,
				engine: s.engine
			}] : [], quality, lab.inputs().names, now.work.strictness, trusted());
		};
		lab.changed(refresh);
		refresh();
		return {
			row: () => now?.row ?? null,
			sheet: () => now?.sheet ?? null,
			lines: () => now?.work.lines ?? {},
			strictness: () => now?.work.strictness ?? 3,
			others: chosenFirst,
			second,
			trusted,
			marks,
			act(change) {
				if (!now) return;
				const next = change(now.sheet);
				if (next === now.sheet) return;
				now.sheet = next;
				changed(now);
			},
			give(line, child) {
				if (!now) return;
				const lines = { ...now.work.lines };
				if (child === null) delete lines[line];
				else lines[line] = child;
				now.work = {
					...now.work,
					lines
				};
				changed(now);
			},
			set(part) {
				if (!now) return;
				now.work = {
					...now.work,
					...part
				};
				changed(now);
			},
			know(list) {
				list.forEach((o) => options.set(o.id, o));
				tell();
			},
			nameOf: (engine) => options.get(engine)?.name ?? engine,
			open() {
				if (!now) return [];
				const all = marks(), { accepted } = now.sheet;
				return groups(now.sheet.now.map((p) => p.first !== null && !accepted.has(p.first) ? all[p.first] : {
					...p.word,
					state: "sure",
					reasons: [],
					other: null,
					name: null
				}));
			},
			saving: () => !now || now.saved === now.version && !now.failed ? "saved" : now.failed && !now.busy ? "failed" : "saving",
			retry() {
				if (now) {
					now.failed = false;
					start(now);
					tell();
				}
			},
			on(then) {
				told.push(then);
			},
			async ready() {
				for (;;) {
					const busy = [...entries.values()].flatMap((e) => e.busy ?? []), l = look;
					await Promise.all([l, ...busy]);
					if (l === look && ![...entries.values()].some((e) => e.busy)) return;
				}
			}
		};
	}

// admin/voice-lab/review/dom.ts
/** `on…` is a listener, `value`, `checked` and `disabled` are set as properties, everything else is an attribute; null and false leave it out. */
	function h(tag, attributes = {}, ...children) {
		const e = document.createElement(tag);
		for (const [k, v] of Object.entries(attributes)) if (typeof v === "function") e.addEventListener(k.slice(2), v);
		else if (k === "disabled") e.disabled = !!v;
		else if (v !== null && v !== void 0 && v !== false && k !== "value") e.setAttribute(k, v === true ? "" : String(v));
		e.append(...children.filter((c) => !!c));
		if ("value" in attributes && attributes.value !== null) e.value = String(attributes.value);
		return e;
	}
	/** Puts new parts in place; the focus, and the place in a text field, stay with the part of the same `data-k`. */
	function paint(host, ...children) {
		const had = host.contains(document.activeElement) ? document.activeElement : null, k = had?.dataset.k, field = had?.tagName === "INPUT" && had.type === "text" ? [had.selectionStart, had.selectionEnd] : null;
		host.replaceChildren(...children.filter((c) => !!c));
		if (!k) return;
		const next = focusOn(host, k);
		if (next && field) next.setSelectionRange(field[0], field[1]);
	}
	function focusOn(host, k) {
		const e = host.querySelector(`[data-k="${CSS.escape(k)}"]`);
		e?.focus({ preventScroll: true });
		e?.scrollIntoView({ block: "nearest" });
		return e;
	}
	const clock$1 = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;
	const words = (n) => `${n} word${n === 1 ? "" : "s"}`;
	/** The look of both tabs, in the colours of the page. */
	const LOOK$1 = `
.rv{display:grid;gap:14px;grid-template-columns:minmax(0,1fr)}.rv [hidden]{display:none!important}.rv p,.rv h2,.rv h3{margin:0}.rv-m{color:var(--mut,#a9bccb);font-size:14px}.rv-row{display:flex;gap:8px;flex-wrap:wrap;align-items:center}
.rv button{min-height:44px;min-width:44px;max-width:100%;padding:8px 14px;border-radius:999px;border:1px solid var(--line,#2f4152);background:var(--card,#16222f);color:var(--ink,#eaf3fa);font:inherit;font-weight:600;cursor:pointer;overflow-wrap:anywhere}
.rv button[aria-pressed=true]{background:var(--acc,#8fe3c4);color:#10202b;border-color:transparent}.rv button.rv-main{background:var(--main,#3abeff);color:#04202e;border-color:transparent}.rv button[disabled]{opacity:.5;cursor:not-allowed}
.rv :focus-visible{outline:3px solid var(--main,#3abeff);outline-offset:2px}.rv input[type=text],.rv select{width:100%;min-height:44px;border:1px solid var(--line,#2f4152);background:#0f1a26;color:inherit;border-radius:12px;padding:9px 12px;font:inherit;font-size:16px}.rv input[type=range]{width:100%;height:44px;margin:0;accent-color:var(--main,#3abeff)}
.rv label{display:grid;gap:4px;font-weight:600;font-size:14px;min-width:0}.rv-card{border:1px solid var(--line,#2f4152);border-radius:18px;padding:12px;background:var(--card,#16222f);display:grid;gap:10px;grid-template-columns:minmax(0,1fr);overflow-wrap:anywhere}.rv-warn{border-color:var(--warn,#f2c26b)}
.rv-words{display:flex;flex-wrap:wrap;gap:2px}.rv button.rv-w{border-radius:8px;border-color:transparent;background:none;padding:4px 6px;font-weight:400;font-size:17px}.rv button.rv-w[aria-expanded=true]{border:2px solid var(--main,#3abeff)}.rv button.rv-w[aria-current=true]{background:var(--main,#3abeff);color:#04202e;font-weight:700}
.rv-doubt{text-decoration:underline dashed;text-decoration-thickness:2px;text-underline-offset:5px;text-decoration-color:var(--warn,#f2c26b)}.rv-noise{text-decoration-style:wavy}.rv-sign{color:var(--warn,#f2c26b);font-weight:700}.rv button[aria-current=true] .rv-sign{color:inherit}
.rv-sr{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap}.rv ol,.rv ul{list-style:none;margin:0;padding:0;display:grid;gap:12px;grid-template-columns:minmax(0,1fr)}.rv dl{display:grid;gap:10px;margin:0}.rv dl div{display:flex;gap:12px;align-items:baseline}.rv dt{order:2}.rv dd{margin:0;font-size:24px;font-weight:700;min-width:1.6em}`;
	const look = () => h("style", {}, LOOK$1);
	/** "No transcript yet", for both tabs. */
	const nothingYet = (why) => h("div", { class: "rv-card" }, h("h3", {}, "No transcript yet"), h("p", {}, why || "First make a recording in the tab Recording. Then let an engine write the words in the tab Live transcript. They appear here by themselves."));
	/** Arrow keys, Home and End walk over the words; Tab goes to the next part of the page. */
	function walk(e, host) {
		const { key } = e, all = [...host.querySelectorAll("[data-word]")], at = all.indexOf(e.target);
		if (at < 0) return;
		const to = key === "ArrowRight" || key === "ArrowDown" ? at + 1 : key === "ArrowLeft" || key === "ArrowUp" ? at - 1 : key === "Home" ? 0 : key === "End" ? all.length - 1 : -1;
		if (!all[to] || to === at) return;
		e.preventDefault();
		all[at].tabIndex = -1;
		all[to].tabIndex = 0;
		all[to].focus();
	}

// admin/voice-lab/hear/score.ts
	const WORD = /[\p{L}\p{M}\p{N}]+/gu;
	const bare = (t) => t.normalize("NFC").toLowerCase();
	const wordsOf = (t) => bare(t).match(WORD) ?? [];
	const equal = (a, b) => a === b || a.length > 2 && b.length > 2 && soundsLike(a) === soundsLike(b);
	/** The cheapest way from one text to the other: pairs of places, null where a word is missing or added. */
	function align(a, b) {
		const d = Array.from({ length: a.length + 1 }, (_, i) => Array.from({ length: b.length + 1 }, (_x, j) => i ? j ? 0 : i : j));
		for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++) d[i][j] = Math.min(d[i - 1][j - 1] + (equal(a[i - 1], b[j - 1]) ? 0 : 1), d[i - 1][j] + 1, d[i][j - 1] + 1);
		const out = [];
		let i = a.length, j = b.length;
		while (i || j) if (i && j && d[i][j] === d[i - 1][j - 1] + (equal(a[i - 1], b[j - 1]) ? 0 : 1)) out.push([--i, --j]);
		else if (i && d[i][j] === d[i - 1][j] + 1) out.push([--i, null]);
		else out.push([null, --j]);
		return out.reverse();
	}
	/** Null when nothing was typed: then no number may be shown. */
	function measure(truth, heard, names) {
		const a = wordsOf(truth), b = wordsOf(heard);
		if (!a.length) return null;
		const bad = align(a, b).filter(([i, j]) => i === null || j === null || !equal(a[i], b[j]));
		const found = (n, text) => {
			const d = disguise([{
				id: "x",
				names: [n]
			}]), who = d.hide(text).labels.map((l) => d.who(l)).filter((w) => w?.ids.includes("x"));
			return who.some((w) => w.sure) ? "right" : who.length ? "asked" : "lost";
		};
		const said = names.filter((n) => n.trim() && found(n, truth) !== "lost"), is = (what) => said.filter((n) => found(n, heard) === what);
		return {
			words: a.length,
			wrong: bad.length,
			percent: Math.round(bad.length / a.length * 100),
			names: said.length ? {
				said: said.length,
				right: is("right").length,
				lost: is("lost"),
				asked: is("asked")
			} : null,
			invented: bad.filter(([i]) => i === null).map(([, j]) => b[j])
		};
	}
	/** Two texts beside each other; a word with no equal in the other text is marked. */
	function differences(a, b) {
		const cut = (t) => t.normalize("NFC").split(/\s+/).filter((w) => wordsOf(w).length), x = cut(a), y = cut(b), plain = (l) => l.map((w) => wordsOf(w).join("")), p = plain(x), q = plain(y);
		const left = x.map((text) => ({
			text,
			same: false
		})), right = y.map((text) => ({
			text,
			same: false
		}));
		for (const [i, j] of align(p, q)) if (i !== null && j !== null && equal(p[i], q[j])) left[i].same = right[j].same = true;
		return {
			left,
			right
		};
	}
	/** The samples of a WAV as the lab keeps it (16 bit, one channel), -1 to 1. Null: not such a file. */
	function samplesOf$1(wav) {
		const v = new DataView(wav.buffer, wav.byteOffset, wav.byteLength), is = (at, t) => at + 4 <= wav.length && [...t].every((c, i) => wav[at + i] === c.charCodeAt(0));
		if (!is(0, "RIFF") || !is(8, "WAVE")) return null;
		for (let at = 12; at + 8 <= wav.length;) {
			const size = v.getUint32(at + 4, true);
			if (is(at, "fmt ") && (v.getUint16(at + 8, true) !== 1 || v.getUint16(at + 10, true) !== 1 || v.getUint32(at + 12, true) !== LAB.rate || v.getUint16(at + 22, true) !== 16)) return null;
			if (is(at, "data")) return Float32Array.from({ length: Math.floor(Math.min(size, wav.length - at - 8) / 2) }, (_, i) => v.getInt16(at + 8 + i * 2, true) / 32768);
			at += 8 + size + size % 2;
		}
		return null;
	}
	const FRAME = LAB.rate / 50;
	/** Loudness of every 20 ms, dB below full scale. */
	const loudness$1 = (s) => Array.from({ length: Math.floor(s.length / FRAME) }, (_, n) => {
		let sum = 0;
		for (let i = n * FRAME; i < (n + 1) * FRAME; i++) sum += s[i] ** 2;
		return 10 * Math.log10(sum / FRAME + 1e-10);
	});
	/** Longer than a second, as loud as the speech, and no word there. Only where loud and quiet can be told apart and the engine gave the times; else nothing is claimed. It may be speech or another loud sound. */
	function unheard(sound, words) {
		const loud = loudness$1(sound);
		if (!loud.length || words.some((w) => w.timed !== "engine")) return [];
		const sorted = [...loud].sort((a, b) => a - b), low = sorted[Math.floor(sorted.length * .05)], high = sorted[Math.floor(sorted.length * .9)];
		if (high < -50 || high - low < 25) return [];
		const limit = high - 15, out = [];
		let at = 0;
		for (const w of [...words].sort((a, b) => a.from - b.from).concat({
			from: loud.length / 50,
			to: 0,
			timed: "engine"
		})) {
			let from = Math.ceil(at * 50), to = Math.floor(w.from * 50);
			while (from < to && loud[from] < limit) from++;
			while (to > from && loud[to - 1] < limit) to--;
			if (to - from > 50 && loud.slice(from, to).filter((x) => x >= limit).length > 25) out.push({
				from: from / 50,
				to: to / 50
			});
			at = Math.max(at, w.to);
		}
		return out;
	}
	/** The clock of a live talk. `sound`: what the microphone gave; `shown`: words now on the page, and how many seconds of the talk they cover (null: the engine does not say). */
	function liveClock(now) {
		const fed = [], lags = [];
		let spoke = null, first = null;
		return {
			sound(p) {
				const at = now(), until = p.at + p.samples.length / LAB.rate;
				fed.push({
					until,
					at
				});
				if (spoke !== null) return;
				const n = loudness$1(Float32Array.from(p.samples, (x) => x / 32768)).findIndex((x) => x > -45);
				if (n >= 0) spoke = at - (p.samples.length / LAB.rate - n / 50) * 1e3;
			},
			shown(text, covered) {
				if (!text.trim()) return;
				if (first === null && spoke !== null) first = now() - spoke;
				const f = covered === null ? void 0 : fed.find((x) => x.until >= covered - .001);
				if (f) lags.push(now() - (f.at - (f.until - covered) * 1e3));
			},
			/** From the moment speaking began until the first word stood there. */
			firstMs: () => first === null ? null : Math.max(0, Math.round(first)),
			/** Usual time from saying to seeing. */
			lagMs: () => lags.length ? Math.round([...lags].sort((a, b) => a - b)[Math.floor(lags.length / 2)]) : null
		};
	}

// admin/voice-lab/hear/model.ts
	const BOX = "voice-lab-models";
	const open = async (boxes) => {
		try {
			return await boxes?.open("voice-lab-models") ?? null;
		} catch {
			return null;
		}
	};
	/** Whether it lies on the device whole. Its bytes are checked again each time before they are used. */
	async function isKept(m, boxes) {
		try {
			return !!await (await open(boxes))?.match(m.url);
		} catch {
			return false;
		}
	}

// admin/voice-lab/hear/shruti.ts
	const SHRUTI = {
		url: "https://huggingface.co/udgamlabs/Shruti/resolve/29e4af5a84e9cd9361f161f6ee7f1b137e2c1072/shruti.cact",
		bytes: 29546527,
		sha256: "b189e954aaed4a9fd41acbad3ac05e486381e96325b22a4c695b9ea5153d7065"
	};
	const megabytes = (n) => `${Math.max(1, Math.round(n / 1e6))} MB`;
	/** The words of a run as the contract wants them; a new piece begins after a pause. */
	function transcript(engine, words, ms, live = {
		firstMs: null,
		lagMs: null
	}) {
		if (!words.length) return {
			ok: false,
			code: "NO_SPEECH"
		};
		const pieces = [];
		for (const w of words) {
			const p = pieces.at(-1);
			if (p && w.from - p.to < .6) {
				p.text += ` ${w.text}`;
				p.to = Math.max(p.to, w.to);
			} else pieces.push({
				from: w.from,
				to: w.to,
				text: w.text
			});
		}
		return {
			ok: true,
			engine,
			text: words.map((w) => w.text).join(" "),
			pieces,
			words,
			ms,
			...live
		};
	}
	const browser = {
		model: SHRUTI,
		now: () => performance.now(),
		kept: () => isKept(SHRUTI, globalThis.caches ?? null),
		can: () => typeof Worker === "function" && typeof WebAssembly === "object" && typeof BigInt === "function" && !!globalThis.crypto?.subtle ? "" : "This browser is too old for an engine that runs on the phone itself.",
		start() {
			const w = new Worker("/admin/voice/worker.js"), p = {
				post: (m) => w.postMessage(m),
				onmessage: null,
				onerror: null,
				end: () => w.terminate()
			};
			w.onmessage = (e) => p.onmessage?.(e.data);
			w.onerror = () => p.onerror?.();
			return p;
		}
	};
	function shruti(parts = {}) {
		const d = {
			...browser,
			...parts
		}, id = "shruti";
		let port = null, count = 0, line = Promise.resolve();
		const waiting = /* @__PURE__ */ new Map();
		const end = (code) => {
			port?.end();
			port = null;
			const all = [...waiting];
			waiting.clear();
			for (const [n, then] of all) then({
				id: n,
				is: "failed",
				code
			});
		};
		const open = () => {
			if (port) return port;
			port = d.start();
			port.onmessage = (m) => {
				waiting.get(m.id)?.(m);
			};
			port.onerror = () => end("NOT_HERE");
			return port;
		};
		/** One question to the worker, until it is done or stopped. Stopping ends the worker: a calculation cannot be interrupted otherwise. */
		const ask = (m, how, also) => new Promise((then) => {
			const stop = () => end("STOPPED");
			if (how.signal.aborted) return then({
				id: m.id,
				is: "failed",
				code: "STOPPED"
			});
			how.signal.addEventListener("abort", stop, { once: true });
			waiting.set(m.id, (r) => {
				if (r.is === "done" || r.is === "failed") {
					waiting.delete(m.id);
					how.signal.removeEventListener("abort", stop);
					then(r);
				} else also?.(r);
			});
			try {
				open().post(m);
			} catch {
				end("NOT_HERE");
			}
		});
		const load = (how) => ask({
			id: ++count,
			do: "load",
			model: d.model
		}, how, (m) => {
			if (m.is === "progress") how.progress?.(m.part);
		});
		/** One after the other: the engine has room for one. */
		const turn = () => {
			const before = line;
			let free = () => {};
			line = new Promise((r) => {
				free = r;
			});
			return before.then(() => free);
		};
		const told = (i) => ({
			language: i.language === "en" || i.language === "hi" ? i.language : null,
			keywords: i.names.map((n) => n.replace(/\s+/g, " ").trim()).filter(Boolean).join("\n") || null
		});
		return {
			option: {
				id,
				kind: "transcriber",
				name: "Shruti",
				place: "phone",
				service: null,
				sound: "stays",
				cost: "Free",
				limit: "No limit. It hears Hindi, English and both mixed; it writes no full stops and no capitals.",
				maker: "https://huggingface.co/udgamlabs/Shruti",
				licence: "Apache-2.0",
				scoreTrusted: true,
				live: true,
				download: d.model.bytes
			},
			async status() {
				const why = d.can();
				if (why) return {
					state: "not-on-this-phone",
					why
				};
				return await d.kept() ? {
					state: "ready",
					why: ""
				} : {
					state: "needs-download",
					why: `${megabytes(d.model.bytes)} come once from the maker’s page and then stay on this phone.`
				};
			},
			async run(input, how) {
				if (d.can()) return {
					ok: false,
					code: "NOT_HERE"
				};
				const samples = samplesOf$1(input.sound);
				if (!samples) return {
					ok: false,
					code: "NOT_SOUND"
				};
				const free = await turn();
				try {
					const l = await load(how);
					if (l.is === "failed") return {
						ok: false,
						code: l.code
					};
					const r = await ask({
						id: ++count,
						do: "hear",
						samples,
						...told(input)
					}, how);
					return r.is === "failed" ? {
						ok: false,
						code: r.code
					} : transcript(id, r.words, r.ms);
				} finally {
					free();
				}
			},
			async live(input, words, how) {
				if (d.can()) return {
					ok: false,
					code: "NOT_HERE"
				};
				const free = await turn(), l = await load(how);
				if (l.is === "failed") {
					free();
					return {
						ok: false,
						code: l.code
					};
				}
				const n = ++count, clock = liveClock(d.now), begun = d.now();
				let end_ = null, over = false;
				const all = ask({
					id: n,
					do: "live",
					...told(input)
				}, how, (m) => {
					if (m.is !== "words" || over) return;
					const text = m.words.map((w) => w.text).join(" ");
					if (text) words({
						text,
						words: m.words
					});
					clock.shown(text, m.covered);
				});
				all.then(() => {
					over = true;
					free();
				});
				const send = (p) => {
					if (over || end_) return;
					clock.sound(p);
					port?.post({
						id: n,
						do: "feed",
						samples: Float32Array.from(p.samples, (x) => x / 32768)
					});
				};
				return {
					ok: true,
					hearing: {
						feed: send,
						finish: () => end_ ??= (async () => {
							if (!over) port?.post({
								id: n,
								do: "finish"
							});
							const r = await all;
							return r.is === "failed" ? {
								ok: false,
								code: r.code
							} : transcript(id, r.words, Math.round(d.now() - begun), {
								firstMs: clock.firstMs(),
								lagMs: clock.lagMs()
							});
						})(),
						cancel: () => {
							if (!over) end("STOPPED");
						}
					}
				};
			}
		};
	}

// admin/voice-lab/hear/browser.ts
	const CODES = {
		"not-allowed": "MIC_REFUSED",
		"audio-capture": "MIC_NONE",
		network: "PROVIDER",
		"service-not-allowed": "NOT_HERE",
		"language-not-supported": "NOT_HERE"
	};
	const own = {
		make: () => {
			const g = globalThis;
			return g.SpeechRecognition ?? g.webkitSpeechRecognition ?? null;
		},
		now: () => performance.now()
	};
	function browserSpeech(parts = {}) {
		const d = {
			...own,
			...parts
		}, id = "browser-speech";
		return {
			option: {
				id,
				kind: "transcriber",
				name: "The browser’s speech service",
				place: "browser",
				service: null,
				sound: "may-leave",
				cost: "Free",
				limit: "Microphone only: it cannot hear a saved recording. It listens for one language, English unless you choose Hindi or both.",
				maker: "https://developer.mozilla.org/docs/Web/API/SpeechRecognition",
				licence: "Part of the browser",
				scoreTrusted: false,
				live: true
			},
			async status() {
				return d.make() ? {
					state: "ready",
					why: ""
				} : {
					state: "not-on-this-phone",
					why: "This browser has no speech service of its own."
				};
			},
			async run() {
				return {
					ok: false,
					code: "NOT_HERE"
				};
			},
			async live(input, words, how) {
				const Make = d.make();
				if (!Make) return {
					ok: false,
					code: "NOT_HERE"
				};
				if (how.signal.aborted) return {
					ok: false,
					code: "STOPPED"
				};
				const begun = d.now(), clock = liveClock(d.now), done = [];
				let speech, guess = "", since = begun, spoke = null, first = null, over = null, ending = false, quick = 0, told = () => {};
				const ended = new Promise((r) => {
					told = r;
				}), at = () => (d.now() - begun) / 1e3;
				const lay = (text) => {
					const w = text.trim().split(/\s+/).filter(Boolean), from = (since - begun) / 1e3, step = (Math.max(from, at()) - from) / Math.max(1, w.length);
					return w.map((t, i) => ({
						text: t,
						from: from + i * step,
						to: from + (i + 1) * step,
						timed: "estimated",
						score: null
					}));
				};
				const finish = (why) => {
					if (over) return;
					over = why;
					if (why === "STOPPED") try {
						speech.abort();
					} catch {}
					how.signal.removeEventListener("abort", stop);
					told();
				}, stop = () => finish("STOPPED");
				const listen = () => {
					const s = speech = new Make(), begin = d.now();
					s.lang = input.language === "hi" || input.language === "hinglish" ? "hi-IN" : "en-IN";
					s.maxAlternatives = 1;
					s.interimResults = true;
					s.continuous = false;
					s.onspeechstart = () => {
						spoke ??= d.now();
						if (!guess) since = d.now();
					};
					s.onresult = (e) => {
						if (over) return;
						quick = 0;
						guess = "";
						for (let i = e.resultIndex; i < e.results.length; i++) {
							const text = e.results[i][0].transcript;
							if (e.results[i].isFinal) {
								done.push(...lay(text));
								since = d.now();
							} else guess += ` ${text}`;
						}
						const all = [...done, ...lay(guess)], text = all.map((w) => w.text).join(" ");
						if (text) {
							first ??= d.now();
							clock.shown(text, null);
							words({
								text,
								words: all
							});
						}
					};
					s.onerror = (e) => {
						const code = CODES[e.error];
						if (code) finish(code);
					};
					s.onend = () => {
						if (over || speech !== s) return;
						if (guess.trim()) {
							done.push(...lay(guess));
							guess = "";
						}
						if (ending) return finish("end");
						since = d.now();
						if (d.now() - begin < 500 && ++quick > 5) return finish("PROVIDER");
						listen();
					};
					try {
						s.start();
					} catch {
						finish("NOT_HERE");
					}
				};
				how.signal.addEventListener("abort", stop, { once: true });
				listen();
				let result = null;
				return {
					ok: true,
					hearing: {
						feed: (p) => clock.sound(p),
						cancel: stop,
						finish: () => result ??= (async () => {
							ending = true;
							const late = setTimeout(() => finish("end"), 3e3);
							if (!over) try {
								speech.stop();
							} catch {
								finish("end");
							}
							await ended;
							clearTimeout(late);
							if (over !== "end") return {
								ok: false,
								code: over
							};
							if (guess.trim()) {
								done.push(...lay(guess));
								guess = "";
							}
							return transcript(id, done, Math.round(d.now() - begun), {
								firstMs: clock.firstMs() ?? (first !== null && spoke !== null ? Math.max(0, Math.round(first - spoke)) : null),
								lagMs: null
							});
						})()
					}
				};
			}
		};
	}

// admin/voice-lab/hear/cloud.ts
	async function cloudTranscribers(lab) {
		if (!lab.online()) return {
			ok: false,
			code: "OFFLINE"
		};
		const r = await lab.ask("options", {});
		if (!r.ok) return r;
		return {
			ok: true,
			list: r.options.filter((o) => o.option.kind === "transcriber").map(({ option, status }) => ({
				option,
				status: async () => status,
				async run(input, how) {
					if (how.signal.aborted) return {
						ok: false,
						code: "STOPPED"
					};
					if (status.state !== "ready") return {
						ok: false,
						code: status.state === "needs-key" ? "NEEDS_KEY" : "NOT_HERE"
					};
					if (!lab.online()) return {
						ok: false,
						code: "OFFLINE"
					};
					if ((input.sound.length - 44) / 2 / LAB.rate > (option.mostSeconds ?? LAB.seconds)) return {
						ok: false,
						code: "TOO_LONG"
					};
					const form = new FormData();
					form.set(TRANSCRIBE_FORM.engine, option.id);
					form.set(TRANSCRIBE_FORM.language, input.language);
					form.set(TRANSCRIBE_FORM.sound, new Blob([input.sound], { type: "audio/wav" }), "sound.wav");
					const heard = await lab.ask("transcribe", form, how.signal);
					return how.signal.aborted ? {
						ok: false,
						code: "STOPPED"
					} : heard;
				}
			}))
		};
	}

// admin/voice-lab/hear/indic.ts
	const indic = () => ({
		option: {
			id: "indic-hindi",
			kind: "transcriber",
			name: "IndicConformer Hindi",
			place: "phone",
			service: null,
			sound: "stays",
			cost: "Free",
			limit: "Hindi only: it writes English words in Hindi letters, often wrongly.",
			maker: "https://huggingface.co/ai4bharat/indicconformer_stt_hi_hybrid_ctc_rnnt_large",
			licence: "MIT",
			scoreTrusted: false,
			live: false
		},
		status: async () => ({
			state: "not-on-this-phone",
			why: "Our trial on a computer worked, but it needs 15 MB of extra program files, a download of 138 MB and about 700 MB of memory. It is not built in yet."
		}),
		run: async () => ({
			ok: false,
			code: "NOT_HERE"
		})
	});

// admin/voice-lab/hear/list.ts
	const here = [
		shruti(),
		browserSpeech(),
		indic()
	];
	/** `cloud`: why the engines of the cloud are missing; null when they are there. */
	async function allEngines(lab) {
		const c = await cloudTranscribers(lab);
		return c.ok ? {
			list: [...here, ...c.list],
			cloud: null
		} : {
			list: here,
			cloud: c
		};
	}
	const transcribers = async (lab) => (await allEngines(lab)).list;

// admin/voice-lab/review/engines.ts
	const state = /* @__PURE__ */ new WeakMap();
	function learn(lab, desk) {
		if (state.has(desk)) return;
		state.set(desk, "asking");
		transcribers(lab).then((list) => {
			desk.know(list.map((t) => t.option));
			if (list.some((t) => t.option.place === "cloud")) state.set(desk, "known");
			else state.delete(desk);
		}, () => {
			state.delete(desk);
		});
	}

// admin/voice-lab/review/player.ts
/** `tick`: the place has changed, or it began or stopped. */
	function player$1(lab, host, tick) {
		const element = document.createElement("audio");
		element.preload = "auto";
		let of = null, url = "", state = "none", until = null, frame = 0;
		const watch = () => {
			cancelAnimationFrame(frame);
			if (element.paused) return;
			if (!host.getClientRects().length || until !== null && element.currentTime >= until) element.pause();
			else frame = requestAnimationFrame(watch);
			tick();
		};
		element.addEventListener("play", watch);
		for (const e of [
			"pause",
			"ended",
			"seeked",
			"loadedmetadata"
		]) element.addEventListener(e, () => {
			if (e === "pause") until = null;
			tick();
		});
		element.addEventListener("error", () => {
			if (url) {
				state = "gone";
				tick();
			}
		});
		return {
			element,
			state: () => state,
			seconds: () => Number.isFinite(element.duration) ? element.duration : 0,
			load(recording) {
				if (recording === of) return;
				of = recording;
				element.pause();
				element.removeAttribute("src");
				if (url) URL.revokeObjectURL(url);
				url = "";
				until = null;
				state = recording === null ? "none" : "loading";
				if (recording === null) return;
				lab.store.sound(recording).then((bytes) => {
					if (of !== recording) return;
					if (bytes.length <= 44) {
						state = "gone";
						tick();
						return;
					}
					const rate = element.playbackRate;
					url = URL.createObjectURL(new Blob([bytes], { type: "audio/wav" }));
					element.src = url;
					element.playbackRate = rate;
					state = "ready";
					tick();
				}, () => {
					if (of === recording) {
						state = "gone";
						tick();
					}
				});
			},
			play(from, to) {
				if (state !== "ready") return;
				const was = !element.paused && until === null;
				if (from !== void 0) element.currentTime = from;
				until = to === void 0 || was ? null : to;
				element.play().catch(() => tick());
			},
			pause: () => element.pause(),
			seek(at) {
				until = null;
				element.currentTime = at;
			},
			rate(r) {
				element.defaultPlaybackRate = r;
				element.playbackRate = r;
			}
		};
	}

// admin/voice-lab/doubt/tab.ts
	const STEP_NAMES = {
		1: "mildest",
		2: "mild",
		3: "usual",
		4: "strict",
		5: "strictest"
	};
	/** The other's wording with the stops of ours, so that a sentence keeps its end. */
	const withStops = (ours, other) => {
		if (!other) return "";
		const edge = /[^\p{L}\p{M}\p{N}]*/u, front = ours.match(new RegExp(`^${edge.source}`, "u"))[0], back = ours.match(new RegExp(`${edge.source}$`, "u"))[0];
		return `${other.startsWith(front) ? "" : front}${other}${other.endsWith(back) ? "" : back}`;
	};
	let again$1 = () => {};
	const doubtTab = {
		id: "doubt",
		name: "Doubtful words",
		show: () => again$1(),
		mount(host, lab) {
			const desk = deskOf(lab), typed = /* @__PURE__ */ new Map();
			again$1 = () => learn(lab, desk);
			let of = "";
			const body = h("div", { class: "rv" }), empty = h("div"), by = h("div", { class: "rv-card" }), list = h("div", { class: "rv" }), text = h("div", { class: "rv-card" }), well = h("div", { class: "rv-card" }), status = h("p", { role: "status" }), note = h("p", { class: "rv-m" }), tools = h("div", { class: "rv-row" });
			const step = h("input", {
				type: "range",
				min: 1,
				max: 5,
				step: 1,
				value: 3,
				"aria-label": "How strict",
				oninput: () => desk.set({ strictness: Number(step.value) })
			}), stepText = h("p");
			const audio = player$1(lab, host, () => {
				note.textContent = audio.state() === "gone" ? "The sound of this recording cannot be read, so nothing can be heard here." : "";
			});
			const hear = (at, count = 1) => {
				const now = desk.sheet()?.now ?? [], a = now[at]?.word, b = now[at + count - 1]?.word;
				if (a && b) audio.play(a.from, Math.max(b.to, a.from + .3) + .7);
			};
			/** After a word is settled the focus goes to the entry that took its place, else to the last one, else to the message. */
			const settled = (n) => {
				const last = desk.open().length - 1;
				if (last < 0 || !focusOn(list, `hear${Math.min(n, last)}`)) {
					status.tabIndex = -1;
					status.focus();
				}
			};
			function settle(g, n, text) {
				const s = desk.sheet();
				if (!s) return;
				const next = text === null ? s : write(s, g.at, g.count, text);
				if (next === s) desk.act((x) => accept(x, s.now.slice(g.at, g.at + g.count).flatMap((p) => p.first === null ? [] : [p.first])));
				else desk.act(() => next);
				typed.clear();
				settled(n);
			}
			function entry(g, n) {
				const w = desk.sheet().now[g.at].word, other = desk.second(), name = g.name && lab.inputs().names.includes(g.name) ? g.name : null, key = `${g.at} ${g.ours}`;
				const why = (r) => r === "NEAR_NAME" ? `${REASONS[r]}: ${g.name}` : REASONS[r];
				const field = h("input", {
					type: "text",
					"data-k": `type${n}`,
					autocomplete: "off",
					autocapitalize: "off",
					spellcheck: "false",
					value: typed.get(key) ?? "",
					oninput: () => {
						typed.set(key, field.value);
					}
				});
				return h("li", { class: "rv-card" }, h("p", {}, h("strong", {}, `“${g.ours}”`), ` at ${clock$1(w.from)}${w.timed === "estimated" ? ", about here" : ""}. `, g.state === "noisy" ? "Too noisy to be sure." : "Doubtful."), g.other === null || !other ? null : h("p", {}, `${desk.nameOf(other.engine)} heard: `, g.other ? h("strong", {}, `“${g.other}”`) : "nothing here"), h("p", { class: "rv-m" }, `Why: ${g.reasons.map(why).join(". ")}.`), h("div", { class: "rv-row" }, h("button", {
					type: "button",
					"data-k": `hear${n}`,
					"aria-label": `Hear “${g.ours}”`,
					onclick: () => hear(g.at, g.count)
				}, "Hear"), h("button", {
					type: "button",
					"data-k": `keep${n}`,
					onclick: () => settle(g, n, null)
				}, `Keep “${g.ours}”`), g.other === null ? null : h("button", {
					type: "button",
					"data-k": `take${n}`,
					onclick: () => settle(g, n, withStops(g.ours, g.other))
				}, g.other ? `Take “${g.other}”` : "Take it out"), name && g.count === 1 ? h("button", {
					type: "button",
					"data-k": `name${n}`,
					onclick: () => settle(g, n, withStops(g.ours, name))
				}, `Take “${name}”`) : null), h("form", {
					class: "rv-row",
					onsubmit: (e) => {
						e.preventDefault();
						if (field.value.trim()) settle(g, n, field.value);
						else field.focus();
					}
				}, h("label", { style: "flex:1 1 160px" }, "Or type it", field), h("button", {
					"data-k": `use${n}`,
					style: "align-self:end"
				}, "Use this")));
			}
			function draw() {
				const row = desk.row(), s = desk.sheet();
				body.hidden = !row;
				empty.hidden = !!row;
				if (!row || !s) {
					audio.load(null);
					of = "";
					const t = lab.transcript();
					paint(empty, nothingYet(t && !t.result.ok ? `This run gave no words: ${LAB_ERRORS[t.result.code].say} Run it again in the tab Live transcript, or choose another one.` : ""));
					return;
				}
				if (of !== row.id) {
					of = row.id;
					typed.clear();
				}
				audio.load(row.recording);
				const other = desk.second(), others = desk.others(), marks = desk.marks(), open = desk.open(), touched = s.steps.length > 0, strict = desk.strictness(), me = desk.nameOf(row.engine);
				const pick = other ? h("select", {
					"data-k": "second",
					onchange: () => desk.set({ second: pick.value })
				}, ...others.map((o) => h("option", { value: o.engine }, desk.nameOf(o.engine)))) : null;
				if (pick && other) {
					[...pick.options].forEach((o, i) => {
						o.value = others[i].engine;
					});
					pick.value = other.engine;
				}
				paint(by, h("p", {}, `Written by ${me}.`), pick ? h("label", {}, "Checked by", pick) : h("p", {}, h("strong", {}, `${REASONS.ONE_LISTENER}. `), "So no word here is called sure. Run a second engine on this recording in the tab Live transcript."), h("p", { class: "rv-m" }, "A word counts as sure only when two engines heard the same. Whisper’s own score is not trustworthy: it is as sure of words it made up as of real ones, so it changes nothing here."), desk.trusted() ? h("p", { class: "rv-m" }, `${me} gives a score of its own. A low one is a reason to look, a high one proves nothing. How good that score is has not been measured by us yet.`) : null);
				if (document.activeElement !== step) step.value = String(strict);
				step.setAttribute("aria-valuetext", `${strict} of 5, ${STEP_NAMES[strict]}`);
				stepText.textContent = `${strict} of 5, ${STEP_NAMES[strict]}. Stricter marks more words, never fewer. What another engine heard differently is always marked.`;
				const any = marks.some(isMarked), said = open.length ? `${open.length} place${open.length === 1 ? "" : "s"} to look at.` : any ? "Every marked word is settled." : other ? "Nothing is marked." : "";
				const line = desk.saving() === "failed" ? `${said} Your last change is not saved on this phone yet.` : said;
				if (status.textContent !== line) status.textContent = line;
				paint(tools, h("button", {
					type: "button",
					"data-k": "undo",
					disabled: !touched,
					onclick: () => {
						desk.act(undo);
						if (!desk.sheet()?.steps.length) settled(0);
					}
				}, "Undo"), desk.saving() === "failed" ? h("button", {
					type: "button",
					class: "rv-main",
					"data-k": "retry",
					onclick: () => desk.retry()
				}, "Save again") : null);
				paint(list, open.length ? h("ol", { "aria-label": "Doubtful words" }, ...open.map(entry)) : null, other && !open.length ? h("p", { class: "rv-m" }, "That does not prove that every word is right: two engines can make the same mistake.") : null);
				const at = new Map(open.flatMap((g) => Array.from({ length: g.count }, (_, i) => [g.at + i, g.state])));
				paint(text, h("h3", {}, "The whole text"), h("p", { class: "rv-m" }, "Tap a word to hear it. ? and a dashed line: doubtful. ≈ and a wavy line: too noisy."), h("div", {
					class: "rv-words",
					role: "group",
					"aria-label": "The whole text",
					onkeydown: (e) => walk(e, text)
				}, ...s.now.map((p, i) => {
					const state = at.get(i);
					return h("button", {
						type: "button",
						class: "rv-w",
						lang: /[\u0900-\u097F]/.test(p.word.text) ? "hi" : null,
						"data-word": i,
						"data-k": `t${i}`,
						tabindex: i ? -1 : 0,
						onclick: () => hear(i)
					}, state ? h("span", { class: `rv-doubt${state === "noisy" ? " rv-noise" : ""}` }, p.word.text) : p.word.text, state ? h("span", {
						class: "rv-sign",
						"aria-hidden": "true"
					}, state === "noisy" ? "≈" : "?") : null, state ? h("span", { class: "rv-sr" }, state === "noisy" ? " too noisy" : " doubtful") : null);
				})));
				const truth = row.truth?.trim() ? row.truth : touched ? textOf(s.now) : null, n = (other || any) && truth !== null ? howWell(marks, truth) : null, number = (id, value, what) => h("div", {}, h("dt", {}, what), h("dd", { "data-testid": id }, String(value)));
				paint(well, h("h3", {}, "How well did the marking do?"), n ? h("dl", {}, number("wrong-marked", n.wrongMarked, "wrong words that were marked"), number("wrong-missed", n.wrongMissed, "wrong words that were not marked"), number("right-marked", n.rightMarked, "right words marked for nothing")) : null, h("p", { class: "rv-m" }, !other && !any ? "There is nothing to count while only one engine listened." : !n ? "Three numbers stand here once you have corrected or kept a word: wrong words marked, wrong words not marked, right words marked for nothing." : row.truth?.trim() ? "Counted against what you typed as really said." : "Counted against your corrected text. A mistake you did not correct counts as right, so correct the whole text first."));
			}
			body.append(by, h("div", { class: "rv-card" }, h("h3", {}, "How strict"), step, stepText), tools, status, note, list, text, well, audio.element);
			host.replaceChildren(h("div", { class: "rv" }, look(), h("h2", {}, "Doubtful words"), empty, body));
			desk.on(draw);
			draw();
			again$1();
		}
	};

// admin/voice-lab/feedback/tab.ts
	const feedbackTab = {
		id: "feedback",
		name: "AI feedback",
		mount: (host) => {
			host.textContent = "Not built yet.";
		}
	};

// admin/voice-lab/hear/tab.ts
	const LOOK = `.hear ul{list-style:none;padding:0}.hear li,.hear article{border:1px solid #8888;border-radius:8px;padding:8px 12px;margin:8px 0;overflow-wrap:anywhere}.hear .answers{display:grid;gap:8px;grid-template-columns:repeat(auto-fit,minmax(min(100%,260px),1fr))}.hear p{margin:4px 0}.hear textarea,.hear select,.hear progress{width:100%;box-sizing:border-box;font:inherit}.hear button,.hear select{min-height:44px}.hear mark{background:#ffe9a8;color:#000;text-decoration:underline;text-decoration-thickness:2px}.hear fieldset{border:0;padding:0;margin:8px 0;min-width:0}.hear fieldset label{display:block;padding:8px 0}`;
	const STATE = {
		ready: "Ready",
		"needs-download": "Needs download",
		"needs-key": "Needs key",
		"not-on-this-phone": "Not on this phone"
	};
	const SOUND$1 = {
		stays: "Sound stays on this phone",
		leaves: "Sound leaves this phone",
		"may-leave": "Sound may leave this phone"
	};
	function el$1(tag, more = {}, ...inside) {
		const { aria, ...own } = more, e = Object.assign(document.createElement(tag), own);
		for (const [k, v] of Object.entries(aria ?? {})) e.setAttribute(k, v);
		e.append(...inside);
		return e;
	}
	const line = (text) => el$1("p", {}, text);
	const seconds = (ms) => `${(ms / 1e3).toFixed(1)} s`;
	const say$1 = (code) => LAB_ERRORS[code].say;
	const bits = (l) => l.flatMap((b) => [b.same ? b.text : el$1("mark", {}, b.text), " "]);
	/** An engine that breaks is a failed run, never a broken page. */
	const safely = async (go) => {
		try {
			return await go();
		} catch {
			return {
				ok: false,
				code: "PROVIDER"
			};
		}
	};
	const SILENCE = (() => {
		const b = /* @__PURE__ */ new Uint8Array(3244), v = new DataView(b.buffer);
		[..."RIFF    WAVEfmt "].forEach((c, i) => {
			b[i] = c.charCodeAt(0);
		});
		v.setUint32(4, 3236, true);
		v.setUint32(16, 16, true);
		v.setUint16(20, 1, true);
		v.setUint16(22, 1, true);
		v.setUint32(24, LAB.rate, true);
		v.setUint32(28, LAB.rate * 2, true);
		v.setUint16(32, 2, true);
		v.setUint16(34, 16, true);
		[..."data"].forEach((c, i) => {
			b[36 + i] = c.charCodeAt(0);
		});
		v.setUint32(40, 3200, true);
		return b;
	})();
	function wordsTab(parts) {
		let refresh = () => {};
		return {
			id: "live",
			name: "Live transcript",
			show: () => refresh(),
			mount(host, lab) {
				let shown = [], recordings = [], running = null, talk = null;
				const rows = /* @__PURE__ */ new Map();
				const keepRow = (recording, engine, result, live = false) => ({
					live,
					id: crypto.randomUUID(),
					at: (/* @__PURE__ */ new Date()).toISOString(),
					recording,
					engine,
					result,
					truth: truth.value.trim() || null,
					corrected: null,
					changed: 0,
					marked: [],
					is: null,
					note: ""
				});
				const store = async (row) => {
					try {
						await lab.store.put("transcripts", row);
					} catch {
						note.textContent = say$1("NO_ROOM");
					}
				};
				const list = el$1("ul"), missing = el$1("p", { aria: { role: "status" } }), note = el$1("p", { aria: { role: "status" } });
				const liveEngine = el$1("select", { id: "hear-live" }), warn = line(""), start = el$1("button", { type: "button" }, "Start talking"), stopTalk = el$1("button", {
					type: "button",
					hidden: true
				}, "Stop"), liveWords = el$1("p"), liveNote = el$1("p", { aria: { role: "status" } }), pair = el$1("div", { className: "answers" });
				liveWords.dataset.testid = "live-words";
				const which = el$1("select", { id: "hear-recording" }), choices = el$1("fieldset", { aria: {
					role: "group",
					"aria-label": "Engines to compare"
				} }), run = el$1("button", { type: "button" }, "Run all"), stopAll = el$1("button", {
					type: "button",
					hidden: true
				}, "Stop all"), truth = el$1("textarea", {
					id: "hear-truth",
					rows: 3
				}), none = line("No recording yet. Make one in the Recording tab or talk above."), answers = el$1("div", { className: "answers" });
				host.replaceChildren(el$1("div", { className: "hear" }, el$1("style", {}, LOOK), el$1("h2", {}, "Engines"), missing, list, el$1("h2", {}, "Words while you talk"), el$1("label", { htmlFor: "hear-live" }, "Engine for live words"), liveEngine, warn, start, stopTalk, liveNote, liveWords, pair, el$1("h2", {}, "One recording, several engines"), none, el$1("label", { htmlFor: "hear-recording" }, "Recording"), which, choices, run, stopAll, note, el$1("label", { htmlFor: "hear-truth" }, "What was really said"), truth, line("Type it to see wrong words. The same sound in another spelling or other letters counts as right."), answers));
				const buttons = () => {
					const live = shown.find((s) => s.transcriber.option.id === liveEngine.value);
					run.disabled = !!running || !!talk || !recordings.length;
					stopAll.hidden = !running;
					start.disabled = !!talk || !!running || !parts.keep || !live;
					stopTalk.hidden = !talk;
					none.hidden = !!recordings.length;
					warn.textContent = !parts.keep ? "Live words come with the Recording tab." : !live ? "No engine can write live words here yet. Download Shruti first." : live.transcriber.option.sound === "stays" ? `${SOUND$1.stays}.` : `${SOUND$1[live.transcriber.option.sound]}: ${live.transcriber.option.name} decides where it is turned into words. Recording at the same time may fail.`;
				};
				const card = ({ transcriber: t, status }) => {
					const o = t.option, name = el$1("h3", { id: `hear-${o.id}` }, o.name), left = o.service && lab.left()?.[o.service], c = el$1("li", { aria: { "aria-labelledby": name.id } }, name, line(`${STATE[status.state]}${status.why ? `. ${status.why}` : ""}`), line(`${SOUND$1[o.sound]}. ${o.cost}. ${o.limit}`));
					if (typeof left === "number") c.append(line(`${left} of ${LAB.usesPerDay} left today`));
					c.append(line(o.live ? "Writes words while you talk." : "Words come after Stop."), line(o.scoreTrusted ? "Says how sure it is of each word. Not measured by us yet." : "Its own sureness is not trusted."));
					if (status.state === "needs-download") {
						const b = el$1("button", { type: "button" }, `Download ${megabytes(o.download ?? 0)}`), stop = el$1("button", {
							type: "button",
							hidden: true
						}, "Stop download"), bar = el$1("progress", {
							max: 1,
							value: 0,
							hidden: true,
							aria: { "aria-label": `Download of ${o.name}` }
						}), told = el$1("p", { aria: { role: "status" } });
						b.onclick = async () => {
							if (b.disabled) return;
							const halt = new AbortController();
							stop.onclick = () => halt.abort();
							b.disabled = true;
							bar.hidden = stop.hidden = false;
							told.textContent = "";
							const r = await safely(() => t.run({
								sound: SILENCE,
								language: "auto",
								names: []
							}, {
								signal: halt.signal,
								progress: (p) => {
									bar.value = p;
								}
							}));
							bar.hidden = stop.hidden = true;
							b.disabled = false;
							if (r.ok || r.code === "NO_SPEECH") await load();
							else told.textContent = say$1(r.code);
						};
						c.append(b, stop, bar, told);
					}
					return c;
				};
				const options = (s, all) => {
					const now = s.value;
					s.replaceChildren(...all.map(([value, text]) => el$1("option", { value }, text)));
					if (all.some(([v]) => v === now)) s.value = now;
				};
				const paintRecordings = async () => {
					try {
						recordings = (await lab.store.all("recordings")).filter((r) => r.whole);
					} catch {
						recordings = [];
					}
					options(which, recordings.map((r) => [r.id, new Date(r.at).toLocaleString()]));
					buttons();
				};
				const load = async () => {
					const all = await parts.engines(lab);
					shown = await Promise.all(all.list.map(async (transcriber) => ({
						transcriber,
						status: await transcriber.status()
					})));
					missing.textContent = all.cloud ? `The cloud engines are missing: ${say$1(all.cloud.code)}` : "";
					list.replaceChildren(...shown.map(card));
					options(liveEngine, shown.filter((s) => s.transcriber.option.live && s.status.state === "ready").map((s) => [s.transcriber.option.id, s.transcriber.option.name]));
					const before = new Map([...choices.querySelectorAll("input")].map((i) => [i.value, i.checked]));
					choices.replaceChildren(...shown.map(({ transcriber: t, status }) => {
						const can = status.state === "ready" && t.option.place !== "browser";
						return el$1("label", {}, el$1("input", {
							type: "checkbox",
							value: t.option.id,
							disabled: !can,
							checked: can && (before.get(t.option.id) ?? true)
						}), ` ${t.option.name}${can ? "" : ` (${t.option.place === "browser" ? "microphone only, cannot hear a recording" : STATE[status.state].toLowerCase()})`}`);
					}));
					buttons();
				};
				const numbers = (r) => {
					const m = measure(truth.value, r.text, lab.inputs().names);
					return m ? [
						`${m.percent}% wrong words (${m.wrong} of ${m.words})`,
						...m.names ? [`Names right: ${m.names.right} of ${m.names.said}`] : [],
						`Words nobody said: ${m.invented.join(", ") || "none"}`
					] : [];
				};
				const column = (t, recording, sound, halt) => {
					const o = t.option, name = el$1("h3", { id: `hear-a-${o.id}` }, o.name), body = el$1("div", { aria: { role: "status" } }, line("Listening…")), a = el$1("article", { aria: { "aria-labelledby": name.id } }, name, body);
					const go = async () => {
						const r = await safely(() => t.run({
							sound,
							language: lab.inputs().language,
							names: lab.inputs().names
						}, {
							signal: halt.signal,
							progress: (p) => {
								if (p < 1) body.replaceChildren(line(`Getting ready: ${Math.round(p * 100)}%`));
								else body.replaceChildren(line("Listening…"));
							}
						})), row = keepRow(recording, o.id, r);
						const paint = () => {
							if (!r.ok) return body.replaceChildren(line(say$1(r.code)));
							const samples = samplesOf$1(sound), holes = samples ? unheard(samples, r.words) : [];
							body.replaceChildren(line(r.text), line(`Took ${seconds(r.ms)}`), ...numbers(r).map(line), ...holes.map((h) => line(`There was sound but no word from second ${Math.round(h.from)} to ${Math.round(h.to)}.`)));
						};
						paint();
						rows.set(row.id, {
							row,
							paint
						});
						await store(row);
					};
					return {
						a,
						go
					};
				};
				run.onclick = async () => {
					if (running || talk) return;
					const halt = running = new AbortController(), recording = which.value, picked = [...choices.querySelectorAll("input")].filter((i) => i.checked && !i.disabled).map((i) => i.value), use = shown.filter((s) => picked.includes(s.transcriber.option.id));
					buttons();
					note.textContent = use.length ? "" : "Choose at least one engine.";
					rows.clear();
					answers.replaceChildren();
					try {
						if (use.length) {
							const sound = await lab.store.sound(recording), all = use.map((s) => column(s.transcriber, recording, sound, halt));
							answers.replaceChildren(...all.map((c) => c.a));
							await Promise.all(all.map((c) => c.go()));
						}
					} catch {
						note.textContent = "This recording could not be read.";
					} finally {
						running = null;
						buttons();
						load();
					}
				};
				stopAll.onclick = () => running?.abort();
				which.onchange = () => {
					if (!running) {
						rows.clear();
						answers.replaceChildren();
						truth.value = "";
					}
				};
				truth.oninput = () => rows.forEach((r) => r.paint());
				truth.onchange = () => {
					for (const r of rows.values()) {
						r.row = {
							...r.row,
							truth: truth.value.trim() || null
						};
						store(r.row);
					}
				};
				liveEngine.onchange = buttons;
				start.onclick = async () => {
					const t = shown.find((s) => s.transcriber.option.id === liveEngine.value)?.transcriber, keep = parts.keep;
					if (talk || running || !t?.live || !keep) return;
					const halt = new AbortController();
					let stop = () => {};
					const pressed = new Promise((r) => {
						stop = r;
					});
					talk = { stop };
					buttons();
					liveNote.textContent = "Getting ready…";
					liveWords.textContent = "";
					pair.replaceChildren();
					let hearing = null;
					try {
						const { names, language } = lab.inputs(), l = await safely(() => t.live({
							names,
							language
						}, (w) => {
							liveWords.textContent = w.text;
						}, { signal: halt.signal }));
						if (!l.ok) {
							liveNote.textContent = say$1(l.code);
							return;
						}
						hearing = l.hearing;
						const recorder = parts.recorders[0], k = recorder ? await safely(() => keep(lab, recorder, {
							heard: (p) => hearing?.feed(p),
							ended: stop
						}, halt.signal)) : null;
						if (!k?.ok && t.option.place !== "browser") {
							liveNote.textContent = say$1(k ? k.code : "NOT_HERE");
							hearing.cancel();
							return;
						}
						liveNote.textContent = k?.ok ? "Talk now." : "Talk now. This talk is not being recorded.";
						await pressed;
						liveNote.textContent = "Finishing…";
						const kept = k?.ok ? await k.stop() : null, live = await hearing.finish();
						hearing = null;
						if (kept) await store(keepRow(kept.id, t.option.id, live, true));
						if (!live.ok) {
							liveNote.textContent = say$1(live.code);
							return;
						}
						liveWords.textContent = "";
						liveNote.textContent = `${live.firstMs === null ? "Time to the first word: not known" : `First word after ${seconds(live.firstMs)}`}. ${live.lagMs === null ? "This engine does not say how far it was behind" : `Usually ${seconds(live.lagMs)} behind`}.`;
						const again = kept && t.option.place !== "browser" ? await safely(async () => t.run({
							sound: await lab.store.sound(kept.id),
							names,
							language
						}, { signal: halt.signal })) : null;
						if (again && kept) await store(keepRow(kept.id, t.option.id, again));
						const d = differences(live.text, again?.ok ? again.text : live.text), side = (label, ...inside) => el$1("section", { aria: { "aria-label": label } }, el$1("h3", {}, label), el$1("p", {}, ...inside));
						pair.replaceChildren(side("While talking", ...bits(d.left)), side("Final", ...again?.ok ? bits(d.right) : [again ? say$1(again.code) : "This engine cannot hear the recording again, so its live words are its final words."]), line("Underlined words differ."));
					} catch {
						hearing?.cancel();
						liveNote.textContent = say$1("PROVIDER");
					} finally {
						talk = null;
						await paintRecordings();
					}
				};
				stopTalk.onclick = () => talk?.stop();
				refresh = () => {
					if (!running && !talk) load();
					paintRecordings();
				};
				lab.changed(() => {
					if (!running && !talk) paintRecordings();
				});
				refresh();
			}
		};
	}
	const liveTab = wordsTab({
		engines: allEngines,
		recorders: [],
		keep: null
	});

// admin/voice-lab/ui.ts
	function el(tag, text, cls) {
		const e = document.createElement(tag);
		if (text !== void 0 && text !== null) e.textContent = text;
		if (cls) e.className = cls;
		return e;
	}
	function add(to, ...parts) {
		for (const p of parts) if (p) to.append(p);
		return to;
	}
	/** `quiet`: the second choice beside a main button. */
	function button(text, onclick, quiet = false) {
		const b = el("button", text, quiet ? "btn q" : "btn");
		b.type = "button";
		b.onclick = onclick;
		return b;
	}
	/** A box with a heading. */
	function card(title, ...parts) {
		return add(el("article", null, "card"), title ? el("h3", title) : null, ...parts);
	}
	/** A field with its name above and room for a fault below: `fault(text)` marks it and is read out, `fault('')` takes it away. */
	function field(name, input, hint = "") {
		const id = input.id ||= `f-${newId()}`, bad = el("span", "", "err");
		bad.id = `${id}-bad`;
		bad.setAttribute("role", "alert");
		const note = hint ? el("span", hint, "m") : null;
		if (note) note.id = `${id}-note`;
		const label = el("label", name);
		label.htmlFor = id;
		const about = (t) => {
			const ids = [note?.id, t && bad.id].filter(Boolean).join(" ");
			if (ids) input.setAttribute("aria-describedby", ids);
			else input.removeAttribute("aria-describedby");
		};
		about("");
		return {
			box: add(el("div", null, "field"), label, note, input, bad),
			input,
			fault(t) {
				bad.textContent = t;
				if (t) input.setAttribute("aria-invalid", "true");
				else input.removeAttribute("aria-invalid");
				about(t);
			}
		};
	}
	function choice(options, value) {
		const s = el("select");
		for (const [v, t] of options) {
			const o = el("option", t);
			o.value = v;
			add(s, o);
		}
		if (value !== void 0) s.value = value;
		return s;
	}
	const SERVICE_NAMES = {
		cloudflare: "Cloudflare",
		groq: "Groq",
		sarvam: "Sarvam"
	};
	const STATES = {
		ready: "✓ Ready",
		"needs-download": "↓ Needs download",
		"needs-key": "! Needs key",
		"not-on-this-phone": "✕ Not on this phone"
	};
	const SOUND = {
		stays: "Sound stays on this phone",
		leaves: "Sound leaves this phone",
		"may-leave": "Sound may leave this phone"
	};
	const statusLabel = (s) => {
		const t = el("span", STATES[s.state], "tag");
		t.dataset.state = s.state;
		return t;
	};
	/** The browser's own player for a WAV. `free` gives the memory back. */
	function player(sound, name) {
		const url = URL.createObjectURL(new Blob([sound], { type: "audio/wav" })), a = el("audio");
		a.controls = true;
		a.preload = "metadata";
		a.src = url;
		a.setAttribute("aria-label", name);
		return {
			audio: a,
			free() {
				a.pause();
				a.removeAttribute("src");
				URL.revokeObjectURL(url);
			}
		};
	}
	/** 0:07, 2:31. */
	const clock = (seconds) => {
		const s = Math.max(0, Math.floor(seconds + 1e-6));
		return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
	};
	/** 30 Dec, 14:05, in the time of this device. */
	const when = (iso) => new Date(iso).toLocaleString("en-GB", {
		day: "numeric",
		month: "short",
		hour: "2-digit",
		minute: "2-digit"
	});
	const newId = () => crypto.randomUUID();
	/** Asks once before something is deleted. */
	const sure = (question) => window.confirm(question);
	/** Rules for one tab only; the shared look stands in voice.html. */
	function style(css) {
		add(document.head, el("style", css));
	}

// admin/voice-lab/inputs.ts
	const PLACE$1 = "voice-lab-inputs";
	const LANGUAGES = [
		["auto", "Auto"],
		["en", "English"],
		["hi", "Hindi"],
		["hinglish", "Hinglish"]
	];
	const NONE$1 = {
		subject: "",
		className: "",
		ages: "",
		names: [],
		skills: [],
		language: "auto"
	};
	/** A list typed with commas or one to a line; twice the same counts once. */
	const listed = (t) => {
		const seen = /* @__PURE__ */ new Set();
		return t.split(/[,;\n،]/).map((x) => x.trim().replace(/\s+/g, " ")).filter((x) => {
			const k = x.toLowerCase();
			return !!x && !seen.has(k) && !!seen.add(k);
		});
	};
	/** What is wrong with each field, in words; empty: nothing. */
	function faultsOf(t) {
		const line = (x) => x.trim().length > LAB.inputLetters ? `At most ${LAB.inputLetters} letters.` : "", names = listed(t.names), skills = listed(t.skills);
		return {
			subject: line(t.subject),
			className: line(t.className),
			ages: line(t.ages),
			names: names.length > LAB.names ? `At most ${LAB.names} names. There are ${names.length}.` : names.some((n) => n.length > LAB.nameLetters) ? `At most ${LAB.nameLetters} letters for one name.` : "",
			skills: skills.length > LAB.skills ? `At most ${LAB.skills} skills. There are ${skills.length}.` : skills.some((s) => s.length > LAB.inputLetters) ? `At most ${LAB.inputLetters} letters for one skill.` : ""
		};
	}
	function kept(keep) {
		try {
			const j = JSON.parse(keep.getItem(PLACE$1) ?? "null");
			if (!j || typeof j !== "object") return null;
			const s = (x) => typeof x === "string" ? x.slice(0, LAB.inputLetters) : "", l = (x, most, letters) => Array.isArray(x) ? x.filter((y) => typeof y === "string" && !!y && y.length <= letters).slice(0, most) : [];
			return {
				subject: s(j.subject),
				className: s(j.className),
				ages: s(j.ages),
				names: l(j.names, LAB.names, LAB.nameLetters),
				skills: l(j.skills, LAB.skills, LAB.inputLetters),
				language: LANGUAGES.some(([v]) => v === j.language) ? j.language : "auto"
			};
		} catch {
			return null;
		}
	}
	const count = (n, one) => `${n} ${one}${n === 1 ? "" : "s"}`;
	const short = (i) => [
		i.subject,
		i.className,
		i.ages && `ages ${i.ages}`,
		count(i.names.length, "name"),
		count(i.skills.length, "skill"),
		LANGUAGES.find(([v]) => v === i.language)[1]
	].filter(Boolean).join(" · ");
	/** The box at the top. A field with a fault is not taken over; the last good value stays in use. */
	function mountInputs(host, keep, changed) {
		let now = kept(keep) ?? { ...NONE$1 };
		host.open = !kept(keep);
		const line = el("span", "", "m");
		const text = (tag) => {
			const i = el(tag);
			if (i instanceof HTMLInputElement) i.type = "text";
			else i.rows = 2;
			i.autocomplete = "off";
			return i;
		};
		const f = {
			subject: field("Subject", text("input"), "For example: Gymnastics"),
			className: field("Class", text("input")),
			ages: field("Age group", text("input"), "For example: 5 to 7"),
			names: field("Children’s names, invented", text("textarea"), "Put a comma between them. Never a real child."),
			skills: field("Skills", text("textarea"), "Put a comma between them.")
		};
		const language = field("Language spoken", choice(LANGUAGES, now.language)), keys = Object.keys(f);
		const fill = () => {
			f.subject.input.value = now.subject;
			f.className.input.value = now.className;
			f.ages.input.value = now.ages;
			f.names.input.value = now.names.join(", ");
			f.skills.input.value = now.skills.join(", ");
			language.input.value = now.language;
			line.textContent = short(now);
		};
		const read = () => {
			const t = Object.fromEntries(keys.map((k) => [k, f[k].input.value])), bad = faultsOf(t), next = { ...now };
			for (const k of keys) f[k].fault(bad[k]);
			if (!bad.subject) next.subject = t.subject.trim();
			if (!bad.className) next.className = t.className.trim();
			if (!bad.ages) next.ages = t.ages.trim();
			if (!bad.names) next.names = listed(t.names);
			if (!bad.skills) next.skills = listed(t.skills);
			next.language = language.input.value;
			now = next;
			try {
				keep.setItem(PLACE$1, JSON.stringify(now));
			} catch {}
			line.textContent = short(now);
			changed();
			return keys.every((k) => !bad[k]);
		};
		const summary = add(el("summary"), el("b", "My inputs "), line), body = add(el("div", null, "fields"), ...keys.map((k) => f[k].box), language.box, el("p", "They stay on this device. An AI gets them with the names hidden.", "m"), button("Done", () => {
			if (read()) {
				host.open = false;
				summary.focus();
			}
		}));
		host.textContent = "";
		add(host, summary, body);
		fill();
		for (const k of keys) f[k].input.oninput = read;
		language.input.onchange = read;
		return {
			now: () => ({
				...now,
				names: [...now.names],
				skills: [...now.skills]
			}),
			forget() {
				now = { ...NONE$1 };
				try {
					keep.removeItem(PLACE$1);
				} catch {}
				fill();
				for (const k of keys) f[k].fault("");
				changed();
			}
		};
	}

// admin/voice-lab/record/quality.ts
	const FLOOR = -100;
	const QUIET = -45;
	const LOUD = -35;
	const PART = LAB.rate / 20;
	const FULL$1 = 32100;
	const dbOf = (s, from = 0, to = s.length) => {
		let sum = 0;
		for (let i = from; i < to; i++) sum += s[i] * s[i];
		return to > from && sum ? Math.max(FLOOR, 10 * Math.log10(sum / (to - from) / 32768 ** 2)) : FLOOR;
	};
	/** 0 (silence, or below -60 dB) to 1 (full). */
	const loudness = (s) => Math.max(0, Math.min(1, (dbOf(s) + 60) / 60));
	/** Give it every level with its second. It speaks only after 2 whole seconds, and stops as soon as the reason is gone. After a pause take a new one. */
	function advice() {
		const seen = [];
		let since = null;
		return (level, at) => {
			since ??= at;
			seen.push({
				level,
				at
			});
			while (seen.length && seen[0].at < at - 2) seen.shift();
			if (at - since < 2 - 1e-6) return "";
			const all = seen.map((s) => s.level).sort((a, b) => a - b), most = all.at(-1), least = all[0];
			return most < .35 ? "quiet" : least > .42 && most - least < .3 ? "noisy" : "";
		};
	}
	const middle = (list, part) => {
		const s = [...list].sort((a, b) => a - b);
		return s.length ? s[Math.min(s.length - 1, Math.floor(s.length * part))] : FLOOR;
	};
	function qualityOf(samples, more) {
		const parts = [], seconds = [];
		let clipped = 0;
		for (let i = 0; i < samples.length; i += PART) {
			const to = Math.min(samples.length, i + PART);
			let top = 0;
			for (let k = i; k < to; k++) if (Math.abs(samples[k]) >= FULL$1) top++;
			if (top >= 3) clipped++;
			parts.push(dbOf(samples, i, to));
		}
		for (let i = 0; i < parts.length; i += 20) {
			const s = parts.slice(i, i + 20);
			if (s.length >= 10 || !i) seconds.push({
				loudest: Math.max(...s),
				quietest: Math.min(...s)
			});
		}
		const quiet = seconds.map((s) => s.loudest < QUIET), still = quiet.filter((q, i) => q && (quiet[i - 1] || quiet[i + 1] || seconds.length === 1)).length, round = (x) => Math.round(x * 10) / 10;
		return {
			seconds: samples.length / LAB.rate,
			missing: round(more.missing),
			tooQuiet: seconds.length ? still / seconds.length : 0,
			tooLoud: parts.length ? clipped / parts.length : 0,
			noise: round(middle(parts, .1)),
			speech: round(middle(parts, .9)),
			loudAt: seconds.flatMap((s, i) => s.quietest > LOUD ? [i] : []),
			asked: more.asked,
			on: more.on
		};
	}

// admin/voice-lab/record/microphone.ts
	const TAP = "/admin/voice/tap.js";
	const PIECE = LAB.pieceSeconds * LAB.rate;
	const GONE = 2e3;
	const JITTER = .25;
	let context = null;
	let loading = null;
	const hasMicrophone = () => typeof AudioContext === "function" && typeof AudioWorkletNode === "function" && typeof navigator.mediaDevices?.getUserMedia === "function";
	/** Loads the tap once; called when the tab opens, so that recording works without a connection afterwards. One AudioContext for the life of the page: phones allow only a few. */
	function prepare() {
		if (!hasMicrophone()) return Promise.resolve("NOT_HERE");
		return loading ??= (async () => {
			context ??= new AudioContext();
			await context.audioWorklet.addModule(TAP);
			return null;
		})().catch((e) => {
			console.warn(e);
			loading = null;
			return navigator.onLine === false ? "OFFLINE" : "NOT_HERE";
		});
	}
	const NONE = [
		"NotFoundError",
		"DevicesNotFoundError",
		"OverconstrainedError"
	];
	/** `want`: what is asked of the phone, exactly as given. */
	async function openMicrophone(want, asked, input, signal) {
		const loaded = prepare(), ctx = context;
		ctx?.resume().catch(() => void 0);
		const fault = await loaded;
		if (fault || !ctx) return {
			ok: false,
			code: fault ?? "NOT_HERE"
		};
		const rest = () => {
			ctx.suspend().catch(() => void 0);
		};
		let stream;
		try {
			if (signal.aborted) throw new Error("left");
			stream = await navigator.mediaDevices.getUserMedia({ audio: want });
		} catch (e) {
			rest();
			return {
				ok: false,
				code: signal.aborted ? "STOPPED" : NONE.includes(e.name) ? "MIC_NONE" : "MIC_REFUSED"
			};
		}
		const track = stream.getAudioTracks()[0], back = () => {
			stream.getTracks().forEach((t) => t.stop());
			rest();
		};
		if (signal.aborted || !track) {
			back();
			return {
				ok: false,
				code: signal.aborted ? "STOPPED" : "MIC_NONE"
			};
		}
		let source, tap;
		try {
			source = ctx.createMediaStreamSource(stream);
			tap = new AudioWorkletNode(ctx, "voice-lab-tap", {
				numberOfInputs: 1,
				numberOfOutputs: 1,
				channelCount: 1,
				channelCountMode: "explicit",
				channelInterpretation: "speakers"
			});
		} catch (e) {
			console.error(e);
			back();
			return {
				ok: false,
				code: "NOT_HERE"
			};
		}
		/** Samples heard; `written`: handed over as pieces. */ let heard = 0, written = 0, row = [], since = null, ran = 0, paused = false;
		let last = Date.now(), tried = null, mutedAt = null, ending = null, drained, lock = null, thrown = false;
		const empty = new Promise((r) => {
			drained = r;
		});
		/** Writes what is open at once, however short. */
		const flush = () => {
			const n = heard - written;
			if (!n) return;
			const all = new Int16Array(n);
			let i = 0;
			for (const b of row) {
				all.set(b, i);
				i += b.length;
			}
			const at = written / LAB.rate;
			row = [];
			written = heard;
			input.piece({
				at,
				samples: all
			});
		};
		tap.port.onmessage = (e) => {
			if (!e.data) return drained();
			if (thrown) return;
			const block = e.data, at = heard / LAB.rate;
			last = Date.now();
			tried = null;
			if (!paused && !ending) since ??= last - block.length / LAB.rate * 1e3;
			heard += block.length;
			row.push(block);
			input.hear?.({
				at,
				samples: block
			});
			if (!ending) input.level(loudness(block));
			if (heard - written >= PIECE) flush();
		};
		const tell = (what) => tap.port.postMessage(what), halt = () => {
			if (since !== null) ran += Date.now() - since;
			since = null;
		};
		const awake = async () => {
			if (ending || document.hidden || lock) return;
			try {
				const l = await navigator.wakeLock?.request("screen") ?? null;
				if (ending) l?.release();
				else lock = l;
			} catch {}
		};
		const wake = () => {
			tried = Date.now();
			ctx.resume().catch(() => void 0);
		};
		const gone = () => {
			if (!ending) finish().then(() => {
				if (!thrown) input.ended();
			});
		};
		const seen = () => {
			mutedAt = null;
			if (document.hidden) {
				lock?.release().catch(() => void 0);
				lock = null;
				flush();
				return;
			}
			awake();
			last = Date.now();
			if (ctx.state !== "running") wake();
		};
		const watch = setInterval(() => {
			if (document.hidden) {
				mutedAt = null;
				return;
			}
			const now = Date.now();
			if (track.muted) {
				mutedAt ??= now;
				if (now - mutedAt >= GONE) return gone();
			} else mutedAt = null;
			if (paused) return;
			if (tried !== null) {
				if (now - tried >= GONE) gone();
			} else if (now - last >= GONE) {
				flush();
				wake();
			}
		}, 250);
		const state = () => {
			if (ctx.state !== "running") flush();
		};
		const let_go = () => {
			clearInterval(watch);
			document.removeEventListener("visibilitychange", seen);
			window.removeEventListener("pagehide", flush);
			ctx.removeEventListener("statechange", state);
			track.removeEventListener("ended", gone);
			source.disconnect();
			tap.disconnect();
			tap.port.onmessage = null;
			back();
			lock?.release().catch(() => void 0);
			lock = null;
		};
		function finish() {
			return ending ??= (async () => {
				halt();
				flush();
				tell("end");
				await Promise.race([empty, new Promise((r) => setTimeout(r, 500))]);
				flush();
				let_go();
				const seconds = heard / LAB.rate, hole = ran / 1e3 - seconds;
				return {
					seconds,
					missing: hole > JITTER ? hole : 0
				};
			})();
		}
		document.addEventListener("visibilitychange", seen);
		window.addEventListener("pagehide", flush);
		ctx.addEventListener("statechange", state);
		track.addEventListener("ended", gone);
		source.connect(tap);
		tap.connect(ctx.destination);
		ctx.resume().catch(() => void 0);
		awake();
		const is = track.getSettings(), says = (k) => typeof is[k] === "boolean" ? is[k] : null;
		return {
			ok: true,
			recording: {
				asked,
				on: {
					voiceIsolation: says("voiceIsolation"),
					noiseSuppression: says("noiseSuppression"),
					autoGainControl: says("autoGainControl"),
					echoCancellation: says("echoCancellation")
				},
				pause() {
					if (paused || ending) return;
					paused = true;
					halt();
					tell("pause");
				},
				resume() {
					if (!paused || ending) return;
					paused = false;
					last = Date.now();
					tried = null;
					since = last;
					tell("resume");
					if (ctx.state !== "running") wake();
				},
				seconds: () => heard / LAB.rate,
				stop: finish,
				cancel() {
					thrown = true;
					if (!ending) finish();
				}
			}
		};
	}

// admin/voice-lab/record/kind.ts
	const NOT_SAID = {
		voiceIsolation: null,
		noiseSuppression: null,
		autoGainControl: null,
		echoCancellation: null
	};
	const all = (on) => ({
		voiceIsolation: on,
		noiseSuppression: on,
		autoGainControl: on,
		echoCancellation: on
	});
	/** Whether this browser lets a page switch one of these. */
	const canSwitch = (...what) => {
		const s = navigator.mediaDevices?.getSupportedConstraints?.() ?? {};
		return what.some((w) => s[w]);
	};
	/** `asked` null: nothing is asked for. `cannot`: why not on this phone, or empty. */
	function recorderOf(id, name, does, asked, cannot = () => "") {
		const status = async () => {
			const why = hasMicrophone() ? cannot() : "This browser gives a page no way to record.";
			return why ? {
				state: "not-on-this-phone",
				why
			} : {
				state: "ready",
				why: ""
			};
		};
		return {
			does,
			status,
			option: {
				id,
				kind: "recorder",
				name,
				place: "phone",
				service: null,
				sound: "stays",
				cost: "Free",
				limit: `No daily limit, up to ${LAB.seconds / 60} minutes each`,
				maker: "https://github.com/appsworld2027/Parent-plus-",
				licence: "Our own",
				scoreTrusted: false,
				live: false
			},
			run: async (input, how) => hasMicrophone() && !cannot() ? openMicrophone(asked ? { ...asked } : true, asked ?? NOT_SAID, input, how.signal) : {
				ok: false,
				code: "NOT_HERE"
			}
		};
	}

// admin/voice-lab/record/focus.ts
	const focus = recorderOf("focus", "Voice focus", "Asks the phone to bring out the voice, quieten the noise and even out the level.", all(true), () => canSwitch("voiceIsolation", "noiseSuppression") ? "" : "This browser cannot quieten noise.");

// admin/voice-lab/record/raw.ts
	const raw = recorderOf("raw", "Raw", "Asks the phone to change nothing: the sound as the microphone hears it.", all(false), () => canSwitch("noiseSuppression", "autoGainControl", "echoCancellation") ? "" : "This browser cannot switch its own processing off.");

// admin/voice-lab/record/standard.ts
	const standard = recorderOf("standard", "Standard", "Leaves everything to the phone, as the coach app does.", null);

// admin/voice-lab/record/list.ts
	const recorders = [
		standard,
		focus,
		raw
	];

// admin/voice-lab/wav.ts
	function toWav(samples) {
		const out = new Uint8Array(44 + samples.length * 2), v = new DataView(out.buffer), word = (at, t) => {
			for (let i = 0; i < t.length; i++) out[at + i] = t.charCodeAt(i);
		};
		word(0, "RIFF");
		v.setUint32(4, 36 + samples.length * 2, true);
		word(8, "WAVEfmt ");
		v.setUint32(16, 16, true);
		v.setUint16(20, 1, true);
		v.setUint16(22, 1, true);
		v.setUint32(24, LAB.rate, true);
		v.setUint32(28, LAB.rate * 2, true);
		v.setUint16(32, 2, true);
		v.setUint16(34, 16, true);
		word(36, "data");
		v.setUint32(40, samples.length * 2, true);
		for (let i = 0; i < samples.length; i++) v.setInt16(44 + i * 2, samples[i], true);
		return out;
	}
	/** The samples of a WAV made by toWav. */
	const samplesOf = (wav) => new Int16Array(wav.slice(44, 44 + (wav.length - 44 & -2)).buffer);

// admin/voice-lab/store.ts
/** A failure with its word of LAB_ERRORS. */
	var LabFault = class extends Error {
		code;
		constructor(code) {
			super(code);
			this.code = code;
			this.name = "LabFault";
		}
	};
	const TABLES = [
		"recordings",
		"transcripts",
		"feedback",
		"pieces"
	];
	const got = (q) => new Promise((ok, no) => {
		q.onsuccess = () => ok(q.result);
		q.onerror = () => no(q.error);
	});
	const piecesOf = (id) => IDBKeyRange.bound([id, 0], [id, Infinity]);
	function openStore(name = "voice-lab", idb = indexedDB) {
		let opening = null;
		const db = () => opening ??= new Promise((ok, no) => {
			const q = idb.open(name, 1);
			q.onupgradeneeded = () => {
				const d = q.result;
				d.createObjectStore("recordings", { keyPath: "id" });
				d.createObjectStore("transcripts", { keyPath: "id" }).createIndex("of", "recording");
				d.createObjectStore("feedback", { keyPath: "id" }).createIndex("of", "transcript");
				d.createObjectStore("pieces", { keyPath: ["recording", "n"] });
			};
			q.onsuccess = () => {
				const d = q.result;
				d.onversionchange = () => {
					d.close();
					opening = null;
				};
				d.onclose = () => {
					opening = null;
				};
				ok(d);
			};
			q.onerror = () => {
				opening = null;
				no(q.error);
			};
		});
		/** One step that is done whole or not at all. The promise ends when it is really written. */
		async function step(mode, names, run) {
			const start = async () => {
				const d = await db();
				try {
					return d.transaction(names, mode);
				} catch (e) {
					if (e.name !== "InvalidStateError") throw e;
					opening = null;
					return (await db()).transaction(names, mode);
				}
			};
			const t = await start(), done = new Promise((ok, no) => {
				t.oncomplete = () => ok();
				t.onabort = t.onerror = () => no(t.error);
			});
			try {
				return (await Promise.all([run((n) => t.objectStore(n)).catch((e) => {
					try {
						t.abort();
					} catch {}
					throw e;
				}), done]))[0];
			} catch (e) {
				if (e?.name === "QuotaExceededError" || t.error?.name === "QuotaExceededError") throw new LabFault("NO_ROOM");
				throw e;
			}
		}
		const dropFeedback = async (at, transcript) => {
			for (const k of await got(at("feedback").index("of").getAllKeys(transcript))) at("feedback").delete(k);
		};
		const rows = (id) => step("readonly", ["pieces"], (at) => got(at("pieces").getAll(piecesOf(id))));
		return {
			put: (table, row) => step("readwrite", [
				"recordings",
				"transcripts",
				"feedback"
			], async (at) => {
				const of = table === "transcripts" ? at("recordings").getKey(row.recording) : table === "feedback" ? at("transcripts").getKey(row.transcript) : null;
				if (of && await got(of) === void 0) return;
				await got(at(table).put(row));
			}),
			get: (table, id) => step("readonly", [table], async (at) => await got(at(table).get(id)) ?? null),
			all: (table) => step("readonly", [table], async (at) => (await got(at(table).getAll())).sort((a, b) => a.at < b.at ? 1 : a.at > b.at ? -1 : 0)),
			async sound(id) {
				const list = await rows(id), all = new Int16Array(list.reduce((n, r) => n + r.samples.length, 0));
				let i = 0;
				for (const r of list) {
					all.set(r.samples, i);
					i += r.samples.length;
				}
				return toWav(all);
			},
			remove: (table, id) => step("readwrite", TABLES, async (at) => {
				at(table).delete(id);
				if (table === "transcripts") await dropFeedback(at, id);
				if (table !== "recordings") return;
				at("pieces").delete(piecesOf(id));
				for (const k of await got(at("transcripts").index("of").getAllKeys(id))) {
					at("transcripts").delete(k);
					await dropFeedback(at, String(k));
				}
			}),
			clear: () => step("readwrite", TABLES, async (at) => {
				for (const n of TABLES) at(n).clear();
			}),
			addPiece: (recording, n, samples) => step("readwrite", ["recordings", "pieces"], async (at) => {
				if (await got(at("recordings").getKey(recording)) === void 0) return;
				await got(at("pieces").put({
					recording,
					n,
					samples
				}));
			}),
			async seconds(id) {
				return (await rows(id)).reduce((n, r) => n + r.samples.length, 0) / LAB.rate;
			},
			pieces: () => step("readonly", ["pieces"], (at) => got(at("pieces").count())),
			close() {
				opening?.then((d) => d.close());
				opening = null;
			}
		};
	}

// admin/voice-lab/record/take.ts
	const MOST$1 = LAB.seconds * LAB.rate;
	const lockOf = (id) => `voice-lab-${id}`;
	async function startTake(lab, recorder, on, signal = new AbortController().signal) {
		const store = lab.store, id = newId();
		let count = 0, n = 0, full = false, ending = null, row, begun, release;
		let chain = new Promise((r) => {
			begun = r;
		}).then(() => store.put("recordings", row)).catch((e) => {
			if (!(e instanceof LabFault)) console.error(e);
			full = true;
			stop("full");
		});
		const write = (at, samples) => {
			chain = chain.then(async () => {
				if (full) return;
				for (let again = true;; again = false) try {
					await store.addPiece(id, at, samples);
					return;
				} catch (e) {
					if (again && !(e instanceof LabFault)) continue;
					full = true;
					stop("full");
					return;
				}
			});
		};
		const input = {
			piece(p) {
				const room = MOST$1 - count, s = p.samples.length > room ? p.samples.slice(0, Math.max(0, room)) : p.samples;
				if (s.length && !full) {
					count += s.length;
					write(n++, s);
				}
				if (count >= MOST$1) stop("limit");
			},
			level(l) {
				on.level?.(l);
				if (made.ok && made.recording.seconds() >= LAB.seconds) stop("limit");
			},
			ended() {
				stop("ended");
			},
			hear: on.hear && ((p) => on.hear(p))
		};
		let made = {
			ok: false,
			code: "STOPPED"
		};
		made = await recorder.run(input, { signal });
		if (!made.ok) return made;
		const rec = made.recording;
		if (signal.aborted) {
			rec.cancel();
			return {
				ok: false,
				code: "STOPPED"
			};
		}
		const quality = (samples, missing) => qualityOf(samples, {
			missing,
			asked: rec.asked,
			on: rec.on
		});
		row = {
			id,
			at: (/* @__PURE__ */ new Date()).toISOString(),
			recorder: recorder.option.id,
			whole: false,
			quality: quality(/* @__PURE__ */ new Int16Array(0), 0)
		};
		const free = new Promise((done) => {
			release = done;
		});
		try {
			navigator.locks?.request(lockOf(id), () => free).catch(() => void 0);
		} catch {}
		begun();
		function stop(why = "stop") {
			return ending ??= (async () => {
				await Promise.resolve();
				const end = await rec.stop();
				for (let last; last !== chain;) {
					last = chain;
					await chain;
				}
				let out = null;
				try {
					const samples = samplesOf(await store.sound(id));
					if (samples.length) {
						out = {
							...row,
							whole: true,
							quality: quality(samples, end.missing)
						};
						await store.put("recordings", out);
					} else await store.remove("recordings", id);
				} catch (e) {
					console.error(e);
				}
				release();
				on.over(out, full ? "full" : why);
				return out;
			})();
		}
		return {
			ok: true,
			take: {
				id,
				asked: rec.asked,
				on: rec.on,
				pause: () => rec.pause(),
				resume: () => rec.resume(),
				seconds: () => Math.min(LAB.seconds, rec.seconds()),
				stop
			}
		};
	}

// admin/voice-lab/record/lab.ts
	const SAYS = {
		ended: "taken",
		limit: "full-length",
		left: "left",
		full: "NO_ROOM"
	};
	/** `page`: where the Event 'leave' of a tab passes on its way (main.ts sends it when a tab is left, at sign-out and at pagehide). */
	function recordFor(lab, store, { recorders: recorders$1 = recorders, page = document } = {}) {
		/** Ends the one that is open or still being asked for; it resolves when its microphone is back and its sound is stored. */ let leave = null;
		page.addEventListener("leave", () => {
			leave?.();
		}, true);
		return async (name, on) => {
			const wanted = name ?? lab.choice().recorder ?? "standard", recorder = recorders$1.find((r) => r.option.id === wanted);
			if (!recorder) return {
				ok: false,
				code: "NOT_HERE"
			};
			while (leave) await leave();
			/** Somebody pressed Stop, or threw it away. */ let pressed = false, dropped = false;
			const asking = new AbortController();
			let end = () => asking.abort(), free;
			const gone = new Promise((r) => {
				free = r;
			}), mine = () => {
				end();
				return gone;
			};
			leave = mine;
			const close = () => {
				if (leave === mine) leave = null;
				free();
			};
			let made;
			try {
				made = await startTake({
					...lab,
					store
				}, recorder, {
					level: on.level,
					hear: on.piece,
					over(row, why) {
						close();
						if (dropped) return;
						if (row) lab.use({ recording: row.id });
						if (!pressed && why !== "stop") on.ended(SAYS[why]);
						else if (why === "full") lab.say(LAB_ERRORS.NO_ROOM.say);
					}
				}, asking.signal);
			} catch (e) {
				close();
				throw e;
			}
			if (!made.ok) {
				close();
				return made;
			}
			const { take } = made;
			end = () => take.stop("left");
			return {
				ok: true,
				id: take.id,
				recording: {
					asked: take.asked,
					on: take.on,
					pause: take.pause,
					resume: take.resume,
					seconds: take.seconds,
					async stop() {
						pressed = true;
						const row = await take.stop();
						return {
							seconds: row?.quality?.seconds ?? 0,
							missing: row?.quality?.missing ?? 0
						};
					},
					cancel() {
						pressed = dropped = true;
						take.stop().then(() => store.remove("recordings", take.id)).catch((e) => console.error(e));
					}
				}
			};
		};
	}

// admin/voice-lab/record/cut.ts
/** Rows without Stop that nobody is recording just now, here or in another window. A row without any sound is taken away. */
	async function cutOff(store) {
		const open = (await store.all("recordings")).filter((r) => !r.whole);
		if (!open.length) return [];
		let held = /* @__PURE__ */ new Set();
		try {
			held = new Set((await navigator.locks.query()).held?.map((l) => l.name));
		} catch {}
		const out = [];
		for (const row of open) {
			if (held.has(lockOf(row.id))) continue;
			const seconds = await store.seconds(row.id);
			if (seconds) out.push({
				row,
				seconds
			});
			else await store.remove("recordings", row.id);
		}
		return out;
	}
	/** Makes it a recording like any other. How much is missing at the end nobody knows, so it is said in words and not counted. */
	async function keepCut(store, row) {
		const q = qualityOf(samplesOf(await store.sound(row.id)), {
			missing: 0,
			asked: row.quality?.asked ?? NOT_SAID,
			on: row.quality?.on ?? NOT_SAID
		});
		await store.put("recordings", {
			...row,
			whole: true,
			quality: q
		});
	}
	const noRoom = (e) => e instanceof LabFault && e.code === "NO_ROOM";

// admin/voice-lab/record/resample.ts
	const gcd = (a, b) => b ? gcd(b, a % b) : a;
	const WIDE = 32;
	var Resampler = class {
		up;
		down;
		half;
		cut;
		kernels = /* @__PURE__ */ new Map();
		/** Input still needed; `base` is the place of its first sample. */ held;
		base;
		next = 0;
		total = 0;
		constructor(from, to = LAB.rate) {
			const r = Math.round(from), g = gcd(r, to);
			this.up = to / g;
			this.down = r / g;
			const slow = Math.min(1, to / r);
			this.cut = .94 * slow;
			this.half = Math.ceil(WIDE / slow);
			this.held = new Float32Array(this.half);
			this.base = -this.half;
		}
		kernel(phase) {
			let k = this.kernels.get(phase);
			if (k) return k;
			k = new Float64Array(2 * this.half);
			const part = phase / this.up;
			let sum = 0;
			for (let i = 0; i < k.length; i++) {
				const x = i - this.half + 1 - part, w = Math.abs(x) >= this.half ? 0 : .42 + .5 * Math.cos(Math.PI * x / this.half) + .08 * Math.cos(2 * Math.PI * x / this.half);
				k[i] = w * (x === 0 ? this.cut : Math.sin(Math.PI * this.cut * x) / (Math.PI * x));
				sum += k[i];
			}
			for (let i = 0; i < k.length; i++) k[i] /= sum;
			this.kernels.set(phase, k);
			return k;
		}
		run(end) {
			const out = [], top = this.base + this.held.length;
			for (;;) {
				const at = this.next * this.down, whole = Math.floor(at / this.up);
				if (whole >= end || whole + this.half >= top) break;
				const k = this.kernel(at % this.up), from = whole - this.half + 1 - this.base;
				let s = 0;
				for (let i = 0; i < k.length; i++) s += k[i] * this.held[from + i];
				out.push(s);
				this.next++;
			}
			const keep = Math.max(0, Math.min(this.held.length, Math.floor(this.next * this.down / this.up) - this.half + 1 - this.base));
			this.held = this.held.slice(keep);
			this.base += keep;
			return Float32Array.from(out);
		}
		take(x) {
			const all = new Float32Array(this.held.length + x.length);
			all.set(this.held);
			all.set(x, this.held.length);
			this.held = all;
		}
		push(x) {
			if (this.up === this.down) return x.slice();
			this.take(x);
			this.total += x.length;
			return this.run(Infinity);
		}
		/** The rest, once nothing more comes. */
		flush() {
			if (this.up === this.down || !this.total) return /* @__PURE__ */ new Float32Array(0);
			this.take(new Float32Array(this.half + 1));
			return this.run(this.total);
		}
	};
	const toInts = (x) => {
		const out = new Int16Array(x.length);
		for (let i = 0; i < x.length; i++) out[i] = Math.max(-32768, Math.min(32767, Math.round(x[i] * 32768)));
		return out;
	};

// admin/voice-lab/record/file.ts
/** As recorder of a row that came from a file. */ const FILE = "file";
	/** An hour of sound would fill the memory when it is opened: larger ones are not tried. Where the length is not known, less. */
	const MOST = 2e8;
	const UNKNOWN = 3e7;
	const PADDING = .1;
	/** The length the browser's player reads from the head of the file; null: it does not say. */
	const lengthOf = (file) => new Promise((done) => {
		const a = document.createElement("audio"), url = URL.createObjectURL(file), end = (n) => {
			clearTimeout(late);
			a.onloadedmetadata = a.onerror = null;
			a.removeAttribute("src");
			URL.revokeObjectURL(url);
			done(n);
		}, late = setTimeout(() => end(null), 5e3);
		a.preload = "metadata";
		a.onloadedmetadata = () => end(Number.isFinite(a.duration) ? a.duration : null);
		a.onerror = () => end(null);
		a.src = url;
	});
	async function decode(bytes) {
		try {
			return await new OfflineAudioContext(1, 1, LAB.rate).decodeAudioData(bytes.slice(0));
		} catch {
			return new OfflineAudioContext(1, 1, 44100).decodeAudioData(bytes);
		}
	}
	async function samplesOfFile(file) {
		if (!file.size) return {
			ok: false,
			code: "NOT_SOUND"
		};
		const long = await lengthOf(file);
		if (long !== null && long > LAB.seconds + PADDING || file.size > (long === null ? UNKNOWN : MOST)) return {
			ok: false,
			code: "TOO_LONG"
		};
		let b;
		try {
			b = await decode(await file.arrayBuffer());
		} catch {
			return {
				ok: false,
				code: "NOT_SOUND"
			};
		}
		if (!b.length) return {
			ok: false,
			code: "NOT_SOUND"
		};
		if (b.duration > LAB.seconds + PADDING) return {
			ok: false,
			code: "TOO_LONG"
		};
		const mono = new Float32Array(b.length);
		for (let c = 0; c < b.numberOfChannels; c++) {
			const x = b.getChannelData(c);
			for (let i = 0; i < x.length; i++) mono[i] += x[i] / b.numberOfChannels;
		}
		let out = mono;
		if (b.sampleRate !== LAB.rate) {
			const r = new Resampler(b.sampleRate), first = r.push(mono), rest = r.flush();
			out = new Float32Array(first.length + rest.length);
			out.set(first);
			out.set(rest, first.length);
		}
		return {
			ok: true,
			samples: toInts(out.subarray(0, LAB.seconds * LAB.rate))
		};
	}
	/** Puts finished sound on the device. When there is no room, nothing of it stays. */
	async function keepSamples(store, samples, recorder = FILE) {
		const row = {
			id: newId(),
			at: (/* @__PURE__ */ new Date()).toISOString(),
			recorder,
			whole: false,
			quality: null
		}, size = LAB.pieceSeconds * LAB.rate;
		try {
			await store.put("recordings", row);
			for (let n = 0; n * size < samples.length; n++) await store.addPiece(row.id, n, samples.slice(n * size, (n + 1) * size));
			const whole = {
				...row,
				whole: true,
				quality: qualityOf(samples, {
					missing: 0,
					asked: NOT_SAID,
					on: NOT_SAID
				})
			};
			await store.put("recordings", whole);
			return {
				ok: true,
				row: whole
			};
		} catch (e) {
			await store.remove("recordings", row.id).catch(() => void 0);
			if (e instanceof LabFault) return {
				ok: false,
				code: e.code
			};
			throw e;
		}
	}

// admin/voice-lab/record/report.ts
	const share = (x) => x <= 0 ? "No" : `${Math.max(1, Math.round(x * 100))}% of the time`;
	const PROCESSING = {
		voiceIsolation: "Voice isolation",
		noiseSuppression: "Noise suppression",
		autoGainControl: "Automatic level",
		echoCancellation: "Echo cancellation"
	};
	const onOff = (x, unknown) => x === null ? unknown : x ? "on" : "off";
	/** The first thing that is wrong, or that nothing is. */
	function verdict(q) {
		if (q.seconds < 1) return "! Very short";
		if (q.tooQuiet >= .25) return "! Too quiet: hold the phone nearer";
		if (q.tooLoud >= .02) return "! Too loud: hold the phone further away";
		if (q.loudAt.length >= Math.max(1, q.seconds * .25)) return "! Noisy around you";
		if (q.missing >= 1) return "! Some seconds are missing";
		return "✓ Good sound";
	}
	const noise = (db) => `${db <= -50 ? "Quiet" : db <= -35 ? "Some" : "Loud"} (${Math.round(db)} dB)`;
	/** `file`: it came from a file, so this phone switched nothing on. */
	function report(q, file) {
		const list = el("dl", null, "report"), line = (name, text) => {
			add(list, add(el("div"), el("dt", name), el("dd", text)));
		};
		line("Length", `${q.seconds.toFixed(1)} seconds`);
		line("Seconds missing", q.missing > 0 ? `${q.missing.toFixed(1)} seconds` : "None");
		line("Too quiet", share(q.tooQuiet));
		line("Too loud", share(q.tooLoud));
		line("Background noise", noise(q.noise));
		if (file) line("Processing", "Not known: it came from a file");
		else for (const k of Object.keys(PROCESSING)) line(PROCESSING[k], `${onOff(q.on[k], "the phone does not say")} (${q.asked[k] === null ? "left to the phone" : `asked: ${onOff(q.asked[k], "")}`})`);
		return list;
	}

// admin/voice-lab/record/tab.ts
	const FULL = clock(LAB.seconds);
	const TOO_LONG = "This file is longer than 3 minutes. Take a shorter one. Nothing was cut and nothing was kept.";
	const OTHER_WAY = "You can also choose “Use a sound file”.";
	const CLOSER = {
		"": "",
		quiet: "Come closer. It is too quiet.",
		noisy: "Come closer. It is too noisy around you."
	};
	const ENDED = {
		taken: "The recording ended: a call or a pulled headset took the microphone. What you said until then is kept.",
		"full-length": "3 minutes are full, so the recording stopped by itself. All of it is kept.",
		left: "The recording stopped because you left this tab. What you said is kept.",
		NO_ROOM: `${LAB_ERRORS.NO_ROOM.say} What was saved stays.`
	};
	const nameOf = (id) => id === "file" ? "Sound file" : recorders.find((r) => r.option.id === id)?.option.name ?? id;
	const CSS$1 = `.recorder{display:grid;grid-template-columns:auto 1fr;gap:2px 12px;align-items:center;padding:10px 0;min-height:44px;border-top:1px solid var(--line);font-weight:400;font-size:16px;cursor:pointer}.recorder:first-of-type{border-top:0}.recorder>div{display:flex;gap:8px;flex-wrap:wrap;align-items:baseline}.recorder>span{grid-column:2}.choose{border:0;padding:0;margin:0 0 10px}p+.choose{margin-top:12px}[hidden]+.choose{margin-top:0}.choose legend{font-weight:700;font-size:17px;padding:0}
.live{display:grid;gap:10px;margin:10px 0 0}.live meter{width:100%;height:22px}.clock{font-size:26px;font-weight:700;font-variant-numeric:tabular-nums}.closer{font-weight:700;color:var(--warn);min-height:1.5em}.go{min-width:132px}.report{margin:0;display:grid;gap:4px 16px;grid-template-columns:repeat(auto-fit,minmax(min(150px,100%),1fr))}.report dt{margin:4px 0 0}.panelstack>*+*{margin-top:12px}.panelstack details.card{padding:6px 14px}.kept{scroll-margin-top:70px}.kept .row,.kept [data-player],.cmp>*+*{margin-top:8px}.fold>summary{min-height:44px;padding:9px 0;cursor:pointer;font-weight:700;font-size:17px}.kept .fold>summary{font-size:15px}`;
	function mount(host, lab) {
		style(CSS$1);
		prepare();
		const store = lab.store;
		host.classList.add("panelstack");
		let busy = false, running = null, paused = false, watch = advice(), origin = null;
		const starters = /* @__PURE__ */ new Set(), playing = /* @__PURE__ */ new Map();
		/** What the starter wants to know once Stop has stored everything. */ let after = null;
		const state = el("span", "", "m"), time = el("span", "", "clock"), meter = el("meter"), closer = el("p", "", "closer");
		state.setAttribute("role", "status");
		closer.setAttribute("role", "status");
		time.dataset.testid = "clock";
		meter.min = 0;
		meter.max = 1;
		meter.setAttribute("aria-label", "How loud");
		const stopB = button("Stop", () => {
			stop();
		}), pauseB = button("Pause", hold, true), live = add(el("div", null, "live"), add(el("div", null, "row"), time, state), meter, closer, add(el("div", null, "row"), stopB, pauseB));
		stopB.classList.add("go");
		const setTime = () => {
			const s = running?.seconds() ?? 0;
			time.dataset.seconds = String(s);
			const t = `${clock(s)} of ${FULL}`;
			if (time.textContent !== t) time.textContent = t;
		};
		/** Only a new word is written, so a screen reader hears it once and not ten times a second. */ const put = (e, t) => {
			if (e.textContent !== t) e.textContent = t;
		};
		const lockUp = () => {
			for (const b of starters) b.disabled = busy;
			for (const r of host.querySelectorAll("input[name=recorder]")) r.disabled = busy || r.dataset.no === "1";
			fileB.disabled = busy;
		};
		function hold() {
			if (!running) return;
			paused = !paused;
			if (paused) running.pause();
			else {
				watch = advice();
				running.resume();
			}
			put(closer, "");
			meter.value = 0;
			pauseB.textContent = paused ? "Go on" : "Pause";
			put(state, paused ? "Paused" : "Recording");
		}
		const quiet = () => {
			for (const p of playing.values()) p.pause();
		};
		function finished() {
			if (!busy) return;
			const had = live.contains(document.activeElement) || document.activeElement === document.body;
			busy = false;
			running = null;
			live.remove();
			lockUp();
			if (origin) {
				origin.hidden = false;
				if (had && host.offsetParent) origin.focus();
			}
		}
		async function stop() {
			const r = running;
			if (!r) return;
			running = null;
			stopB.setAttribute("aria-disabled", "true");
			put(state, "Saving…");
			const s = await r.stop().catch((e) => {
				console.error(e);
				return null;
			});
			finished();
			if (s && !s.seconds) lab.say("No sound came from the microphone, so nothing was kept.");
			await draw();
			await after?.();
		}
		/** Starts one recording at `from`; its controls stand in that button's place until it ends. `done`: its id, or why there is none. */
		async function begin(recorder, from, done) {
			if (busy) return;
			busy = true;
			origin = from;
			paused = false;
			watch = advice();
			quiet();
			lab.say("");
			let id = "", over = false;
			pauseB.textContent = "Pause";
			put(closer, "");
			meter.value = 0;
			stopB.removeAttribute("aria-disabled");
			const a = await lab.record(recorder, {
				level(l) {
					if (paused || !running) return;
					const s = running.seconds();
					setTime();
					meter.value = l;
					put(closer, CLOSER[watch(l, s)]);
				},
				ended(why) {
					over = true;
					finished();
					(async () => {
						const kept = await store.get("recordings", id);
						lab.say(!kept && why !== "NO_ROOM" ? "The recording ended before any sound came, so nothing was kept." : ENDED[why] ?? LAB_ERRORS[why].say);
						await draw();
						done?.(kept?.whole ? id : null);
					})();
				}
			}).catch((e) => {
				console.error(e);
				return {
					ok: false,
					code: "NOT_HERE"
				};
			});
			if (!a.ok) {
				finished();
				lockUp();
				if (host.offsetParent) from.focus();
				if (a.code !== "STOPPED") {
					if (!done) lab.say(`${LAB_ERRORS[a.code].say} ${OTHER_WAY}`);
					done?.(null, a.code);
				}
				return;
			}
			id = a.id;
			if (over) return;
			running = a.recording;
			from.hidden = true;
			from.after(live);
			setTime();
			put(state, "Recording");
			lockUp();
			stopB.focus();
			after = async () => {
				const kept = await store.get("recordings", id);
				done?.(kept?.whole ? id : null);
			};
		}
		const intro = el("p", "Choose a recorder, press Record and say two or three sentences about an invented class. Or take a sound file from this device."), choose = add(el("fieldset", null, "choose"), el("legend", "Recorder")), recordB = button("Record", () => {
			begin(chosen(), recordB);
		});
		recordB.classList.add("go");
		starters.add(recordB);
		const chosen = () => host.querySelector("input[name=recorder]:checked")?.value ?? "standard";
		const file = el("input"), fileB = button("Use a sound file", () => file.click(), true);
		file.type = "file";
		file.accept = "audio/*,video/*,.wav,.mp3,.m4a,.aac,.ogg,.flac,.webm";
		file.hidden = true;
		file.setAttribute("aria-label", "Sound file");
		file.onchange = () => {
			const f = file.files?.[0];
			file.value = "";
			if (f) take(f);
		};
		async function take(f) {
			if (busy) return;
			busy = true;
			const had = document.activeElement === fileB;
			lockUp();
			lab.say("Reading the file…", true);
			let text = "", id = "";
			try {
				const s = await samplesOfFile(f), kept = s.ok && s.samples.length ? await keepSamples(store, s.samples) : s.ok ? {
					ok: false,
					code: "NOT_SOUND"
				} : s;
				if (kept.ok) id = kept.row.id;
				else text = kept.code === "TOO_LONG" ? TOO_LONG : LAB_ERRORS[kept.code].say;
			} catch (e) {
				console.error(e);
				text = "This file could not be kept on this device.";
			}
			busy = false;
			lockUp();
			if (had) fileB.focus();
			if (id) lab.use({ recording: id });
			lab.say(text);
			await draw();
		}
		const line = (r) => {
			const i = el("input");
			i.type = "radio";
			i.name = "recorder";
			i.value = r.option.id;
			i.setAttribute("aria-label", r.option.name);
			i.onchange = () => lab.choose({ recorder: r.option.id });
			const does = el("span", r.does);
			does.dataset.testid = "does";
			const head = add(el("div"), el("b", r.option.name)), why = el("span", "", "err"), facts = el("span", `${SOUND[r.option.sound]} · ${r.option.cost} · ${r.option.limit}`, "m");
			does.id = `rec-${r.option.id}-does`;
			why.id = `rec-${r.option.id}-why`;
			facts.id = `rec-${r.option.id}-facts`;
			i.setAttribute("aria-describedby", `${does.id} ${why.id} ${facts.id}`);
			r.status().then((s) => {
				add(head, statusLabel(s));
				why.textContent = s.why;
				if (s.state !== "ready") {
					i.dataset.no = "1";
					i.disabled = true;
					if (i.checked) {
						const other = host.querySelector("input[name=recorder]:not([data-no])");
						if (other) other.checked = true;
					}
				}
			});
			return add(el("label", null, "recorder"), i, head, does, why, facts);
		};
		const wish = lab.choice().recorder;
		add(choose, ...recorders.map(line));
		for (const i of choose.querySelectorAll("input")) i.checked = i.value === (recorders.some((r) => r.option.id === wish) ? wish : "standard");
		const cuts = el("div"), list = el("div", null, "stack"), none = el("p", "Nothing is recorded yet.", "m"), shown = /* @__PURE__ */ new Map(), title = el("h2", "My recordings");
		title.tabIndex = -1;
		const drop = (key) => {
			playing.get(key)?.free();
			playing.delete(key);
		};
		async function play(id, place, name, start) {
			drop(place.dataset.player ??= crypto.randomUUID());
			const p = player(await store.sound(id), name);
			p.audio.tabIndex = 0;
			place.textContent = "";
			add(place, p.audio);
			playing.set(place.dataset.player, {
				free: p.free,
				pause: () => p.audio.pause()
			});
			p.audio.onplay = () => {
				for (const [k, o] of playing) if (k !== place.dataset.player) o.pause();
			};
			if (start) {
				p.audio.focus();
				await p.audio.play().catch(() => void 0);
			}
		}
		async function remove(id, box) {
			if (!sure("Delete this recording, with its transcripts and feedback, from this device?")) return;
			const next = box.nextElementSibling ?? box.previousElementSibling;
			for (const p of box.querySelectorAll("[data-player]")) drop(p.dataset.player);
			await store.remove("recordings", id);
			await draw();
			(next?.isConnected ? next : title).focus();
		}
		const about = (r) => `${nameOf(r.recorder)}, ${when(r.at)}`;
		function recordingCard(r, open) {
			const box = card(null), place = el("div"), used = el("span", "✓ In use", "tag"), useB = button("Use this one", () => {
				lab.use({ recording: r.id });
			}, true), playB = button("Play", () => {
				play(r.id, place, `Recording of ${about(r)}`, true).then(() => {
					playB.hidden = true;
				});
			}), q = r.quality, fold = el("details", null, "fold");
			box.classList.add("kept");
			box.dataset.recording = r.id;
			box.tabIndex = -1;
			box.setAttribute("aria-label", `Recording: ${about(r)}`);
			used.dataset.state = "ready";
			add(box, add(el("header"), el("h3", nameOf(r.recorder)), el("span", `${when(r.at)}${q ? ` · ${clock(q.seconds)}` : ""}`, "m"), used), q && el("p", verdict(q)), place, add(el("div", null, "row"), playB, useB, button("Delete", () => {
				remove(r.id, box);
			}, true)));
			for (const b of box.querySelectorAll("button")) b.setAttribute("aria-description", about(r));
			if (q) {
				fold.open = open;
				add(box, add(fold, el("summary", "Quality report"), report(q, r.recorder === FILE)));
			}
			return {
				box,
				mark(use) {
					used.hidden = !use;
					if (use && document.activeElement === useB) playB.hidden ? box.focus() : playB.focus();
					useB.hidden = use;
				}
			};
		}
		let drawing = Promise.resolve(), first = true;
		const draw = () => drawing = drawing.then(async () => {
			const rows = (await store.all("recordings")).filter((r) => r.whole), use = lab.recording()?.id;
			for (const [id, c] of shown) if (!rows.some((r) => r.id === id)) {
				for (const p of c.box.querySelectorAll("[data-player]")) drop(p.dataset.player);
				c.box.remove();
				shown.delete(id);
			}
			rows.forEach((r, i) => {
				let c = shown.get(r.id);
				if (!c) {
					c = recordingCard(r, i === 0 || !first);
					shown.set(r.id, c);
				}
				if (list.children[i] !== c.box) list.insertBefore(c.box, list.children[i] ?? null);
				c.mark(r.id === use);
			});
			first = false;
			none.hidden = !!rows.length;
			intro.hidden = !!rows.length;
			const cut = await cutOff(store);
			cuts.hidden = !cut.length;
			const same = cut.map((c) => c.row.id).join();
			if (cuts.dataset.now === same) return;
			cuts.dataset.now = same;
			for (const p of cuts.querySelectorAll("[data-player]")) drop(p.dataset.player);
			cuts.textContent = "";
			for (const { row, seconds } of cut) {
				const place = el("div"), box = card("This recording was cut off", el("p", `${about(row)}: ${clock(seconds)} are still here. At the end up to 2 seconds may be missing.`), place);
				box.dataset.cut = row.id;
				box.classList.add("kept");
				const keep = async () => {
					try {
						await keepCut(store, row);
					} catch (e) {
						console.error(e);
						lab.say(noRoom(e) ? LAB_ERRORS.NO_ROOM.say : "It could not be kept just now. Try again.");
						return;
					}
					lab.use({ recording: row.id });
					await draw();
					shown.get(row.id)?.box.focus();
				};
				add(cuts, add(box, add(el("div", null, "row"), button("Keep it", () => {
					keep();
				}), button("Play", () => {
					play(row.id, place, "Recording that was cut off", true);
				}, true), button("Delete", () => {
					remove(row.id, box);
				}, true))));
			}
		}).catch((e) => {
			console.error(e);
		});
		const grid = el("div", null, "grid");
		for (const r of recorders) {
			const place = el("div"), said = el("p", "", "m"), box = card(r.option.name);
			said.setAttribute("role", "status");
			box.dataset.compare = r.option.id;
			box.classList.add("cmp");
			const go = button(`Record with ${r.option.name}`, () => {
				put(said, "");
				begin(r.option.id, go, (id, why) => {
					(async () => {
						if (!id) {
							put(said, `This one did not work: ${why ? LAB_ERRORS[why].say : "no sound came."} The others go on.`);
							return;
						}
						const row = await store.get("recordings", id);
						await play(id, place, `${r.option.name}, for comparing`, false);
						put(said, row?.quality ? verdict(row.quality) : "");
					})();
				});
			}, true);
			starters.add(go);
			r.status().then((s) => {
				if (s.state !== "ready") {
					starters.delete(go);
					go.disabled = true;
					put(said, s.why);
				}
			});
			add(grid, add(box, place, said, go));
		}
		const compare = add(el("details", null, "card fold"), el("summary", "Compare recorders"), add(el("div", null, "stack"), el("p", "Say the same sentence with each one, then hear them side by side. For example: “Mira was brave today. Kabir held his balance for ten seconds.”"), grid));
		add(host, cuts, add(card(null), intro, choose, recordB), add(el("div", null, "row"), fileB, el("span", "WAV, M4A or MP3, up to 3 minutes. It stays on this device.", "m"), file), compare, title, none, list);
		cuts.hidden = true;
		host.addEventListener("leave", quiet);
		lab.changed(() => {
			draw();
		});
		redraw = () => {
			prepare();
			draw();
		};
		draw();
	}
	let redraw = () => {};
	const recordTab = {
		id: "record",
		name: "Recording",
		mount,
		show: () => redraw()
	};

// admin/voice-lab/results.ts
	const resultsTab = {
		id: "results",
		name: "Results",
		mount: (host) => {
			host.textContent = "Not built yet.";
		}
	};

// admin/voice-lab/review/letters.ts
	const CONSONANTS = {
		क: "k",
		ख: "kh",
		ग: "g",
		घ: "gh",
		ङ: "n",
		च: "ch",
		छ: "chh",
		ज: "j",
		झ: "jh",
		ञ: "n",
		ट: "t",
		ठ: "th",
		ड: "d",
		ढ: "dh",
		ण: "n",
		त: "t",
		थ: "th",
		द: "d",
		ध: "dh",
		न: "n",
		प: "p",
		फ: "ph",
		ब: "b",
		भ: "bh",
		म: "m",
		य: "y",
		र: "r",
		ल: "l",
		ळ: "l",
		व: "v",
		श: "sh",
		ष: "sh",
		स: "s",
		ह: "h",
		ॹ: "zh",
		ॺ: "y",
		ॻ: "g",
		ॼ: "j",
		ॾ: "d",
		ॿ: "b"
	};
	/** With a dot below. */
	const DOTTED = {
		क: "q",
		ज: "z",
		फ: "f",
		ग: "g"
	};
	const VOWELS = {
		अ: "a",
		ऄ: "a",
		ॲ: "a",
		आ: "aa",
		इ: "i",
		ई: "ee",
		उ: "u",
		ऊ: "oo",
		ऋ: "ri",
		ॠ: "ri",
		ऌ: "li",
		ॡ: "li",
		ऍ: "e",
		ऎ: "e",
		ए: "e",
		ऐ: "ai",
		ऑ: "o",
		ऒ: "o",
		ओ: "o",
		औ: "au",
		ॐ: "om",
		ॳ: "o",
		ॴ: "o",
		ॵ: "au",
		ॶ: "u",
		ॷ: "u"
	};
	const SIGNS = {
		"ा": "aa",
		"ि": "i",
		"ी": "ee",
		"ु": "u",
		"ू": "oo",
		"ृ": "ri",
		"ॄ": "ri",
		"ॢ": "li",
		"ॣ": "li",
		"ॅ": "e",
		"ॆ": "e",
		"े": "e",
		"ै": "ai",
		"ॉ": "o",
		"ॊ": "o",
		"ो": "o",
		"ौ": "au",
		"ॎ": "e",
		"ॏ": "au",
		"ऺ": "o",
		"ऻ": "o",
		"ॕ": "e",
		"ॖ": "u",
		"ॗ": "u"
	};
	/** Small words that everybody writes in another way than their letters say. */
	const USUAL = {
		में: "mein",
		मैंने: "maine",
		यह: "yeh",
		वह: "woh"
	};
	function hindiWord(raw) {
		const word = raw.normalize("NFC");
		if (USUAL[word]) return USUAL[word];
		const all = [], letters = [...word];
		letters.forEach((c, i) => {
			const last = all[all.length - 1], digit = "०१२३४५६७८९".indexOf(c);
			if (digit >= 0) all.push({
				on: String(digit),
				vowel: "",
				open: false,
				nasal: false,
				breath: ""
			});
			else if (CONSONANTS[c]) all.push({
				on: letters[i + 1] === "़" && DOTTED[c] || CONSONANTS[c],
				vowel: "a",
				open: true,
				nasal: false,
				breath: ""
			});
			else if (VOWELS[c]) all.push({
				on: "",
				vowel: VOWELS[c],
				open: false,
				nasal: false,
				breath: ""
			});
			else if (c === "्") {
				if (last) {
					last.vowel = "";
					last.open = false;
				}
			} else if (SIGNS[c]) {
				if (last?.open) {
					last.vowel = SIGNS[c];
					last.open = false;
				} else all.push({
					on: "",
					vowel: SIGNS[c],
					open: false,
					nasal: false,
					breath: ""
				});
			} else if ("ंँऀ".includes(c)) {
				if (last) {
					last.nasal = true;
					last.open = false;
				}
			} else if (c === "ः") {
				if (last) {
					last.breath = "h";
					last.open = false;
				}
			}
		});
		const end = all[all.length - 1], prior = all[all.length - 2];
		if (end?.open && prior && !(prior.vowel === "" && prior.on !== "" && /^[yrlv]$/.test(end.on) || end.on === "y" && prior.vowel === "i")) {
			end.vowel = "";
			end.open = false;
		}
		for (let i = all.length - 2; i > 0; i--) if (all[i].open && all[i - 1].vowel && all[i + 1].on && all[i + 1].vowel) {
			all[i].vowel = "";
			all[i].open = false;
		}
		return all.map((s, i) => {
			const next = all[i + 1], before = all[i - 1];
			let on = s.on, vowel = s.vowel;
			if (on === "j" && !vowel && next?.on === "n" && letters.includes("ञ")) on = "g";
			else if (on === "n" && before?.on === "j" && !before.vowel && letters.includes("ञ")) on = "y";
			if (vowel === "aa" && (!next && !s.nasal || next && !next.on)) vowel = "a";
			if (vowel === "ee" && (!next || !on)) vowel = "i";
			if (vowel === "oo" && !next && !s.nasal) vowel = "u";
			return on + vowel + (s.nasal ? /^[pbm]/.test(next?.on ?? "") ? "m" : "n" : "") + s.breath;
		}).join("");
	}
	/** Hindi letters and numerals as English ones; everything else, stops too, stays letter for letter. */
	const asEnglish = (text) => text.replace(/[\u0900-\u0963\u0966-\u096F\u0971-\u097F]+/g, hindiWord);
	/** What was typed while English letters were shown: each word that still reads as it was shown gets its first letters back. */
	function keepLetters(first, typed) {
		const own = first.split(/\s+/).filter(Boolean), now = typed.split(/\s+/).filter(Boolean), at = places(now, own.map(asEnglish));
		return now.map((w, i) => at[i] >= 0 ? own[at[i]] : w).join(" ");
	}

// admin/voice-lab/review/tab.ts
	const SPEEDS = [
		.75,
		1,
		1.25,
		1.5
	];
	let again = () => {};
	const reviewTab = {
		id: "review",
		name: "Review",
		show: () => again(),
		mount(host, lab) {
			const desk = deskOf(lab);
			again = () => learn(lab, desk);
			let english = false, speed = 1, of = "";
			/** The word that is open, and what is typed for it. `at` counts the words as they stand now. */
			let edit = null;
			const top = h("div"), sound = h("div", { class: "rv-card" }), tools = h("div", { class: "rv-card" }), status = h("p", { role: "status" }), text = h("div", {
				class: "rv",
				onkeydown: (e) => walk(e, text)
			}), empty = h("div");
			const play = h("button", {
				type: "button",
				class: "rv-main",
				onclick: () => audio.element.paused ? audio.play() : audio.pause()
			}, "Play"), time = h("span", { class: "rv-m" }), note = h("p", { class: "rv-m" });
			const place = h("input", {
				type: "range",
				min: 0,
				max: 1,
				step: .1,
				value: 0,
				"aria-label": "Place in the recording",
				oninput: () => audio.seek(Number(place.value))
			});
			const speeds = h("div", {
				class: "rv-row",
				role: "group",
				"aria-label": "Speed"
			}, ...SPEEDS.map((r) => h("button", {
				type: "button",
				"aria-pressed": r === 1 ? "true" : "false",
				onclick: (e) => {
					speed = r;
					audio.rate(r);
					for (const b of speeds.children) b.setAttribute("aria-pressed", String(b === e.currentTarget));
				}
			}, `${r}×`)));
			const audio = player$1(lab, host, follow);
			sound.append(h("div", { class: "rv-row" }, play, time), place, speeds, note, audio.element);
			const shown = (t) => english ? asEnglish(t) : t;
			function follow() {
				const now = desk.sheet()?.now ?? [], t = audio.element.currentTime, long = audio.seconds(), ready = audio.state() === "ready";
				play.textContent = audio.element.paused ? "Play" : "Pause";
				play.disabled = !ready;
				place.disabled = !ready;
				place.max = String(long || 1);
				if (document.activeElement !== place || !audio.element.paused) place.value = String(t);
				place.setAttribute("aria-valuetext", `${clock$1(t)} of ${clock$1(long)}`);
				time.textContent = `${clock$1(t)} of ${clock$1(long)}`;
				note.textContent = audio.state() === "gone" ? "The sound of this recording cannot be read. You can still correct the words." : now.some((p) => p.word.timed === "estimated") ? "For some words the engine gave no time; their place in the sound is an estimate." : "";
				let at = -1;
				if (t > 0 || !audio.element.paused) now.forEach((p, i) => {
					if (p.word.from <= t && (p.word.to > t || p.word.from > (now[at]?.word.from ?? -1))) at = i;
				});
				if (now.length && t > now[now.length - 1].word.to + 1) at = -1;
				text.querySelectorAll("[data-word]").forEach((b) => {
					if (Number(b.dataset.word) === at) b.setAttribute("aria-current", "true");
					else b.removeAttribute("aria-current");
				});
			}
			const hear = (at) => {
				const w = desk.sheet()?.now[at]?.word;
				if (w) audio.play(w.from, Math.max(w.to, w.from + .3) + .7);
			};
			function close(at = edit?.at ?? 0) {
				edit = null;
				draw();
				if (!focusOn(text, `w${at}`)) focusOn(text, "none");
			}
			function start(at, how) {
				const w = desk.sheet()?.now[at];
				edit = {
					at,
					how,
					draft: how === "write" && w ? shown(w.word.text) : ""
				};
				draw();
				focusOn(text, "field");
			}
			function save() {
				const s = desk.sheet();
				if (!edit || !s) return;
				const { at, how, draft } = edit, own = s.now[at]?.word.text ?? "";
				if (how === "write") {
					const typed = english ? keepLetters(own, draft) : draft;
					if (typed.trim()) desk.act((x) => write(x, at, 1, typed));
					close(at);
				} else {
					const behind = how === "before" || !s.now.length ? at - 1 : at;
					desk.act((x) => add$1(x, behind, draft));
					close(draft.trim() ? behind + 1 : at);
				}
			}
			function panel() {
				const s = desk.sheet(), { at, how, draft } = edit, w = s.now[at]?.word, name = w ? shown(w.text) : "";
				return h("form", {
					class: "rv-card rv-warn",
					"aria-label": w ? `The word “${name}”` : "Add words",
					onsubmit: (e) => {
						e.preventDefault();
						save();
					},
					onkeydown: (e) => {
						if (e.key === "Escape") {
							e.preventDefault();
							close();
						}
					}
				}, w ? h("p", {}, `“${name}” at ${clock$1(w.from)}${w.timed === "estimated" ? ", about here" : ""}`) : null, h("label", {}, how === "write" ? "Write it as" : "Words to add", h("input", {
					type: "text",
					"data-k": "field",
					autocomplete: "off",
					autocapitalize: "off",
					spellcheck: "false",
					value: draft,
					oninput: (e) => {
						edit.draft = e.target.value;
					}
				})), how === "write" ? null : h("p", { class: "rv-m" }, w ? `They go ${how} “${name}”.` : "They become the text."), h("div", { class: "rv-row" }, h("button", {
					class: "rv-main",
					"data-k": "save"
				}, "Save"), w ? h("button", {
					type: "button",
					"data-k": "again",
					onclick: () => hear(at)
				}, "Hear again") : null, how === "write" ? h("button", {
					type: "button",
					onclick: () => {
						desk.act((x) => write(x, at, 1, ""));
						close(Math.max(0, Math.min(at, (desk.sheet()?.now.length ?? 1) - 1)));
					}
				}, "Delete word") : null, how === "write" ? h("button", {
					type: "button",
					onclick: () => start(at, "before")
				}, "Add before") : null, how === "write" ? h("button", {
					type: "button",
					onclick: () => start(at, "after")
				}, "Add after") : null, h("button", {
					type: "button",
					onclick: () => close()
				}, "Close")));
			}
			function draw() {
				const row = desk.row(), s = desk.sheet(), some = !!row && !!s;
				for (const e of [
					top,
					sound,
					tools,
					status,
					text
				]) e.hidden = !some;
				empty.hidden = some;
				if (!row || !s) {
					audio.load(null);
					edit = null;
					of = "";
					const t = lab.transcript();
					paint(empty, nothingYet(t && !t.result.ok ? `This run gave no words: ${LAB_ERRORS[t.result.code].say} Run it again in the tab Live transcript, or choose another one.` : ""));
					return;
				}
				if (of !== row.id) {
					of = row.id;
					edit = null;
				}
				if (edit && edit.at >= s.now.length && s.now.length) edit = null;
				audio.load(row.recording);
				audio.rate(speed);
				paint(top, h("p", {}, `Written by ${desk.nameOf(row.engine)}. Tap a word to hear it and to correct it.`));
				const n = changedWords(s), said = n ? `You changed ${words(n)}.` : "You changed nothing yet.", state = desk.saving(), line = state === "failed" ? `${said} Not saved on this phone yet.` : said;
				if (status.textContent !== line) status.textContent = line;
				paint(tools, h("div", {
					class: "rv-row",
					role: "group",
					"aria-label": "Letters"
				}, ...[["As written", false], ["English letters", true]].map(([name, on]) => h("button", {
					type: "button",
					"data-k": name,
					"aria-pressed": String(english === on),
					onclick: () => {
						english = on;
						edit = null;
						draw();
					}
				}, name))), h("p", { class: "rv-m" }, "English letters change only how Hindi letters look. Words already in English letters stay as they are; “As written” shows the first text again."), h("div", { class: "rv-row" }, h("button", {
					type: "button",
					"data-k": "undo",
					"aria-disabled": s.steps.length ? null : "true",
					disabled: !s.steps.length,
					onclick: () => {
						edit = null;
						desk.act(undo);
						if (!desk.sheet()?.steps.length) focusOn(text, "w0");
					}
				}, "Undo"), state === "failed" ? h("button", {
					type: "button",
					class: "rv-main",
					"data-k": "retry",
					onclick: () => desk.retry()
				}, "Save again") : null));
				const names = lab.inputs().names, given = desk.lines(), lines = [...new Set(s.now.map((p) => p.line))];
				paint(text, h("p", { class: "rv-m" }, "Under each line you may say which child it is about. That stays on this device: no AI and no server gets it."), ...lines.map((id, i) => {
					const who = given[id] ?? "", options = [...names, ...who && !names.includes(who) ? [who] : []], first = s.now.findIndex((p) => p.line === id);
					const pick = h("select", {
						"data-k": `line${id}`,
						onchange: () => desk.give(id, pick.value || null)
					}, h("option", { value: "" }, "Nobody"), ...options.map((o) => h("option", { value: o }, names.includes(o) ? o : `${o} (no longer on your list)`)));
					[...pick.options].forEach((o, j) => {
						o.value = j ? options[j - 1] : "";
					});
					pick.value = who;
					return h("section", {
						class: "rv-card",
						"aria-label": `Line ${i + 1}`
					}, h("div", { class: "rv-words" }, ...s.now.flatMap((p, at) => p.line !== id ? [] : [h("button", {
						type: "button",
						class: "rv-w",
						lang: /[\u0900-\u097F]/.test(shown(p.word.text)) ? "hi" : null,
						"data-word": at,
						"data-k": `w${at}`,
						tabindex: at === (edit?.at ?? first) || at === first && s.now[edit?.at ?? first]?.line !== id ? 0 : -1,
						"aria-expanded": edit?.at === at ? "true" : null,
						onclick: () => {
							hear(at);
							start(at, "write");
						}
					}, shown(p.word.text))])), edit && s.now[edit.at]?.line === id ? panel() : null, h("label", {}, h("span", {}, `Line ${i + 1} is about`), pick));
				}), s.now.length ? null : h("div", { class: "rv-card" }, h("p", {}, "Every word is deleted. “Undo” brings them back."), edit ? panel() : h("button", {
					type: "button",
					"data-k": "none",
					onclick: () => start(0, "after")
				}, "Add words")));
				follow();
			}
			host.replaceChildren(h("div", { class: "rv" }, look(), h("h2", {}, "Review"), empty, top, sound, tools, status, text));
			desk.on(draw);
			draw();
			again();
		}
	};

// admin/voice-lab/session.ts
	const PLACE = "cp_admin";
	var Refused = class extends Error {};
	function createSession(d) {
		const now = d.now ?? Date.now, told = [];
		let ses = null, renewing = null;
		try {
			const s = JSON.parse(d.keep.getItem(PLACE) ?? "null");
			ses = s && typeof s.a === "string" && typeof s.r === "string" ? s : null;
		} catch {
			ses = null;
		}
		const hold = (s) => {
			ses = s;
			try {
				if (s) d.keep.setItem(PLACE, JSON.stringify(s));
				else d.keep.removeItem(PLACE);
			} catch {}
		};
		const end = () => {
			if (!ses) return;
			hold(null);
			for (const t of told) t();
		};
		async function auth(grant, body) {
			const r = await d.fetch(`${d.url}/auth/v1/token?grant_type=${grant}`, {
				method: "POST",
				headers: {
					apikey: d.key,
					"Content-Type": "application/json"
				},
				body: JSON.stringify(body),
				signal: AbortSignal.timeout(2e4)
			}).catch(() => {
				throw new Error("No connection. Try again.");
			});
			const j = await r.json().catch(() => null);
			if (r.ok && j?.access_token) return {
				a: j.access_token,
				r: j.refresh_token ?? "",
				until: now() + ((j.expires_in ?? 3600) - 60) * 1e3
			};
			if (r.status >= 500) throw new Error("Signing in does not work just now. Try again.");
			throw new Refused(r.status === 429 ? "Too many tries. Wait a minute." : "That e-mail and password do not match.");
		}
		async function token() {
			if (!ses) return {
				ok: false,
				code: "SIGN_IN"
			};
			if (now() >= ses.until) {
				const old = ses;
				renewing ??= auth("refresh_token", { refresh_token: old.r }).then((s) => {
					if (ses === old) hold(s);
				}, (e) => {
					if (e instanceof Refused && ses === old) end();
					else if (ses === old) throw e;
				}).finally(() => {
					renewing = null;
				});
				try {
					await renewing;
				} catch {
					return {
						ok: false,
						code: "OFFLINE"
					};
				}
			}
			return ses ? {
				ok: true,
				token: ses.a
			} : {
				ok: false,
				code: "SIGN_IN"
			};
		}
		return {
			signedIn: () => !!ses,
			token,
			refused(t) {
				if (ses?.a === t) end();
			},
			ended(then) {
				told.push(then);
			},
			async signIn(email, password) {
				hold(await auth("password", {
					email,
					password
				}));
			},
			signOut() {
				const s = ses;
				hold(null);
				if (s) Promise.resolve(d.fetch(`${d.url}/auth/v1/logout?scope=local`, {
					method: "POST",
					headers: {
						apikey: d.key,
						Authorization: `Bearer ${s.a}`
					}
				})).catch(() => void 0);
			},
			async admin() {
				const t = await token();
				if (!t.ok) return "unknown";
				try {
					const r = await d.fetch(`${d.url}/rest/v1/rpc/library_admin_check`, {
						method: "POST",
						headers: {
							apikey: d.key,
							Authorization: `Bearer ${t.token}`,
							"Content-Type": "application/json"
						},
						body: "{}",
						signal: AbortSignal.timeout(2e4)
					});
					if (r.status === 401) {
						if (ses?.a === t.token) end();
						return "unknown";
					}
					return r.ok ? await r.json() === true ? "yes" : "no" : "unknown";
				} catch {
					return "unknown";
				}
			}
		};
	}

// admin/voice-lab/use.ts
	const USE = "voice-lab-use";
	const CHOICE = "voice-lab-choice";
	const TEXTS = [
		"recorder",
		"transcriber",
		"feedback"
	];
	const OPEN = ["second", "prompt"];
	function createUse(keep) {
		const read = (place) => {
			try {
				const j = JSON.parse(keep.getItem(place) ?? "null");
				return j && typeof j === "object" ? j : {};
			} catch {
				return {};
			}
		};
		const write = (place, what) => {
			try {
				keep.setItem(place, JSON.stringify(what));
			} catch {}
		};
		const id = (x) => typeof x === "string" ? x : null, was = read(USE), chosen = read(CHOICE);
		let recordings = [], transcripts = [], recordingId = id(was.recording), transcriptId = id(was.transcript), wish = {};
		for (const k of TEXTS) if (typeof chosen[k] === "string") wish[k] = chosen[k];
		for (const k of OPEN) if (typeof chosen[k] === "string" || chosen[k] === null) wish[k] = chosen[k];
		const newestFirst = (a, b) => b.localeCompare(a), good = () => transcripts.filter((t) => t.result.ok && !t.live).sort((a, b) => a.at.localeCompare(b.at));
		const recording = () => recordings.find((r) => r.id === recordingId) ?? recordings.filter((r) => r.whole).sort((a, b) => newestFirst(a.at, b.at))[0] ?? null;
		const madeAt = (t) => recordings.find((r) => r.id === t.recording)?.at ?? t.at;
		return {
			recording,
			transcript() {
				const r = recording(), own = r ? good().filter((t) => t.recording === r.id) : [];
				return own.find((t) => t.id === transcriptId) ?? own[0] ?? null;
			},
			rows(r, t) {
				recordings = r;
				transcripts = t;
			},
			list: () => good().sort((a, b) => newestFirst(madeAt(a), madeAt(b))),
			madeAt,
			use(what) {
				if ("recording" in what) {
					recordingId = what.recording;
					transcriptId = null;
				} else {
					transcriptId = what.transcript;
					recordingId = transcripts.find((t) => t.id === what.transcript)?.recording ?? recordingId;
				}
				write(USE, {
					recording: recordingId,
					transcript: transcriptId
				});
			},
			choose(part) {
				wish = {
					...wish,
					...part
				};
				write(CHOICE, wish);
			},
			choice: () => ({ ...wish }),
			forget() {
				recordingId = transcriptId = null;
				wish = {};
				for (const p of [USE, CHOICE]) try {
					keep.removeItem(p);
				} catch {}
			}
		};
	}

// admin/voice-lab/main.ts
	const TABS = [
		recordTab,
		liveTab,
		reviewTab,
		doubtTab,
		feedbackTab,
		resultsTab
	];
	const USES_TRANSCRIPT = [
		"review",
		"doubt",
		"feedback"
	];
	const $ = (id) => document.getElementById(id);
	const nowhere = {
		getItem: () => null,
		setItem: () => void 0,
		removeItem: () => void 0
	};
	const place = (which) => {
		try {
			return window[which];
		} catch {
			return nowhere;
		}
	};
	const session = createSession({
		url: supabaseUrl,
		key: supabasePublishableKey,
		fetch: fetch.bind(window),
		keep: place("sessionStorage")
	});
	const using = createUse(place("localStorage"));
	const device = openStore();
	const waiting = [];
	let left = null;
	let shownTab = null;
	let turn = 0;
	const mounted = /* @__PURE__ */ new Set();
	function say(text, good = false) {
		const m = $("msg");
		m.hidden = !text;
		m.className = good ? "ok" : "";
		$("msgtext").textContent = text;
	}
	/** Several changes at once are told once. */
	let telling = false;
	const tell = () => {
		if (telling) return;
		telling = true;
		queueMicrotask(() => {
			telling = false;
			for (const t of waiting) try {
				t();
			} catch (e) {
				console.error(e);
			}
		});
	};
	async function reread() {
		using.rows(...await Promise.all([device.all("recordings"), device.all("transcripts")]));
		drawPick();
	}
	function drawPick() {
		const box = $("pickbox"), all = using.list();
		box.hidden = !all.length || !shownTab || !USES_TRANSCRIPT.includes(shownTab);
		if (!all.length) {
			box.textContent = "";
			return;
		}
		const now = using.transcript()?.id ?? "", list = all.map((t) => [t.id, `${when(using.madeAt(t))} · ${names.get(t.engine) ?? t.engine}${t.corrected !== null ? " · corrected" : ""}`]);
		const s = choice(now ? list : [["", "None yet for the recording in use"], ...list], now), old = document.getElementById("pick");
		if (old && old.innerHTML === s.innerHTML) {
			old.value = now;
			return;
		}
		const had = document.activeElement === old && !!old;
		s.id = "pick";
		s.onchange = () => {
			if (s.value) lab.use({ transcript: s.value });
		};
		box.textContent = "";
		add(box, add(el("label", "Transcript in use"), s));
		if (had) s.focus();
	}
	/** Names of the engines as the founder knows them. */
	const names = /* @__PURE__ */ new Map();
	function showLeft(l) {
		left = l;
		$("left").textContent = `Free requests left today: ${SERVICES.map((s) => `${SERVICE_NAMES[s]} ${l[s]}`).join(" · ")}. A new day begins at 5:30 in the morning, India time.`;
		tell();
	}
	const online = () => navigator.onLine !== false;
	const lab = {
		inputs: mountInputs($("inputs"), localStorage, tell).now,
		left: () => left,
		online,
		transcript: using.transcript,
		recording: using.recording,
		say,
		changed(then) {
			waiting.push(then);
		},
		choose(part) {
			using.choose(part);
			tell();
		},
		choice: using.choice,
		use(what) {
			using.use(what);
			drawPick();
			tell();
		},
		record: (recorder, on) => record(recorder, on),
		ask: createAsk({
			session,
			url: supabaseUrl,
			key: supabasePublishableKey,
			fetch: fetch.bind(window),
			online,
			left: showLeft
		}),
		store: {
			...device,
			async put(table, row) {
				await device.put(table, row);
				await reread();
				tell();
			},
			async remove(table, id) {
				await device.remove(table, id);
				await reread();
				tell();
			},
			async clear() {
				await device.clear();
				await reread();
				tell();
			}
		}
	};
	const record = recordFor(lab, lab.store);
	/** The tab is no longer seen. Whoever has a microphone open listens for "leave" on its host, or on the document, and gives it back. */
	const leave = () => {
		if (shownTab) $(`panel-${shownTab}`).dispatchEvent(new Event("leave", { bubbles: true }));
	};
	function show(id, focus = false) {
		if (shownTab !== id) leave();
		const again = shownTab === id;
		shownTab = id;
		for (const t of TABS) {
			const on = t.id === id, b = $(`tab-${t.id}`);
			b.setAttribute("aria-selected", String(on));
			b.tabIndex = on ? 0 : -1;
			$(`panel-${t.id}`).hidden = !on;
		}
		if (location.hash !== `#${id}`) history.replaceState(null, "", `#${id}`);
		drawPick();
		if (focus) $(`tab-${id}`).focus();
		const tab = TABS.find((t) => t.id === id), host = $(`panel-${id}`);
		try {
			if (!mounted.has(id)) {
				mounted.add(id);
				tab.mount(host, lab);
			} else if (!again) tab.show?.();
		} catch (e) {
			console.error(e);
			host.textContent = "This part could not be opened. Reload the page. Your recordings are safe on this device.";
		}
	}
	const fromAddress = () => TABS.find((t) => `#${t.id}` === location.hash)?.id ?? "record";
	function drawTabs() {
		const list = $("tabs"), panels = $("panels");
		list.textContent = "";
		panels.textContent = "";
		mounted.clear();
		shownTab = null;
		for (const t of TABS) {
			const b = el("button", t.name, "tab");
			b.type = "button";
			b.id = `tab-${t.id}`;
			b.setAttribute("role", "tab");
			b.setAttribute("aria-controls", `panel-${t.id}`);
			b.onclick = () => show(t.id);
			add(list, b);
			const p = el("section");
			p.id = `panel-${t.id}`;
			p.setAttribute("role", "tabpanel");
			p.setAttribute("aria-labelledby", b.id);
			p.hidden = true;
			add(panels, p);
		}
	}
	$("tabs").onkeydown = (e) => {
		const i = TABS.findIndex((t) => t.id === shownTab), n = TABS.length, to = {
			ArrowRight: (i + 1) % n,
			ArrowDown: (i + 1) % n,
			ArrowLeft: (i + n - 1) % n,
			ArrowUp: (i + n - 1) % n,
			Home: 0,
			End: n - 1
		}[e.key];
		if (to === void 0) return;
		e.preventDefault();
		show(TABS[to].id, true);
	};
	window.addEventListener("hashchange", () => {
		if (shownTab) show(fromAddress());
	});
	window.addEventListener("pagehide", leave);
	for (const e of ["online", "offline"]) window.addEventListener(e, tell);
	let opened = false;
	const closed = (text = "") => {
		turn++;
		$("app").hidden = true;
		$("checking").hidden = true;
		$("in").hidden = false;
		$("inmsg").textContent = text;
	};
	session.ended(() => {
		leave();
		closed(`${LAB_ERRORS.SIGN_IN.say} Your recordings are still on this device.`);
	});
	async function start() {
		if (!session.signedIn()) return closed();
		const mine = ++turn;
		$("in").hidden = true;
		$("app").hidden = true;
		$("checking").hidden = false;
		$("again").hidden = true;
		$("checktext").textContent = "One moment…";
		const ok = await session.admin();
		if (mine !== turn) return;
		if (ok === "no") {
			session.signOut();
			return closed("This account is not an admin. Ask for it to be added.");
		}
		if (ok === "unknown") {
			$("checktext").textContent = "We could not check whether you are an admin, so the page stays closed.";
			$("again").hidden = false;
			return;
		}
		await reread().catch(() => say("This browser keeps nothing on the device, so recordings cannot be saved here. A private window does that. Open the page in a normal window."));
		if (mine !== turn) return;
		$("checking").hidden = true;
		$("app").hidden = false;
		$("left").textContent ||= "Free requests left today: not known yet.";
		if (!opened) {
			opened = true;
			drawTabs();
			show(fromAddress());
		}
		options();
	}
	async function options() {
		const a = await lab.ask("options", {});
		if (!a.ok) {
			if (a.code !== "SIGN_IN" && !left) $("left").textContent = `Free requests left today: not known. ${LAB_ERRORS[a.code].say}`;
			return;
		}
		for (const o of a.options) names.set(o.option.id, o.option.name);
		drawPick();
		tell();
	}
	$("in").onsubmit = (e) => {
		e.preventDefault();
		const pw = $("pw"), go = $("go");
		if (go.disabled) return;
		go.disabled = true;
		$("inmsg").textContent = "";
		session.signIn($("em").value.trim(), pw.value).then(() => {
			pw.value = "";
			return start();
		}, (x) => {
			$("inmsg").textContent = x.message;
		}).finally(() => {
			go.disabled = false;
		});
	};
	$("out").onclick = () => {
		leave();
		session.signOut();
		opened = false;
		shownTab = null;
		$("tabs").textContent = "";
		$("panels").textContent = "";
		say("");
		closed("You are signed out. Recordings stay on this device until you delete them.");
	};
	$("again").onclick = () => {
		start();
	};
	$("refresh").onclick = () => {
		options();
	};
	$("msgx").onclick = () => say("");
	start();

})();