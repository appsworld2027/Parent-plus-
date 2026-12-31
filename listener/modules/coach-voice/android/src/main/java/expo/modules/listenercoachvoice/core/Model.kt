package expo.modules.listenercoachvoice.core

import java.io.File
import java.io.FileOutputStream
import java.io.IOException
import java.net.HttpURLConnection
import java.net.URL
import java.security.MessageDigest

/** The file that turns speech into a voice print: CAM++ of 3D-Speaker, Apache-2.0. Got once, after a tap; it only receives. Nothing about the voice, the class or the phone is in the request. */
class Model(private val folder: File, private val from: String = ADDRESS, private val bytes: Long = BYTES, private val sha256: String = SHA256) {
  private val whole = File(folder, "voice-model.onnx")
  private val part = File(folder, "voice-model.part")

  val here: Boolean get() = whole.length() == bytes
  /** Checked before every use; a file that differs is thrown away. */
  fun file(): File { if (!here) throw Refusal("What is needed to know a voice is not on the phone yet."); if (hash(whole) != sha256) { whole.delete(); throw Refusal("The file for knowing a voice was damaged. Get it again."); }; return whole }

  /** Goes on where an earlier try stopped. */
  fun get(progress: (Double) -> Unit) {
    if (here && hash(whole) == sha256) return
    check(folder.isDirectory || folder.mkdirs()); if (part.length() > bytes) part.delete()
    if (folder.usableSpace < bytes - part.length() + 20_000_000) throw Refusal("There is not enough room on the phone.")
    if (part.length() < bytes) try { receive(progress) } catch (_: IOException) { throw Refusal("The connection broke off. Tap again to go on from here.") }
    if (part.length() != bytes) throw Refusal("The connection broke off. Tap again to go on from here.")
    if (hash(part) != sha256) { part.delete(); throw Refusal("This was not the file we know, so it was thrown away.") }
    whole.delete(); check(part.renameTo(whole))
  }

  private fun receive(progress: (Double) -> Unit) {
    val had = part.length(); val c = URL(from).openConnection() as HttpURLConnection
    try {
      c.connectTimeout = 20_000; c.readTimeout = 30_000; c.setRequestProperty("User-Agent", "listener"); c.setRequestProperty("Accept-Encoding", "identity")
      if (had > 0) c.setRequestProperty("Range", "bytes=$had-")
      val more = when (c.responseCode) { 206 -> c.getHeaderField("Content-Range")?.startsWith("bytes $had-") == true; 200 -> false; 429 -> throw Refusal("The place it comes from is busy. Try again in a few minutes."); else -> throw Refusal("It cannot be got just now. Try again later.") }
      if (c.responseCode == 206 && !more) { part.delete(); throw IOException() }
      var n = if (more) had else 0L; var told = -1.0
      c.inputStream.use { i -> FileOutputStream(part, more).use { o ->
        val b = ByteArray(65_536)
        while (true) { val k = i.read(b); if (k < 0) break; n += k; if (n > bytes) { o.close(); part.delete(); throw Refusal("This was not the file we know, so it was thrown away.") }; o.write(b, 0, k); val p = n.toDouble() / bytes; if (p - told >= 0.01) { told = p; progress(p) } }
        o.fd.sync()
      } }
    } finally { c.disconnect() }
  }

  private fun hash(f: File): String { val d = MessageDigest.getInstance("SHA-256"); f.inputStream().use { i -> val b = ByteArray(65_536); while (true) { val k = i.read(b); if (k < 0) break; d.update(b, 0, k) } }; return d.digest().joinToString("") { "%02x".format(it) } }

  companion object {
    const val ADDRESS = "https://huggingface.co/csukuangfj/speaker-embedding-models/resolve/7829dca2f727a909e19d85983779c16db91a8f98/3dspeaker_speech_campplus_sv_en_voxceleb_16k.onnx"
    const val BYTES = 29_596_979L
    const val SHA256 = "98daf9bcf1c8abf3db374fec4c27a5eda7c58705bb3f180d057b085a72a88bb5"
  }
}
