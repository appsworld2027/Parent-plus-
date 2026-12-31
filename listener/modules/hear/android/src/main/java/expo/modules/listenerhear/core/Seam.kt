package expo.modules.listenerhear.core

import java.text.Normalizer
import kotlin.math.abs

/** Joins two sessions that heard the same two seconds: a word both heard is kept once, a word only one of them heard is kept. */
class Seam(before: List<HeardWord> = emptyList()) {
  /** Words written lately; those of the sessions before this one; those of them already met again. */
  private val lately = ArrayDeque(before); private var old: List<HeardWord> = before; private val met = HashSet<Int>()
  /** The last word of a session that ended while somebody spoke, perhaps half a word. It waits for the next session. */
  private var held: HeardWord? = null
  /** The new session begins here in the middle of speech; the old one heard this word whole. */ private var torn: Double? = null

  fun turn(torn: Double? = null) { old = lately.toList(); met.clear(); this.torn = torn }

  /** `guessed`: the times are only estimated, so more play is allowed. `cut`: this session ends in the middle of speech, at this time. Gives the words to write. */
  fun fresh(words: List<HeardWord>, guessed: Boolean, cut: Double? = null): List<HeardWord> {
    val play = if (guessed) 1.5 else 0.7; val out = ArrayList<HeardWord>()
    held?.let { h ->
      if (words.any { (it.from < h.to && it.to > h.from) || (same(it.text, h.text) && abs(it.from - h.from) < play) }) held = null
      else if (words.any { it.from >= h.to }) { out += h; held = null }
    }
    val t = torn; torn = null
    for ((n, w) in words.withIndex()) {
      if (n == 0 && t != null && w.from < t + 0.3) continue
      val twin = old.indices.firstOrNull { it !in met && same(old[it].text, w.text) && abs(old[it].from - w.from) < play }
      if (twin != null) { met += twin; continue }
      val middle = (w.from + w.to) / 2
      if (!guessed && old.any { middle > it.from && middle < it.to }) continue
      out += w
    }
    if (cut != null && out.isNotEmpty() && out.last().to > cut - 0.4) held = out.removeAt(out.size - 1)
    lately += out; while (lately.size > 60) lately.removeFirst()
    return out
  }
  /** No session comes after this one that could say it better. */
  fun rest(): List<HeardWord> = listOfNotNull(held).also { held = null; lately += it }

  private fun plain(s: String) = Normalizer.normalize(s, Normalizer.Form.NFC).lowercase().filter { it.isLetterOrDigit() || Character.getType(it) in MARKS }
  private fun same(a: String, b: String) = plain(a) == plain(b)
  private companion object { val MARKS = setOf(Character.NON_SPACING_MARK.toInt(), Character.COMBINING_SPACING_MARK.toInt()) }
}
