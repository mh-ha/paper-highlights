# Paper Highlights Development Notes

> 대상: Paper Highlights plugin implementation/debugging notes | 작성일: 260513

## 1. Purpose

This document is for maintainers and AI agents. It records implementation decisions, failure modes, and debugging procedures that should not live in the user-facing `README.md`.

## 2. Architecture

The plugin has two rendering paths:

- Reading view: `registerMarkdownPostProcessor()` calls `renderPaperHighlightsInElement()`.
- Live Preview: a CodeMirror 6 `ViewPlugin` from `paperHighlightEditorExtension()`.

Core files:

- `src/parser.ts`: parses `{!color text}` and legacy `[!color text]`.
- `src/reading.ts`: removes markers and wraps rendered DOM fragments.
- `src/editor.ts`: renders Live Preview highlights and marker hiding/edit behavior.
- `styles.css`: shared color classes.

## 3. Syntax Decisions

Final syntax:

```md
{!blue recurrent normalization}
{!orange divisive normalization} [ᵍ](#g-divisive-normalization)
{!blue $R_j = \frac{D_j}{\sigma + S_j}$}
```

Reasons:

- `[!color text]` conflicted with Markdown link/reference-link parsing.
- Raw HTML spans made source hard to edit and could interfere with links.
- `{!color text}` remains readable without the plugin and avoids Markdown link syntax.

Rules:

- Keep links outside the highlight token.
- Put a space between `}` and `[ᵍ](#anchor)`.
- Do not nest highlight tokens.
- Math inside highlights is allowed.

## 4. Live Preview Failure Modes

### 4.1 Square-bracket syntax broke links and math

Symptom:

- `[!orange term][ᵍ](#anchor)` looked odd or stopped linking.
- Math-containing highlights rendered inconsistently.

Cause:

- Square brackets overlap with Markdown link/reference syntax.

Resolution:

- Standard syntax changed to `{!color text}`.
- Legacy `[!color text]` parsing remains only as a compatibility path.

### 4.2 Long inline math broke token detection

Symptom:

- Short math such as `$R_j$` worked.
- Longer math such as `$R_j = D_j / (\sigma + S_j)$` failed in Live Preview.
- Red/green debug marker ranges disappeared, but a prefix-only opening-marker underline could still appear.
- Removing whitespace from the formula could make the problem disappear.

Cause:

- CodeMirror `visibleRanges` can split a visual line when Obsidian Live Preview renders longer inline math.
- Parsing each raw visible range separately saw `{!blue ` but missed the later closing `}`.

Resolution:

- `src/editor.ts` now collects whole visible lines and parses each line once.
- This preserves access to the closing `}` even when CodeMirror visible ranges are split.

### 4.3 Mark decorations did not color rendered math widgets

Symptom:

- Reading view highlighted math correctly.
- Live Preview highlighted surrounding prose but not rendered math.

Cause:

- Obsidian renders inline math as a separate widget/DOM subtree. CodeMirror mark decorations over the source range do not necessarily transfer background color into the rendered math widget.

Resolution:

- In inactive Live Preview state, the plugin replaces the entire `{!color ...}` token with `PaperHighlightWidget`.
- The widget renders text fragments as text nodes and math fragments with Obsidian `renderMath(source, false)`.
- The resulting widget receives `paper-hl paper-hl-{color}`.
- When the cursor/selection enters the token, source text is shown again for editing.

## 5. Debug Mode

`src/editor.ts` contains:

```ts
const DEBUG_HIGHLIGHTS = false;
```

Set it to `true` temporarily to diagnose Live Preview behavior.

Debug classes:

- `paper-hl-debug-opening-marker`: blue underline for `{!color ` prefix detection.
- `paper-hl-debug-syntax`: red outline for inactive marker ranges.
- `paper-hl-debug-syntax-active`: green outline for active marker ranges.
- `paper-hl-debug-token-line`: purple left border for full-token parser detection.

Interpretation:

- Blue underline present, purple border absent: opening marker is visible but full token parsing failed.
- Purple border present, red/green absent: token parsed, but marker decoration failed.
- Debug markers appear only when focusing the math: Obsidian has switched that line back to source editing mode.

After debugging, restore `DEBUG_HIGHLIGHTS = false`, rebuild, reinstall, and remove `node_modules/`.

## 6. Rebuild And Install

From plugin root:

```bash
npm install
npm run build
python3 tools/install_to_vault.py /Users/mh.ha/Dropbox
rm -rf node_modules
```

Validation:

```bash
python3 tools/html_to_highlight_syntax.py --self-test
npm audit --omit=dev
```

## 7. Auto Review Integration

Auto-review output should now prefer plugin syntax:

```md
{!blue important mechanism}
{!orange neuroscience term} [ᵍ](#g-neuroscience-term)
{!blue $R_j = \gamma D_j^n/(\sigma^n + \sum_k D_k^n)$}
```

`scripts/tagged_to_obsidian.py` defaults to `--mode plugin`.

Legacy HTML-span files can be migrated with:

```bash
python3 tools/html_to_highlight_syntax.py input.md output.md
```
