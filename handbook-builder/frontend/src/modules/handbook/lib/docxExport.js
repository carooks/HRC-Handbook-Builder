// Exports an assembled handbook (markdown) to a real Word document (.docx) with:
//   * a generated title page (company + effective date),
//   * a field-based Table of Contents that Word auto-updates on open and that
//     hyperlinks to each Part / Policy / Subsection (Heading 1-3),
//   * heading styles so like items stay grouped (headings `keepNext` with the
//     text that follows them),
//   * bulleted / numbered lists whose items stay on one page where possible
//     (`keepLines` on every item, `keepNext` binding the list together and to
//     its lead-in paragraph),
//   * markdown tables rendered as Word tables (rows never split across pages),
//   * an Acknowledgement / signature page at the very end.
//
// .docx (Office Open XML) is required here: a "working table of contents" and
// keep-together pagination are field/-property features of Word documents, not
// something the legacy binary .doc format or a plain export can carry.

import {
  Document,
  Packer,
  Paragraph,
  TextRun,
  HeadingLevel,
  TableOfContents,
  PageBreak,
  AlignmentType,
  Table,
  TableRow,
  TableCell,
  WidthType,
  BorderStyle,
  LevelFormat,
  Header,
  Footer,
  PageNumber,
} from 'docx'

const ORDERED_REF = 'hb-ordered'

// ---- markdown -> block model ------------------------------------------------

const HEADING_RE = /^(#{1,6})\s+(.*?)\s*#*\s*$/
const BULLET_RE = /^(\s*)[-*]\s+(.*)$/
const ORDERED_RE = /^(\s*)\d+[.)]\s+(.*)$/
const HR_RE = /^\s*-{3,}\s*$/
const TABLE_SEP_RE = /^\s*\|?\s*:?-{2,}:?\s*(\|\s*:?-{2,}:?\s*)+\|?\s*$/

function isTableRow(line) {
  return /\|/.test(line) && line.trim().startsWith('|')
}

// Parse the handbook markdown into a flat list of blocks. Everything before the
// first `#` heading (the raw cover boilerplate) is dropped — a clean title page
// is generated instead.
function mdToBlocks(md) {
  const all = (md || '').replace(/\r\n?/g, '\n').split('\n')
  // Skip to the first level-1/2 heading so the generated title page is the cover.
  let start = 0
  for (let i = 0; i < all.length; i++) {
    const m = all[i].match(HEADING_RE)
    if (m && m[1].length <= 2) { start = i; break }
  }
  const lines = all.slice(start)
  const blocks = []
  let i = 0
  while (i < lines.length) {
    const line = lines[i]
    if (line.trim() === '') { i++; continue }
    if (HR_RE.test(line)) { i++; continue }
    if (/^<!--.*-->\s*$/.test(line.trim())) { i++; continue }

    const hm = line.match(HEADING_RE)
    if (hm) { blocks.push({ type: 'heading', level: hm[1].length, text: hm[2] }); i++; continue }

    // Table: a header row followed by a |---|---| separator.
    if (isTableRow(line) && i + 1 < lines.length && TABLE_SEP_RE.test(lines[i + 1])) {
      const rows = []
      rows.push(splitRow(line))
      i += 2 // skip header + separator
      while (i < lines.length && isTableRow(lines[i])) { rows.push(splitRow(lines[i])); i++ }
      blocks.push({ type: 'table', rows })
      continue
    }

    // List (bullet or ordered) — gather consecutive items.
    if (BULLET_RE.test(line) || ORDERED_RE.test(line)) {
      const ordered = ORDERED_RE.test(line) && !BULLET_RE.test(line)
      const items = []
      while (i < lines.length && (BULLET_RE.test(lines[i]) || ORDERED_RE.test(lines[i]))) {
        const bm = lines[i].match(BULLET_RE) || lines[i].match(ORDERED_RE)
        const indent = bm[1].replace(/\t/g, '  ').length
        items.push({ level: indent >= 2 ? 1 : 0, text: bm[2] })
        i++
      }
      blocks.push({ type: 'list', ordered, items })
      continue
    }

    // Paragraph — gather until a blank line or a structural line.
    const buf = [line]
    i++
    while (i < lines.length && lines[i].trim() !== '' && !lines[i].match(HEADING_RE) &&
           !BULLET_RE.test(lines[i]) && !ORDERED_RE.test(lines[i]) && !HR_RE.test(lines[i]) &&
           !isTableRow(lines[i])) {
      buf.push(lines[i]); i++
    }
    blocks.push({ type: 'paragraph', text: buf.join(' ') })
  }
  return blocks
}

