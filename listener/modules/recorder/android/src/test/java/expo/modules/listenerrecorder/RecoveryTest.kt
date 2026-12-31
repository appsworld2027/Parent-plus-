package expo.modules.listenerrecorder

import java.io.File
import org.junit.Assert.*
import org.junit.Test

class RecoveryTest {
  /** The folder as a kill leaves it: the last piece open, not in the journal, the ledger still says recording. */
  private fun killed(chunks: Int = 130): File {
    val dir = folder(); var copy: File? = null
    Run(dir = dir, chunks = chunks + 1, onTell = { r, _ -> if (copy == null && r.seconds >= chunks / 10.0) { copy = folder(); dir.copyRecursively(copy!!, overwrite = true) } }); return copy!!
  }
  @Test fun `a killed class loses less than a frame or two and is closed`() {
    val dir = killed(); assertEquals("recording", Ledger.read(dir)!!.state); assertEquals(2, Journal(dir).pieces().size)
    assertTrue(Recovery.close(dir)); val p = Journal(dir).pieces(); assertEquals(3, p.size); assertTrue(13.0 - p.last().end / 16_000.0 < 0.1)
    val l = Ledger.read(dir)!!; assertEquals("stopped", l.state); assertEquals(StopReason.KILLED, l.reason); assertEquals(p.last().end / 16_000.0, l.seconds, 0.001)
    assertArrayEquals(ShortArray(16_000) { mark(180_000L + it) }, hear(dir, 180_000, 16_000))
  }
  @Test fun `it is done once`() { val dir = killed(); assertTrue(Recovery.close(dir)); val before = File(dir, "pieces.jsonl").readText(); assertFalse(Recovery.close(dir)); assertEquals(before, File(dir, "pieces.jsonl").readText()) }
  @Test fun `a class that was stopped by hand is left alone`() { val r = Run(); assertFalse(Recovery.close(r.dir)); assertEquals(StopReason.ASKED, Ledger.read(r.dir)!!.reason) }
  @Test fun `a file cut in the middle of a frame is cut back to whole frames`() {
    val dir = killed(); val f = File(dir, "000003.aac"); f.writeBytes(f.readBytes().let { it.copyOf(it.size - 700) }); Recovery.close(dir)
    assertEquals(f.length(), Adts.scan(f.readBytes()).end.toLong()); assertEquals(Journal(dir).pieces().last().samples / 1_024, Adts.scan(f.readBytes()).frames.size.toLong())
  }
  @Test fun `an empty last file goes away`() { val dir = killed(); File(dir, "000003.aac").writeBytes(ByteArray(0)); Recovery.close(dir); assertEquals(2, Journal(dir).pieces().size); assertFalse(File(dir, "000003.aac").exists()) }
  @Test fun `a torn last line of the journal is written again from the file`() {
    val dir = killed(); val j = File(dir, "pieces.jsonl"); j.writeText(j.readText().dropLast(20)); assertEquals(1, Journal(dir).pieces().size); Recovery.close(dir)
    val p = Journal(dir).pieces(); assertEquals(listOf("000001.aac", "000002.aac", "000003.aac"), p.map { it.file }); assertEquals(78 * 1_024L, p[1].first); assertEquals(3, j.readLines().size)
  }
  @Test fun `without any journal or ledger the class is built again from its files`() { val dir = killed(); File(dir, "pieces.jsonl").delete(); File(dir, "recorder.json").writeText("{\"sta"); assertTrue(Recovery.close(dir)); assertEquals(3, Journal(dir).pieces().size); assertEquals("stopped", Ledger.read(dir)!!.state) }
  @Test fun `a folder that never recorded is not a cut-off class`() { val dir = folder(); File(dir, "class.json").writeText("{}"); assertFalse(Recovery.close(dir)) }
  @Test fun `an empty battery is named as the reason`() { val dir = killed(); Meters(dir).append(Meter(0.0, 1.0, false, "none", 200)); Recovery.close(dir); assertEquals(StopReason.BATTERY, Ledger.read(dir)!!.reason) }
  @Test fun `missing seconds are kept through a kill`() {
    val clock = FakeClock(); val dir = folder(); var copy: File? = null
    Run(dir = dir, clock = clock, chunks = 201, source = { FakeMic(clock, hidden = { it in 10 until 30 }) }, onTell = { r, _ -> if (copy == null && r.seconds >= 12) { copy = folder(); dir.copyRecursively(copy!!, overwrite = true) } })
    Recovery.close(copy!!); assertEquals(2.0, Ledger.read(copy!!)!!.missing, 0.001)
  }
  @Test fun `a class goes on after a kill`() { val dir = killed(); Recovery.close(dir); val end = Journal(dir).pieces().last().end; val r = Run(dir = dir, chunks = 60); assertEquals("000004.aac", r.pieces[3].file); assertEquals(end, r.pieces[3].first) }
}
