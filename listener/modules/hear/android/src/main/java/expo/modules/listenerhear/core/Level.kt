package expo.modules.listenerhear.core

import kotlin.math.log10
import kotlin.math.max

const val FLOOR = -100.0
/** Loudness in dB below full scale. */
fun level(s: ShortArray, from: Int = 0, to: Int = s.size): Double {
  if (to <= from) return FLOOR
  var sum = 0.0
  for (i in from until to) sum += s[i].toDouble() * s[i]
  return if (sum == 0.0) FLOOR else max(FLOOR, 10 * log10(sum / (to - from) / (32768.0 * 32768.0)))
}

/** Loud seconds, the rule of the Voice lab (admin/voice-lab/record/quality.ts, `loudAt`): a second that never gets quieter than -35 dB. The seconds are those of the class. */
class LoudSeconds {
  private var second = -1L; private var quietest = 0.0; private var parts = 0; private val found = ArrayList<Int>()
  private val part = ShortArray(RATE / 20); private var filled = 0
  fun add(samples: ShortArray, first: Long) {
    for (i in samples.indices) {
      val at = first + i
      if (at / RATE != second) { close(); second = at / RATE; quietest = 0.0; parts = 0; filled = 0 }
      part[filled++] = samples[i]
      if (filled == part.size) { val l = level(part); if (parts == 0 || l < quietest) quietest = l; parts++; filled = 0 }
    }
  }
  private fun close() { if (parts >= 10 && quietest > LOUD) { found.add(second.toInt()); if (found.size > 600) found.removeAt(0) } }
  /** Loud seconds that touch this stretch; the present second counts as far as it was heard. */
  fun within(from: Double, to: Double): List<Int> = (found + if (parts >= 10 && quietest > LOUD) listOf(second.toInt()) else emptyList()).filter { it + 1 > from - 1 && it < to + 1 }
  private companion object { const val LOUD = -35.0 }
}

/** Says of each 20 ms whether it is louder than the room. The room: the quietest tenth of the last 30 s. */
class Room(private val over: Double = 5.0, private val still: Double = -62.0) {
  private val last = ArrayDeque<Double>(); private var asked = 0; private var floor = FLOOR
  fun spoken(level: Double): Boolean {
    last.addLast(level); if (last.size > 1500) last.removeFirst()
    // In the first two seconds the room is not known yet: all that is not silence counts as speech. After that it is worked out every 0.2 s.
    if (last.size >= 100 && asked++ % 10 == 0) { val s = last.sorted(); floor = s[s.size / 10] }
    return level > still && level > floor + over
  }
}
