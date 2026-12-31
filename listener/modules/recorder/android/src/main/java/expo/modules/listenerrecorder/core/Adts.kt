package expo.modules.listenerrecorder

/** The seven bytes before every AAC frame (ADTS): AAC-LC, 16 kHz, one channel. They make each file playable alone and joinable with the next. */
object Adts {
  const val HEADER = 7
  /** The same settings in the form a decoder asks for. */
  val CONFIG = byteArrayOf(0x14, 0x08)

  fun header(size: Int): ByteArray {
    val n = size + HEADER; require(n < 8_192) { "The frame is too long." }
    return byteArrayOf(0xFF.toByte(), 0xF1.toByte(), 0x60, (0x40 or (n shr 11)).toByte(), (n shr 3).toByte(), (((n and 7) shl 5) or 0x1F).toByte(), 0xFC.toByte())
  }

  /** `end`: the first byte after the last whole frame. */
  class Found(val frames: List<ByteArray>, val end: Int)

  fun scan(file: ByteArray): Found {
    val frames = ArrayList<ByteArray>(FRAMES_PER_PIECE); var at = 0
    fun byte(i: Int) = file[at + i].toInt() and 255
    while (at + HEADER <= file.size && byte(0) == 0xFF && byte(1) == 0xF1 && byte(2) == 0x60 && byte(3) and 0xFC == 0x40) {
      val n = (byte(3) and 3 shl 11) or (byte(4) shl 3) or (byte(5) shr 5)
      if (n <= HEADER || at + n > file.size) break
      frames.add(file.copyOfRange(at + HEADER, at + n)); at += n
    }
    return Found(frames, at)
  }
}
