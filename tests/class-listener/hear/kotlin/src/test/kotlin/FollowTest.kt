import expo.modules.listenerhear.core.*
import org.junit.Test
import kotlin.test.assertEquals
import kotlin.test.assertNull
import kotlin.test.assertTrue

/** An engine that follows a class by itself. The recorder is played by every sleep of the engine. */
class FollowTest {
  private class Play(seconds: Double = 60.0) {
    val s = talk(seconds); val c = Clock(); val paper = MemoryPaper(); var next = 0L; var hearings = 0; var gaveUp: String? = null; var given = 0; val end = c.t + 4_000_000
    var tick: Play.() -> Unit = {}
    init { s.there = 0 }
    val follow: Follow = Follow("c1", s, { feed -> hearings++
      object : Hearer { override fun run(stop: () -> Boolean): String? { val r = StretchHearing(feed, { x, _, _ -> s.heard(x).map { HeardWord(it.text, it.at!! / 1000.0, it.at!! / 1000.0 + 0.3, 0.9) } }, paper, "en", emptyList(), next, now = c.now, sleep = ::sleep).run(stop); next = maxOf(next, paper.to); return r } }
    }, { gaveUp = it }, c.now, ::sleep)
    fun sleep(ms: Long) { c.t += ms; check(c.t < end) { "never ends" }; tick() }
    val at get() = c.t - 1_000_000
    /** The recorder gives sound up to this second; the files lag five seconds behind. */
    fun record(to: Double) { val n = minOf(samplesOf(to).toInt(), s.sound.size); if (n > given) { follow.onPcm(s.sound.copyOfRange(given, n), given.toLong()); given = n }; s.there = maxOf(s.there, given - 5L * RATE) }
    fun stop() { follow.onStop(); s.there = given.toLong() }
    val all get() = s.words.map { it.first }
  }

  @Test fun `a running class is heard to its end, then stopLive comes back`() {
    val p = Play(); p.follow.onStart("c1"); var stopped = false
    p.tick = { record(at / 1000.0); if (given == s.sound.size && !stopped) { stopped = true; stop(); follow.finish() } }; p.follow.run()
    assertEquals(p.all, p.paper.words.said()); assertNull(p.gaveUp); assertEquals(1, p.hearings)
  }
  @Test fun `asked to stop while the recorder still runs - all that was recorded until then is heard`() {
    val p = Play(); p.follow.onStart("c1"); p.tick = { record(at / 1000.0); if (at > 30_000) follow.finish() }; p.follow.run()
    val until = 29.0; assertTrue(p.paper.words.said().containsAll(p.s.words.filter { it.third < until }.map { it.first })); assertTrue(p.paper.words.said().size < p.all.size)
  }
  @Test fun `asked before the first sound - it waits for the class and misses nothing`() {
    val p = Play(20.0); var on = false; p.tick = { if (at > 8_000 && !on) { on = true; follow.onStart("c1") }; if (on) record((at - 8_000) / 1000.0); if (given == s.sound.size) { stop(); follow.finish() } }; p.follow.run()
    assertEquals(p.all, p.paper.words.said())
  }
  @Test fun `a class that is over - the rest is heard from the files, then stopLive comes back at once`() {
    val p = Play(); p.s.there = p.s.sound.size.toLong(); p.tick = { if (paper.words.said().size == all.size) follow.finish() }; p.follow.run(); assertEquals(p.all, p.paper.words.said())
  }
  @Test fun `stopped and started again, the same class goes on - it goes on too`() {
    val p = Play(); p.follow.onStart("c1"); var halted = false; var again = false
    p.tick = { when { !halted -> { record(at / 1000.0); if (at > 25_000) { halted = true; stop() } }; at > 60_000 -> { if (!again) { again = true; follow.onStart("c1") }; record(25 + (at - 60_000) / 1000.0); if (given == s.sound.size) { stop(); follow.finish() } } } }; p.follow.run()
    assertEquals(p.all, p.paper.words.said()); assertEquals(2, p.hearings)
  }
  @Test fun `started again while it still hears the first part, then stopped at once - the second part is not forgotten`() {
    val p = Play(20.0); p.s.there = 0; var step = 0
    val f = Follow("c1", p.s, { feed -> Hearer { _ -> step++; feedSeen += feed.until(); if (step == 1) restart(); null } }, {}, p.c.now, p.c.sleep); follow = f
    f.onStart("c1"); f.onPcm(ShortArray(1600), 0); f.onStop(); f.run(); assertEquals(listOf(1600L, 3200L), feedSeen)
  }
  private val feedSeen = ArrayList<Long>(); private lateinit var follow: Follow
  private fun restart() { follow.onStart("c1"); follow.onPcm(ShortArray(1600), 1600); follow.onStop(); follow.finish() }

  @Test fun `the sound of another class is never taken`() {
    val p = Play(10.0); p.follow.onStart("other"); p.follow.onPcm(tone(5.0, 9000), 0); p.follow.onStop(); p.follow.finish(); p.follow.run(); assertTrue(p.paper.words.isEmpty()); assertEquals(0L, p.follow.feed.until())
  }
  @Test fun `cancel ends it at once`() { val p = Play(); p.follow.onStart("c1"); p.tick = { record(at / 1000.0); if (at > 20_000) follow.cancel() }; p.follow.run(); assertTrue(p.at < 21_500); assertTrue(p.paper.words.said().size < p.all.size) }
  @Test fun `the engine gives up, or breaks - it says why and ends`() {
    val c = Clock(); for ((h, want) in listOf<Pair<Hearer, String>>(Hearer { "tired" } to "tired", Hearer { throw java.io.IOException("secret word") } to Follow.BROKE)) { var why: String? = null; val f = Follow("c1", talk(10.0), { h }, { why = it }, c.now, c.sleep); f.onStart("c1"); f.run(); assertEquals(want, why) }
  }
  @Test fun `the engine refuses with a reason of its own - that reason is told, not that it broke`() { var why: String? = null; val c = Clock(); val f = Follow("c1", talk(10.0), { throw Refusal("This phone has no Hindi") }, { why = it }, c.now, c.sleep); f.onStart("c1"); f.run(); assertEquals("This phone has no Hindi", why) }
  @Test fun `out of memory or a program part that does not load ends this engine only - nothing of it reaches the app, where the recorder runs`() {
    for (e in listOf(OutOfMemoryError(), UnsatisfiedLinkError("secret"))) { var why: String? = null; val c = Clock(); val f = Follow("c1", talk(10.0), { Hearer { throw e } }, { why = it }, c.now, c.sleep); f.onStart("c1"); f.run(); assertEquals(Follow.BROKE, why) }
  }
  @Test fun `the recorder dropped sound for a slow engine - what is missing is heard from the files`() {
    val p = Play(); p.follow.onStart("c1"); var stopped = false
    // Between 20 and 40 s nothing comes: firstSample jumps.
    p.tick = { val to = at / 1000.0; if (to in 20.0..40.0) { given = maxOf(given, samplesOf(to).toInt()); s.there = maxOf(s.there, given - 5L * RATE) } else record(to); if (given == s.sound.size && !stopped) { stopped = true; stop(); follow.finish() } }; p.follow.run()
    assertEquals(p.all, p.paper.words.said()); assertTrue(p.paper.gaps.isEmpty()); assertNull(p.gaveUp)
  }
}
