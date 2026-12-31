package expo.modules.listenerrecorder

import org.junit.Assert.*
import org.junit.Test

class AdtsTest {
  @Test fun `the header says AAC-LC, 16 kHz, one channel and the whole length`() {
    // Same seven bytes as ffmpeg writes for a frame of 128 bytes with these settings.
    val h = Adts.header(128)
    assertEquals(0xFF, h[0].toInt() and 255); assertEquals(0xF1, h[1].toInt() and 255); assertEquals(0x60, h[2].toInt() and 255); assertEquals(0x40, h[3].toInt() and 0xFC)
    assertEquals(135, ((h[3].toInt() and 3) shl 11) or ((h[4].toInt() and 255) shl 3) or ((h[5].toInt() and 255) shr 5))
  }
  @Test fun `whole frames are found, a half one at the end is not`() {
    val a = Adts.header(10) + ByteArray(10) { 1 }; val b = Adts.header(300) + ByteArray(300) { 2 }
    val all = Adts.scan(a + b + b.copyOf(200))
    assertEquals(2, all.frames.size); assertEquals(a.size + b.size, all.end); assertEquals(300, all.frames[1].size); assertEquals(2.toByte(), all.frames[1][0])
  }
  @Test fun `rubbish and zeros after a power cut end the reading`() {
    val a = Adts.header(10) + ByteArray(10) { 1 }
    assertEquals(1, Adts.scan(a + ByteArray(500)).frames.size); assertEquals(0, Adts.scan(ByteArray(0)).frames.size); assertEquals(0, Adts.scan(ByteArray(40) { 7 }).frames.size)
  }
}
