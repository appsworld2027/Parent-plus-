package expo.modules.listenerhear

import android.Manifest
import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.media.AudioFormat
import android.media.AudioManager
import android.os.Build
import android.os.Bundle
import android.os.Handler
import android.os.Looper
import android.os.ParcelFileDescriptor
import android.speech.ModelDownloadListener
import android.speech.RecognitionListener
import android.speech.RecognitionPart
import android.speech.RecognitionSupport
import android.speech.RecognitionSupportCallback
import android.speech.RecognizerIntent
import android.speech.SpeechRecognizer
import android.system.ErrnoException
import android.system.Os
import android.system.OsConstants
import androidx.annotation.RequiresApi
import expo.modules.listenerhear.core.Allowed
import expo.modules.listenerhear.core.Lists
import expo.modules.listenerhear.core.Program
import expo.modules.listenerhear.core.RATE
import expo.modules.listenerhear.core.RawWord
import expo.modules.listenerhear.core.Recogniser
import expo.modules.listenerhear.core.Session
import expo.modules.listenerhear.core.Speech
import java.nio.ByteBuffer
import java.nio.ByteOrder
import java.util.concurrent.CountDownLatch
import java.util.concurrent.ExecutionException
import java.util.concurrent.FutureTask
import java.util.concurrent.TimeUnit

private val main = Handler(Looper.getMainLooper())
/** Android's recogniser wants every call on the main thread. */
private fun <T> onMain(f: () -> T): T {
  val task = FutureTask(f); if (Looper.myLooper() == Looper.getMainLooper()) task.run() else main.post(task)
  // Not in time: it must not open afterwards, when nobody holds it any more.
  try { return task.get(10, TimeUnit.SECONDS) } catch (e: ExecutionException) { throw e.cause ?: e } catch (e: Exception) { task.cancel(false); throw e }
}

/** What this phone says of its own recogniser. Nothing here gives it any sound. */
internal object AndroidSpeech {
  fun there(c: Context) = Build.VERSION.SDK_INT >= 31 && runCatching { SpeechRecognizer.isOnDeviceRecognitionAvailable(c) }.getOrDefault(false)

  /** The program that createOnDeviceSpeechRecognizer opens, and whether it may use the network. What cannot be read stays null, and then it may not hear. */
  fun program(c: Context): Program {
    val name = runCatching {
      val id = c.resources.getIdentifier("config_defaultOnDeviceSpeechRecognitionService", "string", "android")
      if (id == 0) null else ComponentName.unflattenFromString(c.resources.getString(id))?.packageName
    }.getOrNull() ?: return Program(null, null)
    // Asked for in its manifest, or given to it in any other way (a user id shared with a second program).
    val internet = runCatching {
      val asks = c.packageManager.getPackageInfo(name, PackageManager.GET_PERMISSIONS).requestedPermissions?.contains(Manifest.permission.INTERNET) == true
      asks || c.packageManager.checkPermission(Manifest.permission.INTERNET, name) == PackageManager.PERMISSION_GRANTED
    }.getOrNull()
    return Program(name, internet)
  }

  /** Name and version, so that a new version of the program is tried again. */
  private fun version(c: Context): String? = program(c).name?.let { n -> runCatching { "$n ${c.packageManager.getPackageInfo(n, 0).longVersionCode}" }.getOrNull() }
  private fun notes(c: Context) = c.getSharedPreferences("listener-hear", Context.MODE_PRIVATE)
  fun unread(c: Context): Boolean = notes(c).getString("unread", null).let { it != null && it == version(c) }
  fun notRead(c: Context) { notes(c).edit().putString("unread", version(c)).apply() }

  private fun ask(tag: String) = Intent(RecognizerIntent.ACTION_RECOGNIZE_SPEECH).putExtra(RecognizerIntent.EXTRA_LANGUAGE_MODEL, RecognizerIntent.LANGUAGE_MODEL_FREE_FORM).putExtra(RecognizerIntent.EXTRA_LANGUAGE, tag)

