# Class listener: size and cost

Status: DRAFT, 31 Dec 2026 (P514). Text sizes are **measured** on our three invented one-hour classes; the requests are **estimated** from them, because the real summary was not used here. Count again with real requests (CL-K-08).

## The answer
For a one-hour class that uses the contract's whole limit (4,500 tokens in, 3,000 out):
- **Free, one AI alone:** Gemma 4 on Cloudflare writes about **81** classes a day, GPT-OSS 120B on Groq about **26**; both together about 107.
- **300 classes a day do not fit into the free limits**, not even into both together.
- **300 a day would cost:** Gemma about **14 USD a month**; GPT-OSS about **33 USD a month**, and Groq's published daily limit would have to be raised first. Nothing is bought without the founder.
- **In the test app 20 a day for each AI is the real limit:** our own server stops there, on purpose.
- Recording and words on the phone cost nothing and have no daily limit.

A "token" is the piece of a word by which an AI counts; a "neuron" is Cloudflare's unit of work.

## 1. What an hour holds (measured)
| Class | Language | Stretches of speech | Words | Tokens, Gemma 4 | Tokens, GPT-OSS |
|---|---|---|---|---|---|
| en-badminton-hour | English | 725 | 8,035 | 11,608 | 10,769 |
| hi-gayan-hour | Hindi | 764 | 7,834 | 10,216 | 11,814 |
| mix-cricket-hour | Hinglish | 924 | 7,967 | 11,752 | 12,473 |

Hindi and Hinglish cost about the same as English.

## 2. What one class asks of an AI (estimated from the measured text)
The passages are those that our right answers rest on; they show what a good choice must send at least, not what our app really picks. "In" is these passages, plus the Voice lab's instruction (634 tokens for Gemma, 616 for GPT-OSS) and the class data (90 to 114). "Out" is the right answers written as lines, plus 1,000 tokens of silent thinking for GPT-OSS (assumed).

| Case | Gemma in | Gemma out | GPT-OSS in | GPT-OSS out |
|---|---|---|---|---|
| 1 Only the passages that must be found | 2,727 to 3,504 | 2,188 to 2,525 | 2,918 to 3,464 | 3,334 to 3,535 |
| 2 The same with one stretch before and after | 3,661 to 4,793 | 2,188 to 2,525 | 3,869 to 4,725 | 3,334 to 3,535 |
| 3 Everything said about any child, with one before and after | 4,400 to 7,340 | 2,427 to 2,724 | 4,972 to 7,264 | 3,586 to 3,731 |
| 4 The whole hour, nothing picked | 9,941 to 11,594 | 2,427 to 2,724 | 11,468 to 12,203 | 3,586 to 3,731 |

**What this says about the contract's limit.** The first limit, 5,000 in and 2,000 out, was too small: in all three hours a complete answer is longer than 2,000 tokens, even in case 1. Since 31 Dec 2026 it is 4,500 in and 3,000 out, silent thinking included, with quotes of at most 12 words; an answer that is cut off keeps its complete lines and the rules fill the rest (CONTRACT, decision 8). Against the new limit:
- **Out, Gemma:** all cases fit.
- **Out, GPT-OSS:** the answers alone fit (2,334 to 2,731), but with 1,000 tokens of thinking every case is above 3,000. How much it really thinks is not measured. Until then expect that the rules sometimes fill in.
- **In:** case 1 fits for all three. Case 2 fits for the Hindi and the cricket hour, not for the badminton hour (4,793 and 4,725), so there the phone must pick fewer neighbours. Cases 3 and 4 do not fit, but for the Hindi hour with Gemma in case 3.

So cases 2 to 4 below show what more text would cost; the app itself stays at or under the row "at the limit".

