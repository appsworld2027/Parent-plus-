package expo.modules.listenerrecorder

import java.util.concurrent.CountDownLatch
import kotlin.concurrent.thread
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNotNull
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Test

/** One microphone: the coach's three sentences may borrow it, a class takes it back at once. */
class LenderTest {
  @Test fun `lent to one at a time, and again when it is given back`() { val l = Lender(); val a = l.lend()!!; assertNull(l.lend()); a.close(); assertNotNull(l.lend()) }
  @Test fun `nobody gets it while a class has it`() { val l = Lender(); l.take(); assertNull(l.lend()); l.back(); assertNotNull(l.lend()) }
  @Test fun `a class calls it back, and opens its own only when the other is closed`() {
    val l = Lender(5_000); val loan = l.lend()!!; assertFalse(loan.recalled); val closed = CountDownLatch(1); var order = ""
    val reader = thread { while (!loan.recalled) Thread.sleep(5); Thread.sleep(100); order += "closed "; loan.close(); closed.countDown() }
    l.take(); assertTrue(loan.recalled); l.alone(); order += "opened"; reader.join(); closed.await(); assertEquals("closed opened", order)
  }
  @Test fun `a class never waits long for one that does not let go`() { val l = Lender(200); l.lend()!!; l.take(); val t = System.nanoTime(); l.alone(); val ms = (System.nanoTime() - t) / 1_000_000; assertTrue("$ms ms", ms in 150..1_500) }
  @Test fun `with nothing lent a class does not wait at all`() { val l = Lender(5_000); l.take(); val t = System.nanoTime(); l.alone(); assertTrue(System.nanoTime() - t < 500_000_000) }
  @Test fun `an old loan closed late takes nothing from the next one`() { val l = Lender(); val a = l.lend()!!; a.close(); val b = l.lend()!!; a.close(); assertNull(l.lend()); l.take(); assertFalse(a.recalled); assertTrue(b.recalled) }
}
