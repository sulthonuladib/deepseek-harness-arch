#!/bin/sh
# Launcher for the system-installed DeepSeek Harness desktop application.
#
# electron-builder's AppRun probes whether the kernel allows an unprivileged user
# namespace and adds --no-sandbox when it does not, which is what lets the bundled
# Chromium sandbox work without a setuid helper. Keep routing through it while it is
# present, and repeat the probe when a packaging change drops it.
set -eu

APPDIR=/opt/deepseek-harness-bin
export APPDIR

if [ -x "$APPDIR/AppRun" ]; then
  exec "$APPDIR/AppRun" "$@"
fi

if unshare -Ur true >/dev/null 2>&1; then
  exec "$APPDIR/deepseek-harness" "$@"
fi

exec "$APPDIR/deepseek-harness" --no-sandbox "$@"
