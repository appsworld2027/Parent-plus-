package expo.modules.listenerrecorder

import java.util.concurrent.CopyOnWriteArrayList
import java.util.concurrent.CountDownLatch
import java.util.concurrent.atomic.AtomicInteger
import org.junit.After
import org.junit.Assert.*
import org.junit.Test

class PcmTapTest {
  /** Keeps what it hears. `hold` may keep any call from returning. */
  private open class Engine(val hold: (String) -> Unit = {}) : PcmTap.Ear {
    class Sound(val first: Long, val samples: ShortArray) { val end get() = first + samples.size }
    val said = CopyOnWriteArrayList<String>(); val got = CopyOnWriteArrayList<Sound>(); private val inside = AtomicInteger(); @Volatile var together = 0
    private fun call(what: String, f: () -> Unit) { together = maxOf(together, inside.incrementAndGet()); try { hold(what); f() } finally { inside.decrementAndGet() } }
    override fun onStart(classId: String) = call("start") { said.add("start $classId") }
    override fun onPcm(samples: ShortArray, firstSample: Long) = call("sound") { got.add(Sound(firstSample, samples)) }
    override fun onStop() = call("stop") { said.add("stop") }
    fun done() = also { until("the class ended for this engine") { "stop" in said } }
    val whole get() = got.flatMap { it.samples.asList() }.toShortArray()
  }
  private val ears = CopyOnWriteArrayList<PcmTap.Ear>(); private val free = CountDownLatch(1)
  private fun <E : PcmTap.Ear> listen(e: E): E { ears.add(e); PcmTap.add(e); return e }
  @After fun away() { free.countDown(); ears.forEach { PcmTap.remove(it) } }

  @Test(timeout = 30_000) fun `an engine that never returns holds up neither the class, nor its stop, nor another engine`() {
    for (where in listOf("start", "sound", "stop")) {
      val stuck = listen(Engine { if (it == where) free.await() }); val good = listen(Engine())
      val r = Run(chunks = 100); assertEquals(StopReason.ASKED, r.reason); assertEquals("stopped", Ledger.read(r.dir)!!.state)
      assertArrayEquals(ShortArray(160_000) { mark(it.toLong()) }, good.done().whole); assertArrayEquals(ShortArray(160_000) { mark(it.toLong()) }, hear(r.dir, 0, 160_000)); assertFalse("stop" in stuck.said)
      PcmTap.remove(good); PcmTap.remove(stuck)
    }
  }
  @Test(timeout = 30_000) fun `an engine that falls far behind loses sound, sees it in the place, and hears the newest`() {
    val e = listen(Engine { if (it == "sound") free.await() }); Run(chunks = 1_000); free.countDown(); e.done()
    val jumps = e.got.zipWithNext().filter { (a, b) -> a.end != b.first }
    assertEquals("one jump, not many small ones", 1, jumps.size); assertTrue(jumps.all { (a, b) -> b.first > a.end }); assertEquals("the end of the class is there", 1_600_000L, e.got.last().end)
    assertTrue("never more than half a minute waits", e.got.sumOf { it.samples.size } <= 31 * RATE)
    e.got.forEach { s -> assertArrayEquals(ShortArray(s.samples.size) { mark(s.first + it) }, s.samples) }
  }
  @Test(timeout = 30_000) fun `an engine that is slow for some seconds loses nothing`() {
    val e = listen(Engine { if (it == "start") free.await() }); Run(chunks = 200); free.countDown(); assertArrayEquals(ShortArray(320_000) { mark(it.toLong()) }, e.done().whole)
  }
  @Test(timeout = 30_000) fun `an engine that writes into its sound changes neither the recording nor what another hears`() {
    listen(object : Engine() { override fun onPcm(samples: ShortArray, firstSample: Long) = samples.fill(7) }); val good = listen(Engine()); val r = Run(chunks = 100)
    assertArrayEquals(ShortArray(160_000) { mark(it.toLong()) }, good.done().whole); assertArrayEquals(ShortArray(160_000) { mark(it.toLong()) }, hear(r.dir, 0, 160_000))
  }
  @Test(timeout = 30_000) fun `an engine that is taken off and put back between two sounds is told the class again`() {
    val e = Engine(); var n = 0; listen(e)
    Run(chunks = 60, onTell = { _, _ -> if (++n == 30) { until("it heard the first sounds") { e.got.size == 30 }; PcmTap.remove(e); PcmTap.add(e) } })
    assertEquals(listOf("start class-1", "start class-1", "stop"), e.done().said); assertArrayEquals(ShortArray(96_000) { mark(it.toLong()) }, e.whole)
  }
  @Test(timeout = 30_000) fun `an engine is never called twice at the same time, not even when it is put back while it hangs`() {
    val e = Engine { if (it == "sound") free.await() }; var n = 0; listen(e)
    Run(chunks = 60, onTell = { _, _ -> if (++n % 10 == 5) { PcmTap.remove(e); PcmTap.add(e) } }); free.countDown(); e.done(); assertEquals(1, e.together)
  }
  @Test(timeout = 30_000) fun `when an engine is told that the class ended, the files hold all of it`() {
    val dir = folder(); var end = -1L; val e = listen(object : Engine() { override fun onStop() { end = Stretch.end(dir, 2_048); super.onStop() } }); val r = Run(dir = dir, chunks = 100, delay = 2_048); e.done()
    assertEquals(r.pieces.last().end, end)
  }
  @Test(timeout = 30_000) fun `an engine that interrupts its own thread hears on`() {
    val e = listen(Engine { Thread.currentThread().interrupt() }); var n = 0; Run(chunks = 60, onTell = { _, _ -> if (++n == 30) until("it heard the first sounds") { e.got.size == 30 } }); assertEquals(96_000, e.done().whole.size)
  }
  @Test(timeout = 30_000) fun `an engine that was taken off hears no more`() {
    val e = listen(Engine()); var n = 0; Run(chunks = 60, onTell = { _, _ -> if (++n == 30) PcmTap.remove(e) }); Thread.sleep(50); assertTrue(e.got.size <= 30); assertFalse("stop" in e.said)
  }
}
