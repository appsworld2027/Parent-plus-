import expo.modules.listenerhear.core.*
import org.json.JSONObject
import org.junit.Test
import kotlin.test.assertEquals
import kotlin.test.assertFailsWith
import kotlin.test.assertNotNull
import kotlin.test.assertNull
import kotlin.test.assertTrue

class AbilityTest {
  private val google = Program(Allowed.GOOGLE, false)
  private fun able(sdk: Int = 36, there: Boolean = true, program: Program = google, unread: Boolean = false, lists: Lists? = Lists(listOf("en-US", "hi-IN"), emptyList(), listOf("de-DE"))) = AndroidEngine.able(sdk, there, program, unread, lists)
  private fun Able.off(): Able { assertEquals(false, ready); assertTrue(!why.isNullOrBlank()); return this }

  @Test fun `Google's own with both languages - ready, stays on the phone, its name and its lists are told`() {
    val a = able(); assertTrue(a.ready); assertNull(a.why); assertNull(a.needs); assertEquals("phone", a.stays); assertEquals(Allowed.GOOGLE, a.runsAs); assertEquals(listOf("de-DE", "en-US", "hi-IN"), a.languages)
  }
  @Test fun `a maker's own without the network - nobody can say that it stays, so it is off with that reason (contract 21)`() { val a = able(program = Program("com.maker.speech", false)).off(); assertEquals("unknown", a.stays); assertEquals("com.maker.speech", a.runsAs); assertTrue(a.why!!.contains("com.maker.speech")) }
  @Test fun `whatever does not surely stay on the phone is off with a reason, whoever forgot to say why`() {
    for (stays in listOf("unknown", "leaves", "")) { val a = Able("x", null, "X", stays, emptyList()).off(); assertEquals(a.why, a.map()["why"]); assertEquals(false, a.map()["ready"]) }
    assertEquals("its own", Able("x", "its own", "X", "unknown", emptyList()).why); assertTrue(Able("x", null, "X", "phone", emptyList()).ready)
  }
  @Test fun `one that may use the network - off, with the reason and its name`() { val a = able(program = Program("com.maker.speech", true)).off(); assertEquals("com.maker.speech", a.runsAs); assertTrue(a.why!!.contains("internet")); assertEquals("unknown", a.stays); assertNull(a.needs) }
  @Test fun `old Android, none there, pipe not read, no answer, no language - each off with a reason of its own`() {
    val all = listOf(able(sdk = 32), able(there = false), able(program = Program(null, null)), able(unread = true), able(lists = null), able(lists = Lists(listOf("de-DE"), emptyList(), listOf("fr-FR")))).map { it.off().why }
    assertEquals(all.size, all.toSet().size, "$all"); assertEquals(SessionHearing.NOT_READ, all[3])
  }
  @Test fun `Hindi can be downloaded - off until then, and it says so`() {
    val l = Lists(listOf("en-US"), emptyList(), listOf("hi-IN", "en-IN")); val a = able(lists = l).off(); assertEquals("download", a.needs); assertTrue(a.why!!.contains("Hindi")); assertTrue(!a.why!!.contains("English")); assertEquals(listOf("hi-IN"), AndroidEngine.missing(l))
    val none = Lists(emptyList(), listOf("hi-IN"), listOf("en-GB", "en-IN")); assertEquals(listOf("hi-IN", "en-IN"), AndroidEngine.missing(none)); assertEquals("download", able(lists = none).needs)
  }
  @Test fun `this phone does not offer Hindi at all - it runs with English, and the lists show it`() { val a = able(lists = Lists(listOf("en-IN"), emptyList(), emptyList())); assertTrue(a.ready); assertTrue(a.languages.none { it.startsWith("hi") }) }
  @Test fun `which language it listens for`() {
    val both = Lists(listOf("en-US", "en-IN", "hi-IN"), emptyList(), emptyList())
    assertEquals(Speech("hi-IN", listOf("hi-IN", "en-IN")), AndroidEngine.speech("hinglish", both)); assertEquals(Speech("hi-IN", listOf("hi-IN", "en-IN")), AndroidEngine.speech("auto", both))
    assertEquals(Speech("en-IN", listOf("en-IN")), AndroidEngine.speech("en", both)); assertEquals(Speech("hi-IN", listOf("hi-IN")), AndroidEngine.speech("hi", both))
    val en = Lists(listOf("en-US"), emptyList(), listOf("hi-IN")); assertEquals(Speech("en-US", listOf("en-US")), AndroidEngine.speech("hinglish", en)); assertNull(AndroidEngine.speech("hi", en))
  }
  @Test fun `the shape of the contract`() {
    val m = able().map(); assertEquals(setOf("id", "ready", "why", "runsAs", "stays", "cost", "languages"), m.keys); assertEquals("android", m["id"]); assertEquals("free", m["cost"])
    assertEquals("download", able(lists = Lists(listOf("en-IN"), emptyList(), listOf("hi-IN"))).map()["needs"])
  }
  @Test fun `an answer as plain maps and lists, empty stays null`() {
    val h = Heard("u1", 1.0, 2.0, listOf(HeardWord("अच्छा", 1.0, 2.0, null)), listOf(1)); val m = h.json().plain()
    assertNull(m["voice"]); assertTrue(m.containsKey("voice")); assertEquals(listOf(1), m["loud"]); val w = (m["words"] as List<*>)[0] as Map<*, *>; assertEquals("अच्छा", w["text"]); assertNull(w["score"]); assertNotNull(w["from"]); assertEquals(m, JSONObject(h.json().toString()).plain().let { it + ("from" to 1.0) + ("to" to 2.0) + ("words" to m["words"]) })
  }
  @Test fun `a language that this phone has not - refused with its name, before anything runs`() {
    val en = Lists(listOf("en-IN"), emptyList(), emptyList()); val none = Lists(listOf("de-DE"), emptyList(), emptyList())
    assertEquals("Android's recogniser has no Hindi on this phone", assertFailsWith<Refusal> { AndroidEngine.need("hi", en) }.message)
    assertEquals("Android's recogniser has no English on this phone", assertFailsWith<Refusal> { AndroidEngine.need("en", Lists(listOf("hi-IN"), emptyList(), emptyList())) }.message)
    assertEquals("Android's recogniser has neither Hindi nor English on this phone", assertFailsWith<Refusal> { AndroidEngine.need("hinglish", none) }.message)
    assertEquals("Android's recogniser does not answer", assertFailsWith<Refusal> { AndroidEngine.need("en", null) }.message)
    assertEquals(Speech("en-IN", listOf("en-IN")), AndroidEngine.need("hinglish", en))
  }
}
