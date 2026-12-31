package expo.modules.listenercoachvoice

import android.app.ActivityManager
import android.app.ApplicationExitInfo
import android.content.Context
import android.os.Build
import android.os.Process
import com.k2fsa.sherpa.onnx.SpeakerEmbeddingExtractor
import com.k2fsa.sherpa.onnx.SpeakerEmbeddingExtractorConfig
import expo.modules.listenercoachvoice.core.Broke
import expo.modules.listenercoachvoice.core.Model
import expo.modules.listenercoachvoice.core.RATE
import expo.modules.listenercoachvoice.core.Refusal
import expo.modules.listenercoachvoice.core.Rule
import expo.modules.listenercoachvoice.core.Sample
import expo.modules.listenercoachvoice.core.Take
import expo.modules.listenerrecorder.ClassStore
import expo.modules.listenerrecorder.MicSource
import expo.modules.listenerrecorder.Recordings
import expo.modules.listenerrecorder.TestSound
import expo.modules.listenerrecorder.Turns
import java.io.File
import java.util.concurrent.atomic.AtomicInteger

/** The coach's voice for the whole app. One piece of work at a time; nothing of it while a class is recorded. */
internal object CoachVoices {
  private val work = Any()
  @Volatile private var broke: Broke? = null

  /** Goes up when the page with the sentences is left: a sentence asked for before that is not listened to any more. Both are called in the order of the taps, before the work goes to another thread. */
  private val turns = AtomicInteger()
  fun turn() = turns.get()
  fun left() { turns.incrementAndGet() }
  private fun sample(c: Context) = Sample(File(c.filesDir, ClassStore.VOICE))
  /** Not in coach-voice/: it is nobody's voice, and "Delete all" need not fetch it again. */
  private fun model(c: Context) = Model(File(c.noBackupFilesDir, "coach-voice-model"))
  private fun broke(c: Context) = broke ?: synchronized(this) { broke ?: Broke(c.noBackupFilesDir, c.packageManager.getPackageInfo(c.packageName, 0).let { "${it.versionName} ${it.lastUpdateTime}" }, Process.myPid(), System::currentTimeMillis) { pid, since -> crashed(c, pid, since) }.also { broke = it } }
  private fun crashed(c: Context, pid: Int, since: Long) = Build.VERSION.SDK_INT >= 30 && runCatching { c.getSystemService(ActivityManager::class.java).getHistoricalProcessExitReasons(c.packageName, pid, 0).any { it.timestamp >= since && it.reason == ApplicationExitInfo.REASON_CRASH_NATIVE } }.getOrDefault(false)

  /** Why this phone cannot do it at all. */
  private fun cannot(c: Context): String? = when {
    Build.SUPPORTED_64_BIT_ABIS.none { it == "arm64-v8a" || it == "x86_64" } -> "There is no build for this kind of processor."
    c.getSystemService(ActivityManager::class.java).isLowRamDevice -> "This phone has too little memory."
    broke(c).rests() -> "It broke the app off on this phone, so it rests until the next version of the app."
    else -> null
  }

  fun state(c: Context): Map<String, Any?> {
    val why = cannot(c); val has = why != null || model(c).here; val voice = sample(c).voice()
    return mapOf("ready" to (why == null && has), "enrolled" to (voice != null), "why" to (why ?: if (has) null else "It first needs a file of 30 MB."), "needs" to if (has) null else "download", "sample" to voice?.id)
  }

  fun download(c: Context, progress: (Double) -> Unit) = synchronized(work) { cannot(c)?.let { throw Refusal(it) }; model(c).get(progress) }

  fun enrol(c: Context, n: Int, turn: Int) = synchronized(work) {
    asked(turn); free(); cannot(c)?.let { throw Refusal(it) }
    val sample = sample(c); model(c).file(); sample.begin(n)
    val take = Take(); val loan = Recordings.borrow() ?: throw Refusal(CLASS_WINS)
    try {
      val microphone = TestSound.file(c)?.let { TestSound.open(c, it) } ?: MicSource(c) // a sound file only in the build for the emulator, as in the recorder
      try {
        while (true) {
          asked(turn); if (loan.recalled) throw Refusal(CLASS_WINS)
          val s = microphone.read() ?: throw Refusal("The microphone was lost.")
          if (microphone.silenced) throw Refusal("A call or another app has the microphone.")
          if (take.add(s)) break
        }
      } finally { microphone.close() }
    } finally { loan.close() }
    val speech = take.speech(); val print = prints(c) { it(speech) }
    asked(turn); if (Recordings.recording) throw Refusal(CLASS_WINS)
    sample.add(n, print)
  }

  /** The page was left, or the app begins anew: what was read but not finished goes. After `left()`, so that a sentence in work ends first. */
  fun leave(c: Context) = synchronized(work) { sample(c).unfinished() }

  /** One answer for each stretch, in seconds of the class. */
  fun mark(c: Context, id: String, from: List<Double>, to: List<Double>): List<String> = synchronized(work) {
    require(from.size == to.size); free(); cannot(c)?.let { throw Refusal(it) }
    val voice = sample(c).voice() ?: throw Refusal("There is no voice sample.")
    if (from.indices.all { to[it] - from[it] < Rule.SHORTEST }) return from.map { "unsure" }
    prints(c) { print ->
      from.indices.map { i ->
        free(); val seconds = to[i] - from[i]; if (seconds < Rule.SHORTEST) return@map "unsure"
        val sound = Recordings.samples(c, id, Math.round(from[i] * RATE), (minOf(seconds, Rule.LONGEST) * RATE).toInt())
        if (sound.all { it == 0.toShort() }) "unsure" else Rule.mark(seconds, Rule.alike(voice.print, print(sound)))
      }
    }
  }

  /** Waits until a sentence or a stretch in work is done, so that nothing of the voice comes after it. */
  fun remove(c: Context) = synchronized(work) { sample(c).remove() }

  private const val CLASS_WINS = "A class began, so this sentence was thrown away."
  private fun asked(turn: Int) { if (turn != turns.get()) throw Refusal("The page was left, so this sentence was thrown away.") }
  private fun free() { if (Recordings.recording) throw Refusal("A class is being recorded. Do this afterwards.") }

  /** The engine is there only for the length of one piece of work. */
  private fun <T> prints(c: Context, use: ((ShortArray) -> FloatArray) -> T): T {
    val file = model(c).file(); val engine = turn(c) { SpeakerEmbeddingExtractor(null, SpeakerEmbeddingExtractorConfig(file.path, 2, false, "cpu")) }
    try {
      return use { s -> turn(c) {
        free(); val stream = engine.createStream()
        try { stream.acceptWaveform(FloatArray(s.size) { s[it] / 32_768f }, RATE); stream.inputFinished(); check(engine.isReady(stream)); engine.compute(stream) } finally { stream.release() }
      } }
    } finally { turn(c) { engine.release() } }
  }
  /** One call into the library that IndicConformer uses too: the words of a class go first, between two stretches. The marker for a crash stands only while this one works. */
  private fun <T> turn(c: Context, work: () -> T): T = try { Turns.SHERPA.second { broke(c).guarded(work) } } catch (e: Turns.Busy) { throw Refusal(e.message!!) }
}
