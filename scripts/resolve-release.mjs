#!/usr/bin/env node
/**
 * Resolve which upstream tag this run packages and the release identity it publishes.
 *
 * Reads the workflow dispatch inputs and event context, asks GitHub for the newest
 * upstream release when no tag was requested, and reports whether a release for the
 * resolved identity already exists so a daily scheduled run stays idempotent.
 */

import { execFileSync, spawnSync } from 'node:child_process'
import { appendFileSync } from 'node:fs'

const TAG_PREFIX = 'dsh-v'
const UPSTREAM_TAG_PATTERN = /^dsh-v\d+\.\d+\.\d+(?:-[0-9A-Za-z][0-9A-Za-z.-]*)?$/

/**
 * Run the GitHub CLI and return trimmed standard output.
 * @param {readonly string[]} args - Argument list for `gh`.
 * @returns {string} Trimmed standard output.
 */
function gh(args) {
  return execFileSync('gh', [...args], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim()
}

/**
 * Report whether this repository already holds a release for one tag.
 * @param {string} repository - `owner/name` of this repository.
 * @param {string} tag - Release tag to look for.
 * @returns {boolean} True when the release exists.
 */
function releaseExists(repository, tag) {
  const { status } = spawnSync('gh', ['release', 'view', tag, '--repo', repository], {
    stdio: ['ignore', 'ignore', 'ignore'],
  })
  if (status === 0) return true
  if (status === 1) return false
  throw new Error(`resolve: gh release view ${tag} exited with status ${String(status)}`)
}

/**
 * Read the newest published upstream release whose tag names a Desktop build.
 * @param {string} repository - `owner/name` of the upstream repository.
 * @returns {string} Newest upstream tag.
 */
function latestUpstreamTag(repository) {
  const tags = gh(['api', `repos/${repository}/releases?per_page=100`, '--jq',
    '.[] | select(.draft | not) | .tag_name'])
    .split('\n')
    .filter(tag => UPSTREAM_TAG_PATTERN.test(tag))
  if (tags.length === 0) throw new Error(`resolve: ${repository} has no published ${TAG_PREFIX}* release`)
  return tags[0]
}

/**
 * Convert an upstream version into an Arch `pkgver`.
 *
 * `pkgver` may not contain a hyphen, so the prerelease separator is dropped:
 * `0.3.0-rc.2` becomes `0.3.0rc.2`, which pacman's version comparison still
 * ranks below `0.3.0`.
 * @param {string} version - Upstream version without the tag prefix.
 * @returns {string} Arch package version.
 */
function archVersion(version) {
  return version.replaceAll('-', '').replaceAll(/[^0-9A-Za-z._+]/gu, '_')
}

function main() {
  const environment = process.env
  const repository = required(environment, 'REPOSITORY')
  const upstreamRepository = environment.UPSTREAM_REPOSITORY ?? 'deepseek-ai/deepseek-harness'
  const requested = environment.INPUT_TAG?.trim() ?? ''
  const pkgrel = environment.INPUT_PKGREL?.trim() || '1'
  if (!/^[1-9]\d*$/u.test(pkgrel)) throw new Error(`resolve: pkgrel ${pkgrel} is not a positive integer`)

  const tag = requested !== ''
    ? requested
    : environment.EVENT_NAME === 'push'
      ? environment.REF_NAME ?? ''
      : latestUpstreamTag(upstreamRepository)
  if (!UPSTREAM_TAG_PATTERN.test(tag)) {
    throw new Error(`resolve: ${JSON.stringify(tag)} is not an upstream tag like ${TAG_PREFIX}0.3.0-rc.2`)
  }

  const version = tag.slice(TAG_PREFIX.length)
  const pkgver = archVersion(version)
  // A packaging-only rebuild keeps the upstream tag but needs its own release identity.
  const releaseTag = pkgrel === '1' ? tag : `${tag}-r${pkgrel}`
  const forced = environment.INPUT_FORCE === 'true'
  const skip = !forced && releaseExists(repository, releaseTag)

  const outputs = {
    tag,
    version,
    pkgver,
    pkgrel,
    release_tag: releaseTag,
    appimage: `deepseek-harness-${version}-linux-x86_64-unsigned.AppImage`,
    skip: String(skip),
  }
  if (environment.GITHUB_OUTPUT !== undefined) {
    appendFileSync(environment.GITHUB_OUTPUT, Object.entries(outputs)
      .map(([name, value]) => `${name}=${value}\n`).join(''))
  }
  console.log(JSON.stringify({ ...outputs, upstreamRepository }, undefined, 2))
}

/**
 * Read a required environment variable.
 * @param {NodeJS.ProcessEnv} environment - Workflow environment.
 * @param {string} name - Variable name.
 * @returns {string} Variable value.
 */
function required(environment, name) {
  const value = environment[name]?.trim()
  if (value === undefined || value === '') throw new Error(`resolve: ${name} is required`)
  return value
}

main()
