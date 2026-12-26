<img src="v13/dist/logo.svg" alt="" width="53">

# Wingform

**Plan a high-wing RC plane from a sketch or a budget.** Wingform connects a 3D model, flight estimates and a parts list so you can compare designs before cutting foam or ordering electronics.

## Get the app

Open **Releases** on this repository and choose the file for your device.

| Platform | Download | Requirements |
| --- | --- | --- |
| Windows | `Wingform-1.3.exe` | x64 Windows 10 or 11 with Microsoft Edge WebView2 |
| Android | `Wingform-1.3.1.apk` | Android 8.0 or later with Android System WebView |

Version 1.3.1 fixes the Android startup page. Windows stays on 1.3. The Windows executable is unsigned. Verify the files against the release's `SHA256SUMS.txt` before installing.

## Try a design

Start in **Analyzer** with a 1,000 mm wingspan, 230 mm chord, 711 mm fuselage and 780 g all-up mass. Rotate the model and change one measurement at a time to see how it affects the estimates.

| Reference value | Result |
| --- | ---: |
| Wing area | 23 dm² |
| Wing loading | 33.9 g/dm² |
| Aspect ratio | 4.35 |
| Starting CG target, behind the wing leading edge | 57.5 mm |
| Estimated stall speed | 6.73 m/s |

The example uses a rectangular wing, air density of 1.225 kg/m³ and an assumed maximum lift coefficient of 1.2. The CG target begins at 25% of chord. Enter a measured balance point or individual component masses and positions to check your actual layout. Static thrust requires a measured value.

## Plan a build in rupees

1. Open **Budget** and enter the amount available, your maximum span and the payload.
2. Mark equipment you already have. Allow for delivery, taxes and a reserve.
3. Compare the suggested dimensions, airframe materials, motor, battery, ESC, radio and servos. Check the remaining balance and review any shortfall.
4. Transfer the design to **Analyzer** to inspect its geometry and warnings. Save it locally or print a report.

The native apps check selected Indian retailers for matching in-stock items priced in INR. Quotes expire after 30 minutes. Store layouts, availability and final checkout prices can change. You can enter a local quote or select **Use offline estimates**. Some supplies use editable allowances.

**Flight estimates have limits.** Wingform uses simplified trainer geometry and performance assumptions. It cannot certify flight safety. Verify the finished aircraft's structure, balance, controls and power system before flying.

## Run the interface locally

From the repository root, run the following command with Python 3.

```sh
python -m http.server 8000 --bind 127.0.0.1 --directory v13/dist
```

Open [localhost on port 8000](http://127.0.0.1:8000/). Select **Use offline estimates** in Budget. A static server has no native retailer bridge.

## Develop

Run `npm test` with Node.js 22 or newer. The tests use local examples and synthetic retailer data. Run `npm ci` followed by `npm run build` to generate both embedded interfaces. See [Build instructions](docs/BUILD.md) for native packaging.

| Path | Contents |
| --- | --- |
| [v13/dist](v13/dist) | Editable interface, 3D renderer, calculations and price parser |
| [mobile](mobile) | Android WebView host and resources |
| [win](win) | Windows WebView2 host and resources |
| [tests](tests) | Flight, budget and retailer checks |

The app uses [Inter](v13/dist/fonts/OFL.txt), [Lucide](v13/dist/lucide-license.txt) and the [WebView2 loader](licenses/webview2/LICENSE.txt). See the [third-party notices](licenses/webview2/NOTICE.txt).
