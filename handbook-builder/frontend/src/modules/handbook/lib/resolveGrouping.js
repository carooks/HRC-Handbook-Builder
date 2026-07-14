// Consultant-facing grouping layer for the strict renderer's outstanding items.
//
// The export gate still forbids shipping any unresolved {{…}} — this module does
// NOT change what must be resolved. It only collapses the flat list of distinct
// decisions into a small number of human-meaningful groups so a consultant makes
// ~10-20 choices instead of 100+. Nothing here rewrites approved template text.
//
// Three reductions, all content-preserving:
//   1. deriveFactFlags — flags that are FACTS already captured by the intake
//      (city ordinances, headcount thresholds, industry) are decided from the
//      contract and surfaced in a reviewable "auto-decided" list.
//   2. pickOne groups — mutually-exclusive either/or legal choices (registry
//      exactly_one_groups + OPTION_N families) become a single pick-one control.
//   3. themed buckets — the remaining review flags and fill-in variables are
//      bucketed by topic so one control resolves many at once, still overridable.

// Turn AK_SECTION_LUMP_SUM_METHOD → "Section Lump Sum Method".
export function humanize(token) {
  return String(token || '')
    .replace(/^IF_/, '')
    .replace(/^[A-Z]{2}_/, '')
    .replace(/_E_G\b/g, ' (e.g.)')
    .replace(/_S_/g, "'s ")
    .replace(/_/g, ' ')
    .toLowerCase()
    .replace(/\b\w/g, (c) => c.toUpperCase())
    .trim()
}

const yesish = (v) => typeof v === 'string' && /^\s*(y|yes|true|1)/i.test(v)
const toNum = (v) => {
  const n = parseFloat(String(v ?? '').replace(/[^0-9.]/g, ''))
  return Number.isFinite(n) ? n : null
}

// Turn a run of raw template text into a short, readable plain-language snippet:
// drop mustache tags, markdown emphasis/brackets/headings, collapse whitespace,
// and trim to a sentence-ish length. Used to describe what a flag/fill-in means.
function cleanSnippet(s, max = 150) {
  let t = String(s || '')
    .replace(/\{\{[^}]*\}\}/g, ' ') // drop complete tags
    .replace(/\{\{[^}]*$/g, ' ')    // drop a dangling open tag at the end
    .replace(/^[^{]*?\}\}/g, ' ')   // drop a dangling tag fragment at the start
    .replace(/\*+/g, '')            // markdown bold/italic
    .replace(/[\[\]]/g, '')         // stray brackets
    .replace(/^#+\s*/gm, '')        // heading hashes
    .replace(/\s+/g, ' ')
    .trim()
  if (t.length > max) {
    t = t.slice(0, max)
    const cut = t.lastIndexOf(' ')
    if (cut > max * 0.6) t = t.slice(0, cut)
    t += '…'
  }
  return t
}