function splitRow(line) {
  return line.replace(/^\s*\|/, '').replace(/\|\s*$/, '').split('|').map((c) => c.trim())
}

// ---- inline (bold / italic) -------------------------------------------------

// Convert markdown backslash escapes (\_, \[, \], \*, ...) back to literal
// characters. Without this, escaped signature blanks render as literal
// "\_\_\_\_" and "\[TO BE PLACED ...\]" leaks its backslashes into the docx.
const MD_ESCAPE_RE = /\\([\\`*_{}[\]()#+\-.!~|<>])/g
function unescapeMd(s) {
  return String(s ?? '').replace(MD_ESCAPE_RE, '$1')
}

// Plain (non-emphasis) text: unescape, then strip any UNMATCHED bold markers.
// Optional inline tokens that resolve to nothing leave "****" / "** **" behind,
// and an unbalanced "**" would otherwise print literally (the "86 stray **").
// Underscores are left untouched so signature blanks (____) survive.
function plainText(s) {
  return unescapeMd(s).replace(/\*\*/g, '')
}

function inlineRuns(text, base = {}) {
  // Collapse emphasis markers left empty when an optional token resolved to
  // nothing, so they can never form a stray/unbalanced "**".
  let t = String(text ?? '').replace(/\*\*\s*\*\*/g, '')
  const runs = []
  // Bold (**...**), italic (*...*), inline code (`...`). Underscores are NOT
  // treated as emphasis in this corpus — they are used for signature blanks.
  const re = /\*\*([^*]+?)\*\*|\*([^*]+?)\*|`([^`]+?)`/g
  let last = 0
  let m
  while ((m = re.exec(t))) {
    if (m.index > last) runs.push(new TextRun({ text: plainText(t.slice(last, m.index)), ...base }))
    if (m[1] != null) runs.push(new TextRun({ text: unescapeMd(m[1]), bold: true, ...base }))
    else if (m[2] != null) runs.push(new TextRun({ text: unescapeMd(m[2]), italics: true, ...base }))
    else runs.push(new TextRun({ text: unescapeMd(m[3]), font: 'Consolas', ...base }))
    last = re.lastIndex
  }
  if (last < t.length) runs.push(new TextRun({ text: plainText(t.slice(last)), ...base }))
  if (!runs.length) runs.push(new TextRun({ text: '', ...base }))
  return runs
}

const HEADING_LEVELS = {
  1: HeadingLevel.HEADING_1,
  2: HeadingLevel.HEADING_2,
  3: HeadingLevel.HEADING_3,
  4: HeadingLevel.HEADING_4,
  5: HeadingLevel.HEADING_5,
  6: HeadingLevel.HEADING_6,
}

// ---- block model -> docx paragraphs ----------------------------------------

function blocksToChildren(blocks) {
  const children = []
  let seenH1 = false
  for (let b = 0; b < blocks.length; b++) {
    const block = blocks[b]
    const next = blocks[b + 1]

    if (block.type === 'heading') {
      const isH1 = block.level === 1
      children.push(new Paragraph({
        heading: HEADING_LEVELS[block.level] || HeadingLevel.HEADING_6,
        children: inlineRuns(block.text),
        keepNext: true, // keep a heading with the content beneath it
        keepLines: true,
        // Start every major Part / state supplement on a fresh page (skip the
        // very first one so it doesn't leave a blank page after the ToC).
        pageBreakBefore: isH1 && seenH1,
        spacing: { before: block.level <= 2 ? 240 : 160, after: 80 },
      }))
      if (isH1) seenH1 = true
      continue
    }

    if (block.type === 'paragraph') {
      // If this paragraph leads directly into a list, keep it with the list.
      const leadIntoList = next && next.type === 'list'
      children.push(new Paragraph({
        children: inlineRuns(block.text),
        spacing: { after: 120, line: 276 },
        keepLines: true,
        keepNext: !!leadIntoList,
      }))
      continue
    }

    if (block.type === 'list') {
      const n = block.items.length
      block.items.forEach((item, idx) => {
        const notLast = idx < n - 1
        children.push(new Paragraph({
          children: inlineRuns(item.text),
          ...(block.ordered
            ? { numbering: { reference: ORDERED_REF, level: item.level } }
            : { bullet: { level: item.level } }),
          spacing: { after: 60, line: 276 },
          keepLines: true, // never split a single item across a page
          keepNext: notLast, // hold the list together on one page where it fits
        }))
      })
      continue
    }

    if (block.type === 'table') {
      children.push(buildTable(block.rows))
      children.push(new Paragraph({ text: '', spacing: { after: 120 } }))
      continue
    }
  }
  return children
}

function buildTable(rows) {
  const [header, ...bodyRows] = rows
  const cols = header.length
  const mkCell = (text, isHeader) =>
    new TableCell({
      width: { size: Math.floor(100 / cols), type: WidthType.PERCENTAGE },
      shading: isHeader ? { fill: 'F1F5F9' } : undefined,
      children: [new Paragraph({ children: inlineRuns(text || '', isHeader ? { bold: true } : {}), spacing: { after: 0 } })],
    })
  const tableRows = [
    new TableRow({ tableHeader: true, cantSplit: true, children: header.map((c) => mkCell(c, true)) }),
    ...bodyRows.map((r) => new TableRow({
      cantSplit: true,
      children: Array.from({ length: cols }, (_, c) => mkCell(r[c] ?? '', false)),
    })),
  ]
  return new Table({ width: { size: 100, type: WidthType.PERCENTAGE }, rows: tableRows })
}

// ---- title page + acknowledgement/signature page ---------------------------

function titlePage({ clientName, effectiveDate, states }) {
  const out = [
    new Paragraph({ text: '', spacing: { before: 2400 } }),
    new Paragraph({
      alignment: AlignmentType.CENTER,
      children: [new TextRun({ text: clientName || 'Company', bold: true, size: 56, color: '1F3B57' })],
      spacing: { after: 120 },
    }),
    new Paragraph({
      alignment: AlignmentType.CENTER,
      children: [new TextRun({ text: 'EMPLOYEE HANDBOOK', bold: true, size: 40, color: '334155' })],
      spacing: { after: 200 },
    }),
    new Paragraph({
      alignment: AlignmentType.CENTER,
      children: [new TextRun({ text: 'Solutions for Your Success', italics: true, size: 24, color: '64748B' })],
      spacing: { after: 600 },
    }),
  ]
  if (effectiveDate) {
    out.push(new Paragraph({
      alignment: AlignmentType.CENTER,
      children: [new TextRun({ text: `Effective ${effectiveDate}`, bold: true, size: 26, color: '334155' })],
      spacing: { after: 120 },
    }))
  }
  if (states && states.length) {
    out.push(new Paragraph({
      alignment: AlignmentType.CENTER,
      children: [new TextRun({ text: `State supplements: ${states.join(', ')}`, size: 20, color: '64748B' })],
    }))
  }
  out.push(new Paragraph({ children: [new PageBreak()] }))
  return out
}

function tocPage() {
  return [
    new Paragraph({ heading: HeadingLevel.HEADING_1, children: [new TextRun('Table of Contents')], spacing: { after: 160 } }),
    new TableOfContents('Table of Contents', { hyperlink: true, headingStyleRange: '1-3' }),
    new Paragraph({ children: [new PageBreak()] }),
  ]
}

// Running header (client name) — omitted on the title page via `first`.
function runningHeader(clientName) {
  return new Header({
    children: [new Paragraph({
      alignment: AlignmentType.RIGHT,
      children: [new TextRun({ text: `${clientName || 'Company'} — Employee Handbook`, size: 16, color: '94A3B8' })],
    })],
  })
}

// Footer with page numbers ("Page X of Y") — the 244-page doc had none.
function pageFooter() {
  return new Footer({
    children: [new Paragraph({
      alignment: AlignmentType.CENTER,
      children: [
        new TextRun({ text: 'Page ', size: 16, color: '64748B' }),
        new TextRun({ children: [PageNumber.CURRENT], size: 16, color: '64748B' }),
        new TextRun({ text: ' of ', size: 16, color: '64748B' }),
        new TextRun({ children: [PageNumber.TOTAL_PAGES], size: 16, color: '64748B' }),
      ],
    })],
  })
}

function signatureLine(label) {
  return [
    new Paragraph({
      spacing: { before: 480, after: 40 },
      border: { bottom: { style: BorderStyle.SINGLE, size: 6, color: '334155', space: 1 } },
      children: [new TextRun({ text: '' })],
      keepNext: true,
      keepLines: true,
    }),
    new Paragraph({
      children: [new TextRun({ text: label, size: 18, color: '64748B' })],
      spacing: { after: 80 },
      keepLines: true,
    }),
  ]
}

function acknowledgementPage({ clientName, effectiveDate }) {
  const company = clientName || 'the Company'
  const dated = effectiveDate ? ` dated ${effectiveDate}` : ''
  return [
    new Paragraph({ children: [new PageBreak()] }),
    new Paragraph({ heading: HeadingLevel.HEADING_1, children: [new TextRun('Acknowledgement of Receipt')], keepNext: true, spacing: { after: 160 } }),
    new Paragraph({
      children: inlineRuns(
        `I acknowledge that I have received a copy of the ${company} Employee Handbook${dated}. ` +
        'I understand that it is my responsibility to read, understand, and comply with the policies ' +
        'contained in this handbook and any revisions made to it.',
      ),
      spacing: { after: 120, line: 276 },
      keepLines: true,
    }),
    new Paragraph({
      children: inlineRuns(
        'I understand that this handbook is not a contract of employment, express or implied, and does ' +
        'not guarantee employment for any specific length of time. I understand that my employment is ' +
        'at-will, meaning that either I or the Company may end the employment relationship at any time, ' +
        'with or without cause and with or without notice.',
      ),
      spacing: { after: 120, line: 276 },
      keepLines: true,
    }),
    new Paragraph({
      children: inlineRuns(
        'If I have any questions about the content or interpretation of this handbook, I will contact ' +
        'Human Resources.',
      ),
      spacing: { after: 120, line: 276 },
      keepLines: true,
    }),
    ...signatureLine('Employee Signature'),
    ...signatureLine('Printed Name'),
    ...signatureLine('Date'),
  ]
}

// ---- public API -------------------------------------------------------------

export async function buildHandbookDocxBlob({ md, clientName, effectiveDate, states = [] }) {
  const bodyChildren = blocksToChildren(mdToBlocks(md))

  const doc = new Document({
    creator: 'OneDigital HR Consulting Hub',
    title: `${clientName || 'Company'} Employee Handbook`,
    // Prompt Word to refresh the TOC field the first time the document opens.
    features: { updateFields: true },
    numbering: {
      config: [
        {
          reference: ORDERED_REF,
          levels: [
            { level: 0, format: LevelFormat.DECIMAL, text: '%1.', alignment: AlignmentType.START,
              style: { paragraph: { indent: { left: 720, hanging: 360 } } } },
            { level: 1, format: LevelFormat.LOWER_LETTER, text: '%2.', alignment: AlignmentType.START,
              style: { paragraph: { indent: { left: 1440, hanging: 360 } } } },
          ],
        },
      ],
    },
    styles: {
      default: {
        document: { run: { font: 'Calibri', size: 22 } },
      },
      // Brand-navy headings (instead of Word's default blue). These still carry
      // the Heading 1-3 outline levels the Table of Contents collects.
      paragraphStyles: [
        { id: 'Heading1', name: 'Heading 1', basedOn: 'Normal', next: 'Normal', quickFormat: true,
          run: { font: 'Calibri', size: 32, bold: true, color: '1F3B57' },
          paragraph: { spacing: { before: 240, after: 80 }, keepNext: true } },
        { id: 'Heading2', name: 'Heading 2', basedOn: 'Normal', next: 'Normal', quickFormat: true,
          run: { font: 'Calibri', size: 26, bold: true, color: '1F3B57' },
          paragraph: { spacing: { before: 200, after: 80 }, keepNext: true } },
        { id: 'Heading3', name: 'Heading 3', basedOn: 'Normal', next: 'Normal', quickFormat: true,
          run: { font: 'Calibri', size: 23, bold: true, color: '334155' },
          paragraph: { spacing: { before: 160, after: 60 }, keepNext: true } },
      ],
    },
    sections: [
      {
        properties: {
          titlePage: true, // cover uses the empty `first` header/footer
          page: { margin: { top: 1440, right: 1440, bottom: 1440, left: 1440 } },
        },
        headers: {
          default: runningHeader(clientName),
          first: new Header({ children: [new Paragraph({ text: '' })] }),
        },
        footers: {
          default: pageFooter(),
          first: new Footer({ children: [new Paragraph({ text: '' })] }),
        },
        children: [
          ...titlePage({ clientName, effectiveDate, states }),
          ...tocPage(),
          ...bodyChildren,
          ...acknowledgementPage({ clientName, effectiveDate }),
        ],
      },
    ],
  })

  return Packer.toBlob(doc)
}

export function handbookDocxFilename(clientName) {
  const base = String(clientName || 'handbook').replace(/\W+/g, '-').replace(/^-+|-+$/g, '').toLowerCase() || 'handbook'
  return `${base}-employee-handbook.docx`
}

// Convenience: build + trigger a browser download.
export async function downloadHandbookDocx({ md, clientName, effectiveDate, states }) {
  const blob = await buildHandbookDocxBlob({ md, clientName, effectiveDate, states })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = handbookDocxFilename(clientName)
  document.body.appendChild(a)
  a.click()
  a.remove()
  URL.revokeObjectURL(url)
}
