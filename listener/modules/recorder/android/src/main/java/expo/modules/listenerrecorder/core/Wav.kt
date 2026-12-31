package expo.modules.listenerrecorder

import java.io.BufferedOutputStream
import java.io.File
import java.io.RandomAccessFile
import java.nio.ByteBuffer
import java.nio.ByteOrder

object Wav {
  /** PCM16, one channel, 16 kHz. */
  fun header(samples: Long): ByteArray = ByteBuffer.allocate(44).order(ByteOrder.LITTLE_ENDIAN).apply {
    val n = (samples * 2).toInt(); put("RIFF".toByteArray()); putInt(36 + n); put("WAVEfmt ".toByteArray()); putInt(16); putShort(1); putShort(1); putInt(RATE); putInt(RATE * 2); putShort(2); putShort(16); put("data".toByteArray()); putInt(n)
  }.array()

  /** Writes this stretch into the class folder and gives the name of the file. `end`: how far the files reach (Stretch.end). */
  fun cut(dir: File, from: Double, to: Double, end: Long, read: (Long, Long, (ShortArray) -> Boolean) -> Unit): String {
    require(from >= 0 && to > from && samples(from) < end) { "This stretch is not in the class." }
    val a = samples(from); val b = minOf(samples(to), end); val name = "cut-${a * 1_000 / RATE}-${b * 1_000 / RATE}.wav"
    writeWhole(File(dir, name)) { out ->
      val o = BufferedOutputStream(out, 65_536); o.write(header(b - a))
      read(a, b - a) { s -> val bytes = ByteBuffer.allocate(s.size * 2).order(ByteOrder.LITTLE_ENDIAN); s.forEach { bytes.putShort(it) }; o.write(bytes.array()); true }
      o.flush()
    }
    return name
  }
}

/** Test builds only: a sound file (WAV, PCM16, one channel, 16 kHz) in place of the microphone, at real pace, again from its start when it ends. `alive`: is the real microphone beside it still there? `call`: does the phone say the microphone is silenced? */
class WavSource(file: File, private val now: () -> Long, private val sleep: (Long) -> Unit, private val alive: () -> Boolean = { true }, private val call: () -> Boolean) : Source {
  private val input = RandomAccessFile(file, "r")
  private val begin: Long; private val length: Long
  private val start = now(); private var given = 0L; private var at = 0L
  override var waited = true; private set
  override var silenced = false; private set

  init {
    try {
      val head = ByteArray(12); input.readFully(head); require(String(head, 0, 4) == "RIFF" && String(head, 8, 4) == "WAVE") { "Not a WAV file." }
      var good = false; var place = 12L; var data = -1L; var size = 0L; val chunk = ByteArray(8)
      while (data < 0) {
        input.seek(place); input.readFully(chunk); size = ByteBuffer.wrap(chunk).order(ByteOrder.LITTLE_ENDIAN).getInt(4).toLong() and 0xFFFFFFFFL
        when (String(chunk, 0, 4)) {
          "fmt " -> { val f = ByteArray(16); input.readFully(f); val b = ByteBuffer.wrap(f).order(ByteOrder.LITTLE_ENDIAN); good = b.getShort(0).toInt() == 1 && b.getShort(2).toInt() == 1 && b.getInt(4) == RATE && b.getShort(14).toInt() == 16 }
          "data" -> data = place + 8
        }
        place += 8 + size + (size and 1)
      }
      begin = data; length = minOf(size, input.length() - data) / 2
      require(good && length > 0) { "The test sound must be PCM16, one channel, 16 kHz." }
      input.seek(begin)
    } catch (e: Exception) { input.close(); throw e }
  }

  override fun read(): ShortArray? {
    if (!alive()) return null // as a microphone that is lost: the recorder waits, opens again and writes the silence down
    val wait = start + (given + CHUNK) * 1_000 / RATE - now(); waited = wait >= 0; if (wait > 0) sleep(wait)
    val out = ShortArray(CHUNK); var i = 0
    while (i < CHUNK) {
      if (at == length) { input.seek(begin); at = 0 }
      val n = minOf((CHUNK - i).toLong(), length - at).toInt(); val b = ByteArray(n * 2); input.readFully(b); ByteBuffer.wrap(b).order(ByteOrder.LITTLE_ENDIAN).asShortBuffer().get(out, i, n); i += n; at += n
    }
    given += CHUNK; silenced = call()
    // A computer voice pauses in exact zeros, a microphone never does.
    if (silenced) out.fill(0) else if (out.all { it == 0.toShort() }) out[0] = 1
    return out
  }
  override fun close() = input.close()
  private companion object { const val CHUNK = 1_600 }
}
