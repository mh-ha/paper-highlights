#!/usr/bin/env python3
"""Validate release metadata and built artifacts for Paper Highlights."""

from __future__ import annotations

import json
import sys
from pathlib import Path


ROOT = Path(__file__).resolve().parents[1]


def load_json(path: Path) -> dict:
    try:
        return json.loads(path.read_text(encoding="utf-8"))
    except Exception as exc:
        raise SystemExit(f"invalid JSON: {path.relative_to(ROOT)}: {exc}") from exc


def require(condition: bool, message: str) -> None:
    if not condition:
        raise SystemExit(message)


def main() -> int:
    manifest = load_json(ROOT / "manifest.json")
    package = load_json(ROOT / "package.json")
    package_lock = load_json(ROOT / "package-lock.json")
    versions = load_json(ROOT / "versions.json")

    version = manifest.get("version")
    min_app_version = manifest.get("minAppVersion")

    require(version, "manifest.json is missing version")
    require(min_app_version, "manifest.json is missing minAppVersion")
    require(package.get("version") == version, "package.json version does not match manifest.json")
    require(package_lock.get("version") == version, "package-lock.json version does not match manifest.json")
    require(versions.get(version) == min_app_version, "versions.json is missing the manifest version/minAppVersion pair")

    required_files = [
        "main.js",
        "manifest.json",
        "styles.css",
        "versions.json",
        "README.md",
        "LICENSE",
        "CHANGELOG.md",
        "RELEASE.md",
    ]

    for name in required_files:
        path = ROOT / name
        require(path.exists(), f"missing required release file: {name}")
        require(path.stat().st_size > 0, f"required release file is empty: {name}")

    print(f"release check ok: {version} requires Obsidian {min_app_version}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
