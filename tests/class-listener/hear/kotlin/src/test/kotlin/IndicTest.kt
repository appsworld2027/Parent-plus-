import expo.modules.listenerhear.core.*
import expo.modules.listenerrecorder.Turns
import org.json.JSONObject
import org.junit.Rule
import org.junit.Test
import org.junit.rules.TemporaryFolder
import java.io.File
import java.io.IOException
import java.util.concurrent.CountDownLatch
import java.util.concurrent.TimeUnit
import kotlin.concurrent.thread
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
  @Test fun `Android says low although much is free - the reason does not name a number that would be enough`() {
    val mb = 1_000_000L; val why = assertNotNull(IndicAble.memory(1_100 * mb, 200 * mb, low = true, small = false)); assertFalse("900" in why, why); assertFalse("${IndicAble.NEEDS_MB}" in why, why); assertContains(why, "short of memory")
    assertContains(IndicAble.memory(300 * mb, 200 * mb, low = true, small = false)!!, "100 MB")
  }
  /** As Engines.kt puts it together; only the phone's own answers are made up. */
  private class Phone(val s: Script = talk(120.0)) { val mb = 1_000_000L; var now = Memory(2_000 * mb, 200 * mb, low = false, small = false); var here = true; var pieces = 0; var short = Int.MAX_VALUE
    val one = OneEngine(Turns()) { object : Indic.Engine { override fun hear(sound: FloatArray): Indic.Answer { if (++pieces >= short) now = Memory(2_000 * mb, 200 * mb, low = true, small = false); return Indic.Answer(arrayOf("▁एक"), floatArrayOf(0f)) }; override fun close() {} } }
    val indic = IndicHere(true, { null }, { now }, { here }, { one })
    fun ready(language: String = "hi") = indic.ready(language) { ears -> object : Ready { override fun hearer(feed: Feed, paper: Paper, start: Long, until: Long, before: List<HeardWord>) = StretchHearing(feed, ears, paper, language, emptyList(), start, until, rule = Indic.RULE); override fun close() = ears.close() } }
  }
  @Test fun `the card of this phone looks at its memory each time, and not while it hears`() {
    val p = Phone(); assertTrue(p.indic.able().ready); p.now = Memory(800 * p.mb, 200 * p.mb, low = false, small = false); assertContains(p.indic.able().why!!, "600 MB")
    p.now = Memory(2_000 * p.mb, 200 * p.mb, low = false, small = true); assertContains(p.indic.able().why!!, "too little memory"); val r = p.ready(); assertTrue(p.indic.able().ready); r.close(); assertFalse(p.indic.able().ready)
    p.now = Memory(2_000 * p.mb, 200 * p.mb, low = false, small = false); p.here = false; assertEquals("download", p.indic.able().needs)
  }
  @Test fun `a class ends before its next piece when Android says that memory is low, with the reason, and the engine goes`() {
    val p = Phone(); val well = MemoryPaper(); p.ready().use { assertNull(it.hearer(Feed(p.s, false), well, 0).run { false }) }; assertTrue(p.pieces > 5)
    p.pieces = 0; p.short = 2; val paper = MemoryPaper(); p.ready().use { assertEquals(IndicAble.SHORT, it.hearer(Feed(p.s, false), paper, 0).run { false }) }; assertEquals(2, p.pieces); assertTrue(paper.to < well.to); assertFalse(p.one.open)
  }
  @Test fun `English is refused before anything is loaded, and an engine that does not start says so`() {
    val p = Phone(); assertEquals(IndicAble.language("en"), assertFailsWith<Refusal> { p.ready("en") }.message); assertFalse(p.one.open)
    val broken = IndicHere(true, { null }, { p.now }, { true }, { OneEngine(Turns()) { throw IOException("a path") } }); assertEquals("IndicConformer does not start on this phone", assertFailsWith<Refusal> { broken.ready("hi") { error("not reached") } }.message)
  }
  @Test fun `its card - Hindi only, stays on the phone, and Download only when nothing else is in the way`() {
    fun able(rests: String? = null, memory: String? = null, here: Boolean = true, open: Boolean = false, processor: Boolean = true) = IndicAble.able(processor, rests, memory, here, open)
    assertTrue(able().ready); assertEquals(listOf("hi"), able().languages); assertEquals("phone", able().stays); assertContains(able().runsAs!!, "Hindi only")
    val get = able(here = false); assertFalse(get.ready); assertEquals("download", get.needs); assertContains(get.why!!, "138 MB"); assertContains(get.why!!, "Hindi only"); assertEquals(138, get.map()["mb"]); assertFalse("mb" in able().map())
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

  /** An engine that says of each of its calls whether it had the turn. */
  private class Watched(val turns: Turns) : Indic.Engine { val said = ArrayList<Pair<String, Boolean>>(); var fault: Throwable? = null; init { said += "load" to turns.taken }
    override fun hear(sound: FloatArray): Indic.Answer { said += "hear" to turns.taken; fault?.let { throw it }; return Indic.Answer(arrayOf("▁एक"), floatArrayOf(0f)) }
    override fun close() { said += "close" to turns.taken } }
  @Test fun `it loads, hears and closes only in its turn, and gives it back after each, also after a fault`() {
    val t = Turns(); lateinit var e: Watched; val i = OneEngine(t) { Watched(t).also { e = it } }.use(); assertFalse(t.taken)
    assertEquals(1, i.hear(ShortArray(RATE), "hi", emptyList()).size); assertFalse(t.taken)
    for (f in listOf(IOException("no"), OutOfMemoryError())) { e.fault = f; try { i.hear(ShortArray(RATE), "hi", emptyList()) } catch (x: Throwable) { assertEquals(f, x) }; assertFalse(t.taken) }
    i.close(); assertFalse(t.taken); assertEquals(listOf("load", "hear", "hear", "hear", "close"), e.said.map { it.first }); assertTrue(e.said.all { it.second })
    assertFailsWith<IOException> { OneEngine(t) { throw IOException("no") }.use() }; assertFalse(t.taken)
  }
  @Test fun `at the end of a class nothing of the turn is left, and the marks get theirs`() {
    val t = Turns(secondWaits = 0); val i = OneEngine(t) { Watched(t) }.use(); assertNull(StretchHearing(Feed(talk(60.0), false), i, MemoryPaper { _, _ -> }, "hi", emptyList(), 0, rule = Indic.RULE).run { false })
    assertEquals(1, t.second { 1 }); i.close(); assertEquals(2, t.second { 2 })
  }
  @Test fun `its marker for a crash stands only in its own turn, so a crash of the coach's voice is not laid on it`() {
    val f = dir.newFolder(); val g = Guard(f, "1", Ended(null), of = Guarded.INDIC); val m = File(f, "indic-now.json"); val has = CountDownLatch(1); val go = CountDownLatch(1)
    val voice = thread { Turns.SHERPA.second { has.countDown(); go.await() } }; assertTrue(has.await(5, TimeUnit.SECONDS)); var stood = false; var ran = false
    val words = thread { g.on("c1").during(0, RATE.toLong()) { ran = true; stood = m.exists() && Turns.SHERPA.taken } }; Thread.sleep(200); assertFalse(ran); assertFalse(m.exists())
    go.countDown(); voice.join(); words.join(5_000); assertTrue(stood); assertFalse(m.exists()); assertFalse(Turns.SHERPA.taken)
    // Shruti has a library of her own.
    val s = Guard(dir.newFolder(), "1", Ended(null)); s.on("c1").during(0, RATE.toLong()) { assertFalse(Turns.SHERPA.taken) }
  }
  @Test fun `closing while another thread begins a stretch does not lock both up`() {
    repeat(200) { val g = Guard(dir.root, "1", Ended(null), of = Guarded.INDIC); val i = OneEngine { Fake("▁एक" to 0f) }.use()
      val words = thread { runCatching { g.on("c1").during(0, RATE.toLong()) { i.hear(ShortArray(RATE), "hi", emptyList()) } } }; val end = thread { i.close() }; words.join(5_000); end.join(5_000); assertFalse(words.isAlive || end.isAlive) }
  }
  @Test fun `when the marks hang, a class loses one piece at a time with its reason, and its end does not hang`() {
    val t = Turns(firstWaits = 50); lateinit var e: Watched; val i = OneEngine(t) { Watched(t).also { e = it } }.use(); val has = CountDownLatch(1); val go = CountDownLatch(1); val voice = thread { t.second { has.countDown(); go.await() } }; has.await()
    val p = MemoryPaper { _, _ -> }; assertContains(StretchHearing(Feed(talk(60.0), false), i, p, "hi", emptyList(), 0, rule = Indic.RULE).run { false }!!, "three times"); assertEquals(3, p.gaps.size); i.close(); assertEquals(listOf("load"), e.said.map { it.first }); go.countDown(); voice.join()
  }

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