  /** null: no answer. Not on the main thread. */
  @RequiresApi(33) fun lists(c: Context): Lists? {
    var found: Lists? = null; val done = CountDownLatch(1)
    val r = runCatching { onMain { SpeechRecognizer.createOnDeviceSpeechRecognizer(c) } }.getOrNull() ?: return null
    try {
      onMain { r.checkRecognitionSupport(ask("hi-IN"), { it.run() }, object : RecognitionSupportCallback {
        override fun onSupportResult(s: RecognitionSupport) { found = Lists(s.installedOnDeviceLanguages, s.pendingOnDeviceLanguages, s.supportedOnDeviceLanguages); done.countDown() }
        override fun onError(error: Int) { done.countDown() }
      }) }
      done.await(6, TimeUnit.SECONDS)
    } catch (_: Exception) {} finally { main.post { runCatching { r.destroy() } } }
    return found
  }

  /** Asks the phone for one language and waits. `part`: 0 to 1, null: not known. true: the phone says it is there. */
  @RequiresApi(33) fun download(c: Context, tag: String, part: (Float?) -> Unit): Boolean {
    val done = CountDownLatch(1); var good = false; var told = false
    val r = onMain { SpeechRecognizer.createOnDeviceSpeechRecognizer(c) }
    try {
      onMain {
        if (Build.VERSION.SDK_INT >= 34) r.triggerModelDownload(ask(tag), { it.run() }, object : ModelDownloadListener {
          override fun onProgress(completedPercent: Int) { part(completedPercent.coerceIn(0, 100) / 100f) }
          override fun onSuccess() { good = true; told = true; done.countDown() }
          /** The phone does it when it likes: from here on we look for it. */ override fun onScheduled() { part(null) }
          override fun onError(error: Int) { told = true; done.countDown() }
        }) else { r.triggerModelDownload(ask(tag)); part(null) }
      }
      val until = System.currentTimeMillis() + 10 * 60_000
      while (!told && System.currentTimeMillis() < until) { if (!done.await(5, TimeUnit.SECONDS) && lists(c)?.installed?.contains(tag) == true) return true }
    } finally { main.post { runCatching { r.destroy() } } }
    return good
  }
}

/** One recogniser of this phone for one hearing. It hears only what is written into the pipe; nothing in it opens the microphone. */
@RequiresApi(33) internal class AndroidRecogniser(private val context: Context, private val speech: Speech) : Recogniser {
  private val audio = context.getSystemService(AudioManager::class.java)
  override fun program() = AndroidSpeech.program(context)
  override fun microphones() = audio.activeRecordingConfigurations.size

  override fun open(language: String, names: List<String>, tell: Recogniser.Tell): Session {
    // The same question once more, directly before it opens: no way leads to a session without it.
    Allowed.why(program())?.let { throw IllegalStateException(it) }
    val (read, write) = ParcelFileDescriptor.createPipe()
    try {
      Os.fcntlInt(write.fileDescriptor, OsConstants.F_SETFL, OsConstants.O_WRONLY or OsConstants.O_NONBLOCK)
      val size = runCatching { Os.fcntlInt(write.fileDescriptor, GET_PIPE_SIZE, 0) }.getOrDefault(65_536)
      val recogniser = onMain {
        SpeechRecognizer.createOnDeviceSpeechRecognizer(context).also { r ->
          try { r.setRecognitionListener(Ear(tell)); r.startListening(intent(read, names)) } catch (e: Exception) { r.destroy(); throw e }
        }
      }
      return Pipe(recogniser, read, write, size / 2)
    } catch (e: Exception) { runCatching { read.close() }; runCatching { write.close() }; throw e }
  }

