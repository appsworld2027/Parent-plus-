package expo.modules.listenerrecorder

import android.media.AudioFormat
import android.media.MediaCodec
import android.media.MediaCodecInfo
import android.media.MediaFormat
import java.nio.ByteBuffer
import java.nio.ByteOrder

private const val AAC = MediaFormat.MIMETYPE_AUDIO_AAC
private const val STEP_US = 10_000L
private const val PATIENCE_MS = 3_000L

private fun running(codec: MediaCodec, format: MediaFormat, flags: Int): MediaCodec = try { codec.configure(format, null, null, flags); codec.start(); codec } catch (e: Exception) { codec.release(); throw e }
private fun time(sample: Long) = sample * 1_000_000 / RATE

/** What an encoder and a decoder share: put something in, take out all that is ready. */
private class Pump(private val codec: MediaCodec, private val out: (MediaCodec.BufferInfo, ByteBuffer) -> Unit) {
  private val info = MediaCodec.BufferInfo()
  private var ended = false

  fun put(fill: (ByteBuffer) -> Int, at: Long, flags: Int = 0) {
    val until = System.nanoTime() / 1_000_000 + PATIENCE_MS
    while (true) {
      val i = codec.dequeueInputBuffer(STEP_US)
      if (i >= 0) { val n = fill(codec.getInputBuffer(i)!!); codec.queueInputBuffer(i, 0, n, time(at), flags); break }
      take(0); check(System.nanoTime() / 1_000_000 < until) { "The codec takes nothing more." }
    }
    take(0)
  }

  fun end(at: Long) { put({ 0 }, at, MediaCodec.BUFFER_FLAG_END_OF_STREAM); val until = System.nanoTime() / 1_000_000 + PATIENCE_MS; while (!ended && System.nanoTime() / 1_000_000 < until) take(STEP_US) }

  private fun take(wait: Long) {
    while (!ended) {
      val i = codec.dequeueOutputBuffer(info, wait)
      if (i == MediaCodec.INFO_OUTPUT_FORMAT_CHANGED) continue
      if (i < 0) return
      try { if (info.size > 0) out(info, codec.getOutputBuffer(i)!!.apply { position(info.offset); limit(info.offset + info.size) }) } finally { codec.releaseOutputBuffer(i, false) }
      if (info.flags and MediaCodec.BUFFER_FLAG_END_OF_STREAM != 0) ended = true
    }
  }
}

class AacEncoder : Encoder {
  private val codec = running(MediaCodec.createEncoderByType(AAC), MediaFormat.createAudioFormat(AAC, RATE, 1).apply {
    setInteger(MediaFormat.KEY_AAC_PROFILE, MediaCodecInfo.CodecProfileLevel.AACObjectLC); setInteger(MediaFormat.KEY_BIT_RATE, 32_000); setInteger(MediaFormat.KEY_MAX_INPUT_SIZE, 8_192)
  }, MediaCodec.CONFIGURE_FLAG_ENCODE)
  private var out: (ByteArray) -> Unit = {}
  private val pump = Pump(codec) { info, b -> if (info.flags and MediaCodec.BUFFER_FLAG_CODEC_CONFIG == 0) out(ByteArray(b.remaining()).also { b.get(it) }) }
  private var fed = 0L

  override fun encode(samples: ShortArray, out: (ByteArray) -> Unit) {
    this.out = out; var i = 0
    while (i < samples.size) { var n = 0; pump.put({ b -> n = minOf(samples.size - i, b.capacity() / 2); b.clear(); b.order(ByteOrder.nativeOrder()).asShortBuffer().put(samples, i, n); n * 2 }, fed); i += n; fed += n }
  }
  override fun finish(out: (ByteArray) -> Unit) { this.out = out; pump.end(fed) }
  override fun close() = codec.release()
}

class AacDecoder : Decoder {
  private val codec = running(MediaCodec.createDecoderByType(AAC), MediaFormat.createAudioFormat(AAC, RATE, 1).apply { setByteBuffer("csd-0", ByteBuffer.wrap(Adts.CONFIG)) }, 0)
  private var out: (ShortArray) -> Unit = {}
  private val pump = Pump(codec) { _, b ->
    val f = codec.outputFormat; val channels = f.getInteger(MediaFormat.KEY_CHANNEL_COUNT)
    check(f.getInteger(MediaFormat.KEY_SAMPLE_RATE) == RATE && (!f.containsKey(MediaFormat.KEY_PCM_ENCODING) || f.getInteger(MediaFormat.KEY_PCM_ENCODING) == AudioFormat.ENCODING_PCM_16BIT)) { "The decoder gives another kind of sound." }
    val s = b.order(ByteOrder.nativeOrder()).asShortBuffer(); out(ShortArray(s.remaining() / channels) { s.get(it * channels) })
  }
  private var fed = 0L

  override fun push(frame: ByteArray, out: (ShortArray) -> Unit) { this.out = out; pump.put({ b -> b.clear(); b.put(frame); frame.size }, fed); fed += FRAME }
  override fun finish(out: (ShortArray) -> Unit) { this.out = out; pump.end(fed) }
  override fun close() = codec.release()
}
