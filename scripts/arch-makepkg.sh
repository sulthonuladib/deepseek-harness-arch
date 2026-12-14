#!/usr/bin/env bash
# Build the pacman package from one AppImage inside the official Arch Linux image.
#
# Runs as root inside `archlinux:base-devel`; makepkg itself runs as an unprivileged
# user because it refuses to build as root. Environment: WORK (.pkgbuild staging
# directory), DIST (output directory), IMAGE_SHA256SUM (the AppImage to package).
set -euo pipefail

: "${WORK:?}" "${DIST:?}"

echo "::group::Synchronize the Arch package database"
pacman -Syu --noconfirm --needed base-devel
echo "::endgroup::"

# Dependency names are part of the deliverable, so resolve them here: a renamed or
# removed package fails this run instead of an install on a user's machine.
# shellcheck disable=SC1091
source "$WORK/PKGBUILD"
echo "::group::Install declared runtime dependencies"
pacman -S --noconfirm --needed --asdeps "${depends[@]}"
echo "::endgroup::"

id -u builder >/dev/null 2>&1 || useradd -m builder
chown -R builder "$WORK"
mkdir -p "$DIST"
chown builder "$DIST"

echo "::group::makepkg"
su builder -s /bin/bash -c "
  set -euo pipefail
  cd '$WORK'
  SRCDEST='$WORK/SRCDEST' PKGDEST='$DIST' makepkg --force --nocheck --nodeps
  SRCDEST='$WORK/SRCDEST' makepkg --printsrcinfo > '$DIST/.SRCINFO'
"
echo "::endgroup::"

package=$(find "$DIST" -maxdepth 1 -name '*.pkg.tar.zst' -type f -print -quit)
if [[ -z "$package" ]]; then
  echo "makepkg produced no package in $DIST" >&2
  exit 1
fi

echo "::group::Verify the package record"
pacman -Qkp "$package"
echo "::endgroup::"

# Advisory until a release has been installed on a real Arch machine: report shared
# libraries the bundled Electron binary needs but this build did not declare.
echo "::group::Unresolved shared libraries in the packaged binary (advisory)"
root=$(mktemp -d)
bsdtar -xf "$package" -C "$root"
if ldd "$root/opt/deepseek-harness-bin/deepseek-harness" 2>/dev/null | grep -q 'not found'; then
  ldd "$root/opt/deepseek-harness-bin/deepseek-harness" | grep 'not found' || true
  echo "::warning::the packaged Electron binary reports unresolved shared libraries; extend depends"
else
  echo 'every shared library resolves against the declared dependencies'
fi
rm -rf "$root"
echo "::endgroup::"

chmod -R a+rX "$DIST" "$(dirname "$package")"
echo "built $package"
