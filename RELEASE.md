# Release Guide

This document is for publishing Paper Highlights through GitHub releases and, later, the Obsidian community plugin registry.

## 1. Release Files

Each GitHub release must attach these built files:

- `main.js`
- `manifest.json`
- `styles.css`

The repository should also contain:

- `versions.json`
- `package.json`
- `package-lock.json`
- `src/`
- `tools/`
- `.github/workflows/`
- `README.md`
- `CHANGELOG.md`
- `LICENSE`

Do not commit `node_modules/`.

## 2. Version Sync

For each release, keep these values aligned:

- `manifest.json`: `version`
- `package.json`: `version`
- `package-lock.json`: package `version`
- `versions.json`: add `"VERSION": "MIN_APP_VERSION"`
- Git tag: use the same version string, for example `0.1.0`

The release tag must match `manifest.json` exactly.

## 3. Pre-Release Checks

Run these commands from this directory:

```bash
npm install
npm run build
python3 tools/html_to_highlight_syntax.py --self-test
npm run check:release
npm audit --omit=dev
```

Then verify the built files:

```bash
python3 -m json.tool manifest.json >/dev/null
python3 -m json.tool versions.json >/dev/null
test -s main.js
test -s styles.css
```

For local Obsidian validation:

```bash
python3 tools/install_to_vault.py /Users/mh.ha/Dropbox
```

Open `sample.md` and verify Reading view and Live Preview.

## 4. GitHub Release Procedure

1. Create or update the public GitHub repository.
2. Commit the source files and built release files.
3. Create a tag matching the manifest version, for example `0.1.0`.
4. Push the tag to GitHub.
5. The release workflow builds the plugin, verifies the tag/version match, creates a GitHub release, and uploads `main.js`, `manifest.json`, and `styles.css`.
6. Download those release assets into a clean vault plugin folder and verify Obsidian can load the plugin.

Manual fallback if the workflow is unavailable:

```bash
gh release create 0.1.0 main.js manifest.json styles.css --title 0.1.0 --notes-file CHANGELOG.md
```

## 5. Obsidian Community Plugin Submission

After the first GitHub release works, open a pull request to `obsidianmd/obsidian-releases` and add an entry to `community-plugins.json`.

Use this shape, replacing `OWNER/REPO` with the real GitHub repository:

```json
{
  "id": "paper-highlights",
  "name": "Paper Highlights",
  "author": "Myoung Hoon Ha",
  "description": "Render compact paper-review highlight syntax such as {!blue important phrase} in Reading view and Live Preview.",
  "repo": "OWNER/REPO"
}
```

The `id` must remain `paper-highlights`, matching `manifest.json`.
