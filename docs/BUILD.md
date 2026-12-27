# Building Wingform

Both native hosts embed the interface and load it locally. Run the commands from the root of the repository in Linux or WSL. Use Node.js 22 or newer with npm.

```sh
npm ci
npm test
npm run build
```

The bundler generates `win/index.html` and `mobile/assets/index.html`. Edit the modules in `src/` and rebuild to change the interface.

## Windows x64

Put Zig 0.13.0 on your PATH and install curl, unzip and sha256sum. Run `bash win/build.sh`. The script downloads Microsoft.Web.WebView2 1.0.2903.40 from NuGet, checks its SHA-256 digest, then compiles the program and embeds the loader and interface. The output is `releases/Wingform-1.4.exe`.

## Android

Use JDK 17 or 21, zip, Android SDK Platform 35 and Android SDK Build Tools 35.0.0 for Linux. Set `ANDROID_HOME` to your Android SDK directory and put the JDK tools on PATH. To use the Eclipse compiler instead of javac, set `ECJ_JAR` to its absolute path.

Run `bash mobile/build.sh`. The script produces `releases/Wingform-local.apk` with a local debug certificate and checks its signature and alignment. Use a separate emulator or test device for this build. It cannot update an installed release signed with another key.

The private release key is excluded. Keep signing keys outside version control. Use your own release signing process for distribution.

## Retailer bridge

The app asks its host for a numbered price route. The native hosts map each number to a fixed retailer URL. If you change the product list, keep `src/retail.js`, `win/stores.h` and the Android activity in sync. Never replace these routes with an arbitrary URL proxy.
