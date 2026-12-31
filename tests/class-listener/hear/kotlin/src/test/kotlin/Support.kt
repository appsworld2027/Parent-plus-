import expo.modules.listenerhear.core.*
import kotlin.math.PI
import kotlin.math.sin
import kotlin.random.Random

/** A made-up class: every word is a sound of its own (its loudness says which one it is), so a pretended engine can hear from the samples it was really given. */
class Script(val seconds: Double, val words: List<Triple<String, Double, Double>>, hiss: Int = 3) : Recorded {
  val sound = ShortArray(samplesOf(seconds).toInt()).also { s -> val r = Random(1); for (i in s.indices) s[i] = r.nextInt(-hiss, hiss + 1).toShort()
    words.forEachIndexed { n, (_, a, b) -> for (i in samplesOf(a).toInt() until minOf(s.size, samplesOf(b).toInt())) s[i] = (if (i % 2 == 0) mark(n) else -mark(n)).toShort() } }
  @Volatile var there = sound.size.toLong(); var asked = 0L; var broken: LongRange? = null
  override fun until() = there
  override fun samples(first: Long, count: Int): ShortArray { asked += count; broken?.let { if (first <= it.last && first + count > it.first) throw java.io.IOException("damaged") }; return sound.copyOfRange(first.toInt(), minOf(there, first + count).toInt()) }
  private fun mark(n: Int) = 4000 + 20 * n
  /** What stands in these samples, with milliseconds from their beginning. A word of which less than 80 % is there is heard as half a word. */
  fun heard(s: ShortArray): List<RawWord> {
    val out = ArrayList<RawWord>(); var i = 0
    while (i < s.size) { val v = kotlin.math.abs(s[i].toInt()); if (v < 4000) { i++; continue }; var k = i; while (k < s.size && kotlin.math.abs(s[k].toInt()) == v) k++
      val (text, a, b) = words[(v - 4000) / 20]; val share = (k - i) / ((b - a) * RATE); if (share > 0.2) out += RawWord(if (share < 0.8) text.take(maxOf(1, text.length / 2)) else text, i * 1000L / RATE, 0.9); i = k }
    return out
  }
}
/** Sentences of different words with pauses. `gap` between two sentences. */
fun talk(seconds: Double, gap: Double = 1.0, perSentence: Int = 8, each: Double = 0.35): Script {
  val w = ArrayList<Triple<String, Double, Double>>(); var at = 1.0; var n = 0
  while (true) { for (k in 0 until perSentence) { if (at + each > seconds - 0.5 || n >= 1400) return Script(seconds, w); w += Triple("word$n", at, at + each - 0.05); n++; at += each }; at += gap }
}
fun List<Heard>.said() = sortedBy { it.from }.flatMap { it.words }.sortedBy { it.from }.map { it.text }
fun tone(seconds: Double, loud: Int, hz: Double = 220.0) = ShortArray((seconds * RATE).toInt()) { (loud * sin(2 * PI * hz * it / RATE)).toInt().toShort() }
/** Four syllables a second, as people talk. */
fun syllables(seconds: Double, loud: Int) = tone(seconds, loud).also { s -> for (i in s.indices) s[i] = (s[i] * (0.1 + 0.9 * kotlin.math.abs(sin(PI * 4 * i / RATE)))).toInt().toShort() }
fun hiss(seconds: Double, loud: Int, seed: Int = 1) = Random(seed).let { r -> ShortArray((seconds * RATE).toInt()) { r.nextInt(-loud, loud + 1).toShort() } }
operator fun ShortArray.plus(o: ShortArray) = ShortArray(size + o.size).also { copyInto(it); o.copyInto(it, size) }
class Clock { var t = 1_000_000L; val now = { t }; val sleep = { ms: Long -> t += ms } }
