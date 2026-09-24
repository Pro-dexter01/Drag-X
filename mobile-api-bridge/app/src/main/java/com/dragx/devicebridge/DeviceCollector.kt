package com.dragx.devicebridge

import android.app.ActivityManager
import android.content.Context
import android.hardware.display.DisplayManager
import android.os.Build
import android.os.PowerManager
import android.view.Display
import org.json.JSONArray
import org.json.JSONObject
import java.io.File

object DeviceCollector {
  fun collect(context: Context): JSONObject {
    val am = context.getSystemService(ActivityManager::class.java)
    val pm = context.getSystemService(PowerManager::class.java)
    val dm = context.getSystemService(DisplayManager::class.java)
    val display = dm?.getDisplay(Display.DEFAULT_DISPLAY)

    val memory = ActivityManager.MemoryInfo().also { am?.getMemoryInfo(it) }
    val modes = display?.supportedModes?.map { it.refreshRate.toDouble() }?.distinct()?.sorted() ?: emptyList()
    val currentMode = display?.mode
    val metrics = context.resources.displayMetrics
    val currentWidth = display?.width ?: metrics.widthPixels
    val currentHeight = display?.height ?: metrics.heightPixels
    // The highest-area supported display mode is the best public Android signal for
    // the device native/main panel resolution. Current width/height remains the
    // active (possibly edited/downscaled) display state.
    val nativeMode = display?.supportedModes?.maxWithOrNull(compareBy<Display.Mode> { it.physicalWidth.toLong() * it.physicalHeight.toLong() })
    val nativeWidth = nativeMode?.physicalWidth ?: currentWidth
    val nativeHeight = nativeMode?.physicalHeight ?: currentHeight

    val thermalStatus = if (Build.VERSION.SDK_INT >= 29) pm?.currentThermalStatus else null
    val thermalName = thermalStatus?.let {
      when (it) {
        PowerManager.THERMAL_STATUS_NONE -> "NONE"
        PowerManager.THERMAL_STATUS_LIGHT -> "LIGHT"
        PowerManager.THERMAL_STATUS_MODERATE -> "MODERATE"
        PowerManager.THERMAL_STATUS_SEVERE -> "SEVERE"
        PowerManager.THERMAL_STATUS_CRITICAL -> "CRITICAL"
        PowerManager.THERMAL_STATUS_EMERGENCY -> "EMERGENCY"
        PowerManager.THERMAL_STATUS_SHUTDOWN -> "SHUTDOWN"
        else -> "UNKNOWN"
      }
    }

    val headroomRaw = if (Build.VERSION.SDK_INT >= 30) {
      runCatching { pm?.getThermalHeadroom(10) }.getOrNull()
    } else null
    val headroom = headroomRaw?.takeIf { it.isFinite() }

    val cpuInfo = runCatching {
      File("/proc/cpuinfo").readText().take(12000)
    }.getOrNull()

    val abis = Build.SUPPORTED_ABIS.toList()

    val root = JSONObject()
      .put("schemaVersion", 1)
      .put("collectedAt", System.currentTimeMillis().toString())

    root.put("device", JSONObject()
      .put("manufacturer", Build.MANUFACTURER)
      .put("model", Build.MODEL)
      .put("brand", Build.BRAND)
      .put("androidVersion", Build.VERSION.RELEASE)
      .put("sdkInt", Build.VERSION.SDK_INT)
      .put("buildFingerprint", Build.FINGERPRINT)
      .put("supportedAbis", JSONArray(abis))
    )

    root.put("memory", JSONObject()
      .put("totalRamBytes", memory.totalMem)
      .put("availableRamBytes", memory.availMem)
      .put("lowMemory", memory.lowMemory)
    )

    root.put("cpu", JSONObject()
      .put("hardware", Build.HARDWARE)
      .put("cores", Runtime.getRuntime().availableProcessors())
      .put("supportedAbis", JSONArray(abis))
      .put("cpuInfo", cpuInfo)
    )

    val gpu = GpuProbe.collect()
    root.put("gpu", gpu)

    root.put("display", JSONObject()
      .put("widthPx", currentWidth)
      .put("heightPx", currentHeight)
      .put("nativeWidthPx", nativeWidth)
      .put("nativeHeightPx", nativeHeight)
      .put("nativeSource", if (nativeMode != null) "SUPPORTED_DISPLAY_MODE_MAX_AREA" else "CURRENT_DISPLAY_FALLBACK")
      .put("densityDpi", metrics.densityDpi)
      .put("density", metrics.density)
      .put("refreshRateHz", currentMode?.refreshRate ?: display?.refreshRate ?: 0.0)
      .put("supportedRefreshRatesHz", JSONArray(modes))
      .put("smallestScreenWidthDp", context.resources.configuration.smallestScreenWidthDp)
      .put("pixelRatio", metrics.density.toDouble())
    )

    root.put("performance", JSONObject()
      .put("thermalStatus", thermalStatus)
      .put("thermalStatusName", thermalName)
      .put("thermalHeadroom", headroom)
      .put("sustainedPerformanceMode", if (Build.VERSION.SDK_INT >= 24) pm?.isSustainedPerformanceModeSupported else null)
      .put("appRequestedGameMode", null)
    )

    root.put("capabilities", JSONObject()
      .put("displayRefreshModes", display != null)
      .put("thermalStatus", Build.VERSION.SDK_INT >= 29)
      .put("thermalHeadroom", Build.VERSION.SDK_INT >= 30)
      .put("sustainedPerformanceMode", Build.VERSION.SDK_INT >= 24)
      .put("gameModeForTargetGame", false)
      .put("touchSamplingRate", false)
    )

    return root
  }
}
