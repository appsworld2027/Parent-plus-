package expo.modules.listenerrecorder

import android.content.Context
import android.media.AudioAttributes
import android.media.AudioFormat
import android.media.AudioManager
import android.media.AudioTrack
import android.os.SystemClock
import androidx.media.AudioAttributesCompat
import androidx.media.AudioFocusRequestCompat
import androidx.media.AudioManagerCompat
import kotlin.concurrent.thread

/** Plays a stretch from the files themselves. The place shown is the place that is heard: it is counted in samples, so it cannot drift. */
internal class Player(private val context: Context, private val tell: (Double, Boolean) -> Unit) {
  private class Turn { @Volatile var on = true; var thread: Thread? = null }
  private var turn: Turn? = null

  @Synchronized fun play(classId: String, from: Double, to: Double?) {
    stop(); val end = Recordings.end(context, classId); val a = samples(from); val b = minOf(to?.let { samples(it) } ?: end, end)
    require(from >= 0 && b > a) { "This stretch is not in the class." }
    val mine = Turn(); turn = mine; mine.thread = thread(name = "listener-player") { sound(mine, classId, a, b) }
  }
  @Synchronized fun stop() { val t = turn ?: return; turn = null; t.on = false; if (t.thread !== Thread.currentThread()) t.thread?.join(2_000) }

  private fun sound(mine: Turn, classId: String, from: Long, to: Long) {
    val audio = context.getSystemService(AudioManager::class.java); var at = from; var track: AudioTrack? = null
    val focus = AudioFocusRequestCompat.Builder(AudioManagerCompat.AUDIOFOCUS_GAIN_TRANSIENT).setAudioAttributes(AudioAttributesCompat.Builder().setUsage(AudioAttributesCompat.USAGE_MEDIA).setContentType(AudioAttributesCompat.CONTENT_TYPE_SPEECH).build())
      .setOnAudioFocusChangeListener({ if (it == AudioManager.AUDIOFOCUS_LOSS || it == AudioManager.AUDIOFOCUS_LOSS_TRANSIENT) mine.on = false }, android.os.Handler(android.os.Looper.getMainLooper())).build()
    try {
      AudioManagerCompat.requestAudioFocus(audio, focus)
      val size = maxOf(AudioTrack.getMinBufferSize(RATE, AudioFormat.CHANNEL_OUT_MONO, AudioFormat.ENCODING_PCM_16BIT), RATE / 2)
      val t = AudioTrack.Builder().setAudioAttributes(AudioAttributes.Builder().setUsage(AudioAttributes.USAGE_MEDIA).setContentType(AudioAttributes.CONTENT_TYPE_SPEECH).build())
        .setAudioFormat(AudioFormat.Builder().setSampleRate(RATE).setChannelMask(AudioFormat.CHANNEL_OUT_MONO).setEncoding(AudioFormat.ENCODING_PCM_16BIT).build()).setTransferMode(AudioTrack.MODE_STREAM).setBufferSizeInBytes(size).build()
      track = t; var told = 0L
      val place = { at = from + (t.playbackHeadPosition.toLong() and 0xFFFFFFFFL); val n = SystemClock.elapsedRealtime(); if (n - told > 200) { told = n; tell(seconds(minOf(at, to)), true) } }
      t.play(); tell(seconds(from), true)
      Recordings.read(context, classId, from, to - from) { s -> var i = 0; while (mine.on && i < s.size) { val n = t.write(s, i, minOf(s.size - i, 1_600)); if (n < 0) mine.on = false else i += n; place() }; mine.on }
      if (mine.on) { t.stop(); val until = SystemClock.elapsedRealtime() + 3_000; while (mine.on && at < to && SystemClock.elapsedRealtime() < until) { SystemClock.sleep(50); val h = t.playbackHeadPosition; if (h == 0 && at > from) break; place() }; if (mine.on) at = to }
    } catch (_: Exception) {} finally {
      track?.let { runCatching { it.pause(); it.flush() }; it.release() }
      AudioManagerCompat.abandonAudioFocusRequest(audio, focus)
      tell(seconds(minOf(at, to)), false)
    }
  }
}
