// Assembles a complete handbook draft: a standalone base body followed by one
// appended supplement per selected state.
//
// Two base-body kinds:
//   - National / California  -> the mustache National Handbook body
//     (data/baseBodies/national.md), filled by lib/tokenTemplate.js.
//   - State base templates    -> the ingested .docx markdown
//     (data/baseTemplates/<XX>.md), filled by lib/baseTemplatePlaceholders.js
//     `[Bracket]` mapping.
//
// Then, for every selected state that has a compiled supplement
// (data/supplements/<XX>.md), the supplement is filled (same mustache system)
// and appended as a state addendum. The base template's OWN state is skipped
// when the base is already state-specific (a state .docx), so a Connecticut base
// does not also get the Connecticut supplement. National/California bodies are
// generic, so every selected state's supplement is appended (including CA).

import { BASE_TEMPLATE_MAP } from './baseTemplates'
import { hasBaseTemplateText, loadBaseTemplateText } from './baseTemplateLoader'
import {
  fillBaseTemplate,
  summarizeFill,
  intakeFieldMap,
  intakeHeadcount,
  intakeAccrualMethod,
} from './baseTemplatePlaceholders'
import { summarizeTokens } from './tokenTemplate'
import { buildContract, buildFlagMap, renderText, runGates } from './renderer'
import { buildTemplateHints } from './resolveGrouping'
import { stateName } from '../../../lib/usStates'

// Lazy raw-string bundles (eager:false -> () => Promise<string>).
const BODY_MODULES = import.meta.glob('../data/baseBodies/*.md', { query: '?raw', import: 'default' })
const SUPP_MODULES = import.meta.glob('../data/supplements/*.md', { query: '?raw', import: 'default' })

const BODY_LOADERS = Object.fromEntries(
  Object.entries(BODY_MODULES).map(([path, load]) => [path.replace(/.*\/([a-z0-9]+)\.md$/i, '$1'), load]),
)
const SUPP_LOADERS = Object.fromEntries(
  Object.entries(SUPP_MODULES).map(([path, load]) => [path.replace(/.*\/([A-Z]{2})\.md$/, '$1'), load]),
)

// The single mustache base body used by the national + california base keys.
const MUSTACHE_BODY = 'national'

// Descriptions extracted from a raw template are independent of the consultant's
// answers, so memoize them by loader key to avoid re-scanning ~200KB per preview.
const HINTS_CACHE = new Map()
function hintsFor(key, raw) {
  if (!HINTS_CACHE.has(key)) HINTS_CACHE.set(key, buildTemplateHints(raw))
  return HINTS_CACHE.get(key)
}

// Bridge the heuristic sheet parser's lowercase canonical fields to the
// UPPERCASE token names the templates use. The .docx intake already emits
// UPPERCASE manifest keys, so this only helps the .xlsx/.csv fallback path.
const SHEET_FIELD_TO_TOKEN = {
  company_name: 'COMPANY_NAME',
  effective_date: 'EFFECTIVE_DATE',
  atwill_authority: 'ATWILL_ALTER_AUTHORITY',
  pay_frequency: 'PAY_FREQUENCY',
  hr_contact: 'HR_CONTACT_OVERRIDE',
}

function isSet(v) {
  return v != null && v !== ''
}

// State codes that have a compiled supplement available.
export const SUPPLEMENT_STATES = Object.keys(SUPP_LOADERS).sort()

export function hasSupplement(state) {
  return Object.prototype.hasOwnProperty.call(SUPP_LOADERS, state)
}

async function loadSupplement(state) {
  const load = SUPP_LOADERS[state]
  return load ? load() : null
}

async function loadMustacheBody(key) {
  const load = BODY_LOADERS[key]
  return load ? load() : null
}

// Build the token value map from the intake. The intake's own field keys win;
// lowercase sheet fields are bridged to their token names, and `defaults`
// (wizard-supplied, e.g. COMPANY_NAME / EFFECTIVE_DATE) fill only what remains
// unknown. A real intake value is never overwritten.
function buildValues(intake, defaults) {
  const fm = intakeFieldMap(intake)
  const values = { ...fm }
  for (const [lc, TOK] of Object.entries(SHEET_FIELD_TO_TOKEN)) {
    if (!isSet(values[TOK]) && isSet(fm[lc])) values[TOK] = fm[lc]
  }
  for (const [k, v] of Object.entries(defaults || {})) {
    if (!isSet(values[k]) && isSet(v)) values[k] = v
  }
  return values
}

// Merge the base + supplement fill audits into one summary the wizard can store.
function mergeSummary({ bodyFill, tokenResults }) {
  let filled = 0
  let needsReview = 0
  let resolvedKept = 0
  let resolvedDropped = 0
  let unknownTokens = 0
  let unknownConditionals = 0

  if (bodyFill) {
    const s = summarizeFill(bodyFill)
    filled += s.filled
    needsReview += s.needsReview
    resolvedKept += s.resolvedKept
    resolvedDropped += s.resolvedDropped
  }
  for (const r of tokenResults) {
    const s = summarizeTokens(r)
    filled += s.filled
    needsReview += s.needsReview
    resolvedKept += s.resolvedKept
    resolvedDropped += s.resolvedDropped
    unknownTokens += s.unknownTokens
    unknownConditionals += s.unknownConditionals
  }
  return { filled, needsReview, resolvedKept, resolvedDropped, unknownTokens, unknownConditionals }
}

