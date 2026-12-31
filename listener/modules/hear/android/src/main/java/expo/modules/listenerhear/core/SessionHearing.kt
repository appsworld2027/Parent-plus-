package expo.modules.listenerhear.core

import java.util.concurrent.ConcurrentLinkedQueue

/** One word as a recogniser gives it. `at`: milliseconds from the first sample of the session; null: it gives no times. */
data class RawWord(val text: String, val at: Long?, val score: Double?)

/** Android's recogniser, seen from here. */
interface Recogniser {
  /** The program that would hear, asked anew before every session. */ fun program(): Program
  /** Starts one session that hears only what is written into it. Throws when it cannot. */ fun open(language: String, names: List<String>, tell: Tell): Session
  /** How many programs record from the microphone now, our recorder included. */ fun microphones(): Int
  interface Tell { fun words(list: List<RawWord>); fun maybe(list: List<RawWord>); fun ended(); fun failed(code: Int) }
}
interface Session {
  /** What fits into the pipe when nobody reads it, in samples. */ val pipe: Int
  /** Never waits. Gives how many samples were taken; 0: the pipe is full. */ fun write(samples: ShortArray, from: Int): Int
  /** No more sound comes: the rest of the words, then `ended`. */ fun finish()
  fun destroy()
}

/**
 * A class in long sessions, one after another. A session is renewed after some minutes at a silence; the next one hears the last two seconds again and [Seam] keeps each word once.
 * Guards (CONTRACT.md, decision 5): a program that may use the network gets no sound at all; if nobody reads the pipe, the engine stops for good and says why;
 * while a second program has the microphone it pauses, and catches up from the files afterwards.
 */
