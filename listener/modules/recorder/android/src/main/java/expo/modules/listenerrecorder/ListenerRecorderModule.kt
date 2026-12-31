package expo.modules.listenerrecorder

import android.Manifest
import android.content.Context
import android.content.Intent
import android.os.Build
import android.os.Bundle
import android.os.SystemClock
import androidx.core.content.ContextCompat
import expo.modules.interfaces.permissions.PermissionsStatus
import expo.modules.kotlin.Promise
import expo.modules.kotlin.exception.CodedException
import expo.modules.kotlin.functions.Coroutine
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition
import kotlinx.coroutines.CompletableDeferred
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import kotlinx.coroutines.withTimeoutOrNull

private class RecorderException(message: String) : CodedException("ERR_LISTENER_RECORDER", message, null)

class ListenerRecorderModule : Module() {
  private val context: Context get() = appContext.reactContext?.applicationContext ?: throw RecorderException("The app is closing.")
  private val store get() = Recordings.store(context)
  private val player by lazy { Player(context) { at, playing -> sendEvent("play", Bundle().apply { putDouble("at", at); putBoolean("playing", playing) }) } }
  @Volatile private var front = true
  private var told = 0L; private var last: String? = null

  private val onNow = { s: Status ->
    val t = SystemClock.elapsedRealtime()
    // Nobody looks at the level behind a locked screen: there only a change is told, and a sign of life now and then.
    if (s.state != last || t - told >= (if (front) 250 else 10_000)) { told = t; last = s.state; sendEvent("status", bundle(s)) }
  }

  override fun definition() = ModuleDefinition {
    Name("ListenerRecorder")
    Events("status", "play")
    OnCreate { Now.listeners.add(onNow) }
    OnDestroy { Now.listeners.remove(onNow); runCatching { player.stop() } }
    OnActivityEntersForeground { front = true }
    OnActivityEntersBackground { front = false }

    AsyncFunction("permission") { promise: Promise -> permissions().getPermissions({ promise.resolve(word(it[Manifest.permission.RECORD_AUDIO])) }, Manifest.permission.RECORD_AUDIO) }
    AsyncFunction("ask") { promise: Promise ->
      val want = listOfNotNull(Manifest.permission.RECORD_AUDIO, if (Build.VERSION.SDK_INT >= 33) Manifest.permission.POST_NOTIFICATIONS else null).toTypedArray()
      if (permissions().hasGrantedPermissions(Manifest.permission.RECORD_AUDIO)) promise.resolve("granted")
      else permissions().askForPermissions({ promise.resolve(word(it[Manifest.permission.RECORD_AUDIO])) }, *want)
    }

    AsyncFunction("start") Coroutine { id: String ->
      store.dir(id) // a wrong id is refused here
      if (Recordings.running == id) return@Coroutine
      if (Recordings.running != null) throw RecorderException("Another class is being recorded. Stop it first.")
      if (!permissions().hasGrantedPermissions(Manifest.permission.RECORD_AUDIO)) { Now.set(Status("stopped", id, reason = StopReason.REFUSED)); throw RecorderException("The microphone is not allowed.") }
      withContext(Dispatchers.IO) { player.stop(); Recordings.recover(context) }
      val before = Now.status
      val s = until({ it !== before && it.classId == id }, 20_000) { ContextCompat.startForegroundService(context, Intent(context, RecorderService::class.java).setAction(RecorderService.START).putExtra(RecorderService.CLASS, id)) }
      if (s == null || !s.live) throw RecorderException("Recording did not start: ${s?.reason?.word ?: "no answer"}.")
      withContext(Dispatchers.IO) { Recordings.forget(id) }
    }
    AsyncFunction("stop") Coroutine { -> if (Recordings.running != null) until({ Recordings.running == null }, 20_000) { Now.recorder?.ask(StopReason.ASKED) } ?: throw RecorderException("Recording did not stop."); Unit }
    AsyncFunction("status") Coroutine { -> withContext(Dispatchers.IO) { Recordings.recover(context).lastOrNull()?.let { RecorderService.tellCutOff(context, it) }; bundle(Now.status) } }
    AsyncFunction("recovered") Coroutine { -> io { Recordings.recover(context).also { found -> found.lastOrNull()?.let { RecorderService.tellCutOff(context, it) } } } }

    AsyncFunction("pieces") Coroutine { id: String -> io { Journal(store.dir(id)).pieces().map { Bundle().apply { putString("file", it.file); putDouble("from", seconds(it.first)); putDouble("to", seconds(it.end)); putBoolean("silenced", it.silenced) } } } }
    AsyncFunction("meters") Coroutine { id: String -> io { Meters(store.dir(id)).all().map { Bundle().apply { putDouble("at", it.at); putDouble("battery", it.battery); putBoolean("charging", it.charging); putString("heat", it.heat); putInt("memoryMb", it.memoryMb) } } } }
    AsyncFunction("cut") Coroutine { id: String, from: Double, to: Double -> io { val dir = store.dir(id); Wav.cut(dir, from, to, Recordings.end(dir)) { a, n, sink -> Recordings.read(dir, a, n, sink) } } }
    AsyncFunction("play") Coroutine { id: String, from: Double, to: Double? -> io { if (Recordings.running != null) throw RecorderException("Not while a class is recorded: the microphone would hear it."); player.play(id, from, to) } }
    AsyncFunction("pause") Coroutine { -> io { player.stop() } }
    AsyncFunction("read") Coroutine { id: String, name: String -> io { store.read(id, name) } }
    AsyncFunction("write") Coroutine { id: String, name: String, text: String -> io { store.write(id, name, text) } }
    AsyncFunction("bytes") Coroutine { id: String, name: String -> io { store.bytes(id, name) } }
    AsyncFunction("drop") Coroutine { id: String, name: String -> io { store.drop(id, name) } }
    AsyncFunction("classes") Coroutine { -> io { store.classes() } }
    AsyncFunction("remove") Coroutine { id: String -> io { free(id); player.stop(); store.remove(id); Recordings.forget(id); Recordings.deleted(context); if (Now.status.classId == id) Now.set(Status()) } }
    AsyncFunction("removeAll") Coroutine { -> io { free(null); player.stop(); store.removeAll(); Recordings.forget(null); Recordings.deleted(context); Now.set(Status()) } }
  }

