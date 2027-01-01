package expo.modules.listenerhear.core

import expo.modules.listenerrecorder.Turns
import java.io.Closeable
import java.io.IOException

/** IndicConformer Hindi by AI4Bharat. Hindi only: English words come out in Hindi letters. It gives times, but no score, so its doubtful words are marked by the other rules alone. */
class Indic(private val turns: Turns, private val engine: Engine) : Ears, Closeable {
  constructor(engine: Engine) : this(Turns(), engine)
  /** The program part. signs: ▁ or a space begins a word; at: when each sign begins, in seconds. */
  class Answer(val signs: Array<String>, val at: FloatArray)
  interface Engine : Closeable { fun hear(sound: FloatArray): Answer }
  @Volatile private var open = true

  override fun hear(samples: ShortArray, language: String, names: List<String>): List<HeardWord> = turns.first { synchronized(this) {
    if (!open) throw IOException("IndicConformer is closed")
    if (samples.size < LEAST) return@first emptyList()
    val a = engine.hear(FloatArray(samples.size) { samples[it] / 32_768f }); if (a.at.size < a.signs.size) throw IOException("IndicConformer gave no times")
    words(a, samples.size.toDouble() / RATE)
  } }
  /** Should the library not come free in time, the engine stays in the memory for the next class: nobody hangs, and nothing throws where a class ends. */
  override fun close() { try { turns.first { synchronized(this) { if (open) { open = false; engine.close() } } } } catch (_: Turns.Busy) {} }

  private fun words(a: Answer, seconds: Double): List<HeardWord> {
    val out = ArrayList<HeardWord>(); var fresh = true
    for ((i, raw) in a.signs.withIndex()) {
      if (raw.startsWith("<")) continue
      if (raw.startsWith("▁") || raw.startsWith(" ")) fresh = true
      val sign = raw.trim('▁', ' '); if (sign.isEmpty()) continue
      val from = a.at[i].toDouble().coerceIn(0.0, seconds); val to = (from + STEP).coerceAtMost(seconds)
      if (fresh) out += HeardWord(sign, from, to, null) else { val w = out.removeAt(out.size - 1); out += w.copy(text = w.text + sign, to = maxOf(w.to, to)) }
      fresh = false
    }
    return out
  }

  companion object {
    /** One step of its answer. */ private const val STEP = 0.04
    /** Less than this holds no word. */ private const val LEAST = RATE / 10
    /** Shorter than Shruti's: memory grows with the length heard at once, and of four lengths this one had the fewest wrong words (README). */
    val RULE = Cutter.Rule(short = 4.0, long = 8.0)
  }
}

/** One engine in the memory for everybody who hears with it: the class that runs and a piece in Compare. The last one who goes gives the memory back. */
class OneEngine(private val turns: Turns = Turns.SHERPA, private val make: () -> Indic.Engine) {
  private var now: Indic.Engine? = null; private var users = 0
  /** Also while it starts. Never waits for a running call. */ @Volatile var open = false; private set
  /** The turn in the library comes before every other lock, here and in Guard, or two could wait for each other. */
  fun use(): Indic = turns.first { begin() }
  @Synchronized private fun begin(): Indic {
    val e = now ?: try { open = true; make().also { now = it } } finally { open = now != null }; users++
    return Indic(turns, object : Indic.Engine {
      override fun hear(sound: FloatArray) = synchronized(this@OneEngine) { e.hear(sound) }
      override fun close() = synchronized(this@OneEngine) { if (--users == 0) { now = null; try { e.close() } finally { open = false } } }
    })
  }
}

/** What Android says of the memory at one moment, in bytes; `line`: where it begins to end apps. */
class Memory(val free: Long, val line: Long, val low: Boolean, val small: Boolean)

/** IndicConformer on this phone, put together: its card, and a class that ends before its next piece when memory is low. `memory` is asked anew each time. */
class IndicHere(private val processor: Boolean, private val rests: () -> String?, private val memory: () -> Memory, private val here: () -> Boolean, private val one: () -> OneEngine) {
  fun able(): Able = IndicAble.able(processor, rests(), memory().run { IndicAble.memory(free, line, low, small) }, here(), one().open)
  /** `hears`: the hearing in stretches with this engine, which it closes. */
  fun ready(language: String, hears: (Indic) -> Ready): Ready {
    IndicAble.language(language)?.let { throw Refusal(it) }
    val ready = hears(try { one().use() } catch (e: Refusal) { throw e } catch (e: Turns.Busy) { throw Refusal(e.message!!) } catch (_: Exception) { throw Refusal("IndicConformer does not start on this phone") })
    // Rather its words end than the phone ends the app, and the recording with it.
    return object : Ready by ready { override fun hearer(feed: Feed, paper: Paper, start: Long, until: Long, before: List<HeardWord>) = unless(ready.hearer(feed, paper, start, until, before)) { if (memory().low) IndicAble.SHORT else null } }
  }
}

/** What the phone needs for it, and what its card says. */
object IndicAble {
  /** Free above the line where the phone begins to end apps. Measured on Linux: see README; the rest is room for the phone. */ const val NEEDS_MB = 700L
  /** Both files of IndicFiles.kt together. */ const val FILE_MB = 138
  const val SHORT = "The phone ran short of memory, so IndicConformer stopped here. The recording is whole; hear it again later"
  /** null: enough. In bytes, as ActivityManager.MemoryInfo gives them; `small`: a phone made for little memory. */
  fun memory(free: Long, line: Long, low: Boolean, small: Boolean): String? { val mb = maxOf(0, free - line) / 1_000_000; return when {
    small -> "This phone has too little memory for it"
    low && mb >= NEEDS_MB -> "Android says that this phone is short of memory now. Close other apps and try again"
    mb < NEEDS_MB -> "It needs $NEEDS_MB MB of free memory and this phone has $mb MB now. Close other apps and try again"
    else -> null
  } }
  /** `open`: it hears at this moment, so what is missing is its own. */
  fun able(processor: Boolean, rests: String?, memory: String?, here: Boolean, open: Boolean): Able {
    val why = (if (processor) null else "There is no build for this kind of processor") ?: rests ?: if (open) null else memory
    val get = why == null && !here
    return Able("indic", why ?: if (get) "Hindi only. It first needs a file of $FILE_MB MB" else null, "IndicConformer Hindi (Hindi only) on sherpa-onnx 1.13.8", "phone", listOf("hi"), if (get) "download" else null, if (get) FILE_MB else null)
  }
  /** null: it may hear this. Mixed speech too: English words come out in Hindi letters. */
  fun language(l: String): String? = if (l == "en") "IndicConformer hears Hindi only. Choose Hindi or mixed, or another engine" else null
}
