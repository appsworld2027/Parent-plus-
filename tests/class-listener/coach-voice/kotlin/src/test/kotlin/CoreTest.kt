import com.sun.net.httpserver.HttpServer
import expo.modules.listenercoachvoice.core.*
import java.io.File
import java.net.InetSocketAddress
import java.security.MessageDigest
import kotlin.math.PI
import kotlin.math.sin
import kotlin.random.Random
import kotlin.test.*
import org.junit.Rule as Each
import org.junit.rules.TemporaryFolder

class RuleTest {
  @Test fun `under three seconds nobody is named, however alike`() { assertEquals("unsure", Rule.mark(2.99, 1.0)); assertEquals("unsure", Rule.mark(2.99, -1.0)); assertEquals("coach", Rule.mark(3.0, 1.0)); assertEquals("other", Rule.mark(3.0, -1.0)) }
  @Test fun `each length has its own numbers`() {
    assertEquals("coach", Rule.mark(4.99, 0.44)); assertEquals("unsure", Rule.mark(5.0, 0.44)); assertEquals("coach", Rule.mark(5.0, 0.451)); assertEquals("unsure", Rule.mark(10.0, 0.451)); assertEquals("coach", Rule.mark(60.0, 0.488))
    assertEquals("other", Rule.mark(4.0, 0.119)); assertEquals("unsure", Rule.mark(4.0, 0.12)); assertEquals("unsure", Rule.mark(7.0, 0.078)); assertEquals("other", Rule.mark(12.0, 0.116))
  }
  @Test fun `a print that cannot be compared names nobody`() { assertEquals("unsure", Rule.mark(8.0, Double.NaN)); assertEquals("unsure", Rule.mark(8.0, Rule.alike(floatArrayOf(0f, 0f), floatArrayOf(1f, 0f)))); assertTrue(Rule.alike(floatArrayOf(1f), floatArrayOf(1f, 0f)).isNaN()) }
  @Test fun `each sentence counts the same, however loud its print`() { val u = Rule.unit(listOf(floatArrayOf(10f, 0f), floatArrayOf(0f, 1f))); assertEquals(u[0], u[1], 1e-6f); assertEquals(1.0, Rule.alike(u, u), 1e-6) }
}

class TakeTest {
  private val r = Random(1)
  private fun frame(level: Double) = ShortArray(1600) { (sin(it * 2 * PI * 200 / 16000) * level * 1.414 + r.nextDouble(-1.0, 1.0)).toInt().coerceIn(-32768, 32767).toShort() }
  private fun read(vararg parts: Pair<Int, Double>): Pair<Take, Int> { val t = Take(); var n = 0; for ((count, level) in parts) repeat(count) { n++; if (t.add(frame(level))) return t to n }; return t to n }
  @Test fun `ends a second after the last word and gives the sentence without the silence`() { val (t, n) = read(5 to 30.0, 30 to 3000.0, 60 to 30.0); assertEquals(45, n); assertEquals(34 * 1600, t.speech().size) }
  @Test fun `a pause inside the sentence does not end it`() { val (t, n) = read(5 to 30.0, 22 to 3000.0, 6 to 30.0, 15 to 3000.0, 60 to 30.0); assertEquals(58, n); assertEquals(47 * 1600, t.speech().size) }
  @Test fun `nobody speaks`() { val (t, n) = read(200 to 30.0); assertEquals(120, n); assertContains(assertFailsWith<Refusal> { t.speech() }.message!!, "too quiet or too short") }
  @Test fun `too short`() { assertContains(assertFailsWith<Refusal> { read(5 to 30.0, 12 to 3000.0, 200 to 30.0).first.speech() }.message!!, "too short") }
  @Test fun `a loud hall`() { assertContains(assertFailsWith<Refusal> { read(200 to 2000.0).first.speech() }.message!!, "noise"); assertContains(assertFailsWith<Refusal> { read(10 to 1000.0, 30 to 3300.0, 60 to 1000.0).first.speech() }.message!!, "noise") }
  @Test fun `too loud`() { assertContains(assertFailsWith<Refusal> { read(5 to 30.0, 30 to 40000.0, 60 to 30.0).first.speech() }.message!!, "too loud") }
  @Test fun `nothing at all`() { assertFailsWith<Refusal> { Take().speech() } }
}

