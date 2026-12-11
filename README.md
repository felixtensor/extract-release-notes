# extract-release-notes

A composite GitHub Action that extracts a single [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) version section from `CHANGELOG.md` and unwraps soft-wrapped Markdown prose for GitHub Releases using [Pandoc](https://pandoc.org/) (`-f gfm -t gfm --wrap=none`).

Keep manual line wrapping in `CHANGELOG.md` for clean terminal diffs, while publishing naturally flowing paragraphs and lists on GitHub Releases.

## Usage

### Tag release workflow

```yaml
- name: Extract release notes
  id: changelog
  uses: felixtensor/extract-release-notes@v1
  with:
    version: ${{ github.ref_name }}
```

Consume `${{ steps.changelog.outputs.body }}` in downstream release jobs.

### Pull request preview

```yaml
- name: Preview release notes
  uses: felixtensor/extract-release-notes@v1
  with:
    version: ${{ steps.pkg.outputs.version }}
```

By default, a rendered preview is appended to `GITHUB_STEP_SUMMARY`.

## Inputs

| Input | Required | Default | Description |
| --- | --- | --- | --- |
| `version` | yes | — | Release version to extract (leading `v` is optional). |
| `changelog` | no | `CHANGELOG.md` | Path to the changelog file in the caller repository. |
| `pandoc-version` | no | `3.14` | Official Pandoc release version installed via `pandoc/actions/setup@v1`. |
| `write-summary` | no | `true` | Set to `false` to skip writing to `GITHUB_STEP_SUMMARY`. |

## Outputs

| Output | Description |
| --- | --- |
| `body` | Extracted and unwrapped GFM release notes. |
