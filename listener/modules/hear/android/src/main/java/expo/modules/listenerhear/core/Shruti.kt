package expo.modules.listenerhear.core

import org.json.JSONException
import org.json.JSONObject
import java.io.Closeable
import java.io.File
import java.io.IOException
import java.security.MessageDigest
import kotlin.math.ceil
import kotlin.math.log10
import kotlin.math.pow

/**
 * Shruti, on its maker's engine for phones (src/main/cpp). Hindi, English and both mixed; no stops, no capitals.
 * The engine has one state for the whole process, so one call at a time, and never on the main thread: 30 s of sound take seconds.
 * No message of a failure ever holds a heard word or a name.
 */
class Shruti internal constructor(private val engine: Engine) : Ears, Closeable {
  /** The program part: sound and texts (UTF-8) in, the engine's own answer (JSON, UTF-8) out. */
  internal fun interface Engine { fun hear(samples: ShortArray, language: ByteArray?, names: ByteArray?): ByteArray }
  private var open = true

  override fun hear(samples: ShortArray, language: String, names: List<String>): List<HeardWord> = synchronized(ONE) {
    if (!open) throw IOException("Shruti is closed")
    if (samples.isEmpty()) return emptyList()
    val listed = names.map { it.trim().replace(Regex("\\s+"), " ") }.filter { it.isNotEmpty() }.distinct().joinToString("\n")
    val told = language.takeIf { it == "en" || it == "hi" }?.toByteArray(); val called = listed.takeIf { it.isNotEmpty() }?.toByteArray()
    val ask = { s: ShortArray -> words(engine.hear(s, told, called), s.size.toDouble() / RATE) }
    val first = ask(samples); first + leftOut(samples, first, ask)
  }.sortedBy { it.from }

  /**
   * In a long stretch she often stops writing while somebody still speaks: seven seconds and more were lost in every third stretch of real lectures (README, real voices).
   * What she left out is given to her again by itself. Only where it is about as loud as the words she did write: else she invents still more words in the noise of a gym.
   */
  private fun leftOut(samples: ShortArray, first: List<HeardWord>, ask: (ShortArray) -> List<HeardWord>): List<HeardWord> {
    val levels = DoubleArray(samples.size / FRAME) { level(samples, it * FRAME, (it + 1) * FRAME) }
    val said = levels.indices.filter { i -> first.any { i >= (it.from * 50).toInt() && i <= (it.to * 50).toInt() } }; if (said.isEmpty()) return emptyList()
    val voice = 10 * log10(said.sumOf { 10.0.pow(levels[it] / 10) } / said.size) - NEAR
    /** The parts of `from` until `to`, in frames, where the voice goes on for LEAST seconds and more without a word; each begins a little before the voice. */
    fun holes(words: List<HeardWord>, from: Int, to: Int): List<IntRange> {
      val out = ArrayList<IntRange>(); var at = from
      for ((a, b) in words.map { ((it.from * 50).toInt()) to ceil(it.to * 50).toInt() } + (to to to)) {
        val end = minOf(a, to); val loud = (at until end).filter { levels[it] > voice }
        if (loud.size >= LEAST * 50) out += maxOf(at, loud.first() - BEFORE) until end
        at = maxOf(at, b)
      }
      return out
    }
    val out = ArrayList<HeardWord>(); var open = holes(first, 0, levels.size)
    repeat(ROUNDS) { open = open.flatMap { hole ->
      val at = hole.first / 50.0; val end = if (hole.last + 1 == levels.size) samples.size else (hole.last + 1) * FRAME
      // When this fails, the words she wrote before stay: nothing more is known here.
      val more = try { ask(samples.copyOfRange(hole.first * FRAME, end)) } catch (_: IOException) { emptyList() }.map { it.copy(from = it.from + at, to = it.to + at) }; out += more
      if (more.isEmpty()) emptyList() else holes(more, hole.first, hole.last + 1).filter { it.count() < hole.count() } }
    }
    return out
  }

  /** After this it hears no more. The engine has no way to give its memory back, so it is kept for the next `open`. */
  override fun close() { synchronized(ONE) { open = false } }

  private fun words(answer: ByteArray, seconds: Double): List<HeardWord> = try {
    val all = JSONObject(String(answer, Charsets.UTF_8)).getJSONArray("words")
    (0 until all.length()).map(all::getJSONObject).mapNotNull { w ->
      val text = w.getString("word").trim(); if (text.isEmpty()) return@mapNotNull null
      val from = w.getDouble("start").coerceIn(0.0, seconds)
      HeardWord(text, from, w.getDouble("end").coerceIn(from, seconds), w.optDouble("probability").takeUnless { it.isNaN() }?.coerceIn(0.0, 1.0))
    }
  } catch (e: JSONException) { throw IOException("Shruti's answer cannot be read") } // Without the cause: its text holds the words.

  companion object {
    /** The model's name among the app's assets. */
    const val MODEL = "shruti.cact"
    const val BYTES = 29_546_527L
    private const val SHA256 = "b189e954aaed4a9fd41acbad3ac05e486381e96325b22a4c695b9ea5153d7065"
    internal val ONE = Any()
    private const val FRAME = RATE / 50
    /** Seconds of voice without a word, from which on she hears it again. */ private const val LEAST = 1.5
    /** So many dB below the words she wrote still counts as the voice. Measured in noisy notes with speech: 10 added invented words, 7 none; where nobody speaks 7 still adds about a third (README). */ private const val NEAR = 7.0
    /** Frames of room before the voice. */ private const val BEFORE = 15
    private const val ROUNDS = 4
    private var loaded = false

    /** null: Shruti can run here; otherwise why not, in plain words. Never throws, never waits for a running call. */
    fun missing(): String? =
      try { ShrutiNative.library; if (ShrutiNative.built()) null else "Shruti's maker has no build for this kind of processor" } catch (e: Throwable) { "Shruti's program part is not in this app" }

    /** `model`: the file on the disk, copied out of the app's assets once. Its length and hash are checked before every use. `load`: what stands around the call that can take the app down (Guard). */
    fun open(model: File, load: (() -> Int) -> Int = { it() }): Shruti = synchronized(ONE) {
      if (!model.isFile) throw IOException("Shruti's model is not there")
      if (model.length() != BYTES || hash(model) != SHA256) throw IOException("Shruti's model is not the file we know")
      missing()?.let { throw IOException(it) }
      if (!loaded) { val code = load { ShrutiNative.load(model.path.toByteArray()) }; if (code != 0) throw IOException("Shruti's model cannot be opened ($code)"); loaded = true }
      Shruti { samples, language, names -> ShrutiNative.hear(samples, language, names) }
    }

    private fun hash(f: File): String { val d = MessageDigest.getInstance("SHA-256"); f.inputStream().use { i -> val b = ByteArray(1 shl 16); while (true) { val n = i.read(b); if (n < 0) break; d.update(b, 0, n) } }; return d.digest().joinToString("") { "%02x".format(it) } }
  }
}

/** src/main/cpp/shruti.cpp. The names there hang on this package and object. */
internal object ShrutiNative {
  /** Loads the library at the first use; fails with an UnsatisfiedLinkError where there is none. */
  val library: Unit by lazy { System.loadLibrary("listener_shruti") }
  /** false: the empty part for a processor without an engine. */
  external fun built(): Boolean
  /** 0: ready. Puts the file into memory and keeps it there. */
  external fun load(path: ByteArray): Int
  /** Throws java.io.IOException when the engine fails. */
  external fun hear(samples: ShortArray, language: ByteArray?, names: ByteArray?): ByteArray
}
