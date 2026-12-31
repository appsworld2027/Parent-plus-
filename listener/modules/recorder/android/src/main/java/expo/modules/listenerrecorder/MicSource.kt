package expo.modules.listenerrecorder

import android.Manifest
import android.content.Context
import android.content.pm.PackageManager
import android.media.AudioFormat
import android.media.AudioManager
import android.media.AudioRecord
import android.media.AudioRecordingConfiguration
import android.media.MediaRecorder
import android.os.Build
import android.os.SystemClock
import java.io.File
import java.io.IOException
import java.util.concurrent.Executor

/** The one microphone of the app. The phone keeps ten seconds for us, so a busy moment loses nothing. */
class MicSource(context: Context) : Source {
  private val record: AudioRecord
  @Volatile private var hidden = false
  private var watch: Any? = null
  private var asked = 0L
  override var waited = true; private set
  override val silenced: Boolean get() { val t = SystemClock.elapsedRealtime(); if (Build.VERSION.SDK_INT >= 29 && t - asked > 1_000) { asked = t; runCatching { record.activeRecordingConfiguration }.getOrNull()?.let { hidden = it.isClientSilenced } }; return hidden }

  init {
    if (context.checkSelfPermission(Manifest.permission.RECORD_AUDIO) != PackageManager.PERMISSION_GRANTED) throw SecurityException("The microphone is not allowed.")
    val least = AudioRecord.getMinBufferSize(RATE, AudioFormat.CHANNEL_IN_MONO, AudioFormat.ENCODING_PCM_16BIT)
    record = listOf(RATE * 2 * 10, maxOf(least, 3_200) * 4).firstNotNullOfOrNull { size -> build(size) } ?: throw IOException("The microphone cannot be opened.")
    try {
      if (Build.VERSION.SDK_INT >= 29) watch = object : AudioManager.AudioRecordingCallback() {
        override fun onRecordingConfigChanged(configs: MutableList<AudioRecordingConfiguration>) { configs.firstOrNull { it.clientAudioSessionId == record.audioSessionId }?.let { if (Build.VERSION.SDK_INT >= 29) hidden = it.isClientSilenced } }
      }.also { record.registerAudioRecordingCallback(Executor { r -> r.run() }, it) }
      record.startRecording()
      if (record.recordingState != AudioRecord.RECORDSTATE_RECORDING) throw IOException("The microphone does not start.")
    } catch (e: Exception) { close(); throw e }
  }

  private fun build(size: Int): AudioRecord? = try {
    @Suppress("MissingPermission") // asked for above
    AudioRecord.Builder().setAudioSource(MediaRecorder.AudioSource.VOICE_RECOGNITION).setBufferSizeInBytes(size)
      .setAudioFormat(AudioFormat.Builder().setSampleRate(RATE).setChannelMask(AudioFormat.CHANNEL_IN_MONO).setEncoding(AudioFormat.ENCODING_PCM_16BIT).build()).build()
      .let { if (it.state == AudioRecord.STATE_INITIALIZED) it else { it.release(); null } }
  } catch (_: UnsupportedOperationException) { null } catch (_: IllegalArgumentException) { null }

  /** A tenth of a second. Never waits without end: a microphone that gives nothing for five seconds is lost. */
  override fun read(): ShortArray? {
    val out = ShortArray(RATE / 10); var n = 0; waited = false; val until = SystemClock.elapsedRealtime() + 5_000
    while (n < out.size) {
      val got = record.read(out, n, out.size - n, AudioRecord.READ_NON_BLOCKING)
      if (got < 0) return null
      if (got == 0) { if (SystemClock.elapsedRealtime() > until) return null; waited = true; SystemClock.sleep(20) }
      n += got
    }
    return out
  }

  private var heard = SystemClock.elapsedRealtime()
  /** For TestSound: takes what the microphone has and throws it away. false when it is lost, by the same signs as in read(): an error, or nothing for five seconds. */
  fun drain(): Boolean {
    val out = ShortArray(RATE / 10)
    while (true) {
      val got = record.read(out, 0, out.size, AudioRecord.READ_NON_BLOCKING)
      if (got < 0) return false
      if (got > 0) heard = SystemClock.elapsedRealtime()
      if (got < out.size) return SystemClock.elapsedRealtime() - heard <= 5_000
    }
  }

  override fun close() {
    if (Build.VERSION.SDK_INT >= 29) (watch as? AudioManager.AudioRecordingCallback)?.let { w -> runCatching { record.unregisterAudioRecordingCallback(w) } }
    runCatching { record.stop() }; record.release()
  }
}

/** Test builds only. The real microphone stays open beside the file and is read, its sound thrown away: only who reads learns that a call closed it. Then the file ends too, and the recorder goes the way it goes on a phone. */
object TestSound {
  fun file(context: Context): File? = if (!BuildConfig.TEST_SOUND) null else context.getExternalFilesDir(null)?.let { File(it, "test-sound.wav") }?.takeIf { it.isFile }
  fun open(context: Context, file: File): Source {
    val real = MicSource(context)
    val sound = try { WavSource(file, SystemClock::elapsedRealtime, SystemClock::sleep, real::drain) { real.silenced } } catch (e: Exception) { real.close(); throw e }
    return object : Source by sound { override fun close() { sound.close(); real.close() } }
  }
}
