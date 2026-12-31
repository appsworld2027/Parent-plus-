package expo.modules.listenercoachvoice.core

import kotlin.math.abs
import kotlin.math.sqrt

/** One sentence read aloud. It ends by itself a second after the last word, or after twelve seconds. */
class Take {
  private val frames = ArrayList<ShortArray>()
  private val levels = ArrayList<Double>()
  private var clipped = 0

  /** A tenth of a second. True: enough. */
  fun add(samples: ShortArray): Boolean {
    var s = 0.0; for (x in samples) { s += x.toDouble() * x; if (abs(x.toInt()) >= 32_700) clipped++ }
    frames.add(samples); levels.add(sqrt(s / samples.size.coerceAtLeast(1)))
    if (frames.size >= MOST) return true
    val bar = bar(); return levels.count { it > bar } >= ENOUGH && levels.takeLast(QUIET).none { it > bar }
  }

  /** The room itself: the quietest tenth of what was heard. */
  private fun room() = levels.sorted()[levels.size / 10]
  private fun bar() = maxOf(LEAST, 3 * room())

  /** The sentence without the silence around it, or a refusal that says what to do. */
  fun speech(): ShortArray {
    if (levels.isEmpty()) throw Refusal("Nothing was heard.")
    val bar = bar(); val loud = levels.indices.filter { levels[it] > bar }
    if (loud.size < ENOUGH) throw Refusal(if (room() > NOISY) "There is too much noise here. Go to a quieter place." else "It was too quiet or too short. Hold the phone closer.")
    if (loud.map { levels[it] }.average() < 4 * room()) throw Refusal("There is too much noise here. Go to a quieter place.")
    if (clipped > frames.sumOf { it.size } / 200) throw Refusal("It was too loud. Hold the phone a little further away.")
    val part = frames.subList(maxOf(0, loud.first() - 2), minOf(frames.size, loud.last() + 3)); val out = ShortArray(part.sumOf { it.size }); var n = 0
    for (f in part) { f.copyInto(out, n); n += f.size }
    return out
  }

  private companion object { const val MOST = 120; const val ENOUGH = 20; const val QUIET = 10; const val LEAST = 120.0; const val NOISY = 600.0 }
}
