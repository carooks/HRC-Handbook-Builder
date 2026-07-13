// In-browser parser for the Employee Handbook Intake Form (.docx).
//
// Mirrors Intake/intake_form_parser.py exactly. The form encodes each field's
// manifest key so parsing is deterministic (no fuzzy text matching):
//   - CLIENT version (2-col table): key hidden as [[KEY]] inside the question cell,
//     answer in column 2.
//   - INTERNAL v2 version (3-col table): visible FIELD KEY in column 1, answer in
//     column 3.
// One parser auto-detects the format. Unanswered fields are `null` (never false).
import JSZip from 'jszip'
import { INTAKE_FIELD_MAP } from './intakeFields'
import { STATE_CODES } from './states'

const W = 'http://schemas.openxmlformats.org/wordprocessingml/2006/main'

const DENYLIST = new Set([
  '', 'n/a', 'na', 'click or tap here to enter text.', 'mm/dd/yyyy', 'name@company.com',
])
const DENY_PATTERNS = [/^\(?555\)?[\s-]/, /@example\.com$/i]

function isEmpty(v) {
  const s = (v ?? '').toString().trim()
  if (DENYLIST.has(s.toLowerCase())) return true
  return DENY_PATTERNS.some((p) => p.test(s))
}

// Concatenate all <w:t> text within an element (includes hidden runs).
function allText(el) {
  let out = ''
  const nodes = el.getElementsByTagNameNS(W, 't')
  for (let i = 0; i < nodes.length; i++) out += nodes[i].textContent || ''
  return out
}

function hiddenKey(cellEl) {
  const m = allText(cellEl).match(/\[\[([A-Z][A-Za-z0-9_]{2,})\]\]/)
  return m ? m[1] : null
}

// Visible text: cell text minus the [[KEY]] markers, with paragraphs as newlines.
function visibleText(cellEl) {
  const paras = cellEl.getElementsByTagNameNS(W, 'p')
  const parts = []
  for (let i = 0; i < paras.length; i++) parts.push(allText(paras[i]))
  return parts.join('\n').replace(/\[\[[A-Za-z0-9_]+\]\]/g, '').trim()
}

function rowCells(rowEl) {
  // Direct child <w:tc> only (avoid nested-table cells).
  const cells = []
  for (let i = 0; i < rowEl.childNodes.length; i++) {
    const n = rowEl.childNodes[i]
    if (n.localName === 'tc' && n.namespaceURI === W) cells.push(n)
  }
  return cells
}

function tableRows(tblEl) {
  const rows = []
  for (let i = 0; i < tblEl.childNodes.length; i++) {
    const n = tblEl.childNodes[i]
    if (n.localName === 'tr' && n.namespaceURI === W) rows.push(n)
  }
  return rows
}

// Parse the raw field map from document.xml text.
export function parseDocumentXml(xmlText) {
  const doc = new DOMParser().parseFromString(xmlText, 'application/xml')
  if (doc.getElementsByTagName('parsererror').length) throw new Error('Could not read the Word document')
  const fields = {}
  const tables = doc.getElementsByTagNameNS(W, 'tbl')
  for (let t = 0; t < tables.length; t++) {
    const rows = tableRows(tables[t])
    if (!rows.length) continue
    const firstCells = rowCells(rows[0])
    const ncols = firstCells.length
    const hdr = ncols ? (firstCells[0].textContent || '').trim().toUpperCase() : ''

    if (ncols === 3 && hdr.startsWith('FIELD KEY')) {
      for (let r = 1; r < rows.length; r++) {
        const cells = rowCells(rows[r])
        if (cells.length < 3) continue
        const k = (cells[0].textContent || '').trim()
        const a = (cells[2].textContent || '').trim()
        if (/^[A-Z][A-Za-z0-9_]{2,}$/.test(k)) fields[k] = isEmpty(a) ? null : a
      }
    } else if (ncols === 2) {
      for (let r = 0; r < rows.length; r++) {
        const cells = rowCells(rows[r])
        if (cells.length < 2) continue
        const k = hiddenKey(cells[0])
        if (!k) continue
        const a = visibleText(cells[1])
        fields[k] = isEmpty(a) ? null : a
      }
    }
  }
  return fields
}

// Read a .docx File/Blob and return the raw { KEY: value|null } map.
export async function readIntakeDocx(file) {
  const buf = await file.arrayBuffer()
  const zip = await JSZip.loadAsync(buf)
  const entry = zip.file('word/document.xml')
  if (!entry) throw new Error('Not a valid .docx (missing word/document.xml)')
  const xml = await entry.async('string')
  return parseDocumentXml(xml)
}

