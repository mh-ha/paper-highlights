#!/usr/bin/env python3
"""Install the built Paper Highlights plugin into an Obsidian vault."""

from __future__ import annotations

import argparse
import json
import shutil
from pathlib import Path


PLUGIN_ID = "paper-highlights"
REQUIRED_FILES = ("main.js", "manifest.json", "styles.css")


def install_to_vault(vault: Path, enable: bool) -> Path:
    source_root = Path(__file__).resolve().parents[1]
    vault = vault.expanduser().resolve()
    obsidian_dir = vault / ".obsidian"

    if not obsidian_dir.is_dir():
        raise FileNotFoundError(f"not an Obsidian vault: {vault} (.obsidian not found)")

    missing = [name for name in REQUIRED_FILES if not (source_root / name).is_file()]
    if missing:
        raise FileNotFoundError(
            "missing built plugin files: "
            + ", ".join(missing)
            + " (run `npm run build` first)"
        )

    target = obsidian_dir / "plugins" / PLUGIN_ID
    target.mkdir(parents=True, exist_ok=True)

    for name in REQUIRED_FILES:
        shutil.copy2(source_root / name, target / name)

    if enable:
        enable_plugin(obsidian_dir)

    return target


def enable_plugin(obsidian_dir: Path) -> None:
    community_plugins = obsidian_dir / "community-plugins.json"
    if community_plugins.is_file():
        enabled = json.loads(community_plugins.read_text(encoding="utf-8"))
    else:
        enabled = []

    if PLUGIN_ID not in enabled:
        enabled.append(PLUGIN_ID)
        community_plugins.write_text(
            json.dumps(enabled, indent=2, ensure_ascii=False) + "\n",
            encoding="utf-8",
        )


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("vault", type=Path, help="Path to an Obsidian vault root")
    parser.add_argument(
        "--no-enable",
        action="store_true",
        help="Copy plugin files without adding the plugin id to community-plugins.json",
    )
    args = parser.parse_args()

    target = install_to_vault(args.vault, enable=not args.no_enable)
    print(f"installed {PLUGIN_ID} to {target}")
    if not args.no_enable:
        print(f"enabled {PLUGIN_ID} in {target.parents[1] / 'community-plugins.json'}")


if __name__ == "__main__":
    main()
