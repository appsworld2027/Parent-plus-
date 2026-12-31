(function() {

// supabase/functions/_shared/voice-lab/contract.ts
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
			say: "The prompt holds a name from your list, a link, an e-mail address or letters we cannot check. Take it out first."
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
		MIC_BUSY: {
			status: 0,
			say: "The microphone could not be opened. Another app or a call may be using it. Close it and try again."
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

// admin/voice-lab/hear/conformer.ts
	const MOST = 20 * LAB.rate;
	const LEAST = 5 * LAB.rate;
	const FRAME$1 = LAB.rate / 50;
	const AROUND = 5;
	/** Places in the sound, each sample in exactly one piece. A cut lies in the quietest fifth of a second between 10 and 20 seconds after the last one; without a pause it can go through a word.
	*  Measured on 30 Dec 2026: no more wrong words than uncut. Hearing each piece half a second or a second longer and sorting the words by time was worse. */
	function piecesOf(sound) {
		const sum = [0];
		for (let n = 0; (n + 1) * FRAME$1 <= sound.length; n++) {
			let e = 0;
			for (let i = n * FRAME$1; i < (n + 1) * FRAME$1; i++) e += sound[i] ** 2;
			sum.push(sum[n] + e);
		}
		const out = [];
		let from = 0;
		while (sound.length - from > MOST) {
			const last = Math.floor(Math.min(from + MOST, sound.length - LEAST) / FRAME$1);
			let best = last, least = Infinity;
			for (let n = Math.ceil((from + MOST / 2) / FRAME$1); n <= last; n++) {
				const e = sum[Math.min(sum.length - 1, n + AROUND)] - sum[n - AROUND];
				if (e <= least) {
					least = e;
					best = n;
				}
			}
			out.push({
				from,
				to: best * FRAME$1
			});
			from = best * FRAME$1;
		}
		out.push({
			from,
			to: sound.length
		});
		return out;
	}
	const SIZE = 512;
	const WINDOW = 400;
	const HOP = 160;
	const BANDS = 80;
	const GUARD = 2 ** -24;
	const toMel = (f) => f < 1e3 ? f / (200 / 3) : 15 + Math.log(f / 1e3) / (Math.log(6.4) / 27);
	const toHertz = (m) => m < 15 ? m * 200 / 3 : 1e3 * Math.exp(Math.log(6.4) / 27 * (m - 15));
	const bands = () => {
		const top = toMel(LAB.rate / 2), edge = Array.from({ length: 82 }, (_, i) => toHertz(top * i / 81));
		return Array.from({ length: BANDS }, (_, m) => {
			const weights = [];
			let first = 0;
			for (let k = 0; k <= SIZE / 2; k++) {
				const f = k * LAB.rate / SIZE, v = Math.min((f - edge[m]) / (edge[m + 1] - edge[m]), (edge[m + 2] - f) / (edge[m + 2] - edge[m + 1]));
				if (v > 0) {
					if (!weights.length) first = k;
					weights.push(v * 2 / (edge[m + 2] - edge[m]));
				}
			}
			return {
				first,
				weights
			};
		});
	};
	function fourier(re, im) {
		for (let i = 1, j = 0; i < SIZE; i++) {
			let b = 256;
			for (; j & b; b >>= 1) j ^= b;
			j ^= b;
			if (i < j) {
				[re[i], re[j]] = [re[j], re[i]];
				[im[i], im[j]] = [im[j], im[i]];
			}
		}
		for (let len = 2; len <= SIZE; len <<= 1) {
			const a = -2 * Math.PI / len, h = len >> 1;
			for (let k = 0; k < h; k++) {
				const c = Math.cos(a * k), s = Math.sin(a * k);
				for (let i = k; i < SIZE; i += len) {
					const q = i + h, x = re[q] * c - im[q] * s, y = re[q] * s + im[q] * c;
					re[q] = re[i] - x;
					im[q] = im[i] - y;
					re[i] += x;
					im[i] += y;
				}
			}
		}
	}
	function features(sound) {
		const n = sound.length, steps = Math.max(1, Math.floor(n / HOP)), sharp = sound.map((x, i) => i ? x - .97 * sound[i - 1] : x), bell = Float64Array.from({ length: WINDOW }, (_, i) => .5 - .5 * Math.cos(2 * Math.PI * i / 399)), all = bands(), off = 56, data = new Float32Array(BANDS * steps), re = new Float64Array(SIZE), im = new Float64Array(SIZE);
		for (let t = 0; t < steps; t++) {
			re.fill(0);
			im.fill(0);
			const start = t * HOP - SIZE / 2 + off;
			for (let i = 0; i < WINDOW; i++) {
				const j = start + i;
				if (j >= 0 && j < n) re[off + i] = sharp[j] * bell[i];
			}
			fourier(re, im);
			all.forEach(({ first, weights }, m) => {
				let e = 0;
				weights.forEach((w, i) => {
					e += w * (re[first + i] ** 2 + im[first + i] ** 2);
				});
				data[m * steps + t] = Math.log(e + GUARD);
			});
		}
		for (let m = 0; m < BANDS; m++) {
			const row = data.subarray(m * steps, (m + 1) * steps);
			let mean = 0, spread = 0;
			for (const x of row) mean += x / steps;
			for (const x of row) spread += (x - mean) ** 2;
			spread = Math.sqrt(spread / Math.max(1, steps - 1)) + 1e-5;
			for (let i = 0; i < steps; i++) row[i] = (row[i] - mean) / spread;
		}
		return {
			data,
			steps
		};
	}
	/** One answer step is 40 ms; the last sign of the list means "nothing", and ▁ begins a word. */
	function wordsOf({ data, dims: [, steps, signs] }, tokens, after) {
		const out = [];
		let before = signs - 1;
		for (let t = 0; t < steps; t++) {
			let best = 0;
			for (let v = 1; v < signs; v++) if (data[t * signs + v] > data[t * signs + best]) best = v;
			const sign = tokens[best] ?? "";
			if (best !== signs - 1 && best !== before && !sign.startsWith("<")) {
				if (sign.startsWith("▁") || !out.length) out.push({
					text: "",
					from: after + t * .04,
					to: 0,
					timed: "engine",
					score: 1
				});
				const w = out.at(-1);
				w.text += sign.replace("▁", "");
				w.to = after + (t + 1) * .04;
				w.score = Math.min(w.score, Math.exp(data[t * signs + best]));
			}
			before = best;
		}
		return out.filter((w) => w.text);
	}
	/** `files`: the model, its signs, the engine; all checked by the page. */
	async function openConformer(program, [model, signs, engine]) {
		program.env.wasm.numThreads = 1;
		program.env.wasm.wasmBinary = engine;
		const tokens = [];
		for (const l of new TextDecoder().decode(signs).split("\n")) {
			const i = l.lastIndexOf(" ");
			if (i > 0) tokens[Number(l.slice(i + 1))] = l.slice(0, i);
		}
		const session = await program.InferenceSession.create(model, { executionProviders: ["wasm"] });
		return { async words(sound) {
			const out = [];
			for (const { from, to } of piecesOf(sound)) {
				const { data, steps } = features(sound.subarray(from, to)), r = await session.run({
					audio_signal: new program.Tensor("float32", data, [
						1,
						BANDS,
						steps
					]),
					length: new program.Tensor("int64", [BigInt(steps)], [1])
				});
				out.push(...wordsOf(r.logprobs, tokens, from / LAB.rate));
			}
			return out;
		} };
	}

// supabase/functions/_shared/review/words.ts
	const SMALL_WORDS = "am an and are as at be but by can did do for from go had has have he her him his how if in is it its let may me my no not of off oh ok on or our out she so than that the them then they this to too up us was we were what when who why will with yes you your".split(" ");
	const PLAIN_ENGLISH = "all ball bell big bow bright car card child day door face fair fall field fire free game god gold good green hall hand happy hard heart hill home hop ink jump kind king land light long love low man mark men mill moon new nice old one pen pet place play queen rain red ring rock rose run sand sea sing slow small son song star step stone sun sweet tall time ton town tree two wall water way week well win wind wise wood word work worth year young".split(" ");
	const EVERYDAY_ENGLISH = "said same sample part parts party partner partners balance balanced balances develop develops developed developing development device devices send sent bed monday tuesday wednesday thursday friday saturday sunday january february march april june july august september october november december".split(" ");
	const ORDINARY = "नहीं नाही मीठा मीठी मीठे रंगीत रंगीन रंगवणे रंगवले रंगवला रंगवली रंगवा रंगकाम रंगमंच रंगोली रंगबीरंगी रंगीबेरंगी राजा राज्य राजधानी रामायण देवता देवनागरी जयंती नीला नीली नीले हरा हरे रवा तारे तारों तारीख परीक्षा परीवार परीणाम परीचय परीसर परे सोने सोनेरी आशीर्वाद नवीन वर्षा फूले फूलं फूलपाखरू तनाव पलकें वेदना हरेक अनूभव अनूसार अनूस्वार अभीभावक अभीव्यक्ती रेखाएं अनूवाद अनूशासन अनूमती अनूमान मनूष्य कवीता अभीनय अभीनंदन अभीमान अभीप्राय करना करनी करने करणे करंयास करंयाचा करंयासाठी सूर्यनमस्कार सूर्यास्त सूर्योदय कलाकार कलाकृती कलाकारी नवरात्र नवरात्री नवा नवी नवे मनापासून मनोरंजन मनपसंद मनसे धंयवाद धनूष शीवाय शीवण शीवणकाम दीनांक दीनचर्या जाना जाने जानकारी जानवर जानता जानते जानती जानेवारी मानना मानते मानसीक गाना गाने गाणे गाणी सूरू सूरूवात सूरक्षा सूरक्षीत सूरेख प्रेमळ आनंदी शूभेच्छा शूभकामना शूभकामनाएं शूभारंभ वीजयी वीजयादशमी गणपती गणीत गणना बालक बालवाडी रीतीने चीत्रे चीत्रों चीत्रकला चीत्रपट गीते गीतों रेखीव रेखाटन रेखांकन रेखाचीत्र छायाचीत्र वर्षे वर्षों वर्षी नीशाण दीशेने आभार आभारी सारे सारी सारांश माहीती माहीत शानदार नमस्कार नमस्ते आयूष्य आयूर्वेद ईश्वर यशस्वी वीद्यार्थी वीद्यार्थ्यां वीद्यार्थीनी वीद्यार्थीयों वीद्यालय साईकील રંગીન રંગબેરંગી રાજા રાજ્ય રામાયણ જયંતી તારીખ તારો તારી તારે પરીક્ષા પરીવાર પરીણામ ધન્યવાદ નવરાત્રી નવૂં નવી નવા નવો આભાર આભારી સૂર્યનમસ્કાર વીદ્યાર્થી વીદ્યાલય કલાકાર કવીતા અનૂભવ અભીનય અભીનંદન દીવસ મનોરંજન મનપસંદ આનંદી ગણીત ચીત્રકામ ચીત્રો রাজা রাজ্য তারীখ তারপর পরীক্ষা পরীবার পরীষ্কার ধন্যবাদ মনে মনোযোগ অনূষ্ঠান অনূশীলন অভীনয অভীনন্দন অনূভব কবীতা রঙীন গণীত নতূন আনন্দে জযন্তী নববর্ষ দীনটী ਰਾਜਾ ਰਾਜ ਧੰਨਵਾਦ ਮਨਪਸੰਦ ਰੰਗੀਨ ਪਰੀਵਾਰ ਤਾਰੀਖ ਤਾਰੇ ਨਵਾਂ ਨਵੀਂ ਨਵੇਂ ਕਵੀਤਾ ਅਨੂਭਵ ਗਣੀਤ ଧନ୍ୟବାଦ ପରୀକ୍ଷା ପରୀବାର ରଙ୍ଗୀନ ରାଜା ତାରୀଖ କବୀତା ଗଣୀତ மணிநேரம் கவிதை இனிமேல் இனிய இனிப்பு இனிமை அன்புடன் அருமை அருமையாக அருமையான அருகில் ராஜா ధన్యవాదాలు ధన్యవాదములు కవిత కవితలు అనుభవం రంగులు మనస్సు మనసు తారీఖు भूमीका भूमीके जीतने जीतना महीने महीना महीने महीना दीशाओं दीशा नीशाना नीशाने மணிக்கு மணி മണിക്ക് ಧನ್ಯವಾದ ಪರೀಕ್ಷೆ ಪರಿವಾರ ರಾಜ್ಯ ರಂಗೋಲಿ ಮನೆ ಮನೆಯ ಕವಿತೆ ಅನುಭವ ಅಭಿನಯ ತಾರೀಖು പരീക്ഷ കവിത രാജ്യം മനസ്സ് മണിക്കൂര് അനുഭവം അഭിനയം".split(" ");
	const ENDINGS$1 = "ने को का की के से में पर ला चा ची चे च्या नी जी ને ના ની નો નૂં નાં માં થી પર એ কে ের তে ਨੂੰ ਨੇ ਦਾ ਦੇ ਦੀ ਦੀਆਂ ਤੋਂ ਨਾਲ କୂ ର ଙ୍କ ଙ୍କୂ ଙ୍କର ରେ".split(" ");
	const TAILS = "ना साठी सोबत सह शी हून त चं ही तील मध्ये वर कडे कडून पासून ं ंनी ंना ंचा ंची ंचे ंच्या ंत ंसाठी ों ओं यों માટે સાથે એ ઓ ઓને ઓની માં રા গূলী গূলো র ে ਾਂ ਵਾਸਤੇ ਲਈ கள் களை க்கு ுக்கு ை யை ில் உடன் ுடன் లు లో కి కు ని ను ಗಳು ಗೆ ಅನ್ನು ಯನ್ನು ಯಲ್ಲಿ ങ്ങള് ക്ക് ില് യില് യുടെ".split(" ");
	/** The one spelling these lists are kept in; a word of the coach is compared with them only in the same one (B1 of #963: "નું" was never found, the list holds "નૂં"). The same as canon in src/shared/childNames.ts. */
	const SHORT = "िुিুਿੁિુିୁ";
	const LONG = "ीूীূੀੂીૂୀୂ";
	/** Dots below a letter: `canon` leaves them out. */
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
	const words = (s) => new Set(s.split(" "));
	/** Names that are also words, in English, in Hindi written in Latin letters and in Hindi: the child only where they stand like a name. The English ones are those of voice-draft/splitByChild.ts. */
	const EVERYDAY = words("an am as art autumn basil bill bob brook can dawn do drew faith fern frank gene go grace grant guy hazel he heather hi hope iris is it ivy jack jade jay jewel joy june lily mark may me melody mercy miles my no noble on or patience pat pearl penny poppy ray rich river rob robin rose ruby sandy sky so sterling storm summer sunny true to up us violet we will winter april august sunday monday friday star angel lucky happy honey sweety baby prince king queen dance ball run sun moon sea diya kiya liya jaya gaya aya mera meri mere tera asha sona man mann jeet khel khushi shanti raj dil jal nadi hawa chand tara din raat kal aaj ab sab hum tum aap main ye yeh vo woh wo jo ek do teen char suman kiran दिया किया लिया जया गया आया मेरा मेरी मेरे तेरा आशा सोना मन जीत खेल खुशी ख़ुशी शांति राज दिल जल नदी हवा चाँद चांद तारा दिन रात कल आज अब सब हम तुम आप मैं ये यह वो वह जो एक दो तीन चार सुमन किरण");
	const PEOPLE_DO = words("was is did didn cried cries liked likes jumps runs hops hopped plays sang drew does doesn has had hasn needs need needed got seemed seems found loved loves enjoyed enjoys helped helps tried tries struggled struggles ran made makes kept felt looked looks became joined learned learnt worked played jumped landed walked balanced forgot asked told said came went sat stood listened lost stayed showed finished could couldn wasn isn wants wanted ne ko ka ki ke se ने को का की के से");
	const AND = words("and aur bhi with और भी");
	const BEFORE_PEOPLE = words("and with for to by from asked told gave helped help let paired like aur hit kicked pushed bit slapped touched grabbed smacked tripped kissed hurt");
	const MONTHS = words("may june april august sunday monday friday");
	const BEFORE_TIME = words("in on by until till since this next last from of");
	/** Written large at the start of a sentence, or anywhere, and nobody's name. */
	const NOBODY = words("today tomorrow yesterday everyone everybody nobody someone somebody anyone children child kids kid girls boys class classes some most many few both they this that these those the there then here it we he she you i all one two three four five time energy warm parents parent overall pace attendance our my your his her their group team what next last first when while where who how why if but and so because also only just maybe nothing everything something each every another other others more less much half very not no yes okay ok well good great nice practice practise landing balance jumping running drawing colour color colouring painting singing reading reciting listening blending dribbling passing shooting stretching music game games activity activities lesson beam ball mat mats cone cones floor paper room noise phonics football gymnastics dance art skating karate chess yoga english hindi marathi tamil telugu diwali holi christmas eid lego youtube zoom google whatsapp india mumbai pune delhi monday tuesday wednesday thursday friday saturday sunday january february march april may june july august september october november december purple red blue green yellow orange pink black white brown grey reading writing cutting pasting clapping coach teacher sir madam mam maam didi bhaiya mummy papa mother father");
	/** Found by reading the app's own lessons and notes with common Indian names as the list. */
	const MORE_COMMON = "make makes made say says away ready join need rope rise path goal sit sits suit which base deep rava tala late shaam mini sigh raga eight mate hint six dish shine bath sing sings advanced gone rest contact nail speed handwriting calligraphy roman different castling clay bat bunny whoever controlled layers acrylic whose funny sketching role tick explaining notebook flexibility quiet intermediate fee matches tabla wed fri sat tue thu read reads road roll mode main name team done saw seen move moves paint paints painted warm warmup threw throw maine mai humne tumne aapne sabne maara maari maare maaro khel khela khele khelo sang came calm she there drum red rassi maine jaldi chalo chala chali bola boli dekha dekho bachhon bachchon bachon khush naya naye nayi beat aaram karna karne karke samay dhyan sahi tarah kala sawa leta lete baat maza mazaa accha acha achha bahut thoda kaam saath sath baad pani haath hath pair phir fir abhi lekin wala wali agli agle वार्म हैं दस रहे रहा रही बात काला काली कला स्वर माला गीत पुल पल रोशनी मुस्कान दिशा निशान पीली लेता लेते मेंढक साथ बाद हाथ पैर काम पानी".split(" ");
	/** Marks nobody sees. */
	const UNSEEN = /[\u00AD\u061C\u180E\u200B-\u200F\u202A-\u202E\u2060-\u206F\uFE00-\uFE0F\uFEFF]/gu;
	/** Before "ने" (and "ne") stands whoever did something: mostly a name. These are the others. */
	const DOERS = words("सब सबने बच्चों बच्चे बच्ची बच्चियों दोनों तीनों चारों लड़कों लड़कियों लड़के लड़की किसी हर एक सभी कुछ लोगों ग्रुप टीम क्लास टीचर कोच मैडम सर मम्मी पापा माँ पिता पेरेंट्स दूसरे दूसरों बाकी जिस उस इस उन इन मैं हम आप तुम खुद भी ही sab sabhi bachchon bachon bachche bachhe bache dono teeno kisi har ek kuch logon group team class teacher coach madam sir mummy papa dusre dusron baaki jis us is un in main hum aap tum khud bhi hi ladkon ladkiyon ladke ladki unho inho");
	const DOER = new Set([...DOERS].map((w) => w.normalize("NFC")));
	/** Written large in front of a name, and no part of it: "Sirf Rehan", "Finally Rehan". */
	const IN_FRONT = words("sirf haan han finally suddenly usually sometimes often surprisingly luckily thankfully still even later earlier again once twice shayad kabhi aakhir shuru subah shaam instead however although though since unless both neither either unlike dear bravo thanks give gave help helped ask asked tell told show encourage encouraged praise praised watch watched remind reminded keep try even after before let saw see next while with for call move pair push seat spend speak check loved noticed like little really great good well love use make put start bring because aur our वाह सिर्फ हाँ हां शायद");
	const TITLES = words("mr mrs ms miss dr sir madam shri smt");
	const SIGNS = {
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
				out += SIGNS[c] ?? c;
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
	/** Names whose other usual form no rule gives: English ones in Hindi letters, and second spellings. */
	const OTHER_FORM = /* @__PURE__ */ new Map();
	for (const [a, b] of "john जॉन|michael माइकल|mary मैरी|sunny सनी|honey हनी|lucky लकी|eva ईवा|rose रोज़|bobby बॉबी|david डेविड|daniel डेनियल|joseph जोसेफ|sara सारा|angel एंजल|faith फेथ|jhanvi जान्हवी|janhvi जान्हवी|ahmed अहमद|rhea riya|anoushka anushka|gowri gauri|muhammad mohammed|zane zain|sye sai|joe jo|kyara kiara|jon john|katherine kathryn|eshan ishan|joy जॉय|jo जो|will विल|hope होप|grace ग्रेस|harry हैरी|jack जैक|tom टॉम|anna एना|maria मारिया|simon साइमन|peter पीटर|ruby रूबी|lily लिली|chris क्रिस".split("|").flatMap((p) => {
		const [l, h] = p.split(" ");
		return [[l, h.normalize("NFC")], [norm(h), l]];
	})) OTHER_FORM.set(a, [...OTHER_FORM.get(a) ?? [], b]);
	/** Written onto a name: in Indian scripts the app's own list, longest first; in Latin letters what coaches type. */
	const JOINED = [...new Set([...ENDINGS$1, ...TAILS].map((e) => canon(e.normalize("NFC"))))].sort((a, b) => b.length - a.length);
	const TAKEN_AWAY = new RegExp(`${UNSEEN.source}|${DOTS.source}`, "u");
	/** "રેહાને ... ગીત ગાયું": what is done here is done to a thing and never to a person, and nobody else in the line does it (no other word in "-એ"), so the "-ને" is Rehan's own. "બોલ આપ્યો, મદદ કરી, કહ્યું, બતાવ્યું" can be done to Reha: they stay a question. */
	const NO_OTHER_DOER = "(?:(?:[\\p{L}\\p{M}]+(?:ી|ઈ)ને|આજે|સાથે|માટે|હવે|વખતે|અંતે|ધીમે|ધીરે|દિવસે|કાલે|વચ્ચે|પાસે|રીતે|(?![\\p{L}\\p{M}]*[ેએ](?![\\p{L}\\p{M}]))(?!(?:મેં|અમે|તેણે|એણે|કે)(?![\\p{L}\\p{M}]))[\\p{L}\\p{M}]+)\\s+){0,7}?";
	const DONE = "(?:્યો|્યું|્યા|્યાં|ી|યો|યું|યા|યાં|ઈ)(?:\\s+(?:છે|હતો|હતી|હતું|હતા|હતાં))?\\s*(?:[.!?।]|$)";
	const TO_A_THING = new RegExp(`^\\s+${NO_OTHER_DOER}(?:(?:દોર|ગા|વગાડ|જાળવ|સુધાર|ફટકાર|ઝીલ|પૂર|ભેળવ|પાથર)${DONE}|(?:પ્રેક્ટિસ|પ્રૅક્ટિસ|કસરત|કસરતો|બેટિંગ|બોલિંગ|ફિલ્ડિંગ|ડ્રિબલિંગ|મહેનત|પ્રયત્ન|કોશિશ|ડાન્સ|નૃત્ય|યોગ|આસન|ગોલ|અભ્યાસ|સુધારો|નમન|રજૂઆત|નમસ્કાર|વોર્મઅપ|પૂરું|પૂરી|પૂરો|પૂરા) કર${DONE}|(?:બોલ|બૉલ|દડો|કેચ|કૅચ|તાલ|લય) પકડ${DONE}|ભાગ લી(?:ધો|ધું)\\s*(?:છે|હતો)?\\s*(?:[.!?।]|$)|(?:પોઇન્ટ|પોઈન્ટ|રન) (?:મેળવ|બનાવ)${DONE})`, "u");
	/** "રાજની મહેનત સારી હતી": a thing of the right gender right behind it, and then only what that thing is or did, to the end of the sentence. Then "-ની" and "-ના" can only mean "of", whoever the longer name could be. With a deed ("રાજની બેગ લાવી") Rajni may be the one, and a role ("કેપ્ટન છે") is no thing. */
	const HOW_IT_IS = "(?:દરેક|આખ[ીા]|ખૂબ|બહુ|ઘણ[ીાોું]|એકદમ|આજે|હવે|પણ|વધુ|થોડ[ીાોું]|સરસ|સુંદર|ઉત્તમ|મસ્ત|જોરદાર|જબરદસ્ત|મજબૂત|સ્થિર|સ્પષ્ટ|યોગ્ય|બરાબર|ઝડપી|લાલ|વાદળી|સાર[ીા]|નવ[ીા]|જૂન[ીા]|મોટ[ીા]|નાન[ીા]|સીધ[ીા]|ઊંચ[ીા]|ધીમ[ીા]|પહેલ[ીા]|બીજ[ીા]|છેલ્લ[ીા]|બધ[ીા]|પાક[ીા]|ચોખ્ખ[ીા]|સ્વચ્છ)";
	const IT_IS = "(?:(?:હત[ીા]|છે|નથી|નહોત[ીા]|દેખા(?:ઈ|ય|યા|ઇ)|વધ(?:ી|્યા|ે)|સુધર(?:ી|્યા|ે)|ઘટ(?:ી|્યા|ે)|થ(?:ઈ|યા|ાય)|બદલા(?:ઈ|યા)|લાગ(?:ી|્યા))(?![\\p{L}\\p{M}])\\s*){1,2}(?:[.!?।]|$)";
	const OF_HER = new RegExp(`^\\s+(?:${HOW_IT_IS}\\s+){0,2}(?:બેગ|બૅગ|બોટલ|બૉટલ|વારી|પેન્સિલ|ચોપડી|નોટબુક|ખુરશી|સાઇકલ|સાયકલ|પ્રેક્ટિસ|પ્રૅક્ટિસ|કિક|બેટિંગ|બોલિંગ|ફિલ્ડિંગ|સર્વિસ|ગતિ|ઝડપ|સ્પીડ|મહેનત|એનર્જી|ઊર્જા|તાકાત|ટેકનિક|ટેક્નિક|પકડ|ગ્રીપ|લવચીકતા|એકાગ્રતા|ચપળતા|સ્ફૂર્તિ|શિસ્ત|આવડત|રમત|તૈયારી|ભૂલ|ડ્રોઇંગ|વાર્તા|છલાંગ|દોડ|યાદશક્તિ|આંગળીઓ|આંખો|મુદ્રા|સમજ|જિજ્ઞાસા|સ્થિરતા)\\s+(?:${HOW_IT_IS}\\s+){0,3}${IT_IS}`, "u");
	const OF_HIS = new RegExp(`^\\s+(?:${HOW_IT_IS}\\s+){0,2}(?:શોટ|શૉટ|શોટ્સ|પગ|હાથ|ખભા|ઘૂંટણ|સ્ટેપ|સ્ટેપ્સ|પાસ|કેચ|કૅચ|પંચ|થ્રો|સ્ટ્રોક|સ્ટ્રોક્સ|અક્ષરો|રંગો|શબ્દો|જવાબ|જવાબો|સવાલો|પ્રશ્નો|પ્રયત્નો|આસનો|પોઝ|કૂદકા|ગુણ|વાળ|શ્વાસ|હાવભાવ|મૂવ્સ|સ્કોર|રન|ચિત્રો)\\s+(?:${HOW_IT_IS}\\s+){0,3}${IT_IS}`, "u");
	/** Verbs that are also a name: "कर दिया" is no child. */
	const GAVE = words("diya kiya liya gaya aya दिया किया लिया गया आया दी की ली");
	/** Common words that sound like a name, or are one letter away from one. */
	const COMMON = new Set([
		...SMALL_WORDS,
		...PLAIN_ENGLISH,
		...EVERYDAY_ENGLISH,
		...ORDINARY,
		...MORE_COMMON
	].map((w) => w.normalize("NFC")));
	/** Hindi words that no child is called, though they sound like a name. */
	const NOT_A_NAME = words("में मे खेल खेला खेली खेले रस्सी आकार समय जी हैं दस रहे रहा रही बात काला काली पुल पल पीली लेता लेते साथ बाद हाथ पैर काम पानी वार्म मेरा मेरी करना करने करनी मीठा मीठी नीला नीली नीले नया नयी नई नए मन दिन रात कल आज सब हम तुम आप मैं");
	/** The most common Hindi and Hinglish words of a class: hidden only when a name on the list is written exactly so (P314, 28 Dec 2026). Those that are also names, such as "khushi", stand in ALSO_WORDS instead. */
	const OF_A_CLASS = new Set(words("शांत शान्त खेल खेला खेली खेले खेलो खेलते खेलना रस्सी समय आकार मेरा मेरी मेरे हमारा हमारी हमारे तुम्हारा उसका उसकी उसके इसका इसकी अपना अपनी अपने हम तुम आप मैं में मे मैंने हमने सबने उसने इसने उनको इनको मुझे हमें यह ये वह वो जो जब तब अब आज कल अभी फिर बाद पहले साथ पास दूर ऊपर नीचे आगे पीछे अंदर बाहर यहाँ यहां वहाँ वहां कहाँ कैसे क्यों क्या कौन कितना कितने बहुत थोड़ा थोड़ी ज़्यादा ज्यादा कम सब सभी कुछ एक दो तीन चार पांच पाँच दस बार है हैं था थी थे हो हुआ हुई हुए रहा रही रहे गए गई गयी जाना जाओ आना आओ आए आई आते करो करना करते करके कर रखना रखो पकड़ो पकड़ा पकड़ना कूदा कूदना कूदो दौड़ा दौड़ना दौड़ो भागा चला चली चले चलो चलना बैठा बैठो बैठना खड़ा खड़े उठा उठो देखा देखो देखना सुना सुनो सुनना बोला बोले बोलो सीखा सीखो सीखना सिखाया गाना गाया गाने नाच नाचे बनाया बनाना बनाए रंग लाल पीला पीली नीला काला काली हरा सफेद गोल गेंद बॉल खिलौना कागज कैंची काम पानी हाथ पैर सिर कमर घुटना मज़ा मजा मज़े मजे अच्छा अच्छी अच्छे सही गलत तेज़ धीरे जल्दी मुश्किल आसान बड़ा बड़ी छोटा छोटी नया नई नए बच्चे बच्चों बच्चा कक्षा क्लास कहानी कविता मिला मिले मिली मिलाया मिलाओ आराम khel khela kheli khele khelo khelte khelna rassi samay aakar akaar akar mera meri mere hamara hamari hamare uska uski uske iska iski apna apni apne hum tum main mein mai maine humne sabne usne isne unko mujhe hame yeh ye woh wo jab tab ab aaj kal abhi phir baad pehle saath sath paas door upar neeche niche aage peeche andar bahar yahan wahan kahan kaise kyun kya kaun kitna kitne bahut thoda thodi zyada jyada kam sab sabhi kuch ek teen paanch panch das baar hai hain tha thi the hua hui hue raha rahi rahe gaye gayi jana jao aana aao aaye aayi karo karna karte karke kar rakhna rakho pakdo pakda pakadna kooda koodna koodo dauda daudna daudo bhaga chala chali chale chalo chalna baitha baitho baithna khada khade utha utho dekha dekho dekhna suna suno sunna bola bole bolo seekha seekho seekhna sikhaya gaana gaya gaane naach naache banaya banana banaye rang laal peela peeli neela kaala kaali hara safed gol gend khilona kagaz kainchi kaam pani haath hath pair sir kamar ghutna maza mazaa maze accha acha acchi acche achha sahi galat tez dheere jaldi mushkil aasan bada badi chhota chota chhoti choti naya nayi naye bachche bachcho bachchon bachcha kaksha kahani mila mile mili milaya milao aaram aram").values().map((w) => w.normalize("NFC")));
	/** Everyday Gujarati words of a class, above all those that end like a doer's name (-એ, -ને) or sound like a name: "જોઈએ" (needs) is not Joy (P385, 29 Dec 2026). No native speaker has read this list. */
	for (const w of words("જોઈ જોઈએ જોઈને જોયું જોયો જોયા જોવા જોવું સવારે સાંજે બપોરે રાતે દિવસે વખતે સમયે સાથે હાથે પગે ઘરે અંતે છેલ્લે પહેલે પહેલા બીજે ત્રીજે આગળ પાછળ ઉપર નીચે વચ્ચે ધીમે ધીરે મારે તારે અમારે તમારે મને તને એને તેને તેમને અમને તમને બધાને કોઈને કોને જેને પોતાને એણે તેણે મેં તમે અમે આપણે બધાએ બધા સૌએ બંનેએ કોઈએ કોણે એકે બાળકોએ બાળકો બાળકે બાળકને છોકરાએ છોકરીએ છોકરાઓએ છોકરીઓએ છોકરાને છોકરીને શિક્ષકે કોચે ટીમે મમ્મીએ પપ્પાએ આવે જાય રમે કરે બોલે ચાલે દોડે કૂદે પકડે ફેંકે મૂકે રાખે શીખે સાંભળે બેસે ત્યારે જ્યારે અત્યારે ક્યારે અને છે હતો હતી હતા રમીને કરીને લઈને જઈને આવીને ગાઈને કૂદીને દોડીને પકડીને બેસીને હસીને બોલીને રહીને શીખીને સાંભળીને ચાલીને બનાવીને રમવાને બોલને દડાને ગીતને રંગને તાલને દોરડાને રમ્યો રમ્યું રમ્યા રમી આજે કાલે હવે પછી સારું સારી સરસ ખૂબ મદદ")) OF_A_CLASS.add(w.normalize("NFC"));
	/** Names that are also words, by their sound, so in both scripts: such a child is always asked. Besides these, every word of the lists above. */
	const ALSO_WORDS = new Set([...words("khushi joy asha aasha taara hope grace faith will may rose star sunny happy lucky honey sweety angel dream sky rain summer autumn winter spring april june august dawn eve holly ivy lily jasmine poppy daisy violet iris olive ruby pearl amber crystal jade gem jewel melody harmony mercy patience charity prudence verity trinity christian frank ernest mark bill bob jack rob nick pat drew art sandy rich rusty gene grant chase hunter miles river brook forest cliff glen heath ray skye king prince princess earl major om dil mann man suraj sooraj chand chanda jyoti roshni pooja puja prem pyar shanti shakti suman kiran kamal aarti arti deepak deep deepa sagar megha badal barsha varsha barkha pushpa phool lata gita geeta kavita kahani kalpana sapna smriti bharat laal lal nil neela nila hari shyam kala kali moti heera ratna mani sona chandi raja rani raj maharaja guru vir jeet jay vijay vijaya ajay khel akash aakash dharti usha sandhya rekha naina madhu amrit jal ganga nadi hawa pavan pawan anand ananda sukh karma dharma satya shraddha bhakti mala maya leela kriti aakriti vandana prarthana sadhana seema himmat bahadur noor nur iman insaan pari gulab chameli mehndi mehendi suhana suhani sundar pyari meethi laddu chotu chhotu motu munna munni guddu guddi babu baby prakash ujjwal aman shaan shan umang utsav tarang lehar sangeeta sangeet sur swara sargam raag taal nritya titli mor koyal mayur hans sher chetan chetna jeevan umeed ummeed dua barkat sahil kinara manzil mehak khushbu khushboo sugandh chandan kesar tulsi neem sneh prerna prerana bhavna bhavana ichha akanksha abhilasha tamanna armaan gaurav garima mahima samarth saksham sahaj saral shubh mangal ravi ekta anant amar kushal anmol param uday vani dhara tej tejas chanchal sheetal shital komal nirmal pavitra nishchay sankalp lakshya laksh kadam dhyan dhyaan vishwas samay gyan vidya shiksha pragati unnati vikas nayan lakshmi durga saraswati ganesh krishna shiva ram ")].filter(Boolean).map(sound));
	/** What may stand on a name that is still that name, letter for letter. */
	const SURE_ENDINGS = words("ko ne ka ki ke se को ने का की के से");
	/** Behind a name: somebody does something. */
	const IS_DOING = new Set([...PEOPLE_DO].filter((w) => !/^(?:ka|ki|ke|se|का|की|के|से)$/.test(w)));
	const TO_PERSON = words("give gave help helped ask asked tell told show showed remind praise encourage encouraged watched saw let paired");
	/** Also names, and nothing one says of a class: typed in small letters they are the child. */
	const HARDLY_WORDS = words("raj ravi akash aakash gaurav vijay vijaya ajay krishna ganesh lakshmi laxmi durga saraswati shiva hari shyam garima mahima vikas tejas anmol vir jeet aman chetan naina kiran suman");
	/** In no other list, but children are called so. */
	const CALLED_TOO = new Set([...words("दिया jaya roshni रोशनी navin नवीन")].map(sound));
	const HARDLY_SOUNDS = new Set([...HARDLY_WORDS].map(sound));
	/** Who somebody is to a child, never what they are called: such a word may stand on any page. A list, and nothing by its ending: "Salman" and "Peter" are names. Words that are also names (Anna, Prince, Guru, Nan) are left out: a name too many hidden is better than one shown (P314, rule A8). */
	const ROLE = new RegExp(`^(?:uncle|aunt|aunty|auntie|mother|father|mom|mum|mummy|mommy|mumma|mamma|mama|mami|maa|dad|daddy|papa|pitaji|parent|parents|brother|sister|sibling|cousin|grand(?:ma|pa|mother|father|parents?)|granny|step(?:father|mother|brother|sister|dad|mom)|nephew|niece|husband|wife|family|guardian|friend|friends|neighbou?r|stranger|teacher|sir|madam|ma[’']?am|miss|coach|trainer|tutor|helper|assistant|instructor|principal|doctor|dentist|nurse|driver|conductor|watchman|guard|chowkidar|cook|maid|nanny|ayah|babysitter|carer|caretaker|cleaner|sweeper|gardener|mali|shopkeeper|plumber|electrician|photographer|policeman|police|man|men|woman|women|boy|boys|girl|girls|child|children|kid|kids|baby|someone|somebody|everyone|everybody|nobody|chacha|chachu|chachi|taya|tau|tauji|tai|taiji|mausa|mausi|masi|maushi|bua|phupha|fufa|dada|dadi|dadaji|dadiji|nana|nani|nanaji|naniji|bhai|bhaiya|behen|bahan|didi|jija|jiju|bhabhi|devar|dost|saheli|padosi|padosan|naukar|naukrani|malik|aadmi|admi|aurat|ladka|ladki|ladke|baccha|bachcha|bacche|bachche|bacchon|bachchon|kisi|koi|अंकल|आंटी|माँ|मां|मम्मी|पापा|पिताजी|भाई|भैया|बहन|दीदी|चाचा|चाचू|चाची|ताऊ|ताई|मामा|मामी|मौसा|मौसी|बुआ|फूफा|दादा|दादी|नाना|नानी|जीजा|भाभी|दोस्त|सहेली|पड़ोसी|नौकर|मालिक|आदमी|औरत|लड़का|लड़की|लड़के|बच्चा|बच्चे|बच्चों|टीचर|सर|मैडम|कोच|डॉक्टर|ड्राइवर|चौकीदार|गार्ड|किसी|कोई)$`, "iu");
	/** English words an answer may use though a child is called so; written small they are the word. */
	const AS_WORD = words("joy hope grace will may faith rose star sunny happy can rich mark dawn summer winter spring autumn");
	/** What a line may begin with. */
	const DID = words("held kept sang drew read ran made took gave stood sat built found felt put hit let lost threw caught swung hung fell got went came did had was used hold keep try give take make put stand sit run sing draw say said swam rode wrote drank ate spoke heard knew thought brought bought taught led met won began broke chose spun slid");

// admin/voice-lab/hear/same.ts
	const tidy = (w) => w.normalize("NFD").replace(/\u093C/g, "").replace(/ँ/g, "ं").normalize("NFC").toLowerCase();
	/** A word in English letters and the only words in Hindi letters it may be: where the sound alone says too much ("ka" is not "कह") or too little ("mein" is "में"). */
	const ONLY = new Map("a अ ए|aap आप|and एंड ऐंड एण्ड|an एन ऐन अन|are आर|as एज ऐज|at एट ऐट|ab अब|activity एक्टिविटी|all ऑल|balance बैलेंस|ball बॉल|be बी|but बट|by बाय बाई|colour कलर|color कलर|confident कॉन्फिडेंट|do दो डू|focus फोकस|for फॉर फोर|game गेम|go गो|group ग्रुप|hai है|hain हैं|he ही|her हर|hi ही हाय|his हिज|hu हूं|hum हम|in इन|is इस इज|it इट|ka का|kaam काम|kal कल|kam कम काम|kyu क्यों|kyun क्यों|mai मैं|main मैं|me में मे मी|mein में|my माय माई|na ना न|no नो|of ऑफ ऑव|on ऑन|or और ऑर|practice प्रैक्टिस|practise प्रैक्टिस|she शी|so सो|sound साउंड|teacher टीचर|the थे द दी दि|they दे|time टाइम|to तो टू टु|tum तुम|up अप|us उस अस|vah वह|vo वो वह|voh वो वह|was वाज वॉज|warm वार्म|we वी|were वर|with विद विथ|wo वो वह|woh वो वह|ya या|yah यह|ye ये यह|yeh ये यह|you यू".split("|").map((l) => {
		const [w, ...forms] = l.split(" ");
		return [w, new Set(forms.map(tidy))];
	}));
	/** English words whose u Hindi writes as अ: "jump" is "जंप". */
	const SHORT_U = new Set("bus club cup drum drums fun hug hugs jump jumped jumping jumps just lunch much must number rug run runner running runs stuck such under".split(" "));

// admin/voice-lab/hear/names.ts
/** Written onto a name. */
	const ENDINGS = "ने को से के का की में जी ne ko se ke ji s".split(" ");

// admin/voice-lab/hear/score.ts
	const FRAME = LAB.rate / 50;
	/** Loudness of every 20 ms, dB below full scale. */
	const loudness = (s) => Array.from({ length: Math.floor(s.length / FRAME) }, (_, n) => {
		let sum = 0;
		for (let i = n * FRAME; i < (n + 1) * FRAME; i++) sum += s[i] ** 2;
		return 10 * Math.log10(sum / FRAME + 1e-10);
	});

// admin/voice-lab/hear/needle.ts
/** Puts the model into a started engine. Throws when it is not taken. */
	function openNeedle(m, model) {
		const put = (b) => {
			const p = m._malloc(Math.max(4, b.length));
			if (!p) throw new Error("memory");
			m.HEAPU8.set(b, p);
			return p;
		}, text = (t) => t ? put(new TextEncoder().encode(`${t}\0`)) : 0, cap = 1 << 20;
		const file = put(model);
		try {
			if (m._needle_load(file, BigInt(model.length)) < 0 || !(m._needle_models() & 2)) throw new Error("model");
		} finally {
			m._free(file);
		}
		const call = (samples, language, keywords, go) => {
			const all = [], keep = (p) => {
				if (p) all.push(p);
				return p;
			};
			try {
				const pcm = samples ? keep(put(new Uint8Array(samples.buffer, samples.byteOffset, samples.byteLength))) : 0, l = keep(text(language)), k = keep(text(keywords)), out = keep(m._malloc(cap));
				if (!out) throw new Error("memory");
				if (go(pcm, samples?.length ?? 0, l, k, out) < 0) throw new Error("engine");
				const a = JSON.parse(m.UTF8ToString(out));
				return {
					words: a.words ?? [],
					pending: a.pending ?? "",
					received: a.received ?? 0
				};
			} finally {
				all.forEach((p) => m._free(p));
			}
		};
		return {
			hear: (s, language, keywords) => call(s, language, keywords, (p, n, l, k, out) => m._needle_transcribe(p, n, l, k, 1, out, cap)),
			feed: (s, language, keywords) => call(s, language, keywords, (p, n, l, k, out) => m._needle_stream_transcribe_process(p, n, l, k, out, cap)),
			stop: () => call(null, null, null, (_p, _n, _l, _k, out) => m._needle_stream_transcribe_stop(out, cap))
		};
	}
	const word = (w, after) => ({
		text: w.word,
		from: w.start + after,
		to: w.end + after,
		timed: "engine",
		score: Math.min(1, Math.max(0, w.probability))
	});
	/** The whole recording once, as the maker built it. Seen on 30 Dec 2026: it can leave out a whole sentence after a pause. Hearing that stretch again, or cutting at pauses beforehand, brought it back
	*  but added words nobody said in noise (3 of 17 noisy recordings), so neither is done: the page says where there was sound and no word (`unheard`). */
	const hearAll = (needle, samples, language, keywords) => needle.hear(samples, language, keywords).words.map((w) => word(w, 0));
	/** A live talk. The engine hears the open stretch again with every pass, so a long stretch is slow: it is closed at a pause after 5 seconds, at the latest after 15. */
	function talking(needle, language, keywords) {
		let waiting = [], after = 0, open = 0, loudest = -50;
		const sure = [];
		const count = () => waiting.reduce((n, x) => n + x.length, 0);
		const take = (most) => {
			const all = new Float32Array(count());
			let at = 0;
			for (const x of waiting) {
				all.set(x, at);
				at += x.length;
			}
			waiting = all.length > most ? [all.slice(most)] : [];
			return all.slice(0, most);
		};
		const close = () => {
			sure.push(...needle.stop().words.map((w) => word(w, after)));
			after += open;
			open = 0;
		};
		const pass = () => {
			const s = take(20 * LAB.rate), h = needle.feed(s, language, keywords), last = loudness(s.slice(-.4 * LAB.rate)), end = after + (open += s.length / LAB.rate);
			sure.push(...h.words.map((w) => word(w, after)));
			loudest = Math.max(loudest, ...loudness(s));
			let pending = h.pending.split(/\s+/).filter(Boolean);
			if (open >= 15 || open >= 5 && last.length && Math.max(...last) < loudest - 25) {
				close();
				pending = [];
			}
			const from = sure.at(-1)?.to ?? 0;
			return {
				words: [...sure, ...pending.map((text) => ({
					text,
					from,
					to: Math.max(from, end),
					timed: "estimated",
					score: null
				}))],
				settled: sure.length,
				covered: end
			};
		};
		return {
			add: (s) => {
				waiting.push(s);
			},
			/** Enough for a pass. */ due: () => count() >= LAB.rate,
			pass,
			end: () => {
				while (count()) pass();
				close();
				return sure;
			}
		};
	}

// admin/voice-lab/hear/serve.ts
	function serve(post, tools) {
		let engine = null, talk = null, planned = false;
		const failed = (id, code) => post({
			id,
			is: "failed",
			code
		});
		const step = () => {
			planned = false;
			if (!talk?.is.due()) return;
			const { id, is } = talk;
			try {
				post({
					id,
					is: "words",
					...is.pass()
				});
				plan();
			} catch {
				talk = null;
				failed(id, "NOT_HERE");
			}
		};
		const plan = () => {
			if (!planned && talk?.is.due()) {
				planned = true;
				setTimeout(step, 0);
			}
		};
		return async (m) => {
			const t = performance.now(), done = (words = []) => post({
				id: m.id,
				is: "done",
				words,
				ms: Math.round(performance.now() - t)
			});
			try {
				if (m.do === "up") {
					await tools.up?.();
					return done();
				}
				if (m.do === "load") {
					engine ??= await tools.open(m.files);
					return done();
				}
				if (!engine) return failed(m.id, "NOT_HERE");
				if ("words" in engine) return m.do === "hear" ? done(await engine.words(m.samples)) : failed(m.id, "NOT_HERE");
				if (m.do === "hear") return done(hearAll(engine, m.samples, m.language, m.keywords));
				if (m.do === "live") {
					talk = {
						id: m.id,
						is: talking(engine, m.language, m.keywords)
					};
					return;
				}
				if (m.do === "feed") {
					if (talk?.id === m.id) {
						talk.is.add(m.samples);
						plan();
					}
					return;
				}
				if (talk?.id === m.id) {
					const { is } = talk;
					talk = null;
					done(is.end());
				}
			} catch (e) {
				failed(m.id, e instanceof Error && e.message in LAB_ERRORS ? e.message : "NOT_HERE");
			}
		};
	}

// admin/voice-lab/hear/worker.ts
	const me = globalThis;
	function needle() {
		me.importScripts("needle/needle.js");
		return { open: async ([model, wasmBinary]) => openNeedle(await me.createNeedle({
			wasmBinary,
			print() {},
			printErr() {}
		}), model) };
	}
	/** A module, so not with importScripts. Its address is made here: the build then leaves it a file of its own. */
	function indic() {
		const program = import(new URL("onnx/ort.wasm.bundle.min.js", me.location.href).href);
		program.catch(() => {});
		return {
			up: () => program,
			open: async (files) => openConformer(await program, files)
		};
	}
	const hear = serve((m) => me.postMessage(m), me.name === "indic" ? indic() : needle());
	me.onmessage = (e) => {
		hear(e.data);
	};

})();