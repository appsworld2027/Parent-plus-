import expo.modules.listenerhear.core.*
import org.json.JSONObject
import org.junit.Rule
import org.junit.Test
import org.junit.rules.TemporaryFolder
import java.io.File
import java.io.IOException
import kotlin.test.assertContains
import kotlin.test.assertEquals
import kotlin.test.assertFailsWith
import kotlin.test.assertFalse
import kotlin.test.assertNotNull
import kotlin.test.assertNull
import kotlin.test.assertTrue

/** IndicConformer Hindi without its library: words, memory, rest after a crash, one engine for all. The real one: ../real/indic.sh. */
class IndicTest {
  @get:Rule val dir = TemporaryFolder()
  private class Fake(vararg val signs: Pair<String, Float>) : Indic.Engine { var open = true; var calls = 0; var longest = 0
    override fun hear(sound: FloatArray): Indic.Answer { check(open); calls++; longest = maxOf(longest, sound.size); return Indic.Answer(signs.map { it.first }.toTypedArray(), signs.map { it.second }.toFloatArray()) }
    override fun close() { open = false } }
  private fun words(vararg s: Pair<String, Float>) = Indic(Fake(*s)).hear(ShortArray(RATE), "hi", emptyList())

  @Test fun `signs become words with times, and no score is made up`() {
    val w = words("▁मी" to .2f, "रा" to .28f, "▁" to .4f, "ने" to .44f, "<unk>" to .5f, " गेंद" to .96f, "ें" to 1.2f)
    assertEquals(listOf("मीरा", "ने", "गेंदें"), w.map { it.text }); assertTrue(w.all { it.score == null && it.from <= it.to && it.to <= 1.0 })
    assertEquals(.2, w[0].from, 1e-6); assertEquals(.32, w[0].to, 1e-6); assertEquals(.44, w[1].from, 1e-6)
  }
  @Test fun `an answer without times is a fault, a tiny sound none, and a closed engine hears nothing`() {
    val f = object : Indic.Engine { override fun hear(sound: FloatArray) = Indic.Answer(arrayOf("▁एक"), FloatArray(0)); override fun close() {} }
    val fault = assertFailsWith<IOException> { Indic(f).hear(ShortArray(RATE), "hi", emptyList()) }; assertFalse("एक" in fault.message!!)
    val e = Fake("▁एक" to 0f); val i = Indic(e); assertEquals(emptyList(), i.hear(ShortArray(100), "hi", emptyList())); assertEquals(0, e.calls); i.close(); i.close(); assertFailsWith<IOException> { i.hear(ShortArray(RATE), "hi", emptyList()) }
  }

  @Test fun `an hour-like talk reaches it in pieces of eight seconds at most, and silence never does`() {
    val s = talk(120.0, gap = .3); val e = Fake("▁एक" to 0f); val p = MemoryPaper { _, _ -> }
    assertNull(StretchHearing(Feed(s, false), Indic(e), p, "hi", emptyList(), 0, rule = Indic.RULE).run { false }); assertTrue(e.calls >= 12); assertTrue(e.longest <= 8 * RATE + RATE / 50, "${e.longest}")
    val none = Fake("▁एक" to 0f); assertNull(StretchHearing(Feed(Script(60.0, emptyList()), false), Indic(none), MemoryPaper { _, _ -> }, "hi", emptyList(), 0, rule = Indic.RULE).run { false }); assertEquals(0, none.calls)
  }

  @Test fun `offered only with enough free memory, otherwise the reason with both numbers`() {
    val mb = 1_000_000L
    assertNull(IndicAble.memory(free = (IndicAble.NEEDS_MB + 200) * mb, line = 200 * mb, low = false, small = false))
    val why = assertNotNull(IndicAble.memory(free = (IndicAble.NEEDS_MB + 199) * mb, line = 200 * mb, low = false, small = false)); assertContains(why, "${IndicAble.NEEDS_MB}"); assertContains(why, "${IndicAble.NEEDS_MB - 1}")
    assertNotNull(IndicAble.memory(9_000 * mb, 200 * mb, low = true, small = false)); assertNotNull(IndicAble.memory(9_000 * mb, 200 * mb, low = false, small = true))
  }
  @Test fun `its card - Hindi only, stays on the phone, and Download only when nothing else is in the way`() {
    fun able(rests: String? = null, memory: String? = null, here: Boolean = true, open: Boolean = false, processor: Boolean = true) = IndicAble.able(processor, rests, memory, here, open)
    assertTrue(able().ready); assertEquals(listOf("hi"), able().languages); assertEquals("phone", able().stays); assertContains(able().runsAs!!, "Hindi only")
    val get = able(here = false); assertFalse(get.ready); assertEquals("download", get.needs); assertContains(get.why!!, "138 MB"); assertContains(get.why!!, "Hindi only")
    for (a in listOf(able(processor = false), able(rests = "rests"), able(memory = "little"), able(memory = "little", here = false))) { assertFalse(a.ready); assertNull(a.needs) }
    assertEquals("rests", able(rests = "rests", memory = "little").why)
    // While it hears, its own memory is what is missing.
    assertTrue(able(memory = "little", open = true).ready)
  }
  @Test fun `English alone is refused with the reason, Hindi and mixed are not`() { assertNotNull(IndicAble.language("en")); assertNull(IndicAble.language("hi")); assertNull(IndicAble.language("auto")) }