## 3. Prices and limits
| What | Value | Source, read 31 Dec 2026 |
|---|---|---|
| Cloudflare, free | 10,000 neurons a day for the account | [Workers AI pricing](https://developers.cloudflare.com/workers-ai/platform/pricing/) |
| Cloudflare, above that | 0.011 USD for 1,000 neurons, needs Workers Paid | the same |
| Workers Paid | at least 5 USD a month | [Workers pricing](https://developers.cloudflare.com/workers/platform/pricing/) |
| Gemma 4 26B | 9,091 neurons for a million tokens in, 27,273 out | [Workers AI pricing](https://developers.cloudflare.com/workers-ai/platform/pricing/) |
| Whisper large v3 turbo at Cloudflare | 46.63 neurons a minute of sound | the same |
| GPT-OSS 120B at Groq, limits | 10 requests a minute, 100 a day; 8,000 tokens a minute, 200,000 a day, for the whole organisation | [Groq rate limits](https://console.groq.com/docs/rate-limits) |
| GPT-OSS 120B at Groq, price | 0.33 USD a million tokens in, 0.71 out | [Groq model page](https://console.groq.com/docs/model/openai/gpt-oss-120b) |
| Whisper at Groq, limits | 100 requests and 7,200 seconds of sound a day, 1,800 seconds an hour | [Groq rate limits](https://console.groq.com/docs/rate-limits) |

**Not certain:** Groq's page calls its visible table the limits of the *Developer* plan. An earlier reading ([facts/ai.md](facts/ai.md)) found the same numbers for the free plan in the page's source; I could not confirm that. The limits page inside our own Groq account decides.

## 4. The sums
**Gemma on Cloudflare.** Neurons a class = in × 9,091 / 1,000,000 + out × 27,273 / 1,000,000. Free classes a day = 10,000 / neurons. 300 a day = (300 × neurons − 10,000) × 0.011 / 1,000 USD. A month = 30 days + 5 USD.
Example, at the limit: 4,500 in = 40.9; 3,000 out = 81.8; together 122.7 neurons. 10,000 / 122.7 = 81 classes. 300 × 122.7285 = 36,819; less 10,000 = 26,819; × 0.011 / 1,000 = 0.295 USD a day; × 30 + 5 = 13.85 USD a month.

| Case | Neurons a class | Free classes a day | 300 a day, USD a day | USD a month |
|---|---|---|---|---|
| 1 | 84.5 to 100.7 | 99 to 118 | 0.17 to 0.22 | 10.06 to 11.67 |
| 2 | 93.0 to 112.4 | 88 to 107 | 0.20 to 0.26 | 10.90 to 12.83 |
| 3 | 106.2 to 141.0 | 70 to 94 | 0.24 to 0.36 | 12.21 to 15.66 |
| **At the contract's limit, 4,500 + 3,000** | 122.7 | 81 | 0.30 | 13.85 |
| 4 | 156.6 to 179.7 | 55 to 63 | 0.41 to 0.48 | 17.20 to 19.49 |

**GPT-OSS on Groq.** Free classes a day = 200,000 / (in + out). 300 a day = 300 × (in × 0.33 + out × 0.71) / 1,000,000 USD. A month = 30 days.
Example, at the limit: 4,500 + 3,000 = 7,500 tokens; 200,000 / 7,500 = 26 classes. 300 × (4,500 × 0.33 + 3,000 × 0.71) / 1,000,000 = 1.0845 USD a day, 32.54 a month.

| Case | Tokens a class | Free classes a day | 300 a day, USD a day | USD a month |
|---|---|---|---|---|
| 1 | 6,252 to 6,996 | 28 to 31 | 1.00 to 1.10 | 29.97 to 32.86 |
| 2 | 7,404 to 8,257 | 24 to 27 | 1.11 to 1.22 | 33.42 to 36.60 |
| 3 | 8,558 to 10,995 | 18 to 23 | 1.26 to 1.51 | 37.68 to 45.42 |
| **At the contract's limit, 4,500 + 3,000** | 7,500 | 26 | 1.08 | 32.54 |
| 4 | 15,131 to 15,864 | 12 to 13 | 1.91 to 1.99 | 57.20 to 59.64 |

- 8,000 tokens a minute means one class a minute at the limit of 7,500.
- 300 classes at the limit are 2.25 million tokens a day, more than eleven times the published limit. Paying alone does not lift it; Groq has to.
- Both AIs together, free, at the limit: 81 + 26 = 107 classes a day.
- To fit 300 a day into Cloudflare's free part, a class may cost 33 neurons: for example 1,000 tokens in and 880 out. That would be a much shorter summary.

## 5. The comparison screen
- A 3-minute piece through Whisper at Cloudflare: 3 × 46.63 = 140 neurons, more than a whole class summary. All 20 a day: 2,798 neurons, 28% of the free day.
- Through Whisper at Groq: 180 seconds; 7,200 / 180 = 40 pieces a day and 1,800 / 180 = 10 an hour. Our own limit of 20 comes first.
- Summaries and pieces share the same 20 requests for a service.
- Saaras costs money and has no key; it is not counted.

## 6. Assumptions
1. 300 classes a day: 100 coaches, 3 classes each, 30 days a month, every class one hour.
2. Nothing else uses the free limits. In truth the live app and the Voice lab may use the same accounts; then less is left.
3. No second try after a failed request. Each one costs a class.
4. Three invented classes stand for all; a quiet class costs less, a louder one more.
5. The short lines of our answers are in English. Hindi lines would be somewhat longer.
6. A parent draft is counted as two short sentences with a quote.
7. The real instruction for the summary may be longer or shorter than the Voice lab's.
8. Cloudflare's and Groq's prices are without tax.
9. The right answers of the three hours are still being checked by somebody else; in two of them only part of the lines was read. Moments added there make the requests somewhat larger.

**How it was measured:** the makers' own tokenizer files of `google/gemma-4-26B-A4B-it` and `openai/gpt-oss-120b`, on `words.json` and `answers.json` of the three classes. Passages: the utterances named in `answers.json`; neighbours joined; written as numbered JSON.
