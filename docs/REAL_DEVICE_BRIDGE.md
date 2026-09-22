# DRAG X real device bridge

## Runtime flow

PHONE
→ Drag X Mobile API companion
→ /api/device-bridge
→ raw telemetry stored server-side
→ normalizer
→ interpreted device/display/performance profile
→ calibration engine
→ Free Fire sensitivity

The Android companion is a bridge only. It does not contain the sensitivity algorithm and it does not need the GFX Overdrive APK at runtime.

## Raw vs interpreted data

Raw telemetry contains Android-exposed facts such as:

- manufacturer/model/build information
- Android release and SDK
- supported ABIs and CPU information that the app can read
- total/available RAM
- GPU renderer/vendor/OpenGL version where exposed
- physical display pixels
- density/DPI
- current and supported refresh-rate modes
- Android thermal status/headroom where supported
- capability flags for unavailable signals

The server normalizer converts those facts to the stable Drag X DeviceProfile. Unsupported values remain null.

## Bridge security

1. The website creates a short-lived one-time bridge token after validating the existing calibration access-key session.
2. The website launches dragx://connect?... .
3. The Android app POSTs the raw profile to /api/device-bridge.
4. The server stores raw telemetry privately and exposes only the normalized profile back to the browser.
5. The token expires after five minutes.

No Mobile API provider key is placed in the Android app.

## GFX Overdrive relationship

GFX Overdrive 0.1 remains a reference/teacher APK, not a runtime dependency. Static inspection exposed concepts around refresh-rate modes, touch/pointer settings, FPS selection and thermal state. Drag X models the safe observable concepts instead of copying optimization commands or relying on the APK.

## Important limitation

Android does not expose every gaming signal to ordinary apps. Touch sampling rate, another game's internal FPS/game-mode state, and some OEM performance/headroom information may be unavailable. The bridge reports those as unsupported instead of inventing values.
