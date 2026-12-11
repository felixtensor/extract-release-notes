# extract-release-notes

A composite GitHub Action that extracts a single [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) version section from `CHANGELOG.md` and unwraps soft-wrapped Markdown prose for GitHub Releases using [Pandoc](https://pandoc.org/) (`-f gfm -t gfm --wrap=none`).

Keep manual line wrapping in `CHANGELOG.md` for clean terminal diffs, while publishing naturally flowing paragraphs and lists on GitHub Releases.

## Usage

### Tag release workflow (cross-job output)

`steps.<id>.outputs` is scoped to a single job. Expose `body` through the extracting job's `outputs` and consume it in downstream release jobs via `needs.<job>.outputs.body`:

```yaml
jobs:
  notes:
    runs-on: ubuntu-24.04
    permissions:
      contents: read
    outputs:
      body: ${{ steps.changelog.outputs.body }}
    steps:
      - uses: actions/checkout@v7
        with:
          persist-credentials: false

      - name: Extract release notes
        id: changelog
        uses: felixtensor/extract-release-notes@v1
        with:
          version: ${{ github.ref_name }}

  release:
    needs: notes
    uses: tree-sitter/workflows/.github/workflows/release.yml@<sha>
    with:
      release-body: ${{ needs.notes.outputs.body }}
```

### Pull request preview

```yaml
jobs:
  release-notes:
    runs-on: ubuntu-24.04
    permissions:
      contents: read
    steps:
      - uses: actions/checkout@v7
        with:
          persist-credentials: false

      - name: Read package version
        id: pkg
        run: echo "version=$(node -p 'JSON.parse(require("fs").readFileSync("package.json", "utf8")).version')" >> "${GITHUB_OUTPUT}"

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
| `pandoc-version` | no | `3.14` | Official Pandoc release version (dotted digits) installed via `pandoc/actions/setup`. |
| `write-summary` | no | `true` | `true` or `false`; controls whether a preview is appended to `GITHUB_STEP_SUMMARY`. |

## Outputs

| Output | Description |
| --- | --- |
| `body` | Extracted and unwrapped GFM release notes. |
