# Paper Highlights

Paper Highlights is an Obsidian plugin for rendering compact paper-review highlight syntax.

```md
{!blue recurrent normalization}
{!orange divisive normalization} [ᵍ](#g-divisive-normalization)
{!purple canonical neural computation}
{!red limitation or caveat}
```

The Markdown source stays readable and does not need raw inline HTML. The plugin renders the marked text in Reading view and applies Live Preview decorations in the editor.

## Status

Current version: `0.1.0`

Implemented:

- Reading view rendering through an Obsidian Markdown post processor
- Live Preview rendering with editable source fallback
- Compact `{!color text}` parser
- HTML span to compact syntax migration tool
- Local vault install script

Not implemented yet:

- Plugin settings UI
- Multi-line highlight spans

## Syntax

Allowed colors:

- `yellow`: section, subsection, or paragraph title
- `grey`: important source text that should remain visually lower priority
- `blue`: important phrase or mechanistic message
- `orange`: important concept or neuroscience term
- `purple`: core claim of the paper
- `red`: limitation, negative result, caveat, or suspicious point

Rules:

- Use `{!color text}`.
- Escape a literal closing brace as `\}`.
- Keep links outside the highlight span: `{!orange place cells} [ᵍ](#g-place-cells-place-cells)`.
- Put a space between the highlight and the glossary marker.
- Keep Obsidian block IDs outside the highlight span: `{!blue key phrase}. ^return-0-1`.
- Nested highlights are not supported.
- Math can appear inside highlights, for example `{!blue response $R_j$ depends on drive $D_j$}`.

## Development

```bash
npm install
npm run build
```

For local testing, install the built plugin into an Obsidian vault:

```bash
python3 tools/install_to_vault.py /path/to/vault
```

The installer copies `main.js`, `manifest.json`, and `styles.css`, then adds `paper-highlights` to the vault's `community-plugins.json`. If Obsidian is already open, reload or restart Obsidian after installation.

Obsidian expects these files in the plugin folder:

- `main.js`
- `manifest.json`
- `styles.css`

For the current local vault:

```bash
python3 tools/install_to_vault.py /Users/mh.ha/Dropbox
```

Installed path:

```text
/Users/mh.ha/Dropbox/.obsidian/plugins/paper-highlights/
```

If the plugin does not appear to work:

1. Confirm that `/Users/mh.ha/Dropbox/.obsidian/community-plugins.json` contains `paper-highlights`.
2. Confirm that `/Users/mh.ha/Dropbox/.obsidian/plugins/paper-highlights/` contains `main.js`, `manifest.json`, and `styles.css`.
3. Restart Obsidian or use `Reload app without saving`.
4. Open `sample.md` in Reading view first, then check Live Preview.

## Manual Installation From GitHub

Download these files from a GitHub release:

- `main.js`
- `manifest.json`
- `styles.css`

Place them in:

```text
<vault>/.obsidian/plugins/paper-highlights/
```

Then restart Obsidian, enable community plugins, and enable `Paper Highlights`.

## Test Sample

Use `sample.md` to verify rendering behavior before converting real review files. It includes:

- normal prose highlights
- glossary links after highlights
- prose plus inline math
- math-only highlights
- `\sigma`
- `\frac{...}{...}`
- very long inline equations

In this workspace, the same sample is also copied to:

```text
test_vault_samples/paper_highlights_sample.md
```

## Migration

Use `tools/html_to_highlight_syntax.py` to convert existing inline HTML spans to the compact syntax.

```bash
python3 tools/html_to_highlight_syntax.py input.md output.md
```

The converter is intentionally conservative. Review the diff before replacing a working review document.

## Release Checklist

Before publishing or tagging a release, make sure `manifest.json`, `package.json`, `package-lock.json`, `versions.json`, and the Git tag all use the same plugin version.

```bash
npm install
npm run build
python3 tools/html_to_highlight_syntax.py --self-test
npm run check:release
npm audit --omit=dev
```

Attach these files to the GitHub release:

- `main.js`
- `manifest.json`
- `styles.css`

Commit these files:

- `LICENSE`
- `CHANGELOG.md`
- `RELEASE.md`
- `main.js`
- `manifest.json`
- `styles.css`
- `versions.json`
- `package.json`
- `package-lock.json`
- `README.md`
- `DEVELOPMENT_NOTES.md`
- `sample.md`
- `src/`
- `tools/`
- `.github/workflows/`

Do not commit `node_modules/`.

Detailed GitHub release and Obsidian community plugin submission steps are in `RELEASE.md`.

## Maintainer Notes

Implementation decisions, known Live Preview/math failure modes, and debugging procedures are kept in `DEVELOPMENT_NOTES.md`. This file is intended for maintainers and AI agents, not for normal plugin use.
