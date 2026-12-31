# Class listener: facts, ai (31 Dec 2026, read by an agent; UNVERIFIED means what it says)

AI AND IPHONE. Read 31 Dec 2026. "Measured" means I ran the real tokenizers.

**Headline**
- Gemma 4 on Cloudflare fits about 80-115 classes/day free with picked passages, not 300. 300/day costs about $0.20-0.30/day plus the $5/month plan.
- Groq fits about 19-29/day free. Its 8K tokens/min forces split requests.
- iPhone 15 (non-Pro) has no Apple AI model, and Apple's AI has no Hindi.
- M36 is not on Google's Gemini Nano list.
- The iOS compile is free on GitHub's `xcode-27` runner.

## 1. Cloud AI

**Cloudflare**
- Free: 10,000 neurons/day, reset 00:00 UTC, then calls fail. Paid: $0.011 per 1,000 neurons above that. https://developers.cloudflare.com/workers-ai/platform/pricing/
- Workers Paid minimum: $5/month. https://developers.cloudflare.com/workers/platform/pricing/
- `@cf/google/gemma-4-26b-a4b-it`: 256,000 context; $0.10 in / $0.30 out per M; 9,091 / 27,273 neurons per M. https://developers.cloudflare.com/workers-ai/models/gemma-4-26b-a4b-it/
- `@cf/openai/whisper-large-v3-turbo`: $0.0005/min, 46.63 neurons/min. A 3-min piece is 140 neurons; about 214 min/day if nothing else runs.
- 300 requests/min for text generation by default, 720 for speech. https://developers.cloudflare.com/workers-ai/platform/limits/
- The 10,000 are shared with the Voice lab and live app if they use the same account (UNVERIFIED).

**Groq** (organisation-wide limits; cached tokens do not count) https://console.groq.com/docs/rate-limits

| Free plan | RPM | RPD | TPM | TPD | Audio s/hour | Audio s/day |
|---|---|---|---|---|---|---|
| openai/gpt-oss-120b | 10 | 100 | 8K | 200K | - | - |
| whisper-large-v3 and turbo | 10 | 100 | - | - | 1,800 | 7,200 |

- These are the `freeRows` in the page source. Older 30 RPM / 1,000 RPD figures are out of date. The account's own limits page is final.
- The published Developer base limits also show 200K TPD, so paying alone does not carry 300/day at Groq; a raised limit or batch is needed.
- gpt-oss-120b: $0.33 in, $0.17 cached, $0.71 out per M; 131,072 context; 65,536 max output; JSON schema. https://console.groq.com/docs/model/openai/gpt-oss-120b
- Whisper: large-v3 $0.111/h, turbo $0.04/h; 10 s minimum; 25 MB file on free. https://console.groq.com/docs/speech-to-text
- 7,200 s/day is 40 three-minute pieces, 10 an hour.
- Batch: 50% off, outside standard limits, 24 h-7 days, so too slow for a same-day summary. https://console.groq.com/docs/batch

**Tokens per word (measured)** on one invented coach passage of about 130 words, written three ways. Small sample: re-measure on the 10 test transcripts.

| | Gemma 4 | gpt-oss |
|---|---|---|
| English | 1.26 | 1.27 |
| Hinglish, Roman | 1.66 | 1.76 |
| Hindi, Devanagari | 1.43 | 1.68 |

Hindi costs only about 15-40% more than English, not several times.

**Sums.** My assumptions: 2,000 tokens for instructions, names and plan; 1,500 words out in the same language; thinking off for Gemma; +1,000 reasoning tokens for gpt-oss; no retries.
Example, Hinglish, 2,500 words picked: 6,154 in × 9,091/M + 2,492 out × 27,273/M = 56 + 68 = 124 neurons, so 80 classes.