class SessionHearing(
  private val feed: Feed, private val recogniser: Recogniser, private val paper: Paper, private val language: String, private val names: List<String>,
  start: Long, private val until: Long = Long.MAX_VALUE, private val calm: () -> Boolean = { true },
  private val now: () -> Long = System::currentTimeMillis, private val sleep: (Long) -> Unit = Thread::sleep, private val renew: Double = 240.0, /** Words written before a kill: `start` lies two seconds before their end. */ before: List<HeardWord> = emptyList(),
) : Hearer {
  private class Event(val of: Int, val words: List<RawWord>? = null, val maybe: List<RawWord>? = null, val ended: Boolean = false, val code: Int? = null)
  private val events = ConcurrentLinkedQueue<Event>()

  private var session: Session? = null; private var number = 0
  /** Class sample of the first sample of the session, of the next one to be written, and of the place up to which the words are final. */
  private var base = start; private var written = start; private var sure = start
  private var openedAt = 0L; private var closing = false; private var lastSign = 0L; private var fullSince = 0L; private var taken = 0L; private var pipe = 0
  private var lastEnd = 0.0; /** Where the last word began; its end is only guessed. */ private var lastWord = -1L; /** The session ended while somebody spoke, at this time. */ private var cutAt: Double? = null
  private var failures = 0; private var stuckAt = -1L; private var busy = 0; private var waitUntil = 0L
  private var mics = 0; private var micsAt = 0L; /** Since when a second program has the microphone; 0: none. */ private var pausedAt = 0L; /** Since when nothing has disturbed us. */ private var calmSince = 0L; private var brought = 0
  private var room = Room(); private var quiet = 0; /** Where somebody spoke, every 20 ms, since the last sure word. */ private val spoken = ArrayList<Long>()
  private var rest = ShortArray(0); private var restAt = 0
  private val seam = Seam(before); private val loud = LoudSeconds(); private var loudTo = start
  private var why: String? = null; private var over = false; private var workedFrom = 0L; private var openAfter = 0L

  override fun run(stop: () -> Boolean): String? {
    workedFrom = now(); calmSince = workedFrom
    try { while (!stop() && !over && why == null) sleep(step()) } finally { events.clear(); session?.destroy(); session = null; paper.worked(now() - workedFrom) }
    return why
  }

  /** One small step; gives how long to wait for the next. */
  fun step(): Long {
    while (true) { val e = events.poll() ?: break; if (e.of == number && session != null) take(e); if (why != null || over) return 0 }
    val t = now()
    if (session == null) return begin(t)
    if (watch(t)) return 0
    if (closing) { if (t - lastSign > 15_000) fail(STALLED); return 50 }
    if (!calm()) { end(); return 50 }
    // Not faster than twice the speed of life: a recogniser may leave out what comes too fast.
    if (written - base > (t - openedAt) * 2 * RATE / 1000 + RATE) return 50
    if (restAt >= rest.size) {
      val s = try { if (written >= until) null else feed.read(written, minOf(RATE / 10L, until - written).toInt()) } catch (_: Exception) {
        val to = minOf(written + 5 * RATE, maxOf(written + 1, minOf(feed.until(), until)))
        paper.gap(Gap(secondsOf(written), secondsOf(to), "The recording cannot be read here")); end(); openAfter = to; return 50
      }
      if (s == null) { if (written >= until || (feed.ended && written >= feed.until())) end(); return 50 }
      rest = s; restAt = 0
    }
    val n = session!!.write(rest, restAt)
    if (n == 0) { if (fullSince == 0L) fullSince = t; return 50 }
    fullSince = 0; listen(rest, restAt, n); restAt += n; written += n; taken += n
    val age = (written - base).toDouble() / RATE
    if ((age >= renew && quiet >= QUIET) || age >= renew * 1.5) end()
    return 0
  }

  private fun begin(t: Long): Long {
    if (pausedAt != 0L) return second(t)
    Allowed.why(recogniser.program())?.let { why = it; return 0 }
    if (t < waitUntil || !calm()) return 100
    val from = maxOf(base, openAfter); if (openAfter > base) { base = openAfter; written = openAfter; sure = maxOf(sure, openAfter) }
    val s = try { if (from >= until) null else feed.read(from, 1) } catch (_: Exception) { ShortArray(1) }
    if (s == null) { if (from >= until || (feed.ended && from >= feed.until())) { over = true; paper.heard(Heard.split(seam.rest()), from) }; return 100 }
    mics = recogniser.microphones(); number++; val me = number
    try {
      session = recogniser.open(language, names, object : Recogniser.Tell {
        override fun words(list: List<RawWord>) { events += Event(me, words = list) }
        override fun maybe(list: List<RawWord>) { events += Event(me, maybe = list) }
        override fun ended() { events += Event(me, ended = true) }
        override fun failed(code: Int) { events += Event(me, code = code) }
      })
    } catch (e: Exception) { if (++failures >= 6) why = "Android's recogniser does not start"; waitUntil = t + 500L * failures; return 0 }
    pipe = session!!.pipe; openedAt = t; lastSign = t; fullSince = 0; taken = 0; closing = false; written = base; lastEnd = 0.0; lastWord = -1; rest = ShortArray(0); restAt = 0; room = Room(); quiet = 0; spoken.clear(); cutAt = null
    return 0
  }

  private fun soundOver(at: Long) = at >= until || (feed.ended && at >= feed.until())
  private fun end() { if (!closing) { closing = true; lastSign = now(); cutAt = if (quiet >= QUIET || soundOver(written)) null else secondsOf(written); session?.finish() } }
  private fun close() { session?.destroy(); session = null; number++; closing = false }

  /** The session is done with all it was given: the next one hears two seconds of it again, so that no word falls into the seam. */
  private fun goOn(at: Long) {
    sure = maxOf(sure, at); base = if (soundOver(at)) at else maxOf(at - 2 * RATE, minOf(base, at)); written = base
    seam.turn(if (at - base > RATE && spoken.any { it <= base && it > base - RATE / 25 }) secondsOf(base) else null)
  }
  /** The session broke off: what was written but not answered is heard again, from the last word on: its end is not certain. */
  private fun again() {
    seam.turn(); val speech = spoken.firstOrNull { it > if (lastWord >= 0) sure + RATE / 5 else sure - 1 }
    // A word may just have begun: less than 0.2 s of it is not enough to tell it from the guessed end of the last one.
    base = if (speech == null) (if (lastWord >= 0 && !soundOver(written) && written - sure < RATE) minOf(lastWord, written) else written) else if (lastWord >= 0) maxOf(lastWord, speech - 2 * RATE) else maxOf(base, speech - RATE / 2); written = base
  }

  private fun take(e: Event) {
    lastSign = now()
    when {
      e.words != null -> { failures = 0; busy = 0; write(e.words) }
      e.maybe != null -> place(e.maybe).first.takeIf { it.isNotEmpty() }?.let { w -> paper.maybe(Heard("maybe", w.first().from, w.last().to, w)) }
      e.ended -> ended()
      else -> fail(e.code!!)
    }
  }

  /** Asked for: all was heard. By itself: what still stood in the pipe was not. */
  private fun ended(quietly: Boolean = false) {
    val at = written; val asked = closing; val began = base; close()
    if (asked) { failures = 0; paper.heard(emptyList(), at); goOn(at) }
    else if (at - began < RATE && !quietly) fail(STALLED)
    else { val to = minOf(at, maxOf(began + RATE, at - pipe)); waitUntil = now() + 300; seam.turn(); sure = maxOf(sure, to); base = to; written = to; paper.heard(emptyList(), to) }
  }

  private fun fail(code: Int) {
    // Nobody spoke, or it recognised nothing: that is an end like any other.
    if (code == NO_MATCH || code == NO_SPEECH) return ended(true)
    val at = written; close()
    when (code) {
      REFUSED -> why = "Android's recogniser may not listen: the microphone was refused"
      NO_LANGUAGE, NOT_INSTALLED -> why = "The language is not installed on this phone"
      BUSY, TOO_MANY -> { if (++busy > 10) why = "Android's recogniser is busy with another app" else { waitUntil = now() + minOf(8000L, 500L shl minOf(busy, 5)); again() } }
      else -> {
        failures++
        if (failures >= 6) why = "Android's recogniser stopped again and again (error $code)"
        else { waitUntil = now() + 500L * failures; if (stuckAt == sure && failures >= 3) { val to = minOf(at, sure + 10 * RATE); if (to > sure) paper.gap(Gap(secondsOf(sure), secondsOf(to), "Android's recogniser failed here (error $code)")); sure = maxOf(sure, to); paper.heard(emptyList(), sure) }; stuckAt = sure; again() }
      }
    }
  }

  /** true: the session is gone. */
  private fun watch(t: Long): Boolean {
    if (t - micsAt >= 500) {
      micsAt = t; val m = recogniser.microphones()
      if (m > mics) { close(); pausedAt = t; return true }
      mics = m
    }
    if (fullSince != 0L && !closing) {
      if (taken <= pipe && t - fullSince > 5000) { close(); why = NOT_READ; return true }
      if (t - fullSince > 20_000) { fail(STALLED); return true }
    }
    return false
  }
  /** A call or a voice note: we wait until it is over; when the class is over too, half a minute at most. A recogniser that opens the microphone itself instead of reading our recording goes away with our session, and comes back with the next: three times, and it is known. */
  private fun second(t: Long): Long {
    val there = recogniser.microphones() > mics
    if (there && !(feed.ended && t - pausedAt > 30_000)) return 100
    if (pausedAt - calmSince > 10_000 || t - pausedAt > 2000) brought = 0 else if (++brought >= 3) { why = NOT_READ; return 0 }
    pausedAt = 0; calmSince = t; again(); return 0
  }

  private fun listen(s: ShortArray, from: Int, n: Int) {
    val part = s.copyOfRange(from, from + n)
    if (written >= loudTo) { loud.add(part, written); loudTo = written + n }
    var i = 0; while (i < part.size) { val to = minOf(part.size, i + RATE / 50); if (room.spoken(level(part, i, to))) { quiet = 0; spoken.add(written + i) } else quiet++; i = to }
  }

  private fun write(raw: List<RawWord>) {
    val (words, guessed) = place(raw); if (words.isEmpty()) return
    lastEnd = words.maxOf { it.to }; lastWord = samplesOf(words.last().from)
    val new = seam.fresh(words, guessed, if (closing) cutAt else null)
    sure = maxOf(sure, minOf(written, samplesOf(lastEnd))); spoken.removeAll { it <= sure - 3 * RATE }
    paper.heard(Heard.split(new, loud.within(words.first().from, lastEnd)), sure)
  }

  /** Session times to class times. Without times, or with times that cannot be: the words are spread over the speech since the last ones. true: spread. */
  private fun place(raw: List<RawWord>): Pair<List<HeardWord>, Boolean> {
    val list = raw.filter { it.text.isNotBlank() }; if (list.isEmpty()) return emptyList<HeardWord>() to false
    val b = secondsOf(base); val most = secondsOf(written); val ats = list.map { it.at?.let { ms -> b + ms / 1000.0 } }
    val good = ats.all { it != null && it <= most + 0.5 && it >= lastEnd - 1.0 } && ats.zipWithNext().all { (x, y) -> y!! >= x!! } && (list.size < 4 || ats.first() != ats.last())
    if (good) return list.mapIndexed { i, w -> val from = ats[i]!!; val to = minOf(from + 0.15 + 0.07 * w.text.length, ats.getOrNull(i + 1) ?: Double.MAX_VALUE, maxOf(most, from + 0.05)); HeardWord(w.text, round(from), round(maxOf(to, from + 0.05)), w.score) } to false
    val since = samplesOf(maxOf(lastEnd, b)); val first = spoken.firstOrNull { it >= since } ?: since; val last = maxOf(spoken.lastOrNull() ?: written, first + RATE / 10)
    val from = secondsOf(first); val room = secondsOf(last) - from; val all = list.sumOf { it.text.length + 1 }.toDouble(); var done = 0
    return list.map { w -> val x = from + room * done / all; done += w.text.length + 1; HeardWord(w.text, round(x), round(from + room * (done - 1) / all), w.score) } to true
  }
  private fun round(x: Double) = Math.round(x * 1000) / 1000.0

  companion object {
    const val NOT_READ = "Android's recogniser does not read our recording on this phone"
    // android.speech.SpeechRecognizer.ERROR_*
    const val NO_SPEECH = 6; const val NO_MATCH = 7; const val BUSY = 8; const val REFUSED = 9; const val TOO_MANY = 10; const val NO_LANGUAGE = 12; const val NOT_INSTALLED = 13
    const val STALLED = -1
    /** 0.7 s, in parts of 20 ms. */ private const val QUIET = 35
  }
}
