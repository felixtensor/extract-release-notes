# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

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

[Unreleased]: https://github.com/felixtensor/extract-release-notes/compare/v1.0.0...HEAD
[1.0.0]: https://github.com/felixtensor/extract-release-notes/releases/tag/v1.0.0