| Words sent | Gemma neurons/class | Free/day | 300/day, after free part | Groq tokens/class | Free/day | 300/day |
|---|---|---|---|---|---|---|
| 1,500 English | 87 | 115 | $0.18 | 6,812 | 29 | $1.01 |
| 1,500 Hinglish | 109 | 91 | $0.25 | 8,268 | 24 | $1.23 |
| 2,500 Hinglish | 124 | 80 | $0.30 | 10,024 | 19 | $1.41 |
| 2,500 Hindi | 109 | 91 | $0.25 | 9,709 | 20 | $1.36 |
| 8,000 (full hour) Hinglish | 207 | 48 | $0.57 | 19,681 | 10 | $2.36 |

- 300/day on Gemma, 2,500 Hinglish: about $9/month + $5 (30 days). Groq: about $42/month.
- To fit 300/day free, a class must cost 33 neurons or less, e.g. 1,000 tokens in + 880 out. Output is over half the cost, so shortening output saves most. Rules could write (f) and (b)'s quotes without AI.
- Groq: any request above 8K tokens breaks TPM. Send at most about 5K in + 2K out, one a minute. Whether `max_completion_tokens` is reserved up front is UNVERIFIED.
- The existing caller already sends `enable_thinking: false` (Cloudflare) and `reasoning_effort: 'low'` (Groq): supabase/functions/_shared/review/services.ts:68.
- Both models' Hindi quality on this task: UNVERIFIED.

## 2. The phone's own AI

**Gemini Nano, ML Kit GenAI** https://developers.google.com/ml-kit/genai
- Samsung: S25 and S26 series, Tab S12+/Ultra, Z Flip7/8, Z Fold7/8, TriFold. **M36 appears nowhere on the page.** Grey it out from `checkStatus()`, not a fixed list.
- OnePlus: 13, 13s, 15, 15R, Pad 3 only. The founder's model is needed.
- No Hindi statement on Google's page; it says languages vary by device and downloaded model. Third-party sites conflict. Hindi UNVERIFIED.
- Mainly foreground: background calls, even from a foreground service, may fail with `BACKGROUND_USE_BLOCKED`. Run the summary with the app open.
- Per-app quota without numbers: `BUSY`, `PER_APP_BATTERY_USE_QUOTA_EXCEEDED`.
- Typically 4,000 tokens in + out together; not on unlocked bootloaders. https://developers.google.com/ml-kit/genai/prompt/android/get-started
- So 2,500 Hinglish words need 3 or more chunks.

**Apple Foundation Models**
- Oldest iPhones: 15 Pro and Pro Max. **iPhone 15 is not supported.** https://support.apple.com/en-us/121115 and https://developer.apple.com/documentation/foundationmodels/detecting-available-apple-foundation-models
- Hindi is not among the languages (first link).
- On-device context 4-8K. The cloud variant (32K) also needs a supported device plus a managed entitlement, and text would leave the phone.
- Verdict: greyed out, "needs iPhone 15 Pro or newer; no Hindi".

## 3. Apple speech and recording

