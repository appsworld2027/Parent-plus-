package expo.modules.listenercoachvoice.core

import java.io.File
import java.io.FileOutputStream
import java.util.UUID
import org.json.JSONArray
import org.json.JSONObject

/** What is known of the coach's voice, in coach-voice/ on the phone: 512 numbers for each sentence, then for the three together. The sound itself is never written down. "Delete all" of the recorder deletes the same folder, so nothing is kept in memory. */
class Sample(private val folder: File) {
  class Voice(/** New with every sample: marks made with another one count no more. */ val id: String, val print: FloatArray)
  private val whole = File(folder, "voice.json")
  private fun part(n: Int) = File(folder, "sentence-$n.json")

  @Synchronized fun voice(): Voice? = runCatching { JSONObject(whole.readText()).let { Voice(it.getString("id"), numbers(it)) } }.getOrNull()

  /** Before a sentence is read. The first one begins anew; an earlier voice stays until all three are there. */
  @Synchronized fun begin(n: Int) {
    require(n in 0..2)
    if (n == 0) { check(folder.isDirectory || folder.mkdirs()); for (i in 0..2) part(i).delete() }
    if ((0 until n).any { !part(it).isFile }) throw Refusal("Begin again with the first sentence.")
  }

  /** Deleted while it was read: the folder is gone and nothing is written. */
  @Synchronized fun add(n: Int, print: FloatArray) {
    if (!folder.isDirectory) throw Refusal("The voice sample was deleted meanwhile.")
    if (n > 0) begin(n)
    val before = (0 until n).map { numbers(JSONObject(part(it).readText())) }
    if (n > 0 && !(Rule.alike(Rule.unit(before), print) >= Rule.SAME)) throw Refusal("It does not sound like the voice of the sentence before.")
    if (n < 2) return write(part(n), JSONObject().put("print", list(print)))
    write(whole, JSONObject().put("id", UUID.randomUUID().toString()).put("print", list(Rule.unit(before + listOf(print)))))
    for (i in 0..2) part(i).delete()
  }

  /** Read, but not to the end: gone, also what a kill left half written. A finished voice stays. */
  @Synchronized fun unfinished() { folder.listFiles()?.forEach { if (it != whole) check(it.delete() || !it.exists()) } }

  @Synchronized fun remove() { check(!folder.exists() || folder.deleteRecursively()) }

  private fun list(p: FloatArray) = JSONArray().also { a -> p.forEach { a.put(it.toDouble()) } }
  private fun numbers(o: JSONObject): FloatArray = o.getJSONArray("print").let { a -> FloatArray(a.length()) { a.getDouble(it).toFloat() } }.also { check(it.isNotEmpty()) }
  /** Whole or not at all. */
  private fun write(to: File, what: JSONObject) {
    val beside = File(folder, ".${to.name}.tmp")
    try { FileOutputStream(beside).use { it.write(what.toString().toByteArray()); it.fd.sync() }; check(beside.renameTo(to)) } finally { beside.delete() }
  }
}