// Scan a raw template body and extract human-readable descriptions:
//   flagHints[FLAG] = the prose that the flag's {{#IF_FLAG}}… section inserts
//                     (so mutually-exclusive options can be told apart).
//   varHints[VAR]   = the sentence context a {{VAR}} fill-in appears in (so the
//                     consultant knows what to type).
// First occurrence wins. Pure + side-effect free; safe to memoize by raw text.
export function buildTemplateHints(text) {
  const src = String(text || '')
  const flagHints = {}
  const varHints = {}

  // Grab the prose right after each opening section tag. We take a fixed window
  // (not the whole section) so long or deeply-nested sections still yield a
  // snippet; cleanSnippet strips any nested/closing tags that fall inside it.
  const openRe = /\{\{#\s*(IF_[A-Z0-9_]+)\s*\}\}/g
  let m
  while ((m = openRe.exec(src))) {
    const name = m[1]
    if (flagHints[name]) continue
    const snip = cleanSnippet(src.slice(m.index + m[0].length, m.index + m[0].length + 260))
    if (snip) flagHints[name] = snip
  }

  const varRe = /\{\{\s*([A-Z][A-Z0-9_]+)\s*\}\}/g
  while ((m = varRe.exec(src))) {
    const name = m[1]
    if (name.startsWith('IF_') || varHints[name]) continue
    const before = cleanSnippet(src.slice(Math.max(0, m.index - 90), m.index), 90)
    const after = cleanSnippet(src.slice(m.index + m[0].length, m.index + m[0].length + 90), 90)
    const ctx = `${before} ___ ${after}`.replace(/\s+/g, ' ').trim()
    if (ctx && ctx !== '___') varHints[name] = ctx
  }

  return { flagHints, varHints }
}

// A short label for a pick-one option. OPTION_N flags carry no meaning in their
// name (both branches share a suffix) — the distinguishing text is the snippet —
// so label them "Option N" and lean on the description. Other flags keep their
// humanized label.
function optionLabel(name, labelFlag) {
  const m = String(name).match(/_OPTION_(\d+)_/)
  if (m) return `Option ${m[1]}`
  return labelFlag(name)
}

// CA local ordinances currently represented as flags in the CA supplement.
const CA_CITY_FLAGS = [
  ['IF_CA_LOS_ANGELES', 'Los Angeles'],
  ['IF_CA_SAN_FRANCISCO', 'San Francisco'],
  ['IF_CA_SAN_DIEGO', 'San Diego'],
  ['IF_CA_OAKLAND', 'Oakland'],
  ['IF_CA_EMERYVILLE', 'Emeryville'],
  ['IF_CA_SANTA_MONICA', 'Santa Monica'],
]

// Flags that are FACTS the intake already captured. Returned as
// { FLAG: { value, label, reason } }. Only emits flags for selected states so
// the auto-decided list stays relevant. Conservative by design — a wrong
// determination is still reviewable and overridable by the consultant.
export function deriveFactFlags(intake, selectedStates = []) {
  const out = {}
  if (!intake) return out
  const raw = intake.raw || {}
  const client = (intake.contract && intake.contract.client) || {}
  const states = new Set((selectedStates || []).map((s) => String(s).toUpperCase()))
  const localities = String(raw.WORK_LOCALITIES || (client.work_localities || []).join(', ')).toLowerCase()

  if (states.has('CA')) {
    for (const [flag, city] of CA_CITY_FLAGS) {
      const present = localities.includes(city.toLowerCase())
      out[flag] = {
        value: present,
        label: `${city} local ordinance`,
        reason: present
          ? `“${city}” is listed among your work localities`
          : `No employees in ${city} (per your work localities)`,
      }
    }

    let caCount = toNum(raw.HEADCOUNT_BY_STATE_CA)
    if (caCount == null && client.headcount_by_state) caCount = toNum(client.headcount_by_state.CA)
    if (caCount != null) {
      out.IF_CA_50 = {
        value: caCount >= 50,
        label: 'California: 50 or more employees',
        reason: `${caCount} California employee${caCount === 1 ? '' : 's'} — ${caCount >= 50 ? 'at or above' : 'below'} the 50-employee threshold`,
      }
      out.IF_CA_COVERED_CALIFORNIA_FAMILY_RIGHTS_ACT = {
        value: caCount >= 5,
        label: 'Covered by the CA Family Rights Act (CFRA)',
        reason: `${caCount} California employee${caCount === 1 ? '' : 's'} — CFRA applies at 5 or more`,
      }
    }

    const hc = raw.INDUSTRY_HEALTHCARE
    if (hc != null && String(hc).trim() !== '') {
      out.IF_CA_EMPLOY_HEALTH_CARE_PROVIDERS = {
        value: yesish(hc),
        label: 'Employs health care providers',
        reason: `Intake — employ health care providers: ${yesish(hc) ? 'Yes' : 'No'}`,
      }
    }
    const ems = raw.INDUSTRY_EMS
    if (ems != null && String(ems).trim() !== '') {
      out.IF_CA_EMPLOY_EMERGENCY_MEDICAL_SERVICES_PROVIDERS = {
        value: yesish(ems),
        label: 'Employs emergency medical services (EMS) providers',
        reason: `Intake — employ EMS providers: ${yesish(ems) ? 'Yes' : 'No'}`,
      }
    }
  }

  return out
}

function pickOneLabel(gid, group, labelFlag) {
  const st = group.state ? `${group.state}: ` : ''
  if (/_measurement$/.test(gid)) return `${st}Benefit-year measurement method`
  if (/_sick_method$/.test(gid)) return `${st}Paid sick leave method`
  return humanize(gid.replace(/^[a-z]{2}_[a-z]{2}_/, ''))
}

// Ordered themed buckets for the remaining review flags. First match wins.
const FLAG_BUCKETS = [
  { id: 'additions', label: 'Optional additions (conduct, AI, reporting)', hint: 'Usually excluded unless the client supplies extra text.', test: /ADDITIONAL|PROHIBITED_LIST|REPORTING_CHANNELS/ },
  { id: 'sick', label: 'Paid sick leave details', test: /SICK|ACCRU|NEWLY_HIRED|WORKERS_WHO|CANNOT_USE|TIMEKEEPING|WORKS_LEAST|WORKS_LESS|ELIGIBLE_UNDER|DESIGNATED_PERSON|LIMITED_ONE/ },
  { id: 'vacation', label: 'Vacation / PTO integration', test: /VACATION|PTO|PAID_TIME|INTEGRATION|INCLUDING_PAID/ },
  { id: 'leave', label: 'Family & medical leave details', test: /BONDING|FAMILY_MEMBER|VICTIM|REPRODUCTIVE|RETURNING_WORK|DIFFERENTIAL|BEFORE_RETURNING|DOCUMENTATION|WRITTEN_STATEMENT|LANGUAGE_LEAVE/ },
  { id: 'benefit_year', label: 'Benefit year / measurement', test: /BENEFIT_YEAR|ANNIVERSARY|CALENDAR_YEAR|FIXED_YEAR|ROLLING|MEASUREMENT/ },
  { id: 'ordinance', label: 'Postings, breaks & local rules', test: /PARKING_LOTS|ELECTRONIC_POST|INTRANET|CALL_SHIFTS|MEAL_BREAKS|FORESEEABLE|SHORT_TERM_DISABILITY|APPLICABLE|PROVIDE_DIFFERENTIAL/ },
]

// Ordered semantic buckets for fill-in variables. First match wins. Variables in
// the same bucket usually share one answer (e.g. all "appropriate contact" → HR).
const VAR_BUCKETS = [
  { id: 'contact', label: 'Contact / department references', hint: 'e.g. Human Resources', test: /CONTACT|REPRESENTAT|DEPARTMENT|TITLE|WHOM|REPORTING_MECHANISM|METHOD_CONTACT|ENTITY|ADMINISTRATION/ },
  { id: 'timekeeping', label: 'Timekeeping system', hint: 'e.g. your timekeeping platform', test: /TIMEKEEPING|SYSTEM/ },
  { id: 'benefit_year', label: 'Benefit-year definition', hint: 'e.g. calendar year', test: /BENEFIT_YEAR|12_MONTH|CALENDAR_YEAR|FIXED_12|MONTH_PERIOD|365_DAY|ANNIVERSARY|DEFINITION_ANYTHING/ },
  { id: 'increment', label: 'Leave increments', hint: 'e.g. one hour', test: /INCREMENT|SMALLEST|SHORTEST|ONE_HOUR|TWO_HOURS|MINIMUM/ },
  { id: 'notice', label: 'Notice & request procedures', hint: '', test: /NOTICE|PROCEDURE|REQUEST_PROCESS|SUBMITTING|DISTRIBUTION_METHOD|REVIEW_AVAILABLE|SPECIFIC_PROCESS|REQUEST_PROCESS/ },
  { id: 'numbers', label: 'Numbers & thresholds', hint: '', test: /NUMBER_UP|40_HOURS|_90\b|DAYS_BETWEEN|WORKS_LEAST|WORKS_LESS|HIGHER_NUMBER|DESIRED_TIMEFRAME|FIRST_DAY/ },
  { id: 'coverage', label: 'Coverage / eligibility notes', hint: '', test: /HEALTHCARE|MANUFACTURING|FMLA|SHORT_TERM_DISABILITY|SALARY|COVERED|COPY_NOTICE|NOT_COVERED/ },
  { id: 'policy_names', label: 'Related policy names', hint: '', test: /POLICY|VACATION|PTO|PAID_LEAVE|ACCRUED|LEAVES|SICK|PREFERRED/ },
]

// Collapse the flat unresolved lists into grouped controls.
export function groupResolve({ flags = [], vars = [], registry = {}, manifest = {}, labelFlag = humanize, labelVar = humanize, flagHints = {}, varHints = {} }) {
  const flagSet = new Set(flags)
  const used = new Set()
  const pickOne = []
  const optDesc = (f) => flagHints[f] || ''

  // 1. Reliable exactly-one groups from the registry + manifest.
  const eog = { ...(registry.exactly_one_groups || {}), ...(manifest.exactly_one_groups || {}) }
  for (const [gid, g] of Object.entries(eog)) {
    const members = (g.flags || []).filter((f) => flagSet.has(f) && !used.has(f))
    if (members.length >= 2) {
      members.forEach((f) => used.add(f))
      pickOne.push({
        id: gid,
        label: pickOneLabel(gid, g, labelFlag),
        options: members.map((f) => ({ name: f, label: optionLabel(f, labelFlag), desc: optDesc(f) })),
      })
    }
  }

  // 2. OPTION_N families paired by identical suffix (safe, exact match).
  const optionByKey = new Map()
  for (const f of flags) {
    if (used.has(f)) continue
    const m = f.match(/^(IF_[A-Z]{2})_OPTION_\d+_(.+)$/)
    if (!m) continue
    const key = `${m[1]}::${m[2]}`
    if (!optionByKey.has(key)) optionByKey.set(key, [])
    optionByKey.get(key).push(f)
  }
  for (const [key, members] of optionByKey) {
    if (members.length >= 2) {
      members.forEach((f) => used.add(f))
      pickOne.push({
        id: `opt::${key}`,
        label: `Choose one — ${humanize(key.split('::')[1])}`,
        options: members.map((f) => ({ name: f, label: optionLabel(f, labelFlag), desc: optDesc(f) })),
      })
    }
  }

  // 3. Remaining review flags → themed buckets.
  const flagBuckets = []
  const otherFlags = []
  for (const f of flags) {
    if (used.has(f)) continue
    const b = FLAG_BUCKETS.find((x) => x.test.test(f))
    if (!b) { otherFlags.push(f); continue }
    let bucket = flagBuckets.find((x) => x.id === b.id)
    if (!bucket) { bucket = { id: b.id, label: b.label, hint: b.hint, flags: [] }; flagBuckets.push(bucket) }
    bucket.flags.push({ name: f, label: labelFlag(f), desc: optDesc(f) })
  }
  if (otherFlags.length) {
    flagBuckets.push({ id: 'other', label: 'Other state-specific provisions', flags: otherFlags.map((f) => ({ name: f, label: labelFlag(f), desc: optDesc(f) })) })
  }

  // 4. Fill-in variables → semantic buckets sharing one answer.
  const varBuckets = []
  const otherVars = []
  for (const v of vars) {
    const b = VAR_BUCKETS.find((x) => x.test.test(v))
    if (!b) { otherVars.push(v); continue }
    let bucket = varBuckets.find((x) => x.id === b.id)
    if (!bucket) { bucket = { id: b.id, label: b.label, hint: b.hint, vars: [] }; varBuckets.push(bucket) }
    bucket.vars.push({ name: v, label: labelVar(v), desc: varHints[v] || '' })
  }
  if (otherVars.length) {
    varBuckets.push({ id: 'other', label: 'Other fill-ins', hint: '', vars: otherVars.map((v) => ({ name: v, label: labelVar(v), desc: varHints[v] || '' })) })
  }

  const decisionCount = pickOne.length + flagBuckets.length + varBuckets.length
  return { pickOne, flagBuckets, varBuckets, decisionCount }
}
