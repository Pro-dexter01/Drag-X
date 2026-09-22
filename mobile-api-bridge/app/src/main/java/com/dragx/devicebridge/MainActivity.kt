package com.dragx.devicebridge

import android.app.Activity
import android.content.Intent
import android.net.Uri
import android.os.Bundle
import android.widget.LinearLayout
import android.widget.TextView
import java.net.HttpURLConnection
import java.net.URL
import java.net.URLEncoder
import java.nio.charset.StandardCharsets
import org.json.JSONObject

class MainActivity : Activity() {
  private lateinit var status: TextView

  override fun onCreate(savedInstanceState: Bundle?) {
    super.onCreate(savedInstanceState)
    status = TextView(this).apply {
      text = "DRAG X MOBILE API\n\nOpen a calibration session from the Drag X website."
      textSize = 18f
      setPadding(40, 80, 40, 40)
    }
    setContentView(LinearLayout(this).apply { orientation = LinearLayout.VERTICAL; addView(status) })
    handleIntent(intent)
  }

  override fun onNewIntent(intent: Intent) {
    super.onNewIntent(intent)
    setIntent(intent)
    handleIntent(intent)
  }

  private fun handleIntent(intent: Intent?) {
    val uri: Uri = intent?.data ?: return
    if (uri.scheme != "dragx" || uri.host != "connect") return
    val token = uri.getQueryParameter("token") ?: return fail("Missing bridge token.")
    val endpoint = uri.getQueryParameter("endpoint") ?: return fail("Missing backend endpoint.")
    status.text = "DRAG X MOBILE API\n\nCollecting device data…"
    Thread {
      val profile = DeviceCollector.collect(this)
      val ok = post(endpoint, token, profile)
      runOnUiThread {
        status.text = if (ok) {
          "DRAG X MOBILE API\n\nDevice data sent successfully. Return to Drag X."
        } else {
          "DRAG X MOBILE API\n\nCould not send device data. Return to Drag X and retry."
        }
      }
    }.start()
  }

  private fun post(endpoint: String, token: String, profile: JSONObject): Boolean {
    return try {
      val connection = (URL(endpoint).openConnection() as HttpURLConnection).apply {
        requestMethod = "POST"
        connectTimeout = 15000
        readTimeout = 15000
        doOutput = true
        setRequestProperty("Content-Type", "application/json")
        setRequestProperty("Accept", "application/json")
      }
      val body = JSONObject().put("token", token).put("profile", profile).toString()
      connection.outputStream.use { it.write(body.toByteArray(StandardCharsets.UTF_8)) }
      val code = connection.responseCode
      connection.disconnect()
      code in 200..299
    } catch (_: Throwable) {
      false
    }
  }

  private fun fail(message: String) {
    status.text = "DRAG X MOBILE API\n\n$message"
  }
}