  @Test fun `one engine for everybody, and its memory goes with the last one`() {
    var made = 0; val all = ArrayList<Fake>(); val one = OneEngine { made++; Fake("▁एक" to 0f).also(all::add) }
    assertFalse(one.open); val a = one.use(); val b = one.use(); assertEquals(1, made); assertTrue(one.open)
    a.close(); a.close(); assertTrue(all[0].open); assertEquals(1, b.hear(ShortArray(RATE), "hi", emptyList()).size); assertFailsWith<IOException> { a.hear(ShortArray(RATE), "hi", emptyList()) }
    b.close(); assertFalse(all[0].open); assertFalse(one.open); one.use().close(); assertEquals(2, made)
  }
  @Test fun `an engine that does not start leaves nothing open`() { val one = OneEngine { throw IOException("no") }; assertFailsWith<IOException> { one.use() }; assertFalse(one.open) }

  private fun left(f: File, loading: Boolean) = dir.newFolder().also { to -> val g = Guard(f, "1", Ended(null), of = Guarded.INDIC); if (loading) g.load { f.copyRecursively(to, true); 0 } else g.on("c1").during(0, RATE.toLong()) { f.copyRecursively(to, true) } }
  @Test fun `a kill for want of memory in its work makes it rest until a new version, with that reason`() {
    for (loading in listOf(true, false)) for (e in listOf(Ended(3), Ended(2, 9), Ended(13, note = "MemoryLimiter:AnonSwap"))) {
      val f = left(dir.newFolder(), loading); val why = assertNotNull(Guard(f, "1", e, of = Guarded.INDIC).why); assertContains(why, "IndicConformer"); assertContains(why, "memory")
      assertEquals(why, Guard(f, "1", Ended(null), of = Guarded.INDIC).why); assertNull(Guard(f, "2", Ended(null), of = Guarded.INDIC).why)
    }
  }
  @Test fun `one crash in C++ makes it rest too, the coach who closes the app does not`() {
    assertContains(Guard(left(dir.newFolder(), false), "1", Ended(5), of = Guarded.INDIC).why!!, "IndicConformer broke"); for (r in listOf(10, 11, 13)) assertNull(Guard(left(dir.newFolder(), false), "1", Ended(r), of = Guarded.INDIC).why)
  }
  @Test fun `Shruti's notes and its own are apart`() {
    val f = left(dir.newFolder(), true); assertNull(Guard(f, "1", Ended(3)).why); assertNotNull(Guard(f, "1", Ended(3), of = Guarded.INDIC).why); assertNull(Guard(f, "1", Ended(3)).why)
  }
  @Test fun `it hears no other class while one is recorded`() { val r = Recording(); r.onStart("c2"); assertContains(r.why("indic", "c1")!!, "IndicConformer"); assertNull(r.why("indic", "c2")) }
  @Test fun `when the phone runs short of memory it ends before the next piece, with the reason`() {
    var n = 0; val s = talk(120.0); val h = StretchHearing(Feed(s, false), Ears { _, _, _ -> n++; emptyList() }, MemoryPaper { _, _ -> }, "hi", emptyList(), 0, rule = Indic.RULE)
    assertEquals(IndicAble.SHORT, unless(h) { if (n >= 2) IndicAble.SHORT else null }.run { false }); assertEquals(2, n)
  }

  @Test fun `the two files, each at its own address with its own hash`() {
    val f = IndicFiles(dir.newFolder()); assertFalse(f.here); assertFailsWith<Refusal> { f.checked() }
    assertEquals(listOf(137_507_239L, 2_700L), IndicFiles.ALL.map { it.bytes }); assertTrue(IndicFiles.ALL.all { "/resolve/a8ffc1367991f55519533c4f83f5bc383a7a35a4/" in it.address && it.sha256.length == 64 })
  }
  @Test fun `download - both, one progress, goes on where it stopped, and a changed file is not used`() {
    val body = ByteArray(300_000) { (it * 7).toByte() }; val asked = ArrayList<String?>(); var cut = true
    val server = com.sun.net.httpserver.HttpServer.create(java.net.InetSocketAddress("127.0.0.1", 0), 0).apply { createContext("/") { x -> val r = x.requestHeaders.getFirst("Range"); synchronized(asked) { asked += "${x.requestMethod} ${x.requestURI} $r" }; val from = r?.filter(Char::isDigit)?.toInt() ?: 0
      if (from > 0) x.responseHeaders.add("Content-Range", "bytes $from-${body.size - 1}/${body.size}"); x.sendResponseHeaders(if (from > 0) 206 else 200, (body.size - from).toLong()); if (cut && "/m" in x.requestURI.path) { cut = false; x.responseBody.write(body, from, 100_000); x.responseBody.flush(); x.close() } else { x.responseBody.write(body, from, body.size - from); x.close() } }; start() }
    try {
      val sha = java.security.MessageDigest.getInstance("SHA-256").digest(body).joinToString("") { "%02x".format(it) }; val at = "http://127.0.0.1:${server.address.port}"; val home = dir.newFolder()
      val f = IndicFiles(home, listOf("m", "t").map { IndicFiles.One(it, "$at/$it", body.size.toLong(), sha) }); val told = ArrayList<Float>()
      assertFailsWith<Refusal> { f.get(told::add) }; assertFalse(f.here); f.get(told::add); assertTrue(f.here); assertTrue(told.all { it in 0f..1f }); assertEquals(1f, told.last(), .02f); assertTrue(asked.any { "/m bytes=" in it!! }, "$asked"); assertTrue(asked.all { it!!.startsWith("GET ") })
      val n = asked.size; f.get {}; assertEquals(n, asked.size); val (m, _) = f.checked(); m.writeBytes(body.clone().also { it[9]++ }); assertFailsWith<Refusal> { f.checked() }; assertFalse(f.here)
    } finally { server.stop(0) }
  }
}
