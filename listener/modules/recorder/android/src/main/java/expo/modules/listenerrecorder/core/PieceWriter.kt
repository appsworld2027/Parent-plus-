package expo.modules.listenerrecorder

import java.io.File
import java.io.FileOutputStream

/** Puts the frames of one encoder into files of 78. Each frame goes to the system at once, so a kill loses only what is still in the encoder. */
class PieceWriter(private val dir: File, private val journal: Journal, last: Piece?, private val missingIn: (Long, Long) -> Long) {
  private var number = maxOf(numberOf(last?.file) ?: 0, dir.list().orEmpty().mapNotNull { numberOf(it) }.maxOrNull() ?: 0)
  /** Place of the next frame. */
  var next = last?.end ?: 0L; private set
  private var first = next
  private var out: FileOutputStream? = null
  /** False when a file could not be synced or its line not written: Recovery makes that good from the files. */
  var whole = true; private set

  fun add(frame: ByteArray) {
    val o = out ?: FileOutputStream(File(dir, nameOf(++number))).also { out = it; first = next }
    o.write(Adts.header(frame.size) + frame); next += FRAME
    if (next - first == FRAMES_PER_PIECE * FRAME.toLong()) close()
  }

  /** The next frame stands here: an encoder was replaced and the sound inside the old one is lost. */
  fun jumpTo(sample: Long) { close(); if (sample > next) next = sample }

  fun close() {
    val o = out ?: return; out = null; val before = whole; whole = false
    try { o.fd.sync() } finally { o.close() }
    journal.append(Piece(nameOf(number), first, next - first, missingIn(first, next))); whole = before
  }

  companion object {
    fun nameOf(n: Int) = n.toString().padStart(6, '0') + ".aac"
    fun numberOf(name: String?) = name?.let { Regex("(\\d{6,9})\\.aac").matchEntire(it)?.groupValues?.get(1)?.toInt() }
  }
}
