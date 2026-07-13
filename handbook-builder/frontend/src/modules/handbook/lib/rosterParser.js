// Heuristic parser for an employee roster (.xlsx/.csv). Aggregates headcount by
// state and worksite, and computes an approximate FMLA-coverage signal.
//
// FMLA coverage (employer level): 50+ employees within a 75-mile radius. Without
// geocoding we approximate a worksite as a single location and treat a worksite
// (or, when no worksite column exists, a state) with 50+ employees as covered.
// Employee-level eligibility (12 months tenure + 1,250 hours) is approximated by
// tenure alone from the hire-date column when present.
import { readFileToRows, matchColumn } from './workbook'
import { toStateCode } from './states'

const COLUMN_ALIASES = {
  state: ['state', 'work state', 'employee state', 'location state', 'state code', 'work location state', 'res state', 'primary work state'],
  location: ['location', 'worksite', 'work site', 'office', 'site', 'work location', 'branch', 'facility', 'city state'],
  hireDate: ['hire date', 'date of hire', 'start date', 'doh', 'hired', 'original hire date', 'seniority date'],
  status: ['status', 'employment status', 'employee status', 'ft pt', 'full part time'],
  name: ['name', 'employee name', 'full name', 'employee'],
  jobTitle: ['job title', 'title', 'position', 'role'],
}

const MS_PER_DAY = 24 * 60 * 60 * 1000

function monthsSince(value) {
  if (value == null || value === '') return null
  const d = value instanceof Date ? value : new Date(value)
  if (Number.isNaN(d.getTime())) return null
  return (Date.now() - d.getTime()) / MS_PER_DAY / 30.44
}

// Find the header row: the first row with 2+ non-empty text cells.
function findHeaderRow(aoa) {
  for (let i = 0; i < Math.min(aoa.length, 10); i++) {
    const textCells = aoa[i].filter((c) => typeof c === 'string' && c.trim().length > 0)
    if (textCells.length >= 2) return i
  }
  return 0
}

// Parse a roster File into an aggregated summary.
// Returns: {
//   total, byState:{ST:n}, states:[...], worksites:[{key,state,label,count,fmlaCovered}],
//   fmla:{ covered, coveredWorksites, eligibleApprox },
//   unresolved:{ count },  // rows where no state could be determined
//   columns:{ state, location, hireDate },  // detected header names (for UI/tuning)
//   rowCount,
// }
export async function parseRosterFile(file) {
  const { aoa } = await readFileToRows(file)
  if (!aoa.length) return emptyResult()

  const headerRow = findHeaderRow(aoa)
  const headers = aoa[headerRow].map((c) => String(c))
  const body = aoa.slice(headerRow + 1).filter((r) => r.some((c) => String(c).trim() !== ''))

  const col = {}
  for (const [key, aliases] of Object.entries(COLUMN_ALIASES)) col[key] = matchColumn(headers, aliases)

  const byState = {}
  const worksiteMap = new Map()
  let total = 0
  let unresolved = 0
  let eligibleApprox = 0

  for (const row of body) {
    // Resolve state from the state column, falling back to the location column.
    let state = col.state >= 0 ? toStateCode(row[col.state]) : null
    if (!state && col.location >= 0) state = toStateCode(row[col.location])
    if (!state) {
      unresolved++
      continue
    }
    total++
    byState[state] = (byState[state] || 0) + 1

    const locLabel = col.location >= 0 && String(row[col.location] ?? '').trim()
      ? String(row[col.location]).trim()
      : state
    const wsKey = `${state}::${locLabel}`
    if (!worksiteMap.has(wsKey)) worksiteMap.set(wsKey, { key: wsKey, state, label: locLabel, count: 0 })
    worksiteMap.get(wsKey).count++

    if (col.hireDate >= 0) {
      const m = monthsSince(row[col.hireDate])
      if (m != null && m >= 12) eligibleApprox++
    }
  }

  const worksites = [...worksiteMap.values()].map((w) => ({ ...w, fmlaCovered: w.count >= 50 }))
  const coveredWorksites = worksites.filter((w) => w.fmlaCovered)
  const covered = total >= 50 || coveredWorksites.length > 0

  return {
    total,
    byState,
    states: Object.keys(byState).sort(),
    worksites: worksites.sort((a, b) => b.count - a.count),
    fmla: {
      covered,
      coveredWorksites: coveredWorksites.map((w) => w.label),
      eligibleApprox: col.hireDate >= 0 ? eligibleApprox : null,
    },
    unresolved: { count: unresolved },
    columns: {
      state: col.state >= 0 ? headers[col.state] : null,
      location: col.location >= 0 ? headers[col.location] : null,
      hireDate: col.hireDate >= 0 ? headers[col.hireDate] : null,
    },
    rowCount: body.length,
  }
}

function emptyResult() {
  return {
    total: 0, byState: {}, states: [], worksites: [],
    fmla: { covered: false, coveredWorksites: [], eligibleApprox: null },
    unresolved: { count: 0 }, columns: { state: null, location: null, hireDate: null }, rowCount: 0,
  }
}
