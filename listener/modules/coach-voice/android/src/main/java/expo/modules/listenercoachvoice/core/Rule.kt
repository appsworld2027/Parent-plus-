package expo.modules.listenercoachvoice.core

import kotlin.math.sqrt

const val RATE = 16_000

/** A sentence for the coach; anything else that goes wrong is told without its own text. */
class Refusal(message: String) : Exception(message)

/** Does a stretch sound like the coach? The numbers were set on 67 voices and then tried on 67 others: tests/class-listener/coach-voice/measure/ (rule.json, README.md). Never change one without measuring again. */
object Rule {
  /** `below`: this row is for stretches shorter than this. From `coach` on it is the coach, under `other` somebody else, between them nobody knows. */
  class Row(val below: Double, val coach: Double, val other: Double)
  val ROWS = listOf(Row(5.0, 0.44, 0.12), Row(10.0, 0.451, 0.078), Row(Double.MAX_VALUE, 0.488, 0.117))
  /** Shorter stretches are not measured: "unsure" (CONTRACT.md, decision 25b). */
  const val SHORTEST = 3.0
  /** More of a long stretch adds nothing. */
  const val LONGEST = 16.0
  /** The three sentences must sound like one voice: of the measured voices nearly all did, and 97 of 100 pairs of two people did not. */
  const val SAME = 0.4

  fun mark(seconds: Double, score: Double): String {
    if (seconds < SHORTEST || score.isNaN()) return "unsure"
    val row = ROWS.first { seconds < it.below }
    return if (score >= row.coach) "coach" else if (score < row.other) "other" else "unsure"
  }

  /** A voice print of length one; the mean of several is made the same way. */
  fun unit(prints: List<FloatArray>): FloatArray {
    val sum = FloatArray(prints[0].size)
    for (p in prints) { require(p.size == sum.size); val n = size(p); for (i in p.indices) sum[i] += (p[i] / n).toFloat() }
    val n = size(sum); return FloatArray(sum.size) { (sum[it] / n).toFloat() }
  }
  /** 1: the same voice, 0: nothing in common. */
  fun alike(a: FloatArray, b: FloatArray): Double { if (a.size != b.size) return Double.NaN; var s = 0.0; for (i in a.indices) s += a[i].toDouble() * b[i]; return s / (size(a) * size(b)) }
  private fun size(p: FloatArray): Double { var s = 0.0; for (x in p) s += x.toDouble() * x; return sqrt(s) }
}
