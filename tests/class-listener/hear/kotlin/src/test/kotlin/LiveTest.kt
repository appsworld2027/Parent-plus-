import expo.modules.listenerhear.core.*
import org.junit.Test
import java.util.concurrent.CopyOnWriteArrayList
import kotlin.test.assertEquals
import kotlin.test.assertFailsWith

/** Which engine hears the running class, with real threads. An engine here hears until it is told to stop. */
class LiveTest {
  private val said = CopyOnWriteArrayList<String>(); private val live = Live()
  private fun part(name: String, run: (() -> Boolean) -> String? = { stop -> while (!stop()) Thread.sleep(2); null }): Live.Part {
    val f = Follow("c1", talk(5.0), { Hearer { stop -> said += "$name hears"; run(stop).also { said += "$name ends" } } }, { said += "$name: $it" }, sleep = { Thread.sleep(1) }); f.onStart("c1")
    return Live.Part(f, { said += "$name on" }, { said += "$name off" })
  }
  private fun wait(what: String) { val until = System.currentTimeMillis() + 5000; while (what !in said) { check(System.currentTimeMillis() < until) { "no '$what' in $said" }; Thread.sleep(2) } }

  @Test fun `an engine that cannot start gives its reason at once, and the one that hears goes on`() {
    live.start("c1", "a") { part("a") }; wait("a hears")
    assertEquals("This phone has no Hindi", assertFailsWith<Refusal> { live.start("c1", "b") { throw Refusal("This phone has no Hindi") } }.message)
    Thread.sleep(30); assertEquals(listOf("a on", "a hears"), said.toList()); live.cancel()
  }
  @Test fun `another engine takes over only after the first has ended`() {
    live.start("c1", "a") { part("a") }; wait("a hears"); live.start("c1", "b") { part("b") }; wait("b hears"); live.cancel()
    assertEquals(listOf("a on", "a hears", "a ends", "a off", "b on", "b hears", "b ends", "b off"), said.toList())
  }
  @Test fun `the same engine on the same class is not started twice`() { live.start("c1", "a") { part("a") }; live.start("c1", "a") { error("made again") }; wait("a hears"); live.cancel(); assertEquals(1, said.count { it == "a hears" }) }
  @Test fun `an engine that broke can be started again, and its ear is taken off`() {
    live.start("c1", "a") { part("a") { throw OutOfMemoryError() } }; wait("a off"); live.start("c1", "a") { part("a2") }; wait("a2 hears"); live.cancel()
    assertEquals(listOf("a on", "a hears", "a: ${Follow.BROKE}", "a off", "a2 on", "a2 hears", "a2 ends", "a2 off"), said.toList())
  }
  @Test fun `stop comes back when all is heard, and nothing running is no fault`() { live.stop(); live.cancel(); live.start("c1", "a") { part("a") { Thread.sleep(50); null } }; wait("a hears"); live.stop(); assertEquals("a off", said.last()) }
  @Test fun `an engine that hangs does not make stop hang, and hears no more when it comes back`() {
    val go = java.util.concurrent.CountDownLatch(1); var after = 0; val f = Follow("c1", talk(5.0), { Hearer { stop -> said += "hangs"; go.await(); if (!stop()) after++; null } }, { said += "gave up" }, sleep = { Thread.sleep(1) }); f.onStart("c1"); var stuck = false
    live.start("c1", "a") { Live.Part(f, {}, { said += "off" }, { stuck }) }; wait("hangs"); val s = kotlin.concurrent.thread { live.stop() }; s.join(700); assertEquals(true, s.isAlive, "it still works: waited for"); stuck = true; s.join(3000); assertEquals(false, s.isAlive); go.countDown(); wait("off"); assertEquals(0, after)
  }
}