class SampleTest {
  @get:Each val tmp = TemporaryFolder()
  private val folder get() = File(tmp.root, "coach-voice"); private val sample get() = Sample(folder)
  private val a = floatArrayOf(1f, 0.1f, 0f); private val b = floatArrayOf(1f, 0f, 0.1f); private val stranger = floatArrayOf(0f, 1f, 1f)
  private fun three(s: Sample = sample) { for ((n, p) in listOf(a, b, a).withIndex()) { s.begin(n); s.add(n, p) } }
  @Test fun `three sentences make a voice, kept in its own folder, without the parts`() { assertNull(sample.voice()); three(); val v = sample.voice()!!; assertTrue(Rule.alike(v.print, a) > 0.99); assertEquals(listOf("voice.json"), folder.list()!!.toList()) }
  @Test fun `two sentences are no voice yet`() { sample.begin(0); sample.add(0, a); sample.begin(1); sample.add(1, b); assertNull(sample.voice()) }
  @Test fun `a new sample has a new id, and the old one counts until the new one is whole`() { three(); val id = sample.voice()!!.id; sample.begin(0); sample.add(0, a); assertEquals(id, sample.voice()!!.id); sample.begin(1); sample.add(1, a); sample.begin(2); sample.add(2, a); assertNotEquals(id, sample.voice()!!.id) }
  @Test fun `another voice in between is refused, and the sentence can be read again`() { sample.begin(0); sample.add(0, a); sample.begin(1); assertFailsWith<Refusal> { sample.add(1, stranger) }; sample.begin(1); sample.add(1, b); sample.begin(2); assertFailsWith<Refusal> { sample.add(2, stranger) }; assertNull(sample.voice()) }
  @Test fun `not without the sentence before`() { assertFailsWith<Refusal> { sample.begin(1) }; sample.begin(0); assertFailsWith<Refusal> { sample.begin(2) }; assertFailsWith<Refusal> { sample.begin(1) } }
  @Test fun `delete leaves nothing`() { three(); sample.begin(0); sample.add(0, a); sample.remove(); assertFalse(folder.exists()); assertNull(sample.voice()); sample.remove() }
  @Test fun `Delete all while a sentence is read brings nothing back`() { for (n in 0..2) { folder.deleteRecursively(); sample.begin(0); if (n > 0) sample.add(0, a); if (n > 1) sample.add(1, a); folder.deleteRecursively(); assertFailsWith<Refusal> { sample.add(n, a) }; assertFalse(folder.exists()) } }
  @Test fun `sentences that were not finished leave nothing, also what a kill left half written`() { sample.begin(0); sample.add(0, a); sample.begin(1); sample.add(1, b); File(folder, ".sentence-1.json.tmp").writeText("x"); File(folder, ".voice.json.tmp").writeText("x"); sample.unfinished(); assertEquals(0, folder.list()!!.size); assertFailsWith<Refusal> { sample.begin(2) }; three(); assertNotNull(sample.voice()) }
  @Test fun `a finished voice stays when a new one is broken off`() { three(); val id = sample.voice()!!.id; sample.begin(0); sample.add(0, a); sample.unfinished(); assertEquals(listOf("voice.json"), folder.list()!!.toList()); assertEquals(id, sample.voice()!!.id) }
  @Test fun `nothing unfinished, nothing happens, and no folder is made`() { sample.unfinished(); assertFalse(folder.exists()) }
  @Test fun `a broken file is no voice`() { folder.mkdirs(); for (t in listOf("", "{}", "{\"id\":\"x\",\"print\":[]}", "[1]")) { File(folder, "voice.json").writeText(t); assertNull(sample.voice(), t) } }
}

class ModelTest {
  @get:Each val tmp = TemporaryFolder()
  private val body = Random(7).nextBytes(300_000); private val sha = MessageDigest.getInstance("SHA-256").digest(body).joinToString("") { "%02x".format(it) }
  private val asked = ArrayList<Pair<String?, String>>(); private var answer: (String?) -> Pair<Int, ByteArray> = { 200 to body }; private var said: String? = null
  private val server = HttpServer.create(InetSocketAddress("127.0.0.1", 0), 0).apply {
    createContext("/m") { x -> val range = x.requestHeaders.getFirst("Range"); asked.add(range to x.requestHeaders.entries.joinToString { "${it.key}=${it.value}" }); val (code, b) = answer(range); if (code == 206) x.responseHeaders.add("Content-Range", said ?: "bytes ${range!!.removePrefix("bytes=").removeSuffix("-")}-299999/300000"); x.sendResponseHeaders(code, 0); x.responseBody.use { it.write(b) } }
    start()
  }
  private fun model(want: String = sha) = Model(tmp.root, "http://127.0.0.1:${server.address.port}/m", 300_000, want)
  @AfterTest fun end() = server.stop(0)
  private fun part() = File(tmp.root, "voice-model.part")

