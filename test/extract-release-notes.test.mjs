import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";

const REPO_ROOT = dirname(dirname(fileURLToPath(import.meta.url)));
const LUA_FILTER = join(REPO_ROOT, "select-release.lua");

function extractReleaseNotes(changelogText, rawVersion) {
  const version = String(rawVersion ?? "").replace(/^v/, "");
  try {
    const output = execFileSync(
      "pandoc",
      [
        "-f",
        "gfm-yaml_metadata_block",
        "-t",
        "gfm",
        "--wrap=none",
        "-M",
        `version=${version}`,
        `--lua-filter=${LUA_FILTER}`,
      ],
      {
        input: changelogText,
        encoding: "utf8",
        stdio: ["pipe", "pipe", "pipe"],
      },
    );
    return output.replace(/\n+$/, "");
  } catch (err) {
    const stderr = err.stderr ? String(err.stderr).trim() : "";
    throw new Error(stderr || err.message);
  }
}

test("unwraps wrapped paragraphs and nested lists while keeping structure", () => {
  const changelog = [
    "# Changelog",
    "",
    "## [1.0.0] - 2026-12-11",
    "",
    "First paragraph line one",
    "continued on line two",
    "and line three.",
    "",
    "### Breaking AST changes",
    "",
    "- Outer bullet",
    "  continued on line two.",
    "  - Nested bullet",
    "    continued on line two.",
    "- Second bullet",
    "  also wraps.",
    "",
    "## [0.9.0] - 2025-12-01",
    "",
    "First note of 0.9.0.",
  ].join("\n");

  const actual = extractReleaseNotes(changelog, "1.0.0");
  assert.ok(
    actual.includes(
      "First paragraph line one continued on line two and line three.",
    ),
  );
  assert.ok(actual.includes("- Outer bullet continued on line two."));
  assert.ok(actual.includes("  - Nested bullet continued on line two."));
  assert.ok(actual.includes("- Second bullet also wraps."));
  assert.ok(!actual.includes("First note of 0.9.0."));
});

test("ignores fake version headings in fences and respects indented fences", () => {
  const changelog = [
    "# Changelog",
    "",
    "## [1.0.0] - 2026-12-11",
    "",
    "    ```mlir",
    "    %0 = arith.constant 1 : i32",
    "",
    "~~~md",
    "## [0.9.0] - 2025-12-01",
    "- fake item",
    "~~~",
    "",
    "```markdown",
    "    ```",
    "## [0.9.0] - 2025-12-01",
    "line 1",
    "line 2",
    "```",
    "",
    "- ```mlir",
    "  func.func @f() {",
    "    return",
    "  }",
    "  ```",
    "",
    "Last note of 1.0.0",
    "wraps into one line.",
    "",
    "## [0.9.0] - 2025-12-01",
    "",
    "First note of 0.9.0.",
  ].join("\n");

  const actual = extractReleaseNotes(changelog, "v1.0.0");
  assert.ok(actual.includes("    ```mlir\n    %0 = arith.constant 1 : i32"));
  assert.ok(actual.includes("## [0.9.0] - 2025-12-01\nline 1\nline 2"));
  assert.ok(actual.includes("  func.func @f() {\n    return\n  }"));
  assert.ok(actual.includes("Last note of 1.0.0 wraps into one line."));
  assert.ok(!actual.includes("First note of 0.9.0."));
});

test("keeps reference links, footnotes, and omits compare-link footer", () => {
  const changelog = [
    "# Changelog",
    "",
    "## [Unreleased]",
    "",
    "## [0.2.0] - 2026-12-11",
    "",
    "Use [manual].[^1]",
    "",
    "[manual]: https://example.org/manual",
    "[^1]: Footnote line 1",
    "    footnote line 2.",
    "",
    "### Fixed",
    "- Still included after",
    "  reference links.",
    "",
    "## [0.1.0] - 2026-06-02",
    "",
    "See [guide].",
    "",
    "[guide]: https://example.org/guide",
    "",
    "[Unreleased]: https://example.org/compare/v0.2.0...HEAD",
    "[0.2.0]: https://example.org/compare/v0.1.0...v0.2.0",
    "[0.1.0]: https://example.org/releases/tag/v0.1.0",
  ].join("\n");

  const notes020 = extractReleaseNotes(changelog, "0.2.0");
  assert.ok(notes020.includes("Use [manual](https://example.org/manual).[^1]"));
  assert.ok(notes020.includes("- Still included after reference links."));
  assert.ok(notes020.includes("[^1]: Footnote line 1 footnote line 2."));
  assert.ok(!notes020.includes("See [guide]"));

  const notes010 = extractReleaseNotes(changelog, "0.1.0");
  assert.equal(notes010, "See [guide](https://example.org/guide).");
});

