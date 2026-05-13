export const HIGHLIGHT_COLORS = [
  "yellow",
  "grey",
  "blue",
  "orange",
  "purple",
  "red",
] as const;

export type HighlightColor = typeof HIGHLIGHT_COLORS[number];

export interface HighlightToken {
  color: HighlightColor;
  text: string;
  from: number;
  to: number;
  textFrom: number;
  textTo: number;
  open: string;
  close: string;
}

const COLOR_SET = new Set<string>(HIGHLIGHT_COLORS);

export function isHighlightColor(value: string): value is HighlightColor {
  return COLOR_SET.has(value);
}

export function parseHighlightTokens(input: string): HighlightToken[] {
  const tokens: HighlightToken[] = [];
  let cursor = 0;

  while (cursor < input.length) {
    const nextCurly = input.indexOf("{!", cursor);
    const nextLegacy = input.indexOf("[!", cursor);
    const starts = [nextCurly, nextLegacy].filter((value) => value !== -1);
    if (starts.length === 0) break;

    const start = Math.min(...starts);
    const open = input.slice(start, start + 2);
    const closeChar = open === "{!" ? "}" : "]";

    const colorStart = start + 2;
    const colorEnd = input.indexOf(" ", colorStart);
    if (colorEnd === -1) {
      cursor = start + 2;
      continue;
    }

    const color = input.slice(colorStart, colorEnd);
    if (!isHighlightColor(color)) {
      cursor = start + 2;
      continue;
    }

    const textFrom = colorEnd + 1;
    const close = findClosingDelimiter(input, textFrom, closeChar);
    if (close === -1 || close === textFrom) {
      cursor = textFrom;
      continue;
    }

    tokens.push({
      color,
      text: unescapeHighlightText(input.slice(textFrom, close)),
      from: start,
      to: close + 1,
      textFrom,
      textTo: close,
      open,
      close: closeChar,
    });
    cursor = close + 1;
  }

  return tokens;
}

export function escapeHighlightText(input: string): string {
  return input.replace(/\\/g, "\\\\").replace(/\}/g, "\\}");
}

export function unescapeHighlightText(input: string): string {
  return input.replace(/\\}/g, "}").replace(/\\]/g, "]").replace(/\\\\/g, "\\");
}

function findClosingDelimiter(input: string, start: number, closeChar: string): number {
  if (closeChar === "}") {
    return findClosingCurly(input, start);
  }

  let inInlineMath = false;

  for (let i = start; i < input.length; i += 1) {
    if (input[i] === "$" && input[i - 1] !== "\\") {
      inInlineMath = !inInlineMath;
      continue;
    }

    if (inInlineMath) {
      continue;
    }

    if (input[i] === closeChar && input[i - 1] !== "\\") {
      return i;
    }
  }
  return -1;
}

function findClosingCurly(input: string, start: number): number {
  const lineEnd = input.indexOf("\n", start);
  const searchEnd = lineEnd === -1 ? input.length : lineEnd;
  const lineSlice = input.slice(start, searchEnd);
  if (lineSlice.includes("$")) {
    return findLastUnescapedCurlyBefore(input, start, searchEnd);
  }

  let inInlineMath = false;

  for (let i = start; i < input.length; i += 1) {
    if (input[i] === "\n") {
      return -1;
    }

    if (input[i] === "$" && input[i - 1] !== "\\") {
      inInlineMath = !inInlineMath;
      continue;
    }

    if (input[i] !== "}" || input[i - 1] === "\\") {
      continue;
    }

    if (inInlineMath) {
      continue;
    }

    return i;
  }

  return -1;
}

function findLastUnescapedCurlyBefore(input: string, start: number, end: number): number {
  for (let i = end - 1; i >= start; i -= 1) {
    if (input[i] === "}" && input[i - 1] !== "\\") {
      return i;
    }
  }
  return -1;
}
