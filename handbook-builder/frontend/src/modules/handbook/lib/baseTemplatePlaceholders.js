// Maps the `[Bracket]` placeholders used inside the standalone state base
// templates (HRC Handbook - <State> Template/*.docx) to intake-form fields, and
// classifies the long-tail conditional placeholders so a consultant can resolve
// them deterministically.
//
// Placeholder styles in the base templates (see repo memory):
//   - `[Bracket]` fill-ins   → substitute a value from the intake form
//   - `___` blanks           → manual
//   - `[NN+ EEs]` band tags  → pick the section matching total headcount
//   - accrual vs frontloading paragraph tags → pick from SICK_ACCRUAL_METHOD
//   - `[OPTIONAL: ...]`      → conditional clause needing a keep/drop decision
//
// This module is pure and operates on any text string, so it is ready to run
// against base-template text once the .docx files are ingested. It never guesses
// a value the intake did not supply — unmatched placeholders are reported as
// `unresolved`, not silently blanked.

// ---- Direct 1:1 substitutions -----------------------------------------------
// Key = normalized placeholder text (lowercased, brackets + surrounding
// whitespace stripped, inner whitespace collapsed). Value = intake field key.
export const DIRECT_PLACEHOLDER_MAP = {
  'company name': 'COMPANY_NAME',
  'insert company name': 'COMPANY_NAME',
  'client name': 'COMPANY_NAME',
  'insert client name': 'COMPANY_NAME',
  'insert client logo': 'CLIENT_LOGO',
  'client logo': 'CLIENT_LOGO',
  'insert payday': 'PAY_DAYS',
  'insert pay day': 'PAY_DAYS',
  'insert the period of time covered by the pay period': 'PAY_PERIOD_COVERAGE',
  'insert pay period': 'PAY_PERIOD_COVERAGE',
  'insert ethics hotline or website': 'ETHICS_HOTLINE',
  'our anonymous and confidential ethics hotline': 'ETHICS_HOTLINE',
  'insert ethics hotline': 'ETHICS_HOTLINE',
  'ceo/president/chief legal officer/chief human resources': 'ATWILL_ALTER_AUTHORITY',
  'insert days of operation, e.g., monday through friday': 'DAYS_OF_OPERATION',
  'insert days of operation': 'DAYS_OF_OPERATION',
  'insert times, e.g., __ a.m. to __ p.m.': 'HOURS_OF_OPERATION',
  'insert hours of operation': 'HOURS_OF_OPERATION',
  'insert time work day begins': 'WORKDAY_START',
  'insert time work day ends': 'WORKDAY_END',
  'insert time and day work week begins': 'WORKWEEK_START',
  'insert time and day work week ends': 'WORKWEEK_END',
}

