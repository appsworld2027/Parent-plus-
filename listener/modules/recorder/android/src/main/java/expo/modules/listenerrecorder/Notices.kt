package expo.modules.listenerrecorder

import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.Context
import android.content.Intent
import android.os.Build
import androidx.core.app.NotificationCompat

/** What the phone shows. Never a name, a class or a word that was said: the lock screen shows it to everyone. */
internal object Notices {
  const val RUNNING = 7_301
  private const val STOPPED = 7_302
  private const val QUIET = "listener-recording"
  private const val LOUD = "listener-stopped"
  private fun manager(c: Context) = c.getSystemService(NotificationManager::class.java)

  private fun builder(c: Context, channel: String): NotificationCompat.Builder {
    if (Build.VERSION.SDK_INT >= 26) manager(c).createNotificationChannels(listOf(
      NotificationChannel(QUIET, "Recording a class", NotificationManager.IMPORTANCE_LOW).apply { setShowBadge(false) },
      NotificationChannel(LOUD, "Recording stopped", NotificationManager.IMPORTANCE_HIGH)))
    val open = c.packageManager.getLaunchIntentForPackage(c.packageName)?.let { PendingIntent.getActivity(c, 0, it, PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT) }
    return NotificationCompat.Builder(c, channel).setSmallIcon(R.drawable.listener_microphone).setContentIntent(open).setVisibility(NotificationCompat.VISIBILITY_PUBLIC)
  }

  fun running(c: Context, since: Long, silenced: Boolean, testSound: Boolean): Notification = builder(c, QUIET)
    .setContentTitle(if (silenced) "Not hearing the class now" else "Recording the class")
    .setContentText(if (silenced) "A call or another app has the microphone. Recording goes on after it." else if (testSound) "Test build: a sound file stands in for the microphone." else "The sound stays on this phone.")
    .setOngoing(true).setOnlyAlertOnce(true).setCategory(NotificationCompat.CATEGORY_SERVICE).setForegroundServiceBehavior(NotificationCompat.FOREGROUND_SERVICE_IMMEDIATE)
    .setWhen(since).setShowWhen(true).setUsesChronometer(true)
    .addAction(0, "Stop", PendingIntent.getService(c, 1, Intent(c, RecorderService::class.java).setAction(RecorderService.STOP), PendingIntent.FLAG_IMMUTABLE)).build()

  fun show(c: Context, n: Notification) { runCatching { manager(c).notify(RUNNING, n) } }

  fun stopped(c: Context, reason: StopReason) {
    val why = when (reason) {
      StopReason.MICROPHONE_LOST -> "The microphone was lost."
      StopReason.PHONE_FULL -> "The phone is full."
      StopReason.BATTERY -> "The battery is almost empty."
      StopReason.REFUSED -> "The microphone is not allowed."
      else -> "The phone closed the app."
    }
    runCatching { manager(c).notify(STOPPED, builder(c, LOUD).setContentTitle("Recording stopped").setContentText("$why What was recorded is safe. Tap to continue.").setAutoCancel(true).setPriority(NotificationCompat.PRIORITY_HIGH).build()) }
  }
  fun clearStopped(c: Context) { runCatching { manager(c).cancel(STOPPED) } }
}
