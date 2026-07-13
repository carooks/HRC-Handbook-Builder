"""
Ingest the real handbook source content into the frontend so the wizard can
generate complete drafts instead of the tiny sample stub.

Copies:
  - National Handbook 2026.md                        -> frontend .../data/baseBodies/national.md
  - review-drafts/<xx>-supplement-compiled.md (x51)  -> frontend .../data/supplements/<XX>.md

Both use the same {{TOKEN}} / {{#IF_...}} mustache system, filled at runtime by
lib/tokenTemplate.js. This script only relocates the markdown (no transformation)
so the source-of-truth files stay authoritative.

Re-run: python "Intake/ingest_national_and_supplements.py"
"""

import json
import re
import shutil
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
FRONTEND_DATA = ROOT / "handbook-builder" / "frontend" / "src" / "modules" / "handbook" / "data"
SUPPLEMENT_SRC = ROOT / "handbook-builder" / "handbook-builder" / "review-drafts"
NATIONAL_SRC = ROOT / "National Handbook 2026.md"

BASE_BODIES_DIR = FRONTEND_DATA / "baseBodies"
SUPPLEMENTS_DIR = FRONTEND_DATA / "supplements"

SUPP_RE = re.compile(r"^([a-z]{2})-supplement-compiled\.md$", re.IGNORECASE)


def copy_national() -> dict:
    BASE_BODIES_DIR.mkdir(parents=True, exist_ok=True)
    if not NATIONAL_SRC.exists():
        raise FileNotFoundError(f"Missing national source: {NATIONAL_SRC}")
    dest = BASE_BODIES_DIR / "national.md"
    text = NATIONAL_SRC.read_text(encoding="utf-8")
    dest.write_text(text, encoding="utf-8")
    return {"key": "national", "chars": len(text)}


def copy_supplements() -> list:
    SUPPLEMENTS_DIR.mkdir(parents=True, exist_ok=True)
    entries = []
    for src in sorted(SUPPLEMENT_SRC.glob("*-supplement-compiled.md")):
        m = SUPP_RE.match(src.name)
        if not m:
            continue
        code = m.group(1).upper()
        text = src.read_text(encoding="utf-8")
        (SUPPLEMENTS_DIR / f"{code}.md").write_text(text, encoding="utf-8")
        entries.append({"state": code, "chars": len(text)})
    return entries


def main():
    nat = copy_national()
    supps = copy_supplements()

    (BASE_BODIES_DIR / "index.json").write_text(
        json.dumps({"bodies": [nat]}, indent=2), encoding="utf-8"
    )
    (SUPPLEMENTS_DIR / "index.json").write_text(
        json.dumps({"states": [e["state"] for e in supps]}, indent=2), encoding="utf-8"
    )

    print(f"national.md  {nat['chars']:>8,} chars")
    print(f"supplements  {len(supps)} states: {', '.join(e['state'] for e in supps)}")
    for e in supps:
        print(f"  {e['state']}  {e['chars']:>8,} chars")


if __name__ == "__main__":
    main()