test("does not truncate on level-2 link headings or non-version headings", () => {
  const changelog = [
    "# Changelog",
    "",
    "## [1.0.0] - 2026-12-11",
    "",
    "Summary line 1",
    "summary line 2.",
    "",
    "## [Migration guide](https://example.org)",
    "",
    "Follow these steps",
    "to upgrade cleanly.",
    "",
    "## [Additional notes]",
    "",
    "Final note of 1.0.0.",
    "",
    "## [0.9.0] - 2025-12-01",
    "",
    "First note of 0.9.0.",
  ].join("\n");

  const actual = extractReleaseNotes(changelog, "1.0.0");
  assert.ok(actual.includes("Summary line 1 summary line 2."));
  assert.ok(actual.includes("## [Migration guide](https://example.org)"));
  assert.ok(actual.includes("Follow these steps to upgrade cleanly."));
  assert.ok(actual.includes("Final note of 1.0.0."));
  assert.ok(!actual.includes("First note of 0.9.0."));
});

test("preserves compact GFM tables, GitHub alerts, and hard line breaks", () => {
  const changelog = [
    "# Changelog",
    "",
    "## [1.0.0] - 2026-12-11",
    "",
    "> [!WARNING]",
    "> Alert line 1",
    "> alert line 2.",
    "",
    "A | B",
    ":- | -:",
    "one | two",
    "",
    "Hard break  ",
    "next line.",
    "",
    "Last note of 1.0.0.",
    "",
    "## [0.9.0] - 2025-12-01",
    "",
    "First note of 0.9.0.",
  ].join("\n");

  const actual = extractReleaseNotes(changelog, "1.0.0");
  assert.ok(actual.includes("> [!WARNING]\n> Alert line 1 alert line 2."));
  assert.match(actual, /\|\s*A\s*\|\s*B\s*\|\n\|:-+\|-+:\|\n\|\s*one\s*\|\s*two\s*\|/);
  assert.match(actual, /Hard break(?: {2}|\\)\nnext line\./);
  assert.ok(actual.includes("Last note of 1.0.0."));
  assert.ok(!actual.includes("First note of 0.9.0."));
});

test("matches v-prefixed headings and stops at either version spelling", () => {
  const changelog = `## [1.1.0]
Newer

## [v1.0.2] - 2026-12-13
Current

## v1.0.2-rc.1+build.5
Candidate

## [1.0.1]
Older

[v1.0.2]: https://example.org/releases/v1.0.2`;

  assert.equal(extractReleaseNotes(changelog, "1.1.0"), "Newer");
  assert.equal(extractReleaseNotes(changelog, "1.0.2"), "Current");
  assert.equal(extractReleaseNotes(changelog, "v1.0.2"), "Current");
  assert.equal(extractReleaseNotes(changelog, "1.0.2-rc.1+build.5"), "Candidate");
});

test("rejects mixed duplicate headings for the same version", () => {
  const changelog = "## [v1.0.2]\nFirst\n\n## [1.0.2]\nSecond";
  assert.throws(() => extractReleaseNotes(changelog, "v1.0.2"), /Duplicate CHANGELOG/);
});

test("fails loudly on duplicate target version headings while ignoring unrelated duplicates", () => {
  const adjacentDup = [
    "# Changelog",
    "",
    "## [1.2.3] - 2026-12-11",
    "",
    "First.",
    "",
    "## [1.2.3] - 2026-12-11",
    "",
    "Second.",
  ].join("\n");
  assert.throws(() => extractReleaseNotes(adjacentDup, "1.2.3"), /Duplicate/);

  const separatedDup = [
    "# Changelog",
    "",
    "## [1.2.3] - 2026-12-11",
    "",
    "First.",
    "",
    "## [1.2.2] - 2026-12-01",
    "",
    "Middle.",
    "",
    "## [1.2.3] - 2026-11-01",
    "",
    "Second.",
  ].join("\n");
  assert.throws(() => extractReleaseNotes(separatedDup, "1.2.3"), /Duplicate/);
  assert.equal(extractReleaseNotes(separatedDup, "1.2.2"), "Middle.");
});

test("extracts repository CHANGELOG.md and fails loudly on missing or empty sections", () => {
  const changelog = readFileSync(join(REPO_ROOT, "CHANGELOG.md"), "utf8");
  const notes = extractReleaseNotes(changelog, "v1.0.1");
  assert.ok(notes.includes("Hardened composite action input validation"));
  assert.ok(!notes.includes("Initial release of the composite GitHub Action"));
  const notes100 = extractReleaseNotes(changelog, "1.0.0");
  assert.ok(notes100.includes("Initial release of the composite GitHub Action"));
  assert.ok(!notes.includes("[Unreleased]:"));

  assert.throws(() => extractReleaseNotes(changelog, "9.9.9"), /Missing/);
  assert.throws(
    () => extractReleaseNotes("## [1.0.0]\n\n## [0.1.0]\n- x\n", "1.0.0"),
    /Empty/,
  );
});