// Assemble the full draft.
//   baseKey  : 'national' | 'california' | 'CT' | 'MD' | ...
//   states   : selected state codes (uppercase)
//   intake   : parsed intake object
//   defaults : optional token fallbacks (COMPANY_NAME, EFFECTIVE_DATE, ...)
//   variableOverrides / flagAnswers : consultant answers (win over intake)
// Returns { md, summary, gates, unresolved, supplementStates, uncoveredStates, exclusionState }.
export async function assembleHandbook({
  baseKey,
  states = [],
  intake,
  defaults = {},
  variableOverrides = {},
  flagAnswers = {},
  clientProfile = {},
}) {
  const base = BASE_TEMPLATE_MAP[baseKey]
  // Only state-specific .docx bases exclude their own supplement.
  const exclusionState = base?.docFolder ? base.state : null

  const requested = [...new Set(states)].filter((s) => s && s !== exclusionState)
  const suppStates = requested.filter((s) => hasSupplement(s)).sort()
  // States the client operates in that have no compiled supplement: never emit
  // nothing silently -> surface for manual preparation.
  const uncoveredStates = requested.filter((s) => !hasSupplement(s)).sort()

  // Strict-renderer contract (manifest-driven flag/variable resolution + gates).
  const contract = buildContract(intake, {
    states: suppStates,
    defaults,
    variableOverrides,
    flagAnswers,
    clientProfile,
  })
  const flagMap = buildFlagMap(contract, { stateCount: suppStates.length })

  const unresolved = {
    unresolvedFlags: new Set(flagMap.unresolvedFlags),
    missingRequired: new Set(),
    unknownTokens: new Set(),
  }
  const collect = (r) => {
    for (const x of r.unresolvedFlags) unresolved.unresolvedFlags.add(x)
    for (const x of r.missingRequired) unresolved.missingRequired.add(x)
    for (const x of r.unknownTokens) unresolved.unknownTokens.add(x)
  }

  // Consultant-facing descriptions (flag prose + fill-in context) from the raw
  // templates that actually contribute to this draft. First value wins.
  const hints = { flagHints: {}, varHints: {} }
  const mergeHints = (h) => {
    for (const [k, v] of Object.entries(h.flagHints)) if (!hints.flagHints[k]) hints.flagHints[k] = v
    for (const [k, v] of Object.entries(h.varHints)) if (!hints.varHints[k]) hints.varHints[k] = v
  }

  // ---- Base body -----------------------------------------------------------
  let bodyMd = ''
  let bodyFill = null
  const tokenResults = []
  let usedStrict = false

  if (hasBaseTemplateText(baseKey)) {
    // [Bracket]-style .docx base: keep its own review model (not mustache/manifest).
    const raw = await loadBaseTemplateText(baseKey)
    bodyFill = fillBaseTemplate(raw || '', intake)
    bodyMd = bodyFill.text
  } else {
    const raw = await loadMustacheBody(MUSTACHE_BODY)
    const r = renderText(raw || '', contract, flagMap)
    collect(r)
    mergeHints(hintsFor(`body:${MUSTACHE_BODY}`, raw || ''))
    bodyMd = r.text
    usedStrict = true
  }

  // ---- Appended supplements ------------------------------------------------
  let md = bodyMd.trim()
  for (const st of suppStates) {
    const raw = await loadSupplement(st)
    if (!raw) continue
    const r = renderText(raw, contract, flagMap)
    collect(r)
    mergeHints(hintsFor(`supp:${st}`, raw))
    // Promote the supplement to a real, uniquely-named Heading 1 so it lands in
    // the Table of Contents / nav pane and each state is distinguishable (the
    // supplements otherwise reuse identical H1s like "General Information").
    // Drop the supplement's own plain-text title line (e.g. "Washington
    // Supplement") that would otherwise render as body text and duplicate this.
    const titleRe = new RegExp(`^\\s*${stateName(st)}\\s+Supplement\\s*`, 'i')
    const suppBody = r.text.trim().replace(titleRe, '').trim()
    md += `\n\n\n---\n\n# ${stateName(st)} Supplement\n\n<!-- supplement:${st} -->\n\n${suppBody}\n`
  }

  const summary = mergeSummary({ bodyFill, tokenResults })
  // Fold strict-render counts into the summary so the UI reflects them.
  summary.unresolvedFlags = unresolved.unresolvedFlags.size
  summary.missingRequired = unresolved.missingRequired.size
  summary.unknownTokens = (summary.unknownTokens || 0) + unresolved.unknownTokens.size
  summary.needsReview =
    (summary.needsReview || 0) +
    unresolved.unresolvedFlags.size +
    unresolved.missingRequired.size +
    unresolved.unknownTokens.size

  const gates = runGates(md, contract)

  return {
    md,
    summary,
    gates,
    unresolved: {
      unresolvedFlags: [...unresolved.unresolvedFlags],
      missingRequired: [...unresolved.missingRequired],
      unknownTokens: [...unresolved.unknownTokens],
    },
    hints,
    supplementStates: suppStates,
    uncoveredStates,
    exclusionState,
    usedStrict,
  }
}
