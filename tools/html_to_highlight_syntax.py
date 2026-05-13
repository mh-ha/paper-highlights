#!/usr/bin/env python3
"""Convert existing inline HTML paper highlights to compact Obsidian syntax."""

from __future__ import annotations

import argparse
import html
import re
from pathlib import Path


STYLE_COLOR_MAP = {
    "255, 250, 173": "yellow",
    "230, 230, 230": "grey",
    "184, 214, 255": "blue",
    "255, 209, 158": "orange",
    "220, 194, 255": "purple",
    "255, 179, 179": "red",
}

CLASS_COLOR_RE = re.compile(r"\bpaper-hl-(yellow|grey|blue|orange|purple|red)\b")
SPAN_RE = re.compile(
    r"<span(?P<attrs>[^>]*)>(?P<body>.*?)</span>",
    flags=re.IGNORECASE | re.DOTALL,
)


def escape_highlight_text(text: str) -> str:
    return text.replace("}", "\\}")


def detect_color(attrs: str) -> str | None:
    class_match = CLASS_COLOR_RE.search(attrs)
    if class_match:
        return class_match.group(1)

    normalized_attrs = re.sub(r"\s+", " ", attrs)
    for rgb, color in STYLE_COLOR_MAP.items():
        if rgb in normalized_attrs:
            return color

    return None


def convert_html_highlights(markdown: str) -> str:
    def replace(match: re.Match[str]) -> str:
        attrs = match.group("attrs")
        color = detect_color(attrs)
        if color is None:
            return match.group(0)

        body = match.group("body")
        if "<" in body or ">" in body:
            return match.group(0)

        text = html.unescape(body)
        return f"{{!{color} {escape_highlight_text(text)}}}"

    converted = SPAN_RE.sub(replace, markdown)
    return re.sub(
        r"(\{!(?:yellow|grey|blue|orange|purple|red) [^}\n]+?\})(\[ᵍ\]\()",
        r"\1 \2",
        converted,
    )


def self_test() -> None:
    source = (
        '<span class="paper-hl paper-hl-blue">recurrent normalization</span> '
        '<span style="background: rgba(255, 209, 158, 0.55);">place cells</span>[ᵍ](#g-place-cells)'
    )
    expected = (
        "{!blue recurrent normalization} "
        "{!orange place cells} [ᵍ](#g-place-cells)"
    )
    actual = convert_html_highlights(source)
    if actual != expected:
        raise AssertionError(f"unexpected conversion:\n{actual}\n!=\n{expected}")
    print("self-test passed")


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("input", nargs="?", type=Path)
    parser.add_argument("output", nargs="?", type=Path)
    parser.add_argument("--self-test", action="store_true")
    args = parser.parse_args()

    if args.self_test:
        self_test()
        return

    if args.input is None or args.output is None:
        parser.error("input and output are required unless --self-test is used")

    source = args.input.read_text(encoding="utf-8")
    converted = convert_html_highlights(source)
    args.output.write_text(converted, encoding="utf-8")


if __name__ == "__main__":
    main()
