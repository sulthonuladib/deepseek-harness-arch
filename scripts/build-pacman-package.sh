#!/usr/bin/env bash
# Render the release PKGBUILD, build the pacman package in an Arch Linux container and
# leave the installable package plus PKGBUILD, .SRCINFO and its sources in DIST.
#
# Environment: VERSION, PKGVER, PKGREL, UPSTREAM_TAG, RELEASE_TAG, REPOSITORY, DIST.
set -euo pipefail

ROOT=$(CDPATH= cd -- "$(dirname -- "$0")/.." && pwd)
: "${VERSION:?}" "${PKGVER:?}" "${PKGREL:?}" "${UPSTREAM_TAG:?}" "${RELEASE_TAG:?}" "${REPOSITORY:?}"
DIST=${DIST:-$ROOT/dist}
WORK=$ROOT/.pkgbuild
ARCH_IMAGE=${ARCH_IMAGE:-archlinux:base-devel}
archive=$DIST/deepseek-harness-$VERSION-linux-x86_64-unsigned.AppImage

[[ -f $archive ]] || { echo "build-pacman-package: $archive is missing; dist holds:" >&2; ls -l "$DIST" >&2; exit 1; }

rm -rf "$WORK"
node "$ROOT/scripts/render-pkgbuild.mjs" \
  --version "$VERSION" --pkgver "$PKGVER" --pkgrel "$PKGREL" \
  --upstream-tag "$UPSTREAM_TAG" --release-tag "$RELEASE_TAG" \
  --repository "$REPOSITORY" --archive "$archive" --out "$WORK"
mkdir -p "$WORK/SRCDEST"
cp "$archive" "$WORK/SRCDEST/"
cp "$WORK/PKGBUILD" "$DIST/PKGBUILD"

docker run --rm \
  -v "$ROOT:/work" -w /work \
  -e WORK=/work/.pkgbuild -e DIST=/work/dist \
  "$ARCH_IMAGE" bash /work/scripts/arch-makepkg.sh

ls -l "$DIST"
