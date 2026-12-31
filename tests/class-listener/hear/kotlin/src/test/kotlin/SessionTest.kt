import expo.modules.listenerhear.core.*
import org.junit.Test
import kotlin.test.assertEquals
import kotlin.test.assertNotNull
import kotlin.test.assertNull
import kotlin.test.assertTrue

/** A pretended recogniser that hears only what comes through its pipe. */
class Phone(val s: Script, val c: Clock) : Recogniser {
  var opened = 0; var open = 0; var most = 0; var mics = 1
  var times = true; /** Words come after so much silence. */ var segment = 0.6; var readsPipe = true; var takesMicrophone = false
  /** Answers in place of a session, by its number. */ var breaks: (Int, Int) -> Int? = { _, _ -> null }; var endsBySelf: (Int, Int) -> Boolean = { _, _ -> false }; var openFails: (Int) -> Boolean = { false }
  val sizes = ArrayList<Int>(); /** Samples given to any session. */ var got = 0L
  /** What Android names as its recogniser, by the number of the session that is about to open. */ var isProgram: (Int) -> Program = { Program(Allowed.GOOGLE, false) }
  override fun program() = isProgram(opened + 1)
  override fun microphones() = mics
  override fun open(language: String, names: List<String>, tell: Recogniser.Tell): Session {
    opened++; if (openFails(opened)) throw IllegalStateException("no"); val me = opened; open++; most = maxOf(most, open); if (takesMicrophone) mics++
    return object : Session {
      override val pipe = 32_768; var got = ShortArray(300 * RATE * 2); var n = 0; var given = 0; var told = 0; var dead = false
      override fun write(samples: ShortArray, from: Int): Int {
        check(!dead); this@Phone.got += samples.size - from; if (!readsPipe && n >= pipe) return 0; if (!readsPipe && n + samples.size - from > pipe) { val k = pipe - n; n = pipe; return k }
        if (n + samples.size > got.size) got = got.copyOf(got.size * 2)
        samples.copyInto(got, n, from); n += samples.size - from; breaks(me, n)?.let { dead = true; tell.failed(it); return samples.size - from }
        if (!readsPipe) return samples.size - from
        say(false); if (endsBySelf(me, n)) { say(true); dead = true; tell.ended() }; return samples.size - from
      }
      fun say(all: Boolean) {
        var last = n; while (last > 0 && kotlin.math.abs(got[last - 1].toInt()) < 4000) last--
        if (!all && (last <= told || n - last < segment * RATE)) return; told = last
        val w = s.heard(got.copyOf(n)).drop(given); if (w.isEmpty()) return; given += w.size; tell.words(if (times) w else w.map { it.copy(at = null) })
      }
      override fun finish() { if (!dead && readsPipe) { say(true); tell.ended() } }
      override fun destroy() { dead = true; open--; sizes += n; if (takesMicrophone) mics-- }
    }
  }
}

class SessionTest {
  private fun hear(s: Script, set: Phone.() -> Unit = {}, renew: Double = 20.0, calm: () -> Boolean = { true }, start: Long = 0, until: Long = Long.MAX_VALUE, tick: (Clock) -> Unit = {}): Triple<MemoryPaper, Phone, String?> {
    val c = Clock(); val p = Phone(s, c).apply(set); val m = MemoryPaper(); val end = c.t + 4_000_000
    val why = SessionHearing(Feed(s, false), p, m, "auto", emptyList(), start, until, calm, c.now, { c.t += it; tick(c); check(c.t < end) { "never ends" } }, renew).run { false }
    return Triple(m, p, why)
  }
  private fun Script.all() = words.map { it.first }

