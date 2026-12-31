import expo.modules.listenerhear.core.*
import org.junit.Test
import java.io.File
import java.io.IOException
import java.util.concurrent.atomic.AtomicInteger
import kotlin.concurrent.thread
import kotlin.test.assertContentEquals
import kotlin.test.assertEquals
import kotlin.test.assertFailsWith
import kotlin.test.assertFalse
import kotlin.test.assertNull
import kotlin.test.assertTrue

/** The Kotlin side of Shruti with a pretended engine behind it. The real one: RealShrutiTest. */
class ShrutiTest {
  private class Pretend(val answer: (ShortArray) -> String = { """{"words":[]}""" }) : Shruti.Engine {
    var language: String? = "?"; var names: String? = "?"; var asked = 0
    override fun hear(samples: ShortArray, language: ByteArray?, names: ByteArray?): ByteArray { asked++; this.language = language?.let { String(it, Charsets.UTF_8) }; this.names = names?.let { String(it, Charsets.UTF_8) }; return answer(samples).toByteArray() }
  }
  private val second = ShortArray(RATE)

  @Test fun `words in any letters come with their times and scores`() {
    val s = Shruti(Pretend { """{"text":"अनन्या good","words":[{"word":"अनन्या","start":0.08,"end":0.4,"probability":0.91},{"word":"good","start":0.48,"end":0.72,"probability":0.3}]}""" })
    assertEquals(listOf(HeardWord("अनन्या", 0.08, 0.4, 0.91), HeardWord("good", 0.48, 0.72, 0.3)), s.hear(second, "hi", emptyList()))
  }
  @Test fun `a time outside the stretch is brought back into it, a score into 0 to 1, a word without letters is left out`() {
    val s = Shruti(Pretend { """{"words":[{"word":"a","start":-0.1,"end":0.4,"probability":1.2},{"word":" ","start":0.4,"end":0.5,"probability":1},{"word":"b","start":0.9,"end":3.0,"probability":-1},{"word":"c","start":0.95,"end":0.9}]}""" })
    assertEquals(listOf(HeardWord("a", 0.0, 0.4, 1.0), HeardWord("b", 0.9, 1.0, 0.0), HeardWord("c", 0.95, 0.95, null)), s.hear(second, "hi", emptyList()))
  }
  @Test fun `English and Hindi are told to the engine, everything else is left to it`() {
    val e = Pretend(); val s = Shruti(e)
    for ((said, told) in listOf("en" to "en", "hi" to "hi", "mixed" to null, "" to null, "gu" to null)) { s.hear(second, said, emptyList()); assertEquals(told, e.language) }
  }
  @Test fun `names go in one a line, tidy, no name twice, no line of nothing`() {
    val e = Pretend(); val s = Shruti(e)
    s.hear(second, "en", listOf(" Asha  Rao ", "मीरा", "", "Asha Rao", "Kabir\nMenon")); assertEquals("Asha Rao\nमीरा\nKabir Menon", e.names)
    s.hear(second, "en", listOf(" ")); assertNull(e.names)
  }
  @Test fun `no sound, nothing asked`() { val e = Pretend(); assertEquals(emptyList(), Shruti(e).hear(ShortArray(0), "en", emptyList())); assertEquals(0, e.asked) }
  @Test fun `an answer that cannot be read is a failure without any heard word in its text`() {
    for (bad in listOf("""{"words":[{"word":"secret""", """{"words":[{"word":"a","start":"secret","end":1}]}""", """{"words":"secret"}""", "secret")) {
      val f = assertFailsWith<IOException> { Shruti(Pretend { bad }).hear(second, "en", emptyList()) }; assertFalse("secret" in f.stackTraceToString(), bad)
    }
  }
  @Test fun `one call at a time, whoever asks`() {
    val inside = AtomicInteger(); val most = AtomicInteger()
    val s = Shruti(Pretend { most.accumulateAndGet(inside.incrementAndGet(), ::maxOf); Thread.sleep(5); inside.decrementAndGet(); """{"words":[]}""" })
    (1..4).map { thread { repeat(5) { s.hear(second, "en", emptyList()) } } }.forEach { it.join() }; assertEquals(1, most.get())
  }
  @Test fun `closed means it hears no more`() { val e = Pretend(); val s = Shruti(e); s.close(); s.close(); assertFailsWith<IOException> { s.hear(second, "en", emptyList()) }; assertEquals(0, e.asked) }
  @Test fun `a model that is missing, short or changed is refused before the engine sees it`() {
    val f = File.createTempFile("model", ".cact"); try {
      f.writeBytes(ByteArray(100)); assertTrue("not the file" in assertFailsWith<IOException> { Shruti.open(f) }.message!!)
      java.io.RandomAccessFile(f, "rw").use { it.setLength(29_546_527) }; assertTrue("not the file" in assertFailsWith<IOException> { Shruti.open(f) }.message!!)
      f.delete(); assertTrue("not there" in assertFailsWith<IOException> { Shruti.open(f) }.message!!)
    } finally { f.delete() }
  }
  @Test fun `where the program part is missing it says so and does not throw`() { org.junit.Assume.assumeTrue(System.getenv("LISTENER_REAL") == null); assertTrue(Shruti.missing()!!.isNotBlank()) }
  @Test fun `the samples are given on unchanged`() { var got = ShortArray(0); val s = hiss(0.5, 9000); Shruti(Pretend { got = it; """{"words":[]}""" }).hear(s, "en", emptyList()); assertContentEquals(s, got) }
  @Test fun `asking whether she can run does not wait for the stretch she hears`() {
    val inside = java.util.concurrent.CountDownLatch(1); val go = java.util.concurrent.CountDownLatch(1); val t = thread { Shruti(Pretend { inside.countDown(); go.await(); """{"words":[]}""" }).hear(second, "en", emptyList()) }
    try { inside.await(); val asked = thread { Shruti.missing() }; asked.join(2000); assertFalse(asked.isAlive) } finally { go.countDown(); t.join() }
  }
}
