"""Convert the clean-rev state base-template .docx files into Markdown so the
frontend can load them and run [Bracket] placeholder substitution.

Output: one <STATE>.md per template under
  handbook-builder/frontend/src/modules/handbook/data/baseTemplates/
plus an index.json mapping state code -> { file, title, source }.

Run:  python "Intake/convert_base_templates.py"
"""
import json
import os
import re
from docx import Document
from docx.oxml.ns import qn

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT_DIR = os.path.join(
    ROOT, "handbook-builder", "frontend", "src", "modules", "handbook",
    "data", "baseTemplates",
)

# state -> (folder, clean-rev filename, title)
TEMPLATES = {
    "CT": ("HRC Handbook - Connecticut Template", "Connecticut Handbook (rev. 02.26).docx", "Connecticut Handbook"),
    "MD": ("HRC Handbook - Maryland Template", "Maryland Handbook (rev 06.26).docx", "Maryland Handbook"),
    "MA": ("HRC Handbook - Massachusetts Template", "Massachusetts Handbook (rev. 06.26).docx", "Massachusetts Handbook"),
    "NH": ("HRC Handbook - New Hampshire Template", "New Hampshire Handbook (rev 01.26).docx", "New Hampshire Handbook"),
    "NJ": ("HRC Handbook - New Jersey Template", "New Jersey Handbook (rev 06.2026).docx", "New Jersey Handbook"),
    "NY": ("HRC Handbook - New York Template", "New York Handbook (rev. 02.26).docx", "New York Handbook"),
    "VT": ("HRC Handbook - Vermont Template", "Vermont Handbook Template (rev 12.25).docx", "Vermont Handbook"),
    "VA": ("HRC Handbook - Virginia Template", "Virginia Handbook Template (rev 07.26).docx", "Virginia Handbook"),
    "WA": ("HRC Handbook - Washington Template", "Washington Handbook Template (rev. 06.26).docx", "Washington Handbook"),
}


def para_text(p):
    """Full visible text of a paragraph, preserving [Bracket] runs."""
    return "".join(node.text or "" for node in p._p.iter(qn("w:t")))


def heading_level(p):
    name = (p.style.name or "").lower() if p.style else ""
    m = re.match(r"heading (\d+)", name)
    if m:
        return min(int(m.group(1)), 6)
    if name in ("title",):
        return 1
    return 0


def is_list(p):
    name = (p.style.name or "").lower() if p.style else ""
    return "list" in name or p._p.find(qn("w:numPr")) is not None


def para_to_md(p):
    text = para_text(p).rstrip()
    if not text.strip():
        return ""
    lvl = heading_level(p)
    if lvl:
        return f"{'#' * lvl} {text.strip()}"
    if is_list(p):
        return f"- {text.strip()}"
    return text


def iter_block_items(doc):
    """Yield paragraphs and tables in document order."""
    body = doc.element.body
    from docx.table import Table
    from docx.text.paragraph import Paragraph
    for child in body.iterchildren():
        if child.tag == qn("w:p"):
            yield Paragraph(child, doc)
        elif child.tag == qn("w:tbl"):
            yield Table(child, doc)


def table_to_md(tbl):
    rows = []
    for row in tbl.rows:
        cells = [" ".join(para_text(p).strip() for p in cell.paragraphs).strip() for cell in row.cells]
        rows.append(cells)
    if not rows:
        return ""
    width = max(len(r) for r in rows)
    rows = [r + [""] * (width - len(r)) for r in rows]
    out = ["| " + " | ".join(c.replace("|", "\\|") for c in rows[0]) + " |"]
    out.append("| " + " | ".join(["---"] * width) + " |")
    for r in rows[1:]:
        out.append("| " + " | ".join(c.replace("|", "\\|") for c in r) + " |")
    return "\n".join(out)


def convert(path):
    doc = Document(path)
    from docx.table import Table
    lines = []
    for block in iter_block_items(doc):
        if isinstance(block, Table):
            md = table_to_md(block)
            if md:
                lines.append("")
                lines.append(md)
                lines.append("")
        else:
            md = para_to_md(block)
            lines.append(md)
    # collapse 3+ blank lines to a single blank line
    text = "\n".join(lines)
    text = re.sub(r"\n{3,}", "\n\n", text).strip() + "\n"
    return text


def main():
    os.makedirs(OUT_DIR, exist_ok=True)
    index = {}
    for state, (folder, fname, title) in TEMPLATES.items():
        src = os.path.join(ROOT, folder, fname)
        if not os.path.exists(src):
            print(f"SKIP {state}: missing {src}")
            continue
        md = convert(src)
        out_path = os.path.join(OUT_DIR, f"{state}.md")
        with open(out_path, "w", encoding="utf-8") as fh:
            fh.write(md)
        brackets = len(set(re.findall(r"\[[^\][]+\]", md)))
        index[state] = {"file": f"{state}.md", "title": title, "source": fname}
        print(f"OK   {state}: {len(md):>7} chars, {brackets} unique [brackets] -> {out_path}")
    with open(os.path.join(OUT_DIR, "index.json"), "w", encoding="utf-8") as fh:
        json.dump(index, fh, indent=2)
    print(f"\nWrote {len(index)} templates + index.json to {OUT_DIR}")


if __name__ == "__main__":
    main()
