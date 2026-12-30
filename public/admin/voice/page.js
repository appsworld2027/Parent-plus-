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

// admin/voice-lab/doubt/tab.ts
	const doubtTab = {
		id: "doubt",
		name: "Doubtful words",
		mount: (host) => {
			host.textContent = "Not built yet.";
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
	const liveTab = {
		id: "live",
		name: "Live transcript",
		mount: (host) => {
			host.textContent = "Not built yet.";
		}
	};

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
	/** 30 Dec, 14:05, in the time of this device. */
	const when = (iso) => new Date(iso).toLocaleString("en-GB", {
		day: "numeric",
		month: "short",
		hour: "2-digit",
		minute: "2-digit"
	});
	const newId = () => crypto.randomUUID();

// admin/voice-lab/inputs.ts
	const PLACE$1 = "voice-lab-inputs";
	const LANGUAGES = [
		["auto", "Auto"],
		["en", "English"],
		["hi", "Hindi"],
		["hinglish", "Hinglish"]
	];
	const NONE = {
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
		let now = kept(keep) ?? { ...NONE };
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
				now = { ...NONE };
				try {
					keep.removeItem(PLACE$1);
				} catch {}
				fill();
				for (const k of keys) f[k].fault("");
				changed();
			}
		};
	}

// admin/voice-lab/record/tab.ts
	const recordTab = {
		id: "record",
		name: "Recording",
		mount: (host) => {
			host.textContent = "Not built yet.";
		}
	};

// admin/voice-lab/results.ts
	const resultsTab = {
		id: "results",
		name: "Results",
		mount: (host) => {
			host.textContent = "Not built yet.";
		}
	};

// admin/voice-lab/review/tab.ts
	const reviewTab = {
		id: "review",
		name: "Review",
		mount: (host) => {
			host.textContent = "Not built yet.";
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
	const session = createSession({
		url: supabaseUrl,
		key: supabasePublishableKey,
		fetch: fetch.bind(window),
		keep: (() => {
			try {
				return sessionStorage;
			} catch {
				return nowhere;
			}
		})()
	});
	const device = openStore();
	const waiting = [];
	let left = null;
	let transcripts = [];
	let recordings = [];
	let picked = null;
	let wish = {};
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
	const good = () => transcripts.filter((t) => t.result.ok && !t.live);
	const madeAt = (t) => recordings.find((r) => r.id === t.recording)?.at ?? t.at;
	const newest = () => good().sort((a, b) => madeAt(b).localeCompare(madeAt(a)) || a.at.localeCompare(b.at))[0] ?? null;
	const inUse = () => good().find((t) => t.id === picked) ?? newest();
	async function reread() {
		const before = newest()?.recording;
		[recordings, transcripts] = await Promise.all([device.all("recordings"), device.all("transcripts")]);
		if (picked && (newest()?.recording !== before || !good().some((t) => t.id === picked))) picked = null;
		drawPick();
	}
	const sorted = () => good().sort((a, b) => madeAt(b).localeCompare(madeAt(a)) || a.at.localeCompare(b.at));
	function drawPick() {
		const box = $("pickbox"), now = inUse();
		box.hidden = !now || !shownTab || !USES_TRANSCRIPT.includes(shownTab);
		if (!now) {
			box.textContent = "";
			return;
		}
		const list = sorted().map((t) => [t.id, `${when(madeAt(t))} · ${names.get(t.engine) ?? t.engine}${t.corrected !== null ? " · corrected" : ""}`]), s = choice(list, now.id), old = document.getElementById("pick");
		if (old && old.innerHTML === s.innerHTML) {
			old.value = now.id;
			return;
		}
		const had = document.activeElement === old && !!old;
		s.id = "pick";
		s.onchange = () => {
			picked = s.value;
			tell();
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
		transcript: inUse,
		recording: () => recordings.find((r) => r.id === inUse()?.recording) ?? recordings[0] ?? null,
		say,
		changed(then) {
			waiting.push(then);
		},
		choose(part) {
			wish = {
				...wish,
				...part
			};
			tell();
		},
		choice: () => wish,
		use(what) {
			if ("transcript" in what) {
				picked = what.transcript;
				drawPick();
				tell();
			}
		},
		record: async () => ({
			ok: false,
			code: "NOT_HERE"
		}),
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
	/** The tab is no longer seen. Whoever has a microphone open listens for "leave" on its host and gives it back. */
	const leave = () => {
		if (!shownTab) return;
		$(`panel-${shownTab}`).dispatchEvent(new Event("leave"));
		TABS.find((t) => t.id === shownTab)?.hide?.();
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