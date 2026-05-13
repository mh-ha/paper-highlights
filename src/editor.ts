import { Prec, RangeSetBuilder } from "@codemirror/state";
import { Decoration, DecorationSet, EditorView, ViewPlugin, ViewUpdate, WidgetType } from "@codemirror/view";
import { renderMath } from "obsidian";
import { parseHighlightTokens } from "./parser";

const DEBUG_HIGHLIGHTS = false;

class PaperHighlightWidget extends WidgetType {
  constructor(
    private readonly color: string,
    private readonly text: string
  ) {
    super();
  }

  eq(other: PaperHighlightWidget): boolean {
    return other.color === this.color && other.text === this.text;
  }

  toDOM(): HTMLElement {
    const span = document.createElement("span");
    span.addClass("paper-hl");
    span.addClass(`paper-hl-${this.color}`);
    span.addClass("paper-hl-rendered-widget");

    for (const part of splitInlineMath(this.text)) {
      if (part.type === "math") {
        span.appendChild(renderMath(part.text, false));
      } else {
        span.appendChild(document.createTextNode(part.text));
      }
    }

    return span;
  }

  ignoreEvent(): boolean {
    return false;
  }
}

export function paperHighlightEditorExtension() {
  return Prec.highest(ViewPlugin.fromClass(
    class {
      decorations: DecorationSet;

      constructor(view: EditorView) {
        this.decorations = buildDecorations(view);
      }

      update(update: ViewUpdate): void {
        if (update.docChanged || update.viewportChanged || update.selectionSet) {
          this.decorations = buildDecorations(update.view);
        }
      }
    },
    {
      decorations: value => value.decorations,
    }
  ));
}

function buildDecorations(view: EditorView): DecorationSet {
  const builder = new RangeSetBuilder<Decoration>();
  const ranges: Array<{ from: number; to: number; decoration: Decoration }> = [];
  const visitedLines = new Set<number>();

  for (const range of view.visibleRanges) {
    const firstLine = view.state.doc.lineAt(range.from);
    const lastLine = view.state.doc.lineAt(range.to);

    for (let lineNumber = firstLine.number; lineNumber <= lastLine.number; lineNumber += 1) {
      if (visitedLines.has(lineNumber)) continue;
      visitedLines.add(lineNumber);

      const line = view.state.doc.line(lineNumber);
      collectLineDecorations(view, line.from, line.text, ranges);
    }
  }

  ranges.sort((a, b) => a.from - b.from || a.to - b.to);
  for (const range of ranges) {
    builder.add(range.from, range.to, range.decoration);
  }

  return builder.finish();
}

function collectLineDecorations(
  view: EditorView,
  lineFrom: number,
  text: string,
  ranges: Array<{ from: number; to: number; decoration: Decoration }>
): void {
    if (DEBUG_HIGHLIGHTS) {
      for (const marker of findOpeningMarkers(text, lineFrom)) {
        ranges.push({
          from: marker.from,
          to: marker.to,
          decoration: Decoration.mark({
            class: "paper-hl-debug-opening-marker",
          }),
        });
      }
    }

    const tokens = parseHighlightTokens(text);

    for (const token of tokens) {
      const tokenFrom = lineFrom + token.from;
      const tokenTo = lineFrom + token.to;
      const textFrom = lineFrom + token.textFrom;
      const textTo = lineFrom + token.textTo;
      if (textFrom >= textTo) continue;

      if (DEBUG_HIGHLIGHTS) {
        const line = view.state.doc.lineAt(tokenFrom);
        ranges.push({
          from: line.from,
          to: line.from,
          decoration: Decoration.line({
            class: "paper-hl-debug-token-line",
          }),
        });
      }

      const tokenIsActive =
        selectionIntersects(view, tokenFrom, tokenTo);
      const tokenText = view.state.doc.sliceString(tokenFrom, tokenTo);
      const highlightText = view.state.doc.sliceString(textFrom, textTo);

      if (DEBUG_HIGHLIGHTS) {
        console.debug("paper-highlights token", {
          tokenText,
          highlightText,
          tokenFrom,
          textFrom,
          textTo,
          tokenTo,
          tokenIsActive,
          highlightRange: { from: textFrom, to: textTo },
        });
      }

      if (DEBUG_HIGHLIGHTS) {
        ranges.push({
          from: tokenFrom,
          to: textFrom,
          decoration: Decoration.mark({
            class: tokenIsActive ? "paper-hl-debug-syntax-active" : "paper-hl-debug-syntax",
          }),
        });
      } else if (!tokenIsActive) {
        ranges.push({
          from: tokenFrom,
          to: tokenTo,
          decoration: Decoration.replace({
            widget: new PaperHighlightWidget(token.color, highlightText),
          }),
        });
        continue;
      }

      ranges.push({
        from: textFrom,
        to: textTo,
        decoration: Decoration.mark({
          class: `paper-hl paper-hl-${token.color}`,
        }),
      });

      if (DEBUG_HIGHLIGHTS) {
        ranges.push({
          from: textTo,
          to: tokenTo,
          decoration: Decoration.mark({
            class: tokenIsActive ? "paper-hl-debug-syntax-active" : "paper-hl-debug-syntax",
          }),
        });
      }
    }
}

function findOpeningMarkers(text: string, baseOffset: number): Array<{ from: number; to: number }> {
  const markers: Array<{ from: number; to: number }> = [];
  const pattern = /\{!(yellow|grey|blue|orange|purple|red) /g;
  let match: RegExpExecArray | null;

  while ((match = pattern.exec(text)) !== null) {
    markers.push({
      from: baseOffset + match.index,
      to: baseOffset + match.index + match[0].length,
    });
  }

  return markers;
}

function splitInlineMath(text: string): Array<{ type: "text" | "math"; text: string }> {
  const parts: Array<{ type: "text" | "math"; text: string }> = [];
  let cursor = 0;

  while (cursor < text.length) {
    const start = findUnescapedDollar(text, cursor);
    if (start === -1) {
      parts.push({ type: "text", text: text.slice(cursor) });
      break;
    }

    const end = findUnescapedDollar(text, start + 1);
    if (end === -1) {
      parts.push({ type: "text", text: text.slice(cursor) });
      break;
    }

    if (start > cursor) {
      parts.push({ type: "text", text: text.slice(cursor, start) });
    }
    parts.push({ type: "math", text: text.slice(start + 1, end) });
    cursor = end + 1;
  }

  return parts.filter((part) => part.text.length > 0);
}

function findUnescapedDollar(text: string, start: number): number {
  for (let i = start; i < text.length; i += 1) {
    if (text[i] === "$" && text[i - 1] !== "\\") {
      return i;
    }
  }
  return -1;
}

function selectionIntersects(view: EditorView, from: number, to: number): boolean {
  return view.state.selection.ranges.some((range) => {
    if (range.empty) {
      return range.from >= from && range.from <= to;
    }
    return range.from < to && range.to > from;
  });
}