**SpeechTranscriber** (iOS 26+) https://developer.apple.com/documentation/speech/speechtranscriber
- Apple publishes no device list; use `isAvailable`. Developers report it works on iPhone 12, 14 Pro and 15 Pro, not iPhone 11 (https://developer.apple.com/forums/thread/806765). iPhone 15 is therefore likely, but UNVERIFIED. Secondary sources say it is always false on the simulator.
- Hindi: two third-party projects say it is absent (https://github.com/bitwize-ai/Logue/issues/41, https://github.com/intrepidkarthi/dailyvox/pull/125). No Apple list found.

**DictationTranscriber** https://developer.apple.com/documentation/speech/dictationtranscriber
- For older devices. Excludes locales that SFSpeechRecognizer supports only over the network.
- Apple lists Hindi (India) for Dictation but **not** under "On-Device and Modeless Dictation" (https://www.apple.com/ios/feature-availability/). So on-device Hindi may be missing here too. UNVERIFIED; only the phone settles it.
- Has `contextualStrings` (names, skills), custom vocabulary and a `farField` hint.

**On the test screen:** print both `supportedLocales`, `installedLocales`, `isAvailable`. Check the list itself: a developer reports `supportedLocale(equivalentTo:)` can return a locale not on it.

**Feeding our own sound:** supported. An async sequence of `AnalyzerInput` buffers goes to `start(inputSequence:)`, one sequence at a time, converted to `bestAvailableAudioFormat`. https://developer.apple.com/documentation/speech/speechanalyzer
- Models download from Apple once and are kept by the system: https://developer.apple.com/documentation/speech/assetinventory

**iOS 27 changes** (June 2026): `AssetInputSequenceProvider`, `CaptureInputSequenceProvider`, `AnalyzerInputConverter`. No new languages announced there. https://developer.apple.com/documentation/updates/speech

**One hour, screen locked**
- `UIBackgroundModes: audio` keeps recording when the screen locks; calls and alarms can still interrupt. https://developer.apple.com/documentation/avfaudio/avaudiosession/category-swift.struct/record
- `setPrefersNoInterruptionsFromSystemAlerts(true)`: with banner-style calls, only an accepted call interrupts; no effect with full-screen calls. https://developer.apple.com/documentation/avfaudio/avaudiosession/setprefersnointerruptionsfromsystemalerts(_:)
- iOS 27 adds `didBecomeActive`, `didBecomeInactive` and `resumptionRecommendation` notifications, recommended for new code because the end event can be missed. https://developer.apple.com/documentation/avfaudio/handling-audio-interruptions
- Resuming the microphone by itself while still locked after a call: UNVERIFIED. Show "stopped at mm:ss, tap to continue".
- Files must not use "complete" protection, or writes stop at lock (secondary source).
- Live SpeechAnalyzer while locked: UNVERIFIED. Safe design: record pieces, transcribe behind, catch up on reopening.

## 4. Building for iPhone

- Standard runners are free and unlimited on public repositories; larger ones (`-xlarge`) are always billed. https://docs.github.com/en/actions/reference/runners/github-hosted-runners and https://docs.github.com/en/billing/concepts/product-billing/github-actions
- `runs-on: xcode-27`: macOS 27, arm64, 3 M1 CPUs, 7 GB RAM, 14 GB disk; Xcode 27.0-27.3 (default 27.1); CocoaPods 1.17.0; Node 22 and 24. https://github.com/actions/runner-images/blob/main/images/macos/xcode-27-arm64-Readme.md
- Expo 58 needs Xcode 26.4+, iOS 16.4+, Node 22.13+ (https://docs.expo.dev/versions/v58.0.0.md). The June 2026 speech classes need the iOS 27 SDK, so Xcode 27 (https://developer.apple.com/xcode/system-requirements/). Guard with `#available(iOS 27, *)`.
- No workflow here uses macOS yet (searched .github/workflows). A new file there needs the founder's order (AGENTS.md A6); ORDER.md section IPHONE asks for this compile.

Recipe (NOT RUN):
```
npm ci
npx expo prebuild -p ios
npx expo run:ios --configuration Release --device generic --output ./build
```
- `--device generic` is Expo's CI option for the simulator: https://docs.expo.dev/more/expo-cli/. Alternative: `xcodebuild -sdk iphonesimulator CODE_SIGNING_ALLOWED=NO`.
- Expo 58 generates `SceneDelegate.swift`; a config plugin patching AppDelegate must allow for it. https://expo.dev/blog/how-to-upgrade-to-sdk-58
- This proves compile and launch only, not SpeechTranscriber, a real microphone or a locked hour.

**On the founder's iPhone without the $99**
- A free Apple Account signs through Xcode's Personal Team: up to 3 devices, 3 apps per device, 10 App IDs, all expiring after 7 days; then rebuild and reinstall. https://developer.apple.com/support/compare-memberships/
- Needs a Mac because the profile is made by signing in to Xcode, which runs only on macOS, normally with the phone attached once. A GitHub runner cannot reach the phone and would need the founder's Apple login: do not.
- Free route: borrow a Mac weekly. Third-party sideload tools that re-sign with a free Apple ID: not researched, UNVERIFIED, and they ask for the Apple login.
- Whether Personal Team allows the background-audio setting: UNVERIFIED.

No repo files changed. Token script: (scratch, gone)