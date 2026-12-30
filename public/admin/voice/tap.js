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

// admin/voice-lab/record/tap.ts
	const BLOCK = LAB.rate / 10;
	var Tap = class extends AudioWorkletProcessor {
		down = new Resampler(sampleRate);
		block = new Float32Array(BLOCK);
		n = 0;
		hears = true;
		over = false;
		constructor() {
			super();
			this.port.onmessage = (e) => {
				if (this.over) return;
				if (e.data === "resume") {
					this.hears = true;
					return;
				}
				if (e.data === "end") {
					this.fill(this.down.flush());
					this.over = true;
				}
				this.hears = false;
				this.send();
				if (this.over) this.port.postMessage(null);
			};
		}
		send() {
			if (!this.n) return;
			const s = toInts(this.block.subarray(0, this.n));
			this.n = 0;
			this.port.postMessage(s, [s.buffer]);
		}
		fill(x) {
			for (let i = 0; i < x.length;) {
				const some = Math.min(BLOCK - this.n, x.length - i);
				this.block.set(x.subarray(i, i + some), this.n);
				this.n += some;
				i += some;
				if (this.n === BLOCK) this.send();
			}
		}
		/** The node asks for one channel, so the browser has mixed them already. */
		process(inputs) {
			const x = inputs[0]?.[0];
			if (x && this.hears && !this.over) this.fill(this.down.push(x));
			return !this.over;
		}
	};
	registerProcessor("voice-lab-tap", Tap);

})();