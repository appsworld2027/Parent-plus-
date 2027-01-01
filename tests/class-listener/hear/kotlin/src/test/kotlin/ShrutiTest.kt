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
  /** Writes a word for every whole second of sound, but falls silent after `most` seconds, as the real engine does in long stretches (README, real voices). */
  private fun tired(most: Int) = Pretend { s -> """{"words":[${(0 until minOf(most, s.size / RATE)).filter { level(s, it * RATE, (it + 1) * RATE) > -60 }.joinToString(",") { """{"word":"w","start":$it.1,"end":$it.9,"probability":0.9}""" }}]}""" }
  @Test fun `she stops writing while somebody still speaks - the rest is given to her again, and every word has its place`() {
    val e = tired(5); val w = Shruti(e).hear(tone(14.0, 8000), "hi", listOf("Asha"))
    assertTrue(w.size >= 13, "${w.size} words of 14 s"); assertTrue(w.zipWithNext().all { (a, b) -> a.from <= b.from }); assertTrue(w.last().to > 13 && w.last().to <= 14.0, "${w.last()}")
    assertTrue(e.asked in 2..5); assertEquals("hi", e.language); assertEquals("Asha", e.names)
  }
  @Test fun `what she left out at the beginning is given to her again too`() {
    val e = Pretend { s -> if (s.size > 9 * RATE) """{"words":[{"word":"late","start":6.0,"end":9.9}]}""" else """{"words":[{"word":"early","start":0.2,"end":5.5}]}""" }
    assertEquals(listOf("early", "late"), Shruti(e).hear(tone(10.0, 8000), "en", emptyList()).map { it.text })
  }
  @Test fun `noise well below the voice, a short rest, and a stretch without any word are heard once`() {
    val once = { s: ShortArray, most: Int -> tired(most).also { Shruti(it).hear(s, "en", emptyList()) }.asked }
    assertEquals(1, once(tone(4.0, 8000) + tone(8.0, 2500), 4), "10 dB below the voice: a gym, not the coach")
    assertEquals(1, once(tone(4.0, 8000) + hiss(8.0, 3), 4), "silence"); assertEquals(1, once(tone(5.0, 8000), 4), "one second"); assertEquals(1, once(tone(12.0, 8000), 0), "nothing to compare with")
  }
  @Test fun `when hearing again fails, the words she wrote before stay`() {
    for (bad in listOf<() -> String>({ throw IOException("engine") }, { "secret" })) {
      val e = Pretend { s -> if (s.size > 9 * RATE) """{"words":[{"word":"kept","start":0.0,"end":2.0}]}""" else bad() }
      assertEquals(listOf("kept"), Shruti(e).hear(tone(10.0, 8000), "en", emptyList()).map { it.text }); assertEquals(2, e.asked)
    }
  }
  @Test fun `a part that comes back no shorter is not asked again`() {
    val e = Pretend { s -> if (s.size > 9 * RATE) """{"words":[{"word":"first","start":0.0,"end":2.0}]}""" else """{"words":[{"word":"no length","start":0.0,"end":0.0}]}""" }
    assertEquals(listOf("first", "no length"), Shruti(e).hear(tone(10.0, 8000), "en", emptyList()).map { it.text }); assertEquals(2, e.asked)
  }
  @Test fun `an engine that writes one word at a time is not asked for ever`() {
    val e = Pretend { """{"words":[{"word":"a","start":0.0,"end":0.1}]}""" }; Shruti(e).hear(tone(30.0, 8000), "en", emptyList()); assertTrue(e.asked <= 5, "${e.asked}")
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
