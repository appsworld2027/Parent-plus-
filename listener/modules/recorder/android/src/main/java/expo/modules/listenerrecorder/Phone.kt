package expo.modules.listenerrecorder

import android.content.Context
import android.content.Intent
import android.content.IntentFilter
import android.media.AudioManager
import android.os.BatteryManager
import android.os.Build
import android.os.Debug
import android.os.PowerManager

internal object Phone {
  fun meter(c: Context, at: Double): Meter {
    val b = c.registerReceiver(null, IntentFilter(Intent.ACTION_BATTERY_CHANGED))
    val level = b?.getIntExtra(BatteryManager.EXTRA_LEVEL, -1) ?: -1; val scale = b?.getIntExtra(BatteryManager.EXTRA_SCALE, -1) ?: -1
    return Meter(at, if (level >= 0 && scale > 0) level * 100.0 / scale else -1.0, (b?.getIntExtra(BatteryManager.EXTRA_PLUGGED, 0) ?: 0) != 0, heat(c), (Debug.getPss() / 1_024).toInt())
  }
  private fun heat(c: Context): String = if (Build.VERSION.SDK_INT < 29) "unknown" else when (c.getSystemService(PowerManager::class.java).currentThermalStatus) {
    PowerManager.THERMAL_STATUS_NONE -> "none"; PowerManager.THERMAL_STATUS_LIGHT -> "light"; PowerManager.THERMAL_STATUS_MODERATE -> "moderate"; PowerManager.THERMAL_STATUS_SEVERE -> "severe"
    PowerManager.THERMAL_STATUS_CRITICAL, PowerManager.THERMAL_STATUS_EMERGENCY, PowerManager.THERMAL_STATUS_SHUTDOWN -> "critical"; else -> "unknown" }
  fun inCall(c: Context): Boolean = c.getSystemService(AudioManager::class.java).mode.let { it == AudioManager.MODE_IN_CALL || it == AudioManager.MODE_IN_COMMUNICATION || it == AudioManager.MODE_RINGTONE }
}
