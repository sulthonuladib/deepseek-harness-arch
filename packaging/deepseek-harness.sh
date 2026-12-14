#!/bin/sh
# Launcher for the system-installed DeepSeek Harness desktop application.
#
# The application is a bundled Electron build, so this repeats the one runtime
# adaptation the AppImage made for it: Chromium builds its sandbox from unprivileged
# user namespaces, and when the kernel refuses that probe Electron must start with
# the sandbox disabled instead of a setuid chrome-sandbox helper. Everything else in
# the AppRun script — bundling X11 and indicator libraries, desktop integration —
# belongs to the AppImage and is replaced by the system equivalents this package
# depends on.
set -eu

APPDIR=/opt/deepseek-harness-bin

if unshare -Ur true >/dev/null 2>&1; then
  exec "$APPDIR/deepseek-harness" "$@"
fi

exec "$APPDIR/deepseek-harness" --no-sandbox "$@"
