import { parseHighlightTokens } from "./parser";

const SKIP_SELECTOR = [
  "code",
  "pre",
  "script",
  "style",
  ".cm-editor",
  ".paper-hl",
].join(",");

const CONTAINER_SELECTOR = [
  "p",
  "li",
  "blockquote",
  "td",
  "th",
  "h1",
  "h2",
  "h3",
  "h4",
  "h5",
  "h6",
].join(",");

export function renderPaperHighlightsInElement(root: HTMLElement): void {
  const containers = Array.from(root.querySelectorAll<HTMLElement>(CONTAINER_SELECTOR));
  if (root.matches(CONTAINER_SELECTOR)) {
    containers.unshift(root);
  }

  for (const container of containers) {
    renderHighlightsInContainer(container);
  }
}

function renderHighlightsInContainer(container: HTMLElement): void {
  if (container.closest(SKIP_SELECTOR)) return;
  if (container.textContent?.includes("{!")) {
    renderCurlyHighlightsInContainer(container);
    return;
  }
  if (!container.textContent?.includes("[!")) return;

  const source = container.textContent;
  const tokens = parseHighlightTokens(source);
  if (tokens.length === 0) return;

  for (const token of tokens.reverse()) {
    deleteTextRange(container, token.textTo, token.to);
    deleteTextRange(container, token.from, token.textFrom);

    const currentTextLength = token.textTo - token.textFrom;
    const range = createTextRange(container, token.from, token.from + currentTextLength);
    if (!range) continue;

    const span = document.createElement("span");
    span.addClass("paper-hl");
    span.addClass(`paper-hl-${token.color}`);
    span.appendChild(range.extractContents());
    range.insertNode(span);
  }
}

function renderCurlyHighlightsInContainer(container: HTMLElement): void {
  for (let i = 0; i < 100; i += 1) {
    const match = findFirstCurlyHighlight(container);
    if (!match) return;

    const close = findClosingCurly(container, match.startNode, match.textFrom);
    if (!close) return;

    close.node.deleteData(close.offset, 1);
    match.startNode.deleteData(match.startOffset, match.textFrom - match.startOffset);

    const range = document.createRange();
    range.setStart(match.startNode, match.startOffset);
    if (match.startNode === close.node) {
      range.setEnd(close.node, close.offset - (match.textFrom - match.startOffset));
    } else {
      range.setEnd(close.node, close.offset);
    }

    const span = document.createElement("span");
    span.addClass("paper-hl");
    span.addClass(`paper-hl-${match.color}`);
    span.appendChild(range.extractContents());
    range.insertNode(span);
  }
}

function findFirstCurlyHighlight(container: HTMLElement): {
  startNode: Text;
  startOffset: number;
  textFrom: number;
  color: string;
} | null {
  const nodes = collectTextNodes(container);

  for (const node of nodes) {
    const text = node.textContent ?? "";
    const startOffset = text.indexOf("{!");
    if (startOffset === -1) continue;

    const colorStart = startOffset + 2;
    const colorEnd = text.indexOf(" ", colorStart);
    if (colorEnd === -1) continue;

    const color = text.slice(colorStart, colorEnd);
    if (!["yellow", "grey", "blue", "orange", "purple", "red"].includes(color)) continue;

    return {
      startNode: node,
      startOffset,
      textFrom: colorEnd + 1,
      color,
    };
  }

  return null;
}

function findClosingCurly(container: HTMLElement, startNode: Text, startOffset: number): { node: Text; offset: number } | null {
  const nodes = collectTextNodes(container);
  const startIndex = nodes.indexOf(startNode);
  if (startIndex === -1) return null;
  let inInlineMath = false;

  for (let i = startIndex; i < nodes.length; i += 1) {
    const node = nodes[i];
    const text = node.textContent ?? "";
    const searchFrom = node === startNode ? startOffset : 0;

    for (let offset = searchFrom; offset < text.length; offset += 1) {
      if (text[offset] === "$" && text[offset - 1] !== "\\") {
        inInlineMath = !inInlineMath;
        continue;
      }

      if (inInlineMath) {
        continue;
      }

      if (text[offset] === "}" && text[offset - 1] !== "\\") {
        return { node, offset };
      }
    }
  }

  return null;
}

function collectTextNodes(container: HTMLElement): Text[] {
  const nodes: Text[] = [];
  const walker = document.createTreeWalker(container, NodeFilter.SHOW_TEXT, {
    acceptNode(node: Node): number {
      const parent = node.parentElement;
      if (!parent || parent.closest(SKIP_SELECTOR)) {
        return NodeFilter.FILTER_REJECT;
      }
      return NodeFilter.FILTER_ACCEPT;
    },
  });

  let current = walker.nextNode() as Text | null;
  while (current) {
    nodes.push(current);
    current = walker.nextNode() as Text | null;
  }

  return nodes;
}

function deleteTextRange(container: HTMLElement, from: number, to: number): void {
  if (from >= to) return;

  const range = createTextRange(container, from, to);
  if (range) {
    range.deleteContents();
  }
}

function createTextRange(container: HTMLElement, from: number, to: number): Range | null {
  const start = findTextPosition(container, from);
  const end = findTextPosition(container, to);
  if (!start || !end) return null;

  const range = document.createRange();
  range.setStart(start.node, start.offset);
  range.setEnd(end.node, end.offset);
  return range;
}

function findTextPosition(container: HTMLElement, targetOffset: number): { node: Text; offset: number } | null {
  const walker = document.createTreeWalker(container, NodeFilter.SHOW_TEXT, {
    acceptNode(node: Node): number {
      const parent = node.parentElement;
      if (!parent || parent.closest(SKIP_SELECTOR)) {
        return NodeFilter.FILTER_REJECT;
      }
      return NodeFilter.FILTER_ACCEPT;
    },
  });

  let offset = 0;
  let current = walker.nextNode() as Text | null;
  let lastText: Text | null = null;

  while (current) {
    lastText = current;
    const length = current.textContent?.length ?? 0;
    if (targetOffset <= offset + length) {
      return { node: current, offset: targetOffset - offset };
    }
    offset += length;
    current = walker.nextNode() as Text | null;
  }

  if (lastText && targetOffset === offset) {
    return { node: lastText, offset: lastText.textContent?.length ?? 0 };
  }

  return null;
}
