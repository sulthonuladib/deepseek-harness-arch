# deepseek-harness-arch

Unofficial Arch Linux packaging of the [DeepSeek Harness](https://github.com/deepseek-ai/deepseek-harness)
desktop application. This repository builds the desktop app from an upstream release
tag and publishes an installable pacman package for `x86_64`.

Not affiliated with DeepSeek. Upstream publishes no Linux desktop release, so every
package here is built from source by this repository.

## Install

### From the pacman package

```sh
tag=dsh-v0.3.0-rc.2        # any tag in this repository's releases
gh release download "$tag" --repo sulthonuladib/deepseek-harness-arch \
  --pattern '*.pkg.tar.zst' --pattern SHA256SUMS
sha256sum -c SHA256SUMS --ignore-missing
sudo pacman -U deepseek-harness-bin-*.pkg.tar.zst
```

`pacman -Rns deepseek-harness-bin` removes it. The application installs to
`/opt/deepseek-harness-bin` with `/usr/bin/deepseek-harness` as its launcher.

### From the PKGBUILD

```sh
gh release download dsh-v0.3.0-rc.2 --repo sulthonuladib/deepseek-harness-arch \
  --pattern PKGBUILD --pattern .SRCINFO \
  --pattern deepseek-harness.sh --pattern deepseek-harness.desktop --pattern LICENSE
makepkg -si
```

The `PKGBUILD` at the repository root is the rendered file for the most recent
release, so a clone also works:

```sh
git clone https://github.com/sulthonuladib/deepseek-harness-arch
cd deepseek-harness-arch && makepkg -si
```

### Without installing

```sh
gh release download dsh-v0.3.0-rc.2 --repo sulthonuladib/deepseek-harness-arch \
  --pattern '*.AppImage'
chmod +x deepseek-harness-*.AppImage
./deepseek-harness-*.AppImage
```

## What you get and what you do not

- **Unsigned.** Upstream signs its macOS and Windows releases; its Linux target is
  built without code signing or notarization. Verify the `SHA256SUMS` published with
  each release instead of expecting a signature.
- **No self-update.** Upstream's updater serves AppImage feeds only from its own
  release infrastructure, so these builds embed no update feed. Upgrade with
  `pacman`; a newer upstream tag becomes a newer package version.
- **Local client profile.** Upstream's official branding is gated on its `official`
  build profile, which needs its release signing inputs. These builds use the `local`
  profile, so the sidebar shows no official brand marks.
- **Bundled runtime.** The package carries Electron, the `dsh` runtime, its native
  modules and the Office conversion engine inside `/opt`. It does not use the
  distribution's `electron` package.

## How a release is produced

`workflow_dispatch` on [`.github/workflows/build.yml`](.github/workflows/build.yml)
takes an upstream tag, or picks the newest upstream release when none is given. A
daily schedule does the same, so a new upstream tag is packaged without manual work.

1. `scripts/resolve-release.mjs` maps the upstream tag (`dsh-v0.3.0-rc.2`) to the
   package identity: version `0.3.0-rc.2`, Arch `pkgver` `0.3.0rc.2` (a hyphen is
   illegal in `pkgver`), and skips the run when that release already exists.
2. The `build` job checks the upstream repository out at the tag and runs upstream's
   own packaging entry point for its unsigned Linux target. That produces
   `deepseek-harness-0.3.0-rc.2-linux-x86_64-unsigned.AppImage`.
3. The `package` job renders `PKGBUILD.in` with the release URL and checksums, then
   runs `makepkg` inside `archlinux:base-devel`. Rendering validates the declared
   `depends` against the Arch repositories and prints an advisory `ldd` report.
4. The `release` job attaches the AppImage, the pacman package, `PKGBUILD`,
   `.SRCINFO` and `SHA256SUMS` to a GitHub release and commits the rendered
   `PKGBUILD` to the default branch.

### Republishing

- Packaging fix for an already packaged upstream tag: dispatch with a higher
  `pkgrel`. The release tag becomes `dsh-v<version>-r<pkgrel>`.
- Rebuild the same identity: dispatch with `force`.

### Versioning

Release tags mirror upstream tags, so one upstream release maps to one release here.
Upstream prefixes its tags with `dsh-v`; this repository keeps that prefix so the
package version is derived rather than chosen.

## Requirements and caveats

- Linux `x86_64` only: upstream builds its Linux target on a Linux `x64` host and
  supports no other Linux architecture yet.
- The build runs upstream's complete packaging pipeline on a hosted runner for
  roughly an hour and needs about 20 GB of free disk, which is why the workflow
  deletes preinstalled toolchains first. A larger runner or a self-hosted one with
  warm caches is faster.
- Upstream is pre-stable and changes its packaging scripts between tags. If a build
  fails after an upstream change, fix the workflow against that tag rather than
  pinning an older one.
- Scheduled workflows are disabled after 60 days without repository activity; the
  daily run is a convenience, not a service.
- Install dependencies assume a current Arch system. The desktop shell prefers
  `zenity` or `kdialog` for its native folder dialog and falls back to its in-app
  directory browser without them.

## License

The packaging files in this repository are MIT licensed (see `LICENSE`). The built
application is upstream DeepSeek Harness code, also MIT licensed upstream.
