// Reads an uploaded .xlsx/.xls/.csv file into rows using SheetJS.
// Untrusted client files are parsed with dense mode and without formula eval.
import * as XLSX from 'xlsx'

const MAX_BYTES = 15 * 1024 * 1024 // 15 MB guard for browser parsing

// Returns { sheetNames, aoa } where aoa is an array-of-arrays of the first sheet
// (header row included). Cells are coerced to trimmed strings/numbers.
export async function readFileToRows(file) {
  if (!file) throw new Error('No file provided')
  if (file.size > MAX_BYTES) throw new Error('File is too large (max 15 MB)')

  const buf = await file.arrayBuffer()
  const wb = XLSX.read(buf, { type: 'array', cellDates: true, cellFormula: false, cellHTML: false })
  const sheetName = wb.SheetNames[0]
  if (!sheetName) throw new Error('Workbook has no sheets')
  const ws = wb.Sheets[sheetName]
  const aoa = XLSX.utils.sheet_to_json(ws, { header: 1, blankrows: false, defval: '', raw: true })
  return { sheetNames: wb.SheetNames, aoa }
}

// Normalize a header/label cell for fuzzy matching.
export function normLabel(s) {
  return String(s ?? '')
    .toLowerCase()
    .replace(/[_\-/]+/g, ' ')
    .replace(/[^a-z0-9 ]+/g, '')
    .replace(/\s+/g, ' ')
    .trim()
}

// Find the index of the first column whose header matches any alias (exact-ish,
// then contains). Returns -1 when nothing matches.
export function matchColumn(headers, aliases) {
  const norm = headers.map(normLabel)
  const wanted = aliases.map(normLabel)
  // exact match first
  for (let i = 0; i < norm.length; i++) if (wanted.includes(norm[i])) return i
  // contains match second
  for (let i = 0; i < norm.length; i++) {
    if (wanted.some((w) => w && (norm[i].includes(w) || w.includes(norm[i]) && norm[i].length >= 3))) return i
  }
  return -1
}
