#!/usr/bin/env node
/**
 * Render PKGBUILD.in into the PKGBUILD that publishes one release.
 *
 * The rendered file carries the package version, the release the AppImage is
 * downloaded from, and the checksums makepkg verifies for every source, so a user
 * building from the release runs the same file the workflow built.
 */

import { createHash } from 'node:crypto'
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { basename, join, resolve } from 'node:path'
import { parseArgs } from 'node:util'

const ROOT = resolve(import.meta.dirname, '..')
const TEMPLATE = join(ROOT, 'PKGBUILD.in')

/** Files the PKGBUILD installs from this repository rather than from the release. */
const LOCAL_SOURCES = [
  { name: 'LICENSE', placeholder: 'LICENSE_SHA256', path: join(ROOT, 'LICENSE') },
  { name: 'deepseek-harness.sh', placeholder: 'LAUNCHER_SHA256', path: join(ROOT, 'packaging/deepseek-harness.sh') },
  { name: 'deepseek-harness.desktop', placeholder: 'DESKTOP_SHA256', path: join(ROOT, 'packaging/deepseek-harness.desktop') },
]

/**
 * Hash one file the way `sha256sum` prints it.
 * @param {string} path - File to read.
 * @returns {string} Lowercase hexadecimal digest.
 */
function sha256(path) {
  return createHash('sha256').update(readFileSync(path)).digest('hex')
}

/**
 * Replace every `@@NAME@@` placeholder in the template.
 * @param {string} template - Template text.
 * @param {Readonly<Record<string, string>>} values - Placeholder values by name.
 * @returns {string} Rendered text, asserting no placeholder survived.
 */
function render(template, values) {
  const rendered = Object.entries(values)
    .reduce((text, [name, value]) => text.replaceAll(`@@${name}@@`, value), template)
  const leftover = /@@[A-Z0-9_]+@@/u.exec(rendered)
  if (leftover !== null) throw new Error(`render: PKGBUILD.in leaves ${leftover[0]} unsubstituted`)
  return rendered
}

function main() {
  const { values } = parseArgs({
    options: {
      version: { type: 'string' },
      pkgver: { type: 'string' },
      pkgrel: { type: 'string' },
      'upstream-tag': { type: 'string' },
      'release-tag': { type: 'string' },
      repository: { type: 'string' },
      archive: { type: 'string' },
      out: { type: 'string' },
    },
  })
  for (const name of ['version', 'pkgver', 'pkgrel', 'upstream-tag', 'release-tag', 'repository', 'archive', 'out']) {
    if (values[name] === undefined || values[name] === '') throw new Error(`render: --${name} is required`)
  }
  const archive = resolve(values.archive)
  if (basename(archive) !== `deepseek-harness-${values.version}-linux-x86_64-unsigned.AppImage`) {
    throw new Error(`render: ${archive} is not the AppImage this version names`)
  }

  const local = Object.fromEntries(LOCAL_SOURCES.map(source => [source.placeholder, sha256(source.path)]))
  const rendered = render(readFileSync(TEMPLATE, 'utf8'), {
    VERSION: values.version,
    PKGVER: values.pkgver,
    PKGREL: values.pkgrel,
    UPSTREAM_TAG: values['upstream-tag'],
    RELEASE_TAG: values['release-tag'],
    REPOSITORY: values.repository,
    ARCHIVE_SHA256: sha256(archive),
    ...local,
  })

  const out = resolve(values.out)
  mkdirSync(out, { recursive: true })
  for (const source of LOCAL_SOURCES) {
    writeFileSync(join(out, source.name), readFileSync(source.path))
  }
  writeFileSync(join(out, 'PKGBUILD'), rendered)
  console.log(`render: wrote ${join(out, 'PKGBUILD')}`)
}

main()
