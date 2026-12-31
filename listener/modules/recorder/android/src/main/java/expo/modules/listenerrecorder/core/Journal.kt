package expo.modules.listenerrecorder

import java.io.File
import java.io.FileOutputStream
import org.json.JSONObject

/** One file of the class. `missing`: samples in which another app or a call had the microphone. */
data class Piece(val file: String, val first: Long, val samples: Long, val missing: Long) {
  val end get() = first + samples
  /** More than half of it was not heard. */
  val silenced get() = missing * 2 > samples
}

private fun append(file: File, line: String) = FileOutputStream(file, true).use { it.write((line + "\n").toByteArray()); it.fd.sync() }
/** Lines that can be read; a line that was cut off by a kill is left out. */
private fun <T : Any> lines(file: File, read: (JSONObject) -> T): List<T> = if (!file.isFile) emptyList() else file.readLines().mapNotNull { runCatching { read(JSONObject(it)) }.getOrNull() }

/** pieces.jsonl: a piece stands here only when its file is safe on the disk. */
class Journal(dir: File) {
  private val file = File(dir, "pieces.jsonl")
  fun pieces(): List<Piece> = lines(file) { o -> val first = samples(o.getDouble("from")); Piece(o.getString("file"), first, samples(o.getDouble("to")) - first, samples(o.optDouble("missing", 0.0))) }
  fun append(p: Piece) = append(file, line(p))
  fun rewrite(all: List<Piece>) = writeWhole(file, all.joinToString("") { line(it) + "\n" })
  private fun line(p: Piece) = """{"file":"${p.file}","from":${plain(seconds(p.first))},"to":${plain(seconds(p.end))},"silenced":${p.silenced},"missing":${plain(seconds(p.missing))}}"""
}

/** recorder.json: how the recording of this class stands. "recording" without a running recorder means it was cut off. */
data class Ledger(val state: String, val reason: StopReason?, val seconds: Double, val missing: Double) {
  fun write(dir: File) = writeWhole(File(dir, FILE), """{"state":"$state","reason":${reason?.let { "\"${it.word}\"" }},"seconds":${plain(seconds)},"missing":${plain(missing)}}""")
  companion object {
    const val FILE = "recorder.json"
    fun read(dir: File): Ledger? = File(dir, FILE).takeIf { it.isFile }?.let { f -> runCatching { JSONObject(f.readText()).let { o -> Ledger(o.getString("state"), StopReason.of(o.optString("reason")), o.getDouble("seconds"), o.getDouble("missing")) } }.getOrNull() }
  }
}

/** `at`: seconds of the class; battery: percent, 0 to 100, -1 when the phone does not say. */
data class Meter(val at: Double, val battery: Double, val charging: Boolean, val heat: String, val memoryMb: Int)
class Meters(dir: File) {
  private val file = File(dir, "meters.jsonl")
  fun append(m: Meter) = append(file, """{"at":${plain(m.at)},"battery":${plain(m.battery)},"charging":${m.charging},"heat":"${m.heat}","memoryMb":${m.memoryMb}}""")
  fun all(): List<Meter> = lines(file) { Meter(it.getDouble("at"), it.getDouble("battery"), it.getBoolean("charging"), it.getString("heat"), it.getInt("memoryMb")) }
}
