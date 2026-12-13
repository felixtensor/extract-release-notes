# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

## [1.0.2] - 2026-12-13

### Fixed
- Recognize version headings with a leading `v`, including linked headings
  such as `## [v1.2.3]`. These headings also end the preceding release section.
- Treat `[v1.2.3]` and `[1.2.3]` as duplicate sections when extracting that version.

## [1.0.1] - 2026-12-11

Hardened composite action input validation, pinned the upstream Pandoc setup
action to a full commit SHA, added duplicate target-version detection, and
expanded the cross-job usage documentation.

### Fixed
- Validate `version`, `changelog`, `pandoc-version` (dotted digits only), and
  `write-summary` (`true` / `false`) before invoking `pandoc/actions/setup`,
  blocking shell injection on untrusted inputs and failing fast.
- Fail loudly in `select-release.lua` when the requested version appears more
  than once instead of silently dropping duplicate sections.
- Guard `GITHUB_STEP_SUMMARY` writes when the environment variable is unset
  and skip reinstalling Pandoc when the requested version is already present.

### Changed
- Pin `pandoc/actions/setup` to full commit SHA `86321b6dd4675f5014c611e05088e10d4939e09e` (`v1.1.1`).
- Add `branding` metadata to `action.yml` and harden `ci.yml` with
  `persist-credentials: false` and `timeout-minutes: 10`.
- Update `README.md` with a complete cross-job `outputs` / `needs` release
  example.

## [1.0.0] - 2026-12-11

Initial release of the composite GitHub Action for extracting a single
Keep-a-Changelog version section and unwrapping soft-wrapped Markdown prose
for GitHub Releases via Pandoc.

### Added
- Composite action `action.yml` powered by official `pandoc/actions/setup@v1`
  and `select-release.lua`, outputting `body` and optional
  `GITHUB_STEP_SUMMARY` previews.
- Pandoc Lua filter `select-release.lua` that slices `## [<version>]`
  sections from the parsed GFM AST and fails loudly on missing or empty
  sections.
- End-to-end test suite covering nested lists, fenced and indented code blocks,
  reference links, footnotes, level-2 link headings, compact GFM tables,
  GitHub alerts, and hard line breaks.

[Unreleased]: https://github.com/felixtensor/extract-release-notes/compare/v1.0.2...HEAD
[1.0.2]: https://github.com/felixtensor/extract-release-notes/compare/v1.0.1...v1.0.2
[1.0.1]: https://github.com/felixtensor/extract-release-notes/compare/v1.0.0...v1.0.1
[1.0.0]: https://github.com/felixtensor/extract-release-notes/releases/tag/v1.0.0