// ---- Contract shaping (mirrors to_contract in the Python parser) -------------
function num(f, k) {
  const v = f[k]
  if (v == null) return null
  const m = v.toString().replace(/,/g, '').match(/-?\d+/)
  return m ? parseInt(m[0], 10) : null
}
function yesno(f, k) {
  const v = f[k]
  if (v == null) return null // unanswered != false
  return v.toString().trim().toUpperCase().startsWith('Y')
}

export function toContract(f) {
  const states = (f.OPERATING_STATES || '')
    .split(',')
    .map((s) => s.trim().toUpperCase())
    .filter((s) => STATE_CODES.includes(s))

  const locs = []
  for (const chunk of (f.WORK_LOCALITIES || '').split(/[;\n]/)) {
    const i = chunk.indexOf(':')
    if (i > 0) locs.push({ state: chunk.slice(0, i).trim().toUpperCase(), city: chunk.slice(i + 1).trim() })
  }

  const headcountByState = {}
  for (const s of ['CA', 'WA', 'AK']) {
    if (f[`HEADCOUNT_BY_STATE_${s}`]) headcountByState[s] = num(f, `HEADCOUNT_BY_STATE_${s}`)
  }

  const policySelections = {}
  for (const [k, v] of Object.entries(f)) {
    if (k.startsWith('POLICY_')) policySelections[k.slice(7)] = (v || '').toString().toUpperCase().startsWith('Y')
  }

  return {
    contract_version: '1.0',
    source: 'intake_form_v2',
    client: {
      name: f.COMPANY_NAME ?? null,
      effective_date: f.EFFECTIVE_DATE ?? null,
      operating_states: states,
      work_localities: locs,
      headcount: {
        full_time: num(f, 'HEADCOUNT_FULL_TIME'),
        part_time: num(f, 'HEADCOUNT_PART_TIME'),
        temporary: num(f, 'HEADCOUNT_TEMPORARY'),
        total: num(f, 'HEADCOUNT_TOTAL'),
      },
      headcount_by_state: headcountByState,
      federal_contractor: yesno(f, 'FEDERAL_CONTRACTOR'),
      has_cdl_drivers: yesno(f, 'HAS_CDL_DRIVERS'),
      has_commission_employees: yesno(f, 'HAS_COMMISSION_EMPLOYEES'),
      industry: {
        healthcare: yesno(f, 'INDUSTRY_HEALTHCARE'),
        ems: yesno(f, 'INDUSTRY_EMS'),
        manufacturing: yesno(f, 'INDUSTRY_MANUFACTURING'),
      },
      terminology: {
        entity_term: f.ENTITY_TERM ?? null,
        staff_title: f.EMPLOYEE_TERM ?? null,
        customer_title: f.CUSTOMER_TERM ?? null,
      },
    },
    business_conditions: {
      background_checks: yesno(f, 'HAS_BACKGROUND_CHECKS'),
      drive_for_business: yesno(f, 'EMPLOYEES_DRIVE_FOR_BUSINESS'),
      on_call_workers: yesno(f, 'HAS_ONCALL_WORKERS'),
    },
    variable_map: Object.fromEntries(
      Object.entries(f).filter(([k, v]) => v != null && !/^(POLICY_|ACK_|CONTACT_|HEADCOUNT_)/.test(k)),
    ),
    policy_selections: policySelections,
    acknowledgements: Object.fromEntries(Object.entries(f).filter(([k]) => k.startsWith('ACK_'))),
    contacts_raw: Object.fromEntries(Object.entries(f).filter(([k]) => k.startsWith('CONTACT_'))),
    _unanswered: Object.entries(f).filter(([, v]) => v == null).map(([k]) => k),
  }
}

// ---- Validation gate (mirrors validate() in the Python parser) ---------------
const SUBSTANTIVE = new Set([
  'FT_HOURS', 'PT_HOURS', 'ABANDONMENT_DAYS', 'BEREAVEMENT_DAYS', 'SICK_ACCRUAL_METHOD',
  'SICK_FRONT_LOAD_DAYS', 'SICK_ACCRUAL_DAYS_PER_MONTH', 'SICK_ACCRUAL_ANNUAL_CAP', 'VACATION_TIERS',
  'VACATION_PAYOUT', 'HOLIDAY_LIST', 'PAY_FREQUENCY', 'PAY_DAYS', 'FMLA_MEASUREMENT', 'PERSONAL_LEAVE_DAYS',
  'FEDERAL_CONTRACTOR', 'EDU_REIMBURSEMENT_MAX', 'REFERRAL_BONUS_AMOUNT',
])
const REQUIRED = ['COMPANY_NAME', 'EFFECTIVE_DATE', 'HEADCOUNT_TOTAL', 'OPERATING_STATES']
const MARIJUANA_STATES = new Set(['CA', 'NY', 'NJ', 'CT', 'NV', 'IL', 'WA'])

