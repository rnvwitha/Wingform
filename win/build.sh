#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
mkdir -p work/webview2 releases
version=1.0.2903.40
pkg=work/webview2.zip
if [[ ! -f "$pkg" ]]; then
  curl -fsSL "https://api.nuget.org/v3-flatcontainer/microsoft.web.webview2/$version/microsoft.web.webview2.$version.nupkg" -o "$pkg"
fi
echo "ef128016dd1e51c59178c827ed5b8aa3322c57afa8675d930f8109505542ad74  $pkg" | sha256sum -c -
unzip -oq "$pkg" -d work/webview2
npm run build
(cd win && zig rc /fo ../work/Wingform.res wingform.rc)
zig cc -target x86_64-windows-gnu -Os -DNOMINMAX -DUNICODE -D_UNICODE \
  -Iwin -Iwork/webview2/build/native/include -fms-extensions -fno-exceptions \
  -fno-rtti -std=c++17 -fstack-protector-strong win/Wingform.cpp work/Wingform.res \
  -lwinhttp -luser32 -lshell32 -lole32 -loleaut32 -lshlwapi -ladvapi32 -lversion -lgdi32 \
  -Wl,--subsystem,windows -s -o releases/Wingform-1.7.exe