  private fun permissions() = appContext.permissions ?: throw RecorderException("The phone's permissions cannot be read.")
  private fun word(r: expo.modules.interfaces.permissions.PermissionsResponse?) = when { r?.status == PermissionsStatus.GRANTED -> "granted"; r != null && r.status == PermissionsStatus.DENIED && !r.canAskAgain -> "blocked"; else -> "refused" }
  private fun free(id: String?) { val r = Recordings.running; if (r != null && (id == null || id == r)) throw RecorderException("This class is being recorded. Stop it first.") }
  private suspend fun <T> io(f: () -> T): T = withContext(Dispatchers.IO) { try { f() } catch (e: CodedException) { throw e } catch (e: Exception) { throw RecorderException(e.message ?: "This did not work.") } }
  private fun bundle(s: Status) = Bundle().apply { putString("state", s.state); putString("classId", s.classId); putDouble("seconds", s.seconds); putDouble("missing", s.missing); putDouble("level", s.level); putString("reason", s.reason?.word) }

  /** Does `act` and waits for the status that answers it. */
  private suspend fun until(good: (Status) -> Boolean, ms: Long, act: () -> Unit): Status? {
    val got = CompletableDeferred<Status>(); val l = { s: Status -> if (good(s)) got.complete(s); Unit }; Now.listeners.add(l)
    try { act(); if (good(Now.status)) got.complete(Now.status); return withTimeoutOrNull(ms) { got.await() } } catch (e: IllegalStateException) { throw RecorderException("The phone does not let the recorder start now.") } finally { Now.listeners.remove(l) }
  }
}
