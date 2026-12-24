# Maintainer: sulthonuladib <sulthonuladib@users.noreply.github.com>
#
# Unofficial Arch Linux packaging of the DeepSeek Harness desktop application.
# Rendered by scripts/render-pkgbuild.mjs from upstream dsh-v0.4.0-alpha.1; do not edit
# the rendered PKGBUILD, edit this template.

pkgname=deepseek-harness-bin
pkgver=0.4.0alpha.1
pkgrel=1

_upstream_version='0.4.0-alpha.1'
_upstream_tag='dsh-v0.4.0-alpha.1'
_release_tag='dsh-v0.4.0-alpha.1'

pkgdesc="Electron desktop shell for the bundled dsh agent runtime (prebuilt from upstream ${_upstream_tag})"
arch=('x86_64')
url="https://github.com/sulthonuladib/deepseek-harness-arch"
license=('MIT')
provides=('deepseek-harness')
conflicts=('deepseek-harness' 'deepseek-harness-git')
# The payload is a prebuilt Electron application: stripping its binaries or
# generating a debug package would replace bytes the vendor build produced.
options=(!strip !debug)

# Runtime libraries the bundled Electron build links against, plus the helpers the
# desktop shell shells out to. Verified by the ldd report the packaging workflow prints.
depends=(
  'alsa-lib'
  'at-spi2-core'
  'cairo'
  'dbus'
  'expat'
  'fontconfig'
  'freetype2'
  'gcc-libs'
  'glib2'
  'glibc'
  'gtk3'
  'harfbuzz'
  'libcups'
  'libdrm'
  # mesa carries libgbm; no separate libgbm package exists.
  'libnotify'
  'libpulse'
  'libsecret'
  'libx11'
  'libxcb'
  'libxcomposite'
  'libxdamage'
  'libxext'
  'libxfixes'
  'libxkbcommon'
  'libxrandr'
  'libxrender'
  'libxss'
  'libxtst'
  'mesa'
  'nss'
  'pango'
  'systemd-libs'
  'xdg-utils'
  'zlib'
)
optdepends=(
  'zenity: native GTK folder picker for local directory selection'
  'kdialog: KDE folder picker for local directory selection'
  'xdg-desktop-portal: portal-based file and folder dialogs'
  'libayatana-appindicator: system tray icon'
)

_archive="deepseek-harness-${_upstream_version}-linux-x86_64-unsigned.AppImage"

source_x86_64=(
  'LICENSE'
  'deepseek-harness.sh'
  'deepseek-harness.desktop'
  "${_archive}::https://github.com/sulthonuladib/deepseek-harness-arch/releases/download/${_release_tag}/${_archive}"
)
sha256sums_x86_64=(
  '6c776098f554aa95263754800e5fdebf047ebcfaab5d317949ba626c907182a2'
  '2a469c98f871b7ae272fff1bd1e605a09652183134c924fccc2c5d2129d29f1f'
  'd13814795cbcf3fd953ba08f41cc7bffb7889233057c7eacbe7ba48e6f2445b1'
  'a09c46b99ad947b889e87280c2ae68e710762ed4a2ce356f84bf73b4d512e66a'
)

# The payload is an AppImage, not an archive makepkg can unpack; package() extracts
# it through its own runtime, which needs no FUSE mount.
noextract=("${_archive}")

package() {
  cd "$srcdir"

  chmod +x "$_archive"
  "./${_archive}" --appimage-extract > /dev/null

  local appdir="$pkgdir/opt/$pkgname"
  install -dm755 "$appdir"
  cp -a squashfs-root/. "$appdir/"

  install -Dm755 deepseek-harness.sh "$pkgdir/usr/bin/deepseek-harness"
  install -Dm644 deepseek-harness.desktop "$pkgdir/usr/share/applications/deepseek-harness.desktop"
  install -Dm644 LICENSE "$pkgdir/usr/share/licenses/$pkgname/LICENSE"

  # Keep the hicolor size directory the AppImage publishes for its icon.
  local icon size
  icon=$(find "$appdir/usr/share/icons" -type f -name 'deepseek-harness.png' -print -quit)
  if [[ -n "$icon" ]]; then
    size=$(basename "$(dirname "$(dirname "$icon")")")
    install -Dm644 "$icon" "$pkgdir/usr/share/icons/hicolor/$size/apps/deepseek-harness.png"
  fi

  # Drop what only the AppImage runtime needs: usr/lib holds its private copies of
  # desktop libraries the system supplies, and the launcher replaces AppRun.
  rm -rf "$appdir/usr" "$appdir/AppRun" "$appdir/.DirIcon" \
    "$appdir/deepseek-harness.desktop" \
    "$appdir/deepseek-harness.png"

  chmod -R u+rwX,go+rX,go-w "$appdir"
}