  @Test fun `renewed at silences - no word lost, none twice, times of the class, one session at a time`() {
    val s = talk(120.0); val (m, p, why) = hear(s); assertNull(why); assertTrue(p.opened >= 4, "${p.opened} sessions"); assertEquals(1, p.most)
    assertEquals(s.all(), m.words.said()); m.words.flatMap { it.words }.sortedBy { it.from }.zip(s.words).forEach { (h, w) -> assertEquals(w.second, h.from, 0.01) }; assertTrue(m.gaps.isEmpty())
  }
  @Test fun `nobody pauses - the word at the forced seam is whole and there once`() { val s = talk(100.0, gap = 0.0); val (m, p, _) = hear(s, renew = 10.0); assertTrue(p.opened >= 4); assertEquals(s.all(), m.words.said()) }
  @Test fun `the same word again and again is not taken for a double`() {
    val w = (0 until 60).map { Triple("again", 1 + it * 0.9, 1 + it * 0.9 + 0.3) }; val s = Script(60.0, w); assertEquals(60, hear(s, renew = 9.0).first.words.said().size)
  }
  @Test fun `without times the words are spread over the speech and none is lost`() {
    val s = talk(90.0); val (m, _, _) = hear(s, { times = false }); assertEquals(s.all().toSet(), m.words.said().toSet()); assertEquals(s.words.size, m.words.said().size)
    val at = s.words.associate { it.first to it.second }; m.words.flatMap { it.words }.forEach { assertEquals(at[it.text]!!, it.from, 1.5) }
  }
  @Test fun `it breaks off in the middle - what was not answered is heard again`() {
    val s = talk(100.0, gap = 0.0); val (m, _, why) = hear(s, { breaks = { n, got -> if (n == 2 && got > 7 * RATE) 11 else null } }, renew = 15.0); assertNull(why); assertEquals(s.all(), m.words.said())
  }
  @Test fun `it ends by itself - what stood in the pipe is heard again`() { val s = talk(100.0); val (m, _, why) = hear(s, { endsBySelf = { n, got -> n == 2 && got > 9 * RATE } }); assertNull(why); assertEquals(s.all(), m.words.said()) }
  @Test fun `busy for a while - waits, then hears everything - busy for ever - says so`() {
    val s = talk(60.0); val (m, _, why) = hear(s, { breaks = { n, _ -> if (n < 4) 8 else null } }); assertNull(why); assertEquals(s.all(), m.words.said())
    assertTrue(hear(s, { breaks = { _, _ -> 8 } }).third!!.contains("busy"))
  }
  @Test fun `always the same failure at one place - a gap with its reason, then it goes on`() {
    val s = talk(100.0); var bad = 0; val (m, _, why) = hear(s, { breaks = { _, got -> if (bad < 4 && got > 5 * RATE) { bad++; 5 } else null } }); assertNull(why); assertTrue(m.gaps.size <= 2)
    assertEquals(s.words.filter { w -> m.gaps.none { w.second >= it.from - 0.4 && w.third <= it.to + 0.4 } }.map { it.first }, m.words.said().filter { t -> s.words.first { it.first == t }.let { w -> m.gaps.none { w.second >= it.from - 0.4 && w.third <= it.to + 0.4 } } })
  }
  @Test fun `it never starts, or never works - it stops and says why`() { val s = talk(60.0); assertNotNull(hear(s, { openFails = { true } }).third); assertNotNull(hear(s, { breaks = { _, _ -> 5 } }).third); assertNotNull(hear(s, { breaks = { _, _ -> 13 } }).third) }
  @Test fun `guard - nobody reads the pipe`() { val (m, p, why) = hear(talk(60.0), { readsPipe = false }); assertEquals(SessionHearing.NOT_READ, why); assertTrue(m.words.isEmpty()); assertEquals(0, p.open) }
  @Test fun `refused - a recogniser that may use the network, or of which nothing is known, gets no sound`() {
    for (p in listOf(Program("com.maker.speech", true), Program("com.maker.speech", null), Program(null, null), Program("com.google.android.as.evil", true), Program("com.google.android.googlequicksearchbox", true))) {
      val (m, ph, why) = hear(talk(30.0), { isProgram = { p } }); assertEquals(Allowed.why(p), why); assertNotNull(why); assertEquals(0, ph.opened, "$p"); assertEquals(0L, ph.got, "$p"); assertTrue(m.words.isEmpty())
    }
  }
  @Test fun `allowed - Google's own, or any that has no way to the network`() {
    for (p in listOf(Program(Allowed.GOOGLE, false), Program(Allowed.GOOGLE, null), Program("com.maker.speech", false))) { val s = talk(30.0); val (m, _, why) = hear(s, { isProgram = { p } }); assertNull(why); assertEquals(s.all(), m.words.said()) }
  }
  @Test fun `refused also when the phone changes its recogniser in the middle of a class`() {
    val s = talk(100.0); val (_, p, why) = hear(s, { isProgram = { if (it < 3) Program(Allowed.GOOGLE, false) else Program("com.maker.speech", true) } }); assertNotNull(why); assertEquals(2, p.opened)
  }
  @Test fun `guard - it opens the microphone itself, whether it reads the pipe or not - three tries, then greyed out`() {
    for (reads in listOf(false, true)) { val (_, p, why) = hear(talk(60.0), { takesMicrophone = true; readsPipe = reads }); assertEquals(SessionHearing.NOT_READ, why); assertEquals(0, p.open); assertEquals(3, p.opened) }
  }
  @Test fun `a second microphone client - pauses while it is there, then catches up without a loss`() {
    val s = talk(100.0); lateinit var ph: Phone; var during = 0
    val (m, _, why) = hear(s, { ph = this }, tick = { val at = it.t - 1_000_000; ph.mics = if (at in 10_000..40_000) 2 else 1; if (at in 11_000..40_000) during += ph.open })
    assertNull(why); assertEquals(0, during, "no session while the other one is there"); assertEquals(s.all(), m.words.said()); assertTrue(m.gaps.isEmpty())
  }
  @Test fun `one that goes away together with our session does not end the engine`() {
    val s = talk(100.0); lateinit var ph: Phone; val (m, p, why) = hear(s, { ph = this }, tick = { val at = it.t - 1_000_000; ph.mics = if (at in 15_000..15_700 || at in 30_000..30_700) 2 else 1 })
    assertNull(why); assertTrue(p.opened >= 3); assertEquals(s.all(), m.words.said())
  }
  @Test fun `many voice notes in one class - it goes on every time`() {
    val s = talk(300.0); lateinit var ph: Phone; val (m, _, why) = hear(s, { ph = this }, tick = { ph.mics = if ((it.t - 1_000_000) % 20_000 in 15_000..16_500) 2 else 1 }); assertNull(why); assertEquals(s.all(), m.words.said())
  }
  @Test fun `another app never lets go of the microphone - a class that is over is heard all the same`() {
    val s = talk(100.0); lateinit var ph: Phone; val (m, _, why) = hear(s, { ph = this }, tick = { ph.mics = if (it.t - 1_000_000 > 10_000) 2 else 1 }); assertNull(why); assertEquals(s.all(), m.words.said())
  }
  @Test fun `hot - the session ends, later it goes on without a loss`() { val s = talk(100.0, gap = 0.0); var n = 0; val (m, _, why) = hear(s, calm = { n++; n !in 900..1500 }); assertNull(why); assertEquals(s.all(), m.words.said()) }
  @Test fun `killed and started again - two seconds are heard again, no word lost, none twice`() {
    val s = talk(60.0, gap = 0.0); val c = Clock(); val old = s.words.filter { it.third < 30 }.map { HeardWord(it.first, it.second, it.third + 0.2, 0.9) }; val m = MemoryPaper()
    SessionHearing(Feed(s, false), Phone(s, c), m, "auto", emptyList(), samplesOf(old.last().to - 2), now = c.now, sleep = c.sleep, before = old).run { false }
    assertEquals(s.all(), old.map { it.text } + m.words.said())
  }
  @Test fun `half an hour of silence, nobody is heard, it ends well`() { val s = Script(1800.0, listOf(Triple("late", 1790.0, 1790.4))); val (m, p, why) = hear(s, { breaks = { _, got -> if (got > 6 * RATE && got < 7 * RATE) 6 else null } }, renew = 240.0); assertNull(why); assertEquals(listOf("late"), m.words.said()); assertTrue(p.opened < 600) }
  @Test fun `a piece from the middle`() { val s = talk(200.0); val (m, _, _) = hear(s, start = samplesOf(60.0), until = samplesOf(100.0)); val t = m.words.said(); assertTrue(t.containsAll(s.words.filter { it.second > 60 && it.third < 100 }.map { it.first })); assertTrue(m.words.all { it.from >= 60 && it.to <= 100.5 }) }
}
