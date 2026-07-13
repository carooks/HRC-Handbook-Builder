// Heuristic parser for a consultant-completed client intake form (.xlsx/.csv).
//
// Intake forms come in two common shapes, both supported here:
//   1. Key/Value  — a tall two-column sheet: [Field, Value] pairs down the rows.
//   2. Record     — a header row + a single data row (one column per field).
//
// The FIELD_ALIASES map is the tuning surface: adjust the alias lists to match a
// specific client's intake template. `extractStateCodes` handles state values in
// any format ("CA, NV", "California and Nevada", etc.).
import { readFileToRows, normLabel } from './workbook'
import { extractStateCodes } from './states'
import { parseIntakeDocx } from './intakeDocx'

// Canonical intake fields -> the header/label variants we accept for each.
const FIELD_ALIASES = {
  company_name: ['company name', 'company', 'employer', 'employer name', 'organization', 'organization name', 'legal name', 'legal entity name', 'client name', 'business name', 'entity name'],
  dba: ['dba', 'doing business as', 'trade name'],
  ein: ['ein', 'fein', 'federal ein', 'federal tax id', 'tax id', 'employer id'],
  address: ['address', 'street address', 'company address', 'headquarters', 'hq address', 'principal address', 'mailing address', 'business address'],
  city: ['city'],
  state: ['state', 'hq state', 'headquarters state', 'primary state'],
  zip: ['zip', 'zip code', 'postal code'],
  states: ['states', 'operating states', 'states of operation', 'states where you operate', 'worksite states', 'locations', 'work locations', 'states with employees'],
  employee_count: ['employee count', 'number of employees', 'total employees', 'total ees', 'headcount', 'head count', 'of employees', 'ee count', 'number of ee', 'employees'],
  industry: ['industry', 'sector', 'naics'],
  hr_contact: ['hr contact', 'hr contact name', 'human resources contact', 'hr representative', 'hr rep', 'primary contact'],
  hr_email: ['hr email', 'contact email', 'email', 'hr contact email'],
  hr_phone: ['hr phone', 'contact phone', 'phone', 'phone number', 'hr contact phone'],
  atwill_authority: ['at will authority', 'who may alter at will', 'who may alter the at will relationship', 'at will alteration authority'],
  pay_frequency: ['pay frequency', 'payroll frequency', 'how often are employees paid', 'pay period'],
  effective_date: ['effective date', 'handbook effective date', 'policy effective date'],
}

// Yes/no answers we may want to surface as policy signals. The value is a hint
// for humans; the actual policy trigger logic lives in reconcile/derive.
const YES = new Set(['y', 'yes', 'true', 'x', '1', 'checked'])
const NO = new Set(['n', 'no', 'false', '0', 'unchecked'])

function coerceBool(v) {
  const s = normLabel(v)
  if (YES.has(s)) return true
  if (NO.has(s)) return false
  return null
}

function coerceCount(v) {
  if (v == null) return null
  const n = parseInt(String(v).replace(/[^0-9]/g, ''), 10)
  return Number.isFinite(n) ? n : null
}

// Turn the raw sheet into a flat { normalizedLabel: value } map, detecting the
// key/value vs record orientation automatically.
function buildLabelMap(aoa) {
  const rows = aoa.filter((r) => r.some((c) => String(c).trim() !== ''))
  if (!rows.length) return { map: {}, extraFlags: {} }

  // Score a key/value layout: many rows, first column looks like labels and the
  // second column holds values.
  const twoColRows = rows.filter((r) => String(r[0] ?? '').trim() && String(r[1] ?? '').trim())
  const looksKeyValue = rows.length >= 4 && twoColRows.length >= Math.max(3, rows.length * 0.4)

  const map = {}
  const extraFlags = {}
  if (looksKeyValue) {
    for (const r of rows) {
      const label = normLabel(r[0])
      if (!label) continue
      const value = r.slice(1).find((c) => String(c).trim() !== '')
      if (value == null || String(value).trim() === '') continue
      map[label] = value
      const b = coerceBool(value)
      if (b !== null) extraFlags[label] = b
    }
  } else {
    // Record layout: header row + first non-empty data row.
    const header = rows[0]
    const data = rows[1] || []
    header.forEach((h, i) => {
      const label = normLabel(h)
      if (!label) return
      const value = data[i]
      if (value == null || String(value).trim() === '') return
      map[label] = value
      const b = coerceBool(value)
      if (b !== null) extraFlags[label] = b
    })
  }
  return { map, extraFlags }
}

function findField(map, aliases) {
  const keys = Object.keys(map)
  const norm = aliases.map(normLabel)
  for (const k of keys) if (norm.includes(k)) return map[k]
  for (const k of keys) {
    if (norm.some((w) => w && (k.includes(w) || (w.includes(k) && k.length >= 3)))) return map[k]
  }
  return undefined
}

// Parse an intake File into a structured profile.
// Dispatches on file type:
//   - .docx  -> the deterministic intake-form parser (hidden manifest keys +
//               validation gate). This is the authoritative path.
//   - .xlsx/.xls/.csv -> the heuristic label-matching fallback below.
export async function parseIntakeFile(file) {
  const name = (file?.name || '').toLowerCase()
  if (name.endsWith('.docx')) {
    const result = await parseIntakeDocx(file)
    return { ...result, kind: 'docx' }
  }
  return { ...(await parseIntakeSheet(file)), kind: 'sheet' }
}

// Heuristic xlsx/csv fallback parser.
// Returns: {
//   fields: { company_name, ein, address, ..., employee_count(number|null) },
//   states: [ 'CA', ... ],
//   flags:  { <normalizedLabel>: true|false },
//   raw:    { labelMap },
// }
export async function parseIntakeSheet(file) {
  const { aoa } = await readFileToRows(file)
  const { map, extraFlags } = buildLabelMap(aoa)

  const fields = {}
  for (const [key, aliases] of Object.entries(FIELD_ALIASES)) {
    const val = findField(map, aliases)
    if (val !== undefined && String(val).trim() !== '') fields[key] = String(val).trim()
  }
  if (fields.employee_count != null) fields.employee_count = coerceCount(fields.employee_count)

  // States: union of an explicit "states" field, a single "state" field, and any
  // state names mentioned in the address.
  const states = new Set()
  for (const src of [fields.states, fields.state, fields.address, fields.city]) {
    for (const code of extractStateCodes(src)) states.add(code)
  }

  return {
    fields,
    states: [...states],
    flags: extraFlags,
    raw: { labelMap: map },
  }
}
