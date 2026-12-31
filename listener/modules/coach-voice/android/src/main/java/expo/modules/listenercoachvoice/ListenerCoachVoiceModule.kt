package expo.modules.listenercoachvoice

import android.content.Context
import expo.modules.kotlin.exception.CodedException
import expo.modules.kotlin.functions.Coroutine
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition
import expo.modules.listenercoachvoice.core.Refusal
import kotlin.concurrent.thread
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext

private class VoiceException(message: String) : CodedException("ERR_LISTENER_COACH_VOICE", message, null)

/** `CoachVoice` of listener/core/types.ts for Android. */
class ListenerCoachVoiceModule : Module() {
  private val context: Context get() = appContext.reactContext?.applicationContext ?: throw VoiceException("The app is closing.")

  override fun definition() = ModuleDefinition {
    Name("ListenerCoachVoice")
    Events("onDownload")
    OnCreate { CoachVoices.left(); appContext.reactContext?.applicationContext?.let { c -> thread(name = "listener-voice-tidy") { runCatching { CoachVoices.leave(c) } } } }

    AsyncFunction("state") Coroutine { -> io { CoachVoices.state(it) } }
    AsyncFunction("download") Coroutine { -> io { CoachVoices.download(it) { part -> sendEvent("onDownload", mapOf("part" to part)) } } }
    AsyncFunction("enrol") Coroutine { sentence: Int -> val turn = CoachVoices.turn(); io { CoachVoices.enrol(it, sentence, turn) } }
    AsyncFunction("leave") Coroutine { -> CoachVoices.left(); io { CoachVoices.leave(it) } }
    AsyncFunction("mark") Coroutine { id: String, from: List<Double>, to: List<Double> -> io { CoachVoices.mark(it, id, from, to) } }
    AsyncFunction("remove") Coroutine { -> io { CoachVoices.remove(it) } }
  }

  /** Only our own plain sentences go out: another error's text could carry a path. */
  private suspend fun <T> io(f: (Context) -> T): T { val c = context; return withContext(Dispatchers.IO) { try { f(c) } catch (e: Refusal) { throw VoiceException(e.message!!) } catch (_: Throwable) { throw VoiceException("This did not work on this phone.") } } }
}
