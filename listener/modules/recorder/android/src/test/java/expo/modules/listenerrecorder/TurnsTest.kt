package expo.modules.listenerrecorder

import java.util.Collections
import java.util.concurrent.CountDownLatch
import java.util.concurrent.TimeUnit
import java.util.concurrent.atomic.AtomicInteger
import kotlin.concurrent.thread
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Assert.fail
import org.junit.Test

/** One library, two users: the words of a class first, the marks of the coach's voice second, never both at the same moment. */
class TurnsTest {
  private fun waits(t: Thread) { val end = System.nanoTime() + 5_000_000_000; while (t.state != Thread.State.TIMED_WAITING && t.isAlive && System.nanoTime() < end) Thread.sleep(2); assertEquals(Thread.State.TIMED_WAITING, t.state) }
  private fun busy(f: () -> Unit) { try { f() } catch (_: Turns.Busy) { return }; fail("it was not refused") }
  /** Takes a turn on a thread of its own and keeps it until `go`. */
  private class Holder(t: Turns, first: Boolean) { val go = CountDownLatch(1); private val has = CountDownLatch(1)
    val thread = thread { val work = { has.countDown(); go.await() }; if (first) t.first(work) else t.second(work) }
    init { assertTrue(has.await(5, TimeUnit.SECONDS)) }
    fun end() { go.countDown(); thread.join(5_000) } }

  @Test fun `never two at the same moment`() {
    val t = Turns(); val now = AtomicInteger(); val most = AtomicInteger()
    val work = { most.accumulateAndGet(now.incrementAndGet(), ::maxOf); Thread.sleep(1); now.decrementAndGet(); Unit }
    (0 until 6).map { n -> thread { repeat(25) { if (n % 2 == 0) t.first(work) else t.second(work) } } }.forEach { it.join() }
    assertEquals(1, most.get()); assertFalse(t.taken)
  }
  @Test fun `between two stretches the marks give way to the class, whoever asked earlier`() {
    val t = Turns(); val order = Collections.synchronizedList(ArrayList<String>()); val h = Holder(t, false)
    val mark = thread { t.second { order += "mark" } }; waits(mark); val words = thread { t.first { order += "words" } }; waits(words)
    h.end(); words.join(); mark.join(); assertEquals(listOf("words", "mark"), order)
  }
  @Test fun `marks that go on without a pause let the class in after the stretch in work`() {
    val t = Turns(); val stop = CountDownLatch(1); val stretches = AtomicInteger(); val marks = thread { while (stop.count > 0) t.second { stretches.incrementAndGet(); Thread.sleep(20) } }
    while (stretches.get() < 2) Thread.sleep(2)
    repeat(5) { val before = stretches.get(); t.first { val then = stretches.get(); assertTrue("${then - before}", then - before <= 1); Thread.sleep(50); assertEquals(then, stretches.get()) } }; stop.countDown(); marks.join()
  }
  @Test fun `the main thread and the recorder's never wait - refused at once when it is taken, in when it is free`() {
    var may = true; val t = Turns(mayWait = { may }); val h = Holder(t, false); may = false
    val at = System.nanoTime(); busy { t.first {} }; busy { t.second {} }; assertTrue(System.nanoTime() - at < 500_000_000); h.end(); assertEquals(1, t.first { 1 })
    for (name in listOf("main", "listener-recorder", "listener-ear")) thread(name = name) { may = Turns.mayWait() }.join().also { assertFalse(name, may) }
    thread(name = "listener-hear") { may = Turns.mayWait() }.join(); assertTrue(may)
  }
  @Test fun `nobody waits for ever for one that hangs`() {
    val t = Turns(firstWaits = 150, secondWaits = 100); val h = Holder(t, true); val at = System.nanoTime(); busy { t.first {} }; busy { t.second {} }
    assertTrue((System.nanoTime() - at) / 1_000_000 in 240..3_000); h.end(); assertEquals(2, t.second { 2 }) // the one that gave up stands in nobody's way
  }
  @Test fun `free again after every fault, also out of memory, and after a turn within a turn`() {
    val t = Turns(); for (e in listOf(IllegalStateException(), OutOfMemoryError(), InterruptedException())) for (first in listOf(true, false)) {
      try { if (first) t.first { throw e } else t.second { throw e } } catch (x: Throwable) { assertEquals(e, x) }
      assertFalse(t.taken); thread { t.second {} }.also { it.join(2_000) }.let { assertFalse(it.isAlive) }
    }
    t.first { t.first { }; t.second { }; assertTrue(t.taken) }; assertFalse(t.taken)
  }
  @Test fun `one that is woken while it waits leaves no trace`() {
    val t = Turns(); val h = Holder(t, true); val w = thread { try { t.first {} } catch (_: InterruptedException) {} }; waits(w); w.interrupt(); w.join(5_000); h.end(); assertFalse(t.taken); assertEquals(3, t.second { 3 })
  }
}