  private fun intent(read: ParcelFileDescriptor, names: List<String>) = Intent(RecognizerIntent.ACTION_RECOGNIZE_SPEECH).apply {
    putExtra(RecognizerIntent.EXTRA_LANGUAGE_MODEL, RecognizerIntent.LANGUAGE_MODEL_FREE_FORM)
    putExtra(RecognizerIntent.EXTRA_LANGUAGE, speech.main)
    putExtra(RecognizerIntent.EXTRA_PARTIAL_RESULTS, true)
    putExtra(RecognizerIntent.EXTRA_AUDIO_SOURCE, read)
    putExtra(RecognizerIntent.EXTRA_AUDIO_SOURCE_CHANNEL_COUNT, 1)
    putExtra(RecognizerIntent.EXTRA_AUDIO_SOURCE_ENCODING, AudioFormat.ENCODING_PCM_16BIT)
    putExtra(RecognizerIntent.EXTRA_AUDIO_SOURCE_SAMPLING_RATE, RATE)
    // The session lasts until we close the pipe.
    putExtra(RecognizerIntent.EXTRA_SEGMENTED_SESSION, RecognizerIntent.EXTRA_AUDIO_SOURCE)
    if (names.isNotEmpty()) putStringArrayListExtra(RecognizerIntent.EXTRA_BIASING_STRINGS, ArrayList(names))
    if (Build.VERSION.SDK_INT >= 34) {
      putExtra(RecognizerIntent.EXTRA_REQUEST_WORD_TIMING, true)
      putExtra(RecognizerIntent.EXTRA_REQUEST_WORD_CONFIDENCE, true)
      if (speech.all.size > 1) {
        // The precise way: with the others a Hindi recogniser wrote English words in Hindi letters (facts/android.md, section 2).
        putExtra(RecognizerIntent.EXTRA_ENABLE_LANGUAGE_SWITCH, RecognizerIntent.LANGUAGE_SWITCH_HIGH_PRECISION)
        putStringArrayListExtra(RecognizerIntent.EXTRA_LANGUAGE_SWITCH_ALLOWED_LANGUAGES, ArrayList(speech.all))
      }
    }
  }

  private class Pipe(private val recogniser: SpeechRecognizer, private val read: ParcelFileDescriptor, private val write: ParcelFileDescriptor, override val pipe: Int) : Session {
    private val bytes = ByteBuffer.allocateDirect(4096).order(ByteOrder.LITTLE_ENDIAN); private var closed = false
    override fun write(samples: ShortArray, from: Int): Int {
      var at = from
      while (at < samples.size && !closed) {
        // Up to 4,096 bytes go in whole or not at all, so a sample is never cut in two.
        val n = minOf(2048, samples.size - at); bytes.clear(); bytes.asShortBuffer().put(samples, at, n); bytes.limit(n * 2)
        try { Os.write(write.fileDescriptor, bytes) } catch (e: ErrnoException) { if (e.errno == OsConstants.EAGAIN) break; throw e }
        at += n
      }
      return at - from
    }
    override fun finish() { if (!closed) { closed = true; runCatching { write.close() } } }
    override fun destroy() { finish(); main.post { runCatching { recogniser.cancel() }; runCatching { recogniser.destroy() }; runCatching { read.close() } } }
  }

  private class Ear(private val tell: Recogniser.Tell) : RecognitionListener {
    override fun onSegmentResults(results: Bundle) = tell.words(words(results))
    override fun onEndOfSegmentedSession() = tell.ended()
    /** A recogniser that does not know long sessions: one answer, then it is over. */
    override fun onResults(results: Bundle) { tell.words(words(results)); tell.ended() }
    override fun onPartialResults(results: Bundle) = tell.maybe(words(results))
    override fun onError(error: Int) = tell.failed(error)
    override fun onReadyForSpeech(params: Bundle?) {}
    override fun onBeginningOfSpeech() {}
    override fun onRmsChanged(rmsdB: Float) {}
    override fun onBufferReceived(buffer: ByteArray?) {}
    override fun onEndOfSpeech() {}
    override fun onEvent(eventType: Int, params: Bundle?) {}

    private fun words(b: Bundle): List<RawWord> {
      val parts = if (Build.VERSION.SDK_INT >= 34) b.getParcelableArrayList(SpeechRecognizer.RECOGNITION_PARTS, RecognitionPart::class.java) else null
      if (Build.VERSION.SDK_INT >= 34 && !parts.isNullOrEmpty()) return parts.flatMap { p ->
        // Its confidence goes from 1 to 5; 0: it says none.
        val score = p.confidenceLevel.takeIf { it > 0 }?.let { it / 5.0 }
        (p.formattedText ?: p.rawText).split(SPACE).filter { it.isNotBlank() }.map { RawWord(it, p.timestampMillis, score) }
      }
      return b.getStringArrayList(SpeechRecognizer.RESULTS_RECOGNITION)?.firstOrNull()?.split(SPACE)?.filter { it.isNotBlank() }?.map { RawWord(it, null, null) } ?: emptyList()
    }
  }
  private companion object { /** F_GETPIPE_SZ of Linux. */ const val GET_PIPE_SIZE = 1032; val SPACE = Regex("\\s+") }
}
