package expo.modules.listenerhear.core

import java.io.Closeable

/** An engine that hears one stretch at a time. Times of its words count from the first sample of the stretch. */
fun interface Ears { fun hear(samples: ShortArray, language: String, names: List<String>): List<HeardWord> }

/** One hearing of a class or a piece. `run` works until the sound has ended and all is heard, or `stop` says so. null: all went well, otherwise why the engine gave up. */
fun interface Hearer { fun run(stop: () -> Boolean): String? }

/** An engine that can hear now. It gives a hearing for every part of a class; close it when none is wanted any more. */
interface Ready : Closeable {
  /** `start`: where to go on, `before`: the last words written there. */
  fun hearer(feed: Feed, paper: Paper, start: Long, until: Long = Long.MAX_VALUE, before: List<HeardWord> = emptyList()): Hearer
}

/**
 * Hears a class in stretches: Shruti, and the stand-in on the emulator. While the phone is hot it waits; the sound stays in the files and is heard later.
 * One stretch that fails is a gap with its reason; three in a row and the engine gives up.
 */
class StretchHearing(
  private val feed: Feed, private val ears: Ears, private val paper: Paper, private val language: String, private val names: List<String>,
  private var next: Long, private val until: Long = Long.MAX_VALUE, private val calm: () -> Boolean = { true },
  private val now: () -> Long = System::currentTimeMillis, private val sleep: (Long) -> Unit = Thread::sleep,
  /** For an engine that can take the app down. */ private val care: Care? = null, rule: Cutter.Rule = Cutter.Rule(),
) : Hearer {
  private val cutter = Cutter(rule); private val loud = LoudSeconds(); private var failed = 0; private var why: String? = null

  override fun run(stop: () -> Boolean): String? {
    var told = next
    while (!stop() && why == null) {
      if (!calm()) { sleep(1000); continue }
      if (next >= until) break
      val bad = care?.broken?.firstOrNull { next <= it.last && it.first < next + RATE }
      if (bad != null && next >= bad.first) { if (leftOut(bad.last + 1, stop)) continue else break }
      val s = try { feed.read(next, minOf(RATE.toLong(), until - next, (bad?.first ?: Long.MAX_VALUE) - next).toInt()) } catch (e: Exception) { lost(stop); continue }
      if (s == null) { if (feed.ended && next >= feed.until()) break; sleep(200); continue }
      loud.add(s, next)
      val from = next; next += s.size
      // A piece that was cut but not heard, because the reason to stop came just now, stays unheard: it is told as a gap and heard again later.
      val all = hear(cutter.add(s, from), stop)
      if (all && cutter.done - told > 10 * RATE && why == null) { told = cutter.done; paper.heard(emptyList(), told) }
    }
    if (stop() || why != null) return why
    hear(cutter.finish(), stop)
    if (why == null && !stop()) paper.heard(emptyList(), next)
    return why
  }

  /** Goes past a place that broke the app off, as far as it is recorded. false: nothing more comes. */
  private fun leftOut(end: Long, stop: () -> Boolean): Boolean {
    var to = minOf(end, until)
    if (feed.until() < to) { if (!feed.ended) { sleep(200); return true }; to = minOf(to, feed.until()); if (to <= next) return false }
    hear(cutter.finish(), stop); if (stop() || why != null) return true
    paper.gap(Gap(secondsOf(next), secondsOf(to), care?.here ?: Guard.HERE)); next = to; paper.heard(emptyList(), to); return true
  }

  private fun lost(stop: () -> Boolean) {
    val to = minOf(feed.past(next), maxOf(next + 1, minOf(feed.until(), until)))
    hear(cutter.finish(), stop); if (stop()) return
    paper.gap(Gap(secondsOf(next), secondsOf(to), "The recording cannot be read here")); next = to
  }

  /** false: it was stopped before every piece was given to the engine. */
  private fun hear(all: List<Stretch>, stop: () -> Boolean): Boolean {
    for (s in all) {
      while (!calm() && !stop()) sleep(1000)
      if (stop() || why != null) return false
      val begin = now(); val at = secondsOf(s.first)
      try {
        val hear = { ears.hear(s.samples, language, names) }
        val words = (care?.during(s.first, s.end, hear) ?: hear()).map { it.copy(from = round(it.from + at), to = round(maxOf(it.from, it.to) + at)) }
        failed = 0; paper.worked(now() - begin)
        paper.heard(Heard.split(words, loud.within(at, secondsOf(s.end))), s.end)
      } catch (e: Exception) {
        paper.worked(now() - begin); paper.gap(Gap(at, secondsOf(s.end), "The engine failed here")); paper.heard(emptyList(), s.end)
        if (++failed >= 3) why = "The engine failed three times one after another"
      }
    }
    return true
  }
  private fun round(x: Double) = Math.round(x * 1000) / 1000.0
}

/** Waits while the phone is hot and goes on only when it has cooled down well. `status`: Android's thermal status, 0 none to 6 shutdown. */
class Heat(private val status: () -> Int) {
  private var hot = false
  fun calm(): Boolean { val s = status(); if (s >= SEVERE) hot = true else if (s <= LIGHT) hot = false else if (hot && s <= MODERATE && ++mild >= 60) { hot = false }; if (!hot || s > MODERATE) mild = 0; return !hot }
  private var mild = 0
  private companion object { const val LIGHT = 1; const val MODERATE = 2; const val SEVERE = 3 }
}

/** No engine: the same sentence again and again, with times, for the emulator where no real engine runs. */
class StandIn : Ears {
  private var n = 0
  override fun hear(samples: ShortArray, language: String, names: List<String>): List<HeardWord> {
    val name = names.getOrNull(n++ % maxOf(1, names.size)) ?: "Asha"
    val words = "stand in words $name good serve".split(' '); val room = samples.size.toDouble() / RATE; val step = minOf(0.4, room / words.size)
    return words.mapIndexed { i, w -> HeardWord(w, i * step, i * step + step * 0.8, if (i == 4) 0.3 else 0.9) }
  }
}