function firstInt(v) {
  const m = (v || '').toString().match(/\d+/)
  return m ? parseInt(m[0], 10) : null
}

export function validateContract(c, f) {
  const errors = []
  const warnings = []
  const hc = c.client.headcount

  if ([hc.full_time, hc.part_time, hc.temporary, hc.total].some((n) => n == null)) {
    errors.push('Headcount incomplete — all four numbers required.')
  } else if (hc.full_time + hc.part_time + hc.temporary !== hc.total) {
    errors.push(`Headcount does not add up: ${hc.full_time}+${hc.part_time}+${hc.temporary} != ${hc.total}`)
  }

  const total = hc.total || 0
  if (total >= 50) warnings.push('50+ employees: FMLA is REQUIRED and will be force-included. FMLA_MEASUREMENT must be answered.')
  if (total >= 15) warnings.push('15+ employees: EEO/ADA/pregnancy/religious accommodation policies are mandatory.')
  if ((total >= 45 && total <= 55) || (total >= 13 && total <= 17) || (total >= 23 && total <= 27)) {
    warnings.push(`Headcount ${total} is NEAR a legal threshold — confirm seasonality and 12-month hiring plans.`)
  }

  const ft = firstInt(f.FT_HOURS)
  const pt = firstInt(f.PT_HOURS)
  if (ft != null && pt != null && pt >= ft) {
    errors.push(`PT_HOURS (${f.PT_HOURS}) must be LESS than FT_HOURS (${f.FT_HOURS}) — otherwise employees fall in both categories.`)
  }

  const st = new Set(c.client.operating_states)
  for (const s of ['CA', 'WA', 'AK']) {
    if (st.has(s) && !c.client.headcount_by_state[s]) {
      errors.push(`${s} is an operating state but HEADCOUNT_BY_STATE_${s} is blank — required to select the correct sick-leave rules.`)
    }
  }
  if ((st.has('CA') || st.has('WA')) && c.client.work_localities.length === 0) {
    errors.push('CA/WA in scope but WORK_LOCALITIES blank — city ordinances (Seattle, LA, SF...) cannot be applied.')
  }
  if (st.has('CA') && (f.VACATION_PAYOUT || '').toString().toUpperCase().startsWith('N')) {
    errors.push('VACATION_PAYOUT=NO conflicts with California law, which REQUIRES payout of accrued vacation.')
  }
  if (c.client.federal_contractor && [...st].some((s) => MARIJUANA_STATES.has(s))) {
    warnings.push('Federal contractor + marijuana-protective state: drug-free workplace conflict — consultant review required.')
  }

  const missing = [...SUBSTANTIVE].filter((k) => f[k] == null).sort()
  if (missing.length) {
    warnings.push('DECISION REQUIRED fields left blank (will be raised with the client, never guessed): ' + missing.join(', '))
  }
  for (const k of REQUIRED) {
    if (f[k] == null) errors.push(`REQUIRED field blank: ${k}`)
  }

  return { errors, warnings, valid: errors.length === 0 }
}

// ---- Top-level: File -> normalized intake result the wizard consumes ---------
// Returns {
//   fields: { company_name, ein, employee_count, ... },  // wizard-friendly subset
//   states: [...], localities: [...],
//   flags: { <KEY>: true|false },       // answered yes/no fields
//   policySelections: { <slug>: bool }, // POLICY_* opt-ins
//   contract, validation,
//   answered, totalFields, raw,
// }
export async function parseIntakeDocx(file) {
  const raw = await readIntakeDocx(file)
  const contract = toContract(raw)
  const validation = validateContract(contract, raw)

  const flags = {}
  for (const [k, v] of Object.entries(raw)) {
    if (v == null) continue
    const meta = INTAKE_FIELD_MAP[k]
    if (meta?.type === 'yesno') flags[k] = v.toString().trim().toUpperCase().startsWith('Y')
  }

  const fields = {
    company_name: contract.client.name || '',
    effective_date: contract.client.effective_date || '',
    employee_count: contract.client.headcount.total,
    hr_contact: raw.CONTACT_HR || '',
    federal_contractor: contract.client.federal_contractor,
    entity_term: contract.client.terminology.entity_term || '',
    employee_term: contract.client.terminology.staff_title || '',
  }

  const answered = Object.values(raw).filter((v) => v != null).length

  return {
    fields,
    states: contract.client.operating_states,
    localities: contract.client.work_localities,
    flags,
    policySelections: contract.policy_selections,
    headcount: contract.client.headcount,
    headcountByState: contract.client.headcount_by_state,
    contract,
    validation,
    answered,
    totalFields: Object.keys(raw).length,
    raw,
  }
}
