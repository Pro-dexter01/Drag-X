# Android and iPhone calibration upgrade

## What will change

- Add a clear two-option **Android / iPhone** switch above the device details, using the existing black, orange-gradient, and amber visual system.
- Keep the device model search server-side. A calibration will resolve the phone from verified/uploaded records first, then perform a live request to the configured device API, cache a successful profile, and clearly label the result as API, uploaded, verified, cached, or estimated.
- Make **Smallest width (DPI)** required for Android, with a numeric range and an explanation showing where to find the value. Switching to iPhone will clear and completely hide this field.
- Pass the selected OS through server validation and the engine. The server will reject Android calibration without a valid smallest-width value and will always discard a DPI value sent for iPhone.
- For Android values below 320, increase all six final sensitivity sliders proportionally, scaling from almost no increase near 320 to a maximum 15% increase at the minimum accepted value. Clamp every result to Free Fire's 1–200 range and record the adjustment in the result reasons.
- Keep the existing deterministic V2 score, hardware weighting, response tiers, A/B/C profiles, play-style and finger modifiers, weapon-test adjustments, learning data, and refinement behavior.
- Return OS-aware output: Android results include a **Suggested DPI** row; iPhone results contain no DPI field, hint, copied DPI text, or DPI-related explanation.
- Improve the device result summary so users can see the detected OS and data source without exposing the API key or raw provider payload.

## Technical details

- Extend the calibration input schema with `platform: ANDROID | IPHONE`; conditionally validate `smallestWidth` on the server.
- Add platform and optional suggested DPI to the engine input/result contract and saved calibration JSON.
- Apply the low-DPI multiplier after all existing additive modifiers, preserving determinism and the slider cap.
- Make device normalization select a useful matching device record from API search responses rather than accidentally mixing fields from unrelated records.
- Keep all API calls and credentials server-only, rate-limited, and logged with redacted failures.

## Verification

- Add focused engine checks for Android DPI 200, 319, 320+, clamping at 200, deterministic output, and iPhone ignoring injected DPI.
- Verify the Android/iPhone switch, required-field behavior, hidden iPhone DPI UI, conditional result row, copy output, and mobile layout in the running app.
- Run a real provider lookup using a rare model and confirm whether it returns API data, a cached/uploaded profile, or an explicit provider configuration/plan error.