  @Test fun `gets the file, tells how far, and asks only once`() { val told = ArrayList<Double>(); assertFalse(model().here); model().get { told.add(it) }; assertTrue(model().here); assertContentEquals(body, model().file().readBytes()); assertTrue(told.size > 2 && told == told.sorted()); model().get {}; assertEquals(1, asked.size); assertEquals(listOf("voice-model.onnx"), tmp.root.list()!!.toList()) }
  @Test fun `goes on where it broke off`() { answer = { 200 to body.copyOf(100_000) }; assertContains(assertFailsWith<Refusal> { model().get {} }.message!!, "broke off"); assertFalse(model().here); answer = { r -> 206 to body.copyOfRange(r!!.removePrefix("bytes=").removeSuffix("-").toInt(), body.size) }; model().get {}; assertEquals("bytes=100000-", asked[1].first); assertContentEquals(body, model().file().readBytes()) }
  @Test fun `a host that does not go on begins anew`() { part().writeBytes(ByteArray(5_000)); model().get {}; assertContentEquals(body, model().file().readBytes()) }
  @Test fun `an answer for another place is not put together`() { part().writeBytes(body.copyOf(5_000)); said = "bytes 0-299999/300000"; answer = { 206 to body }; assertFailsWith<Refusal> { model().get {} }; assertFalse(part().exists()) }
  @Test fun `another file is thrown away`() { assertContains(assertFailsWith<Refusal> { model("0".repeat(64)).get {} }.message!!, "not the file we know"); assertEquals(0, tmp.root.list()!!.size) }
  @Test fun `a longer file is thrown away before it fills the phone`() { answer = { 200 to body + ByteArray(1_000_000) }; assertContains(assertFailsWith<Refusal> { model().get {} }.message!!, "not the file we know"); assertEquals(0, tmp.root.list()!!.size) }
  @Test fun `a whole part is only checked`() { part().writeBytes(body); model().get {}; assertEquals(0, asked.size); assertTrue(model().here) }
  @Test fun `a file that changed on the phone is not used`() { model().get {}; File(tmp.root, "voice-model.onnx").writeBytes(body.clone().also { it[5]++ }); assertFailsWith<Refusal> { model().file() }; assertFalse(model().here) }
  @Test fun `busy and refused are told apart, and nothing is there`() { answer = { 429 to ByteArray(0) }; assertContains(assertFailsWith<Refusal> { model().get {} }.message!!, "busy"); answer = { 404 to ByteArray(0) }; assertFailsWith<Refusal> { model().get {} }; assertFailsWith<Refusal> { model().file() } }
  @Test fun `the request says nothing about the phone`() { model().get {}; assertContains(asked[0].second.lowercase(), "user-agent=[listener]"); assertFalse(asked[0].second.lowercase().contains("java")) }
}

class BrokeTest {
  @get:Each val tmp = TemporaryFolder()
  private fun broke(me: Int = 1, app: String = "1", crashed: (Int, Long) -> Boolean = { _, _ -> true }) = Broke(tmp.root, app, me, { 50 }, crashed)
  private fun dies(b: Broke) { File(tmp.root, "coach-voice-now").let { m -> var kept = ""; b.guarded { kept = m.readText() }; m.writeText(kept) } }
  @Test fun `work that ends leaves no marker, a failure neither`() { val b = broke(); assertEquals(3, b.guarded { 3 }); assertFails { b.guarded { error("x") } }; assertEquals(0, tmp.root.list()!!.size); assertFalse(broke(2).rests()) }
  @Test fun `after a crash it rests until another version of the app`() { dies(broke(7)); var asked = 0 to 0L; assertTrue(broke(8) { p, s -> asked = p to s; true }.rests()); assertEquals(7 to 50L, asked); assertTrue(broke(9) { _, _ -> false }.rests()); assertFalse(broke(9, "2").rests()) }
  @Test fun `an app that was only closed is not blamed`() { dies(broke(7)); assertFalse(broke(8) { _, _ -> false }.rests()); assertFalse(broke(8).rests()) }
  @Test fun `its own work now is no crash`() { val b = broke(7); b.guarded { assertFalse(b.rests()) } }
  @Test fun `a marker that cannot be read stops nothing`() { File(tmp.root, "coach-voice-now").writeText("??"); assertFalse(broke().rests()) }
}
