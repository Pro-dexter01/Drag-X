package com.dragx.devicebridge

import android.opengl.EGL14
import android.opengl.GLES20
import android.opengl.EGLConfig
import android.opengl.EGLContext
import android.opengl.EGLDisplay
import android.opengl.EGLSurface
import org.json.JSONObject

object GpuProbe {
  fun collect(): JSONObject {
    var display: EGLDisplay? = null
    var context: EGLContext? = null
    var surface: EGLSurface? = null
    return try {
      display = EGL14.eglGetDisplay(EGL14.EGL_DEFAULT_DISPLAY)
      if (display == EGL14.EGL_NO_DISPLAY) return JSONObject()
      val version = IntArray(2)
      if (!EGL14.eglInitialize(display, version, 0, version, 1)) return JSONObject()
      val attribs = intArrayOf(
        EGL14.EGL_RENDERABLE_TYPE, EGL14.EGL_OPENGL_ES2_BIT,
        EGL14.EGL_SURFACE_TYPE, EGL14.EGL_PBUFFER_BIT,
        EGL14.EGL_RED_SIZE, 8, EGL14.EGL_GREEN_SIZE, 8,
        EGL14.EGL_BLUE_SIZE, 8, EGL14.EGL_NONE
      )
      val configs = arrayOfNulls<EGLConfig>(1)
      val count = IntArray(1)
      if (!EGL14.eglChooseConfig(display, attribs, 0, configs, 0, 1, count, 0) || count[0] == 0) return JSONObject()
      val ctxAttribs = intArrayOf(EGL14.EGL_CONTEXT_CLIENT_VERSION, 2, EGL14.EGL_NONE)
      context = EGL14.eglCreateContext(display, configs[0], EGL14.EGL_NO_CONTEXT, ctxAttribs, 0)
      if (context == EGL14.EGL_NO_CONTEXT) return JSONObject()
      val surfaceAttribs = intArrayOf(EGL14.EGL_WIDTH, 1, EGL14.EGL_HEIGHT, 1, EGL14.EGL_NONE)
      surface = EGL14.eglCreatePbufferSurface(display, configs[0], surfaceAttribs, 0)
      if (surface == EGL14.EGL_NO_SURFACE) return JSONObject()
      if (!EGL14.eglMakeCurrent(display, surface, surface, context)) return JSONObject()
      JSONObject()
        .put("renderer", GLES20.glGetString(GLES20.GL_RENDERER))
        .put("vendor", GLES20.glGetString(GLES20.GL_VENDOR))
        .put("glVersion", GLES20.glGetString(GLES20.GL_VERSION))
    } catch (_: Throwable) {
      JSONObject()
    } finally {
      runCatching { EGL14.eglMakeCurrent(display, EGL14.EGL_NO_SURFACE, EGL14.EGL_NO_SURFACE, EGL14.EGL_NO_CONTEXT) }
      runCatching { surface?.let { EGL14.eglDestroySurface(display, it) } }
      runCatching { context?.let { EGL14.eglDestroyContext(display, it) } }
      runCatching { display?.let { EGL14.eglTerminate(it) } }
    }
  }
}
