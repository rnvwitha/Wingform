<img src="src/logo.svg" alt="" width="53">

# Wingform

**Plan a rectangular-wing RC plane from a sketch or a budget.** Wingform connects a 3D model, flight estimates and a parts list so you can compare designs before cutting foam or ordering electronics.

## Get the app

Open **Releases** on this repository and choose the file for your device.

| Platform | Download | Requirements |
| --- | --- | --- |
| Windows | `Wingform-1.7.exe` | x64 Windows 10 or 11 with Microsoft Edge WebView2 |
| Android | `Wingform-1.7.apk` | Android 8.0 or later with Android System WebView |

Version 1.7 shows an estimate immediately and keeps the design visible if price checks fail. The Windows executable is unsigned. Verify the files against the release's `SHA256SUMS.txt` before installing.

## Maximize golf-ball capacity

Choose **Budget → Max golf balls → 5 layouts** to compare single-motor wide-body, twin-boom, biplane, tandem and flying-wing concepts. The model estimates capacity in whole 45 g balls. Adjust the comparison target, review a lower-power scenario, recheck measurements and print a dedicated design report. The 36-ball reference has no effect on ranking. The model cannot verify flight or strength.

See [layout assumptions and equations](docs/LAYOUTS.md). Select **Classic 3** to use the [previous cargo search](docs/PAYLOAD.md).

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

1. Open **Budget** and enter the amount available. Leave **Max wingspan** blank, enter a ceiling or choose **Exact span**. Use **Use analyzer wing** to match an existing layout.
2. Mark equipment you already have. Allow for delivery, taxes and a reserve.
3. Compare **AI match**, **Closest cost** and **Spend less** when available. Review dimensions, materials, motor, battery, ESC, radio and servos. If nothing fits, the planner shows the shortfall and disables loading.
4. Transfer the design to **Analyzer** to inspect its geometry and warnings. Save it locally or print a report.

Open **Power checks** for electrical margins and **Compare motor options** for alternatives. Under **Motor, payload & shipping**, enable **Only motors with published test data** to exclude provisional pairings. See [motor sources, screening assumptions and limits](docs/COMPATIBILITY.md).

Open **Why this build** and choose **Prefer builds like this** to teach the local model. **Reset preferences** restores the original weights. See [How the ranking works](docs/RECOMMENDER.md).

For individual Depron sheets, open **All prices → Edit prices** and enter your quote for a single 1,000 × 500 × 5 mm sheet. The planner compares the required number of sheets against the five-sheet pack. When a full pack puts a build over budget, the planner can also show a local per-sheet estimate. Verify the price and availability before buying.

The native apps check selected Indian retailers for matching in-stock items priced in INR. Quotes expire after 30 minutes. Store layouts, availability and final checkout prices can change. You can enter a local quote or select **Use offline estimates**. Some supplies use editable allowances.

**Flight estimates have limits.** Wingform uses simplified trainer geometry and performance assumptions. It cannot certify flight safety. Verify the finished aircraft's structure, balance, controls and power system before flying.

## Run the interface locally

From the repository root, run the following command with Python 3.

```sh
python -m http.server 8000 --bind 127.0.0.1 --directory src
```

Open [localhost on port 8000](http://127.0.0.1:8000/). Select **Use offline estimates** in Budget. A static server has no native retailer bridge.

## Develop

Run `npm test` with Node.js 22 or newer. The tests use local examples and synthetic retailer data. Run `npm ci` followed by `npm run build` to generate both embedded interfaces. See [Build instructions](docs/BUILD.md) for native packaging.

| Path | Contents |
| --- | --- |
| [src](src) | Editable interface, 3D renderer, calculations and price parser |
| [mobile](mobile) | Android WebView host and resources |
| [win](win) | Windows WebView2 host and resources |
| [tests](tests) | Flight, budget and retailer checks |

The app uses [Inter](src/fonts/OFL.txt), [Lucide](src/lucide-license.txt) and the [WebView2 loader](licenses/webview2/LICENSE.txt). See the [third-party notices](licenses/webview2/NOTICE.txt).
