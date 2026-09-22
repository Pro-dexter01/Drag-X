plugins {
  id("com.android.application")
  id("org.jetbrains.kotlin.android")
}

android {
  namespace = "com.dragx.devicebridge"
  compileSdk = 35

  defaultConfig {
    applicationId = "com.dragx.devicebridge"
    minSdk = 29
    targetSdk = 35
    versionCode = 1
    versionName = "1.0.0"
  }
}

dependencies {
}