// Placeholder text (normalized) → the intake field whose VALUE should be used to
// pick among the sibling band/method variants. Used for classification only.
const HEADCOUNT_BAND_RE = /^\[?\s*(\d+)\s*[-–]\s*(\d+)\s*(?:ees?|employees)\b|^\[?\s*(\d+)\+\s*(?:ees?|employees)\b/i
const ACCRUAL_TAG_RE = /use this paragraph for accrual|(?:^|\W)accrual method\b|\baccrual policies\b/i
const FRONTLOAD_TAG_RE = /use this paragraph for frontloading|front[- ]?load|lump[- ]?sum|frontloading policies/i
const OPTIONAL_TAG_RE = /^\[?\s*(optional\b|option [ab]\b)/i

export const PLACEHOLDER_KIND = {
  DIRECT: 'direct', // substitutable from a single intake field
  HEADCOUNT_BAND: 'headcount_band', // choose the band matching total headcount
  ACCRUAL_METHOD: 'accrual_method', // choose accrual vs frontloading paragraph
  OPTIONAL: 'optional', // conditional clause; needs a keep/drop decision
  MANUAL: 'manual', // context-dependent; no single intake source
}

// Strip brackets + normalize whitespace/case for lookup.
export function normPlaceholder(raw) {
  return String(raw)
    .replace(/^\[+/, '')
    .replace(/\]+$/, '')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase()
}

// Parse a headcount-band tag into { min, max|null }. Returns null if not a band.
export function parseHeadcountBand(raw) {
  const s = normPlaceholder(raw)
  let m = s.match(/^(\d+)\s*[-–]\s*(\d+)\s*(?:ees?|employees)\b/)
  if (m) return { min: Number(m[1]), max: Number(m[2]) }
  m = s.match(/^(\d+)\+\s*(?:ees?|employees)\b/)
  if (m) return { min: Number(m[1]), max: null }
  return null
}

// Direct fills matched by a normalized PREFIX rather than an exact string, for
// long placeholders whose wording varies (e.g. the sample holiday list). The
// whole bracket is replaced with the intake value.
const DIRECT_PREFIX_RULES = [
  { test: (n) => n.startsWith('insert holidays such as'), key: 'HOLIDAY_LIST' },
]

function directKeyFor(norm) {
  if (DIRECT_PLACEHOLDER_MAP[norm]) return DIRECT_PLACEHOLDER_MAP[norm]
  const rule = DIRECT_PREFIX_RULES.find((r) => r.test(norm))
  return rule ? rule.key : null
}

// Self-contained conditional inserts of the form `[<directive>: <content>]`.
// When the directive matches a rule AND the governing fact is known, the bracket
// is resolved deterministically: keep -> content, drop -> "". When the fact is
// unknown, or no rule matches, the bracket is left for consultant review.
//
// Only NON-discretionary, fact-driven directives are auto-resolved. Anything
// marked OPTIONAL / SELECT ONE / Option N — i.e. drafter judgment — is never
// auto-resolved even if it references a headcount, because "optional" signals a
// deliberate choice. Structural band/paragraph tags (no ": content") are also
// never mutated here.
//
// facts = { headcount, accrualMethod }
const CONDITIONAL_RULES = [
  {
    id: 'fmla_50plus',
    test: (d) => /^(include for fmla-covered|insert if workforce is fmla eligible|insert for employers covered by the federal (family|fmla)|insert for employers with 50 or more employees)/.test(d),
    evaluate: (f) => (f.headcount == null ? null : f.headcount >= 50),
  },
  {
    id: 'emp_30_49',
    test: (d) => /^insert for employers with 30\s*[-–]\s*49 employees/.test(d),
    evaluate: (f) => (f.headcount == null ? null : f.headcount >= 30 && f.headcount <= 49),
  },
  {
    id: 'accrual_method',
    test: (d) => /^insert for employers using the accrual method/.test(d),
    evaluate: (f) => (f.accrualMethod == null ? null : f.accrualMethod === 'accrual'),
  },
]

// Split a `[directive: content]` bracket. Returns null when there is no colon
// (so it is not a directive-style conditional). Directive keeps text before the
// FIRST colon; content is everything after it (trimmed of one leading space).
function splitDirective(raw) {
  const inner = String(raw).replace(/^\[+/, '').replace(/\]+$/, '')
  const idx = inner.indexOf(':')
  if (idx === -1) return null
  const directive = inner.slice(0, idx).replace(/\s+/g, ' ').trim().toLowerCase()
  const content = inner.slice(idx + 1).replace(/^\s/, '')
  return { directive, content }
}

// Try to resolve a bracket as a fact-driven conditional insert.
// Returns null (not a conditional), or:
//   { ruleId, keep, content }              when the fact is known
//   { ruleId, unknown: true }              when the rule matches but fact is missing
export function resolveConditional(raw, facts) {
  const parts = splitDirective(raw)
  if (!parts) return null
  const rule = CONDITIONAL_RULES.find((r) => r.test(parts.directive))
  if (!rule) return null
  const verdict = rule.evaluate(facts)
  if (verdict == null) return { ruleId: rule.id, unknown: true }
  return { ruleId: rule.id, keep: verdict, content: parts.content }
}

// Classify a single `[Bracket]` placeholder.
export function classifyPlaceholder(raw) {
  const norm = normPlaceholder(raw)
  const directKey = directKeyFor(norm)
  if (directKey) {
    return { kind: PLACEHOLDER_KIND.DIRECT, key: directKey }
  }
  if (parseHeadcountBand(raw)) {
    return { kind: PLACEHOLDER_KIND.HEADCOUNT_BAND, band: parseHeadcountBand(raw) }
  }
  if (ACCRUAL_TAG_RE.test(norm)) return { kind: PLACEHOLDER_KIND.ACCRUAL_METHOD, method: 'accrual' }
  if (FRONTLOAD_TAG_RE.test(norm)) return { kind: PLACEHOLDER_KIND.ACCRUAL_METHOD, method: 'frontload' }
  if (OPTIONAL_TAG_RE.test(norm)) return { kind: PLACEHOLDER_KIND.OPTIONAL }
  return { kind: PLACEHOLDER_KIND.MANUAL }
}

// Read the raw intake field map from a parsed-intake object (tolerant of shape).
export function intakeFieldMap(intake) {
  if (!intake) return {}
  return intake.fields || intake.raw || (typeof intake === 'object' ? intake : {})
}

// Total headcount from the intake, for band resolution. null when unknown.
export function intakeHeadcount(intake) {
  const c = intake?.contract?.client?.headcount
  if (c && c.total != null) return Number(c.total)
  const f = intakeFieldMap(intake)
  const t = f.HEADCOUNT_TOTAL
  return t == null || t === '' ? null : Number(t)
}

// Which method the intake selected: 'accrual' | 'frontload' | null.
export function intakeAccrualMethod(intake) {
  const f = intakeFieldMap(intake)
  const v = f.SICK_ACCRUAL_METHOD
  if (v == null || v === '') return null
  const s = String(v).toLowerCase()
  if (/front|lump/.test(s)) return 'frontload'
  if (/accru/.test(s)) return 'accrual'
  return null
}

const BRACKET_RE = /\[[^\][]+\]/g

// Fill the template from the intake form:
//   1. DIRECT placeholders  -> substitute the intake value (or leave + report).
//   2. Fact-driven conditional inserts `[directive: content]` -> keep content or
//      drop the whole bracket, deterministically, when the fact is known.
//   3. Everything else (bands, accrual/frontload paragraph tags, OPTIONAL /
//      SELECT ONE / Option N clauses, and context-dependent inserts) is left in
//      place and reported as a review decision. Nothing is ever guessed.
//
// Returns { text, filled, unresolved, resolved, decisions } where:
//   filled      = [{ placeholder, key, value }]
//   unresolved  = [{ placeholder, key }]           (mapped but intake left blank)
//   resolved    = [{ placeholder, ruleId, kept }]  (conditional kept/dropped)
//   decisions   = [{ placeholder, kind, ...ctx }]  (needs consultant review)
export function fillBaseTemplate(text, intake) {
  const f = intakeFieldMap(intake)
  const facts = { headcount: intakeHeadcount(intake), accrualMethod: intakeAccrualMethod(intake) }
  const filled = []
  const unresolved = []
  const resolved = []
  const decisions = []
  const seenDecision = new Set()

  const out = String(text || '').replace(BRACKET_RE, (match) => {
    const info = classifyPlaceholder(match)
    if (info.kind === PLACEHOLDER_KIND.DIRECT) {
      const value = f[info.key]
      if (value == null || value === '') {
        unresolved.push({ placeholder: match, key: info.key })
        return match
      }
      filled.push({ placeholder: match, key: info.key, value: String(value) })
      return String(value)
    }

    // Fact-driven conditional insert: resolve only when the fact is known.
    const cond = resolveConditional(match, facts)
    if (cond && !cond.unknown) {
      resolved.push({ placeholder: match, ruleId: cond.ruleId, kept: cond.keep })
      return cond.keep ? cond.content : ''
    }

    if (!seenDecision.has(match)) {
      seenDecision.add(match)
      decisions.push({ placeholder: match, ...info, ...(cond ? { conditional: cond.ruleId } : {}) })
    }
    return match
  })

  return { text: out, filled, unresolved, resolved, decisions }
}

// Summary counts for a filled result, for surfacing in the UI.
export function summarizeFill(result) {
  const uniqueDecisions = new Set(result.decisions.map((d) => d.placeholder)).size
  return {
    filled: result.filled.length,
    unresolved: result.unresolved.length,
    resolvedKept: result.resolved.filter((r) => r.kept).length,
    resolvedDropped: result.resolved.filter((r) => !r.kept).length,
    bands: result.decisions.filter((d) => d.kind === PLACEHOLDER_KIND.HEADCOUNT_BAND).length,
    accrual: result.decisions.filter((d) => d.kind === PLACEHOLDER_KIND.ACCRUAL_METHOD).length,
    optional: result.decisions.filter((d) => d.kind === PLACEHOLDER_KIND.OPTIONAL).length,
    manual: result.decisions.filter((d) => d.kind === PLACEHOLDER_KIND.MANUAL).length,
    // Total distinct placeholders still needing a human decision.
    needsReview: uniqueDecisions + result.unresolved.length,
  }
}
