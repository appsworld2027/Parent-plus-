package expo.modules.listenerrecorder

import android.app.Service
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.content.IntentFilter
import android.content.pm.ServiceInfo
import android.os.Build
import android.os.IBinder
import android.os.PowerManager
import android.os.Process
import android.os.StatFs
import android.os.SystemClock
import androidx.core.app.ServiceCompat
import androidx.core.content.ContextCompat
import java.util.concurrent.CopyOnWriteArrayList
import java.util.concurrent.Executors
import java.util.concurrent.TimeUnit
import kotlin.concurrent.thread

data class Status(val state: String = "idle", val classId: String? = null, val seconds: Double = 0.0, val missing: Double = 0.0, val level: Double = 0.0, val reason: StopReason? = null) {
  val live get() = state == "recording" || state == "silenced"
}

/** How the recorder stands, for the whole process: it outlives every screen. */
internal object Now {
  @Volatile var status = Status(); private set
  @Volatile var recorder: ClassRecorder? = null
  val listeners = CopyOnWriteArrayList<(Status) -> Unit>()
  fun set(s: Status) { status = s; listeners.forEach { runCatching { it(s) } } }
}

/** Records in the foreground, so it goes on with the screen locked and in other apps. */
class RecorderService : Service() {
  override fun onBind(intent: Intent?): IBinder? = null

  override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
    when (intent?.action) {
      START -> begin(intent.getStringExtra(CLASS)!!)
      STOP -> Now.recorder?.ask(StopReason.ASKED) ?: idle()
      // The phone killed the app and gives the service back without its microphone: only a tap may open that again.
      else -> if (Recordings.running == null) thread(name = "listener-recover") { runCatching { val found = Recordings.recover(this); if (found.isNotEmpty()) { tellCutOff(this, found.last()); Notices.stopped(this, Now.status.reason ?: StopReason.KILLED) } }; idle() }
    }
    return if (Recordings.running != null) START_STICKY else START_NOT_STICKY
  }

  private fun idle() { if (Recordings.running == null) stopSelf() }

  private fun begin(id: String) {
    val test = TestSound.file(this); val since = System.currentTimeMillis()
    val mine = Recordings.claim(id)
    try { ServiceCompat.startForeground(this, Notices.RUNNING, Notices.running(this, since, false, test != null), if (Build.VERSION.SDK_INT >= 30) ServiceInfo.FOREGROUND_SERVICE_TYPE_MICROPHONE else 0) }
    catch (_: Exception) { if (mine) { Recordings.release(); Now.set(Status("stopped", id, reason = StopReason.REFUSED)); stopSelf() }; return }
    if (!mine) return
    Notices.clearStopped(this)
    val dir = Recordings.dir(this, id); var silenced = false
    val space = StatFs(filesDir.path); val look = { space.restat(filesDir.path); space.availableBytes }; var free = look(); var looked = SystemClock.elapsedRealtime()
    val recorder = ClassRecorder(id, dir, { Recordings.alone(); if (test != null) TestSound.open(this, test) else MicSource(this) }, { AacEncoder() },
      { val t = SystemClock.elapsedRealtime(); if (t - looked > 5_000) { looked = t; free = look() }; free },
      SystemClock::elapsedRealtime, SystemClock::sleep, { Phone.inCall(this) }, look) { p ->
      if (p.silenced != silenced) { silenced = p.silenced; Notices.show(this, Notices.running(this, since, silenced, test != null)) }
      Now.set(Status(if (p.silenced) "silenced" else "recording", id, p.seconds, p.missing, p.level))
    }
    Now.recorder = recorder
    thread(name = "listener-recorder") { record(id, recorder, Meters(dir)) }
  }

  private fun record(id: String, recorder: ClassRecorder, meters: Meters) {
    Process.setThreadPriority(Process.THREAD_PRIORITY_URGENT_AUDIO)
    val awake = getSystemService(PowerManager::class.java).newWakeLock(PowerManager.PARTIAL_WAKE_LOCK, "listener:recorder")
    val minute = Executors.newSingleThreadScheduledExecutor()
    val off = object : BroadcastReceiver() { override fun onReceive(c: Context, i: Intent) = recorder.ask(StopReason.KILLED) }
    val measure = { runCatching { Phone.meter(this, recorder.seconds).also { m -> meters.append(m); if (!m.charging && m.battery in 0.0..Recovery.EMPTY) recorder.ask(StopReason.BATTERY) } } }
    var reason = StopReason.ERROR
    try {
      @Suppress("WakelockTimeout") awake.acquire()
      ContextCompat.registerReceiver(this, off, IntentFilter(Intent.ACTION_SHUTDOWN), ContextCompat.RECEIVER_NOT_EXPORTED)
      minute.scheduleWithFixedDelay({ measure() }, 1, 60, TimeUnit.SECONDS)
      reason = recorder.run()
    } catch (_: Throwable) {} finally {
      runCatching { unregisterReceiver(off) }
      runCatching { minute.shutdown(); minute.awaitTermination(5, TimeUnit.SECONDS); if (recorder.seconds > 0) meters.append(Phone.meter(this, recorder.seconds)) }
      if (reason != StopReason.ASKED) Notices.stopped(this, reason)
      Now.recorder = null
      val last = Now.status
      ServiceCompat.stopForeground(this, ServiceCompat.STOP_FOREGROUND_REMOVE); stopSelf()
      Recordings.release() // only now may the next class begin: a stop never meets a start
      Now.set(Status("stopped", id, recorder.seconds, if (last.classId == id) last.missing else 0.0, 0.0, reason))
      if (awake.isHeld) awake.release()
    }
  }

  companion object {
    const val START = "expo.modules.listenerrecorder.START"
    const val STOP = "expo.modules.listenerrecorder.STOP"
    const val CLASS = "class"
    /** After a kill the status says which class stopped and why, until the next one starts. */
    fun tellCutOff(c: Context, id: String) { val l = Ledger.read(Recordings.dir(c, id)) ?: return; if (!Now.status.live && Now.status.state != "stopped") Now.set(Status("stopped", id, l.seconds, l.missing, 0.0, l.reason)) }
  }
}
