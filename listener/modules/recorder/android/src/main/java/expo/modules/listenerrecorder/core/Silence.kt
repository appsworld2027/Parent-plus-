package expo.modules.listenerrecorder

/** What was not heard because another app or a call had the microphone. The phone says so; and a real microphone never gives a whole second of exact zeros. */
class Silence(start: Long) {
  private var at = start
  private var zerosFrom = -1L
  private val spans = ArrayList<LongArray>()
  var missing = 0L; private set
  var now = false; private set

  fun feed(samples: ShortArray, flagged: Boolean) {
    val from = at; at += samples.size
    if (samples.all { it == 0.toShort() }) { if (zerosFrom < 0) zerosFrom = from } else zerosFrom = -1
    now = flagged || (zerosFrom >= 0 && at - zerosFrom >= RATE)
    if (now) mark(if (zerosFrom >= 0) zerosFrom else from, at)
  }

  private fun mark(from: Long, to: Long) {
    val last = spans.lastOrNull(); val start = maxOf(from, last?.get(1) ?: 0L)
    missing += to - start
    if (last != null && last[1] == start) last[1] = to else spans.add(longArrayOf(start, to))
  }

  fun missingIn(from: Long, to: Long): Long = spans.sumOf { maxOf(0L, minOf(to, it[1]) - maxOf(from, it[0])) }
}
