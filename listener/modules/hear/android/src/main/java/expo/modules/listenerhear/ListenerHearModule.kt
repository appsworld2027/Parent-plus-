package expo.modules.listenerhear

import android.content.Context
import expo.modules.kotlin.exception.CodedException
import expo.modules.kotlin.functions.Coroutine
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition
import expo.modules.listenerhear.core.Refusal
import expo.modules.listenerhear.core.plain
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext

private class HearException(message: String) : CodedException("ERR_LISTENER_HEAR", message, null)

/** `Hearing` of listener/core/types.ts for Android. The marks for doubtful words are put on in index.ts. */
class ListenerHearModule : Module() {
  private val context: Context get() = appContext.reactContext?.applicationContext ?: throw HearException("The app is closing.")
  private val listener = Hearings.Listener { id, engine, u, final -> sendEvent("onUtterance", mapOf("classId" to id, "engine" to engine, "utterance" to u.json().plain(), "final" to final)) }

  override fun definition() = ModuleDefinition {
    Name("ListenerHear")
    Events("onUtterance", "onDownload")
    OnCreate { Hearings.listeners.add(listener) }
    OnDestroy { Hearings.listeners.remove(listener) }

    AsyncFunction("abilities") Coroutine { -> io { Engines.all(it).map { a -> a.map() } } }
    AsyncFunction("download") Coroutine { engine: String -> io { Hearings.download(it, engine) { part -> sendEvent("onDownload", mapOf("engine" to engine, "part" to part?.toDouble())) } } }
    AsyncFunction("live") Coroutine { id: String, engine: String, names: List<String>, language: String -> io { Hearings.live(it, id, engine, names, language) } }
    AsyncFunction("stopLive") Coroutine { -> io { Hearings.stopLive() } }
    AsyncFunction("run") Coroutine { id: String, engine: String, from: Double, to: Double, names: List<String>, language: String -> io { Hearings.run(it, id, engine, from, to, names, language) } }
    AsyncFunction("cancel") Coroutine { -> io { Hearings.cancel() } }
    AsyncFunction("transcript") Coroutine { id: String, engine: String -> io { Hearings.transcript(it, id, engine) } }
  }

  /** Only our own plain sentences go out: another error's text could carry a path or a word. */
  private suspend fun <T> io(f: (Context) -> T): T { val c = context; return withContext(Dispatchers.IO) { try { f(c) } catch (e: Refusal) { throw HearException(e.message!!) } catch (_: Throwable) { throw HearException("This did not work on this phone") } } }
}
