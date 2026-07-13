// Strict, manifest-driven handbook renderer.
//
// This replaces the permissive "leave-everything-raw" fill model with the
// contract from CLAUDE-CODE-FIX-BRIEF.md / render-manifest.json:
//
//   1. Resolve flags   - every conditional must be explicitly true or false to
//                        be evaluated. An UNKNOWN flag is never treated as false
//                        (that would silently delete policy content); its block
//                        is left raw and recorded, which makes the export gate
//                        fail loudly.
//   2. Evaluate innermost-first - true keeps inner content verbatim (markers
//                        dropped), false drops the whole block.
//   3. Substitute vars - known value inserted verbatim; a required variable with
//                        no value renders [MISSING: NAME]; a token in neither the
//                        manifest nor the registry is genuine drift and is left
//                        raw + reported.
//   4. GATES           - G1 no `{{` anywhere, G2 no open conditionals, G3 client
//                        name present, G7 no [MISSING] required vars. A failing
//                        gate BLOCKS export (enforced in the UI).
//
// The manifest enumerates the ~90 national variables/flags. The auto-generated
// supplementRegistry.json covers the state-supplement fill-ins/decisions our
// compiler named. Together they are the "known universe"; anything outside both
// is a build error.

import manifest from '../data/renderManifest.json'
import registry from '../data/supplementRegistry.json'
import { intakeFieldMap, intakeHeadcount } from './baseTemplatePlaceholders'

const TAG_RE = /\{\{\s*([#^/]?)\s*([A-Za-z0-9_]+)\s*\}\}/g

function isSet(v) {
  return v != null && v !== ''
}

function num(v) {
  const n = Number(v)
  return Number.isFinite(n) ? n : 0
}

// ---- known universe -------------------------------------------------------

const MANIFEST_VARS = {
  ...(manifest.variables || {}),
  ...(manifest.shared_state_variables || {}),
}
// policy-scoped variables carry no metadata here; treat as cosmetic-known.
for (const pol of Object.values(manifest.policies || {})) {
  for (const v of pol.variables || []) if (!MANIFEST_VARS[v]) MANIFEST_VARS[v] = { default_class: 'substantive' }
}
const REGISTRY_VARS = registry.variables || {}
// NAMER-FIX: flags the compiler auto-named that are actually DERIVABLE from the
// contract (headcount / per-state size / industry / locality). Computed here, never
// asked. { mangledName: { semantic, rule:{type,...}, state } }
const REGISTRY_DERIVED = registry.derivedFlags || {}

function isKnownVar(name) {
  return Object.prototype.hasOwnProperty.call(MANIFEST_VARS, name) ||
    Object.prototype.hasOwnProperty.call(REGISTRY_VARS, name)
}

function requiredClassOf(name) {
  if (MANIFEST_VARS[name]) return MANIFEST_VARS[name].default_class || 'substantive'
  if (REGISTRY_VARS[name]) return REGISTRY_VARS[name].default_class || 'required'
  return null
}

function defaultOf(name) {
  const m = MANIFEST_VARS[name]
  if (m && m.default_class === 'cosmetic' && isSet(m.default)) return m.default
  return null
}

// ---- flag derivation ------------------------------------------------------
function waTier(n) {
  if (n >= 250) return 3
  if (n >= 50) return 2
  return 1
}

// Build the complete flag map from the contract.
//   contract.client.headcount.total
//   contract.client.headcount_by_state : { WA, CA, AK, ... }
//   contract.client.operating_states   : ['WA','CA', ...]
//   contract.variable_map              : { VAR: value }
//   contract.conditional_flags         : { IF_X: true|false }  (asked answers)
//   opts.stateCount                    : # of supplements generated
// Returns { flags: {name->bool}, unresolvedFlags: [names asked-but-unanswered] }.
export function buildFlagMap(contract, opts = {}) {
  const c = contract || {}
  const client = c.client || {}
  const total = num(client.headcount && client.headcount.total)
  const byState = client.headcount_by_state || {}
  const states = client.operating_states || []
  const vm = c.variable_map || {}
  const answers = c.conditional_flags || {}
  const stateCount = opts.stateCount != null ? opts.stateCount : states.length

  const flags = {}
  const set = (k, v) => { flags[k] = !!v }

  // derived (always decidable from the contract)
  set('IF_FMLA', total >= 50)
  set('IF_NOT_FMLA', total < 50)
  set('IF_15_PLUS', total >= 15)
  set('IF_MULTI_STATE', states.length >= 2)
  set('IF_HOTLINE', isSet(vm.ETHICS_HOTLINE))
  set('IF_STATE_SUPPLEMENT', stateCount >= 1)
  set('IF_HR_CONTACT_OVERRIDE', isSet(vm.HR_CONTACT_OVERRIDE))

  for (const st of states) if (/^[A-Z]{2}$/.test(st)) set('IF_' + st, true)

  const wa = num(byState.WA)
  set('IF_WA_50_PLUS', wa >= 50)
  set('IF_WA_25_PLUS', wa >= 25)
  set('IF_WA_UNDER_25', wa < 25)
  set('IF_WA_TIER_1_OR_2', waTier(wa) === 1 || waTier(wa) === 2)
  set('IF_WA_TIER_3', waTier(wa) === 3)

  const ca = num(byState.CA)
  set('IF_CA_50_PLUS', ca >= 50)
  set('IF_CA_UNDER_50', ca < 50)
  set('IF_CA_10_PLUS', ca >= 10)

  // registry-derived state flags (NAMER-FIX): compute from the contract; NEVER ask.
  // A rule the contract can't yet decide (missing per-state count / industry / locality)
  // returns undefined -> the flag is left for the asked path (answerable, blocks export)
  // rather than silently forced false, which would delete legally-required content.
  const industry = String((client.industry || c.industry || '')).toLowerCase()
  const localities = (client.work_localities || []).map((s) => String(s).toUpperCase())
  const evalRule = (rule) => {
    if (!rule || !rule.type) return undefined
    const st = rule.state
    const hasSc = st ? isSet(byState[st]) : true
    const sc = num(byState[st])
    const n = num(rule.n)
    switch (rule.type) {
      case 'fmla': return total >= 50
      case 'not_fmla': return total < 50
      case 'total_ge': return total >= n
      case 'total_lt': return total < n
      case 'state_ge': return hasSc ? sc >= n : undefined
      case 'state_lt': return hasSc ? sc < n : undefined
      case 'state_gt': return hasSc ? sc > n : undefined
      case 'wa_tier_in': return hasSc ? (rule.tiers || []).includes(waTier(sc)) : undefined
      case 'wa_tier_eq': return hasSc ? waTier(sc) === rule.tier : undefined
      case 'industry': return industry ? industry.includes(String(rule.value)) : undefined
      case 'locality': return localities.length ? localities.includes(String(rule.city).toUpperCase()) : undefined
      default: return undefined
    }
  }
  for (const [name, spec] of Object.entries(REGISTRY_DERIVED)) {
    if (Object.prototype.hasOwnProperty.call(flags, name)) continue
    const v = evalRule(spec.rule)
    if (v === true || v === false) set(name, v)
  }

  // Apply the consultant's explicit answers. We do NOT blanket-collect asked flags
  // from the manifest/registry: that surfaced every one of the ~468 registry
  // decisions across all 51 states (e.g. asking a CA/NV/AZ client to decide Alaska
  // and Colorado sick-leave methods). renderText surfaces exactly the conditional
  // flags present in the rendered output as unresolved, so the wizard asks only
  // about decisions that actually appear in THIS client's handbook. Anything the
  // consultant answers is applied here; the rest stay raw and block export.
  for (const [name, v] of Object.entries(answers)) {
    if (!Object.prototype.hasOwnProperty.call(flags, name)) flags[name] = !!v
  }

  return { flags, unresolvedFlags: [] }
}

// ---- section-choice preprocessing -----------------------------------------

// The upstream compiler marks a whole section as one variant of a mutually-
// exclusive choice by appending {{SECTION_CHOICE:NAME}} to its heading — but it
// does NOT wrap the section boundaries (inline conditionals can't span headings).
// Left as-is these markers render literally (they contain a ':' so the mustache
// TAG_RE never matches them) and pollute the output. Here we convert each marker
// into a real section wrapper for the flag IF_NAME spanning from the marked
// heading to the next heading of the same-or-higher level. The existing renderer
// then keeps the chosen variant, drops the others, and — when the choice is still
// unresolved — leaves the wrapper raw so the export gate blocks and the flag is
// surfaced as a (grouped) decision.
const SECTION_CHOICE_HEADING = /^(#{1,6})\s+(.*?)\s*\{\{\s*SECTION_CHOICE:\s*([A-Za-z0-9_]+)\s*\}\}\s*(.*)$/
const HEADING_LEVEL = /^(#{1,6})\s/

function preprocessSectionChoices(text) {
  const src = String(text || '')
  if (!src.includes('SECTION_CHOICE')) return src
  const lines = src.split(/\n/)
  const out = []
  let open = null // { flag, level }
  const closeOpen = () => { if (open) { out.push(`{{/${open.flag}}}`); open = null } }
  for (const line of lines) {
    const mk = SECTION_CHOICE_HEADING.exec(line)
    if (mk) {
      const level = mk[1].length
      const flag = mk[3].startsWith('IF_') ? mk[3] : `IF_${mk[3]}`
      closeOpen()
      out.push(`{{#${flag}}}`)
      open = { flag, level }
      const tail = mk[4] ? ` ${mk[4]}` : ''
      out.push(`${mk[1]} ${mk[2]}${tail}`.replace(/\s+$/, ''))
      continue
    }
    if (open) {
      const hl = HEADING_LEVEL.exec(line)
      if (hl && hl[1].length <= open.level) closeOpen()
    }
    out.push(line)
  }
  closeOpen()
  return out.join('\n')
}

// ---- template parsing (nesting-aware) -------------------------------------

function parse(text) {
  const root = { children: [] }
  const stack = [root]
  let last = 0
  let m
  TAG_RE.lastIndex = 0
  while ((m = TAG_RE.exec(text)) !== null) {
    const top = stack[stack.length - 1]
    if (m.index > last) top.children.push({ t: 'text', v: text.slice(last, m.index) })
    last = m.index + m[0].length
    const sigil = m[1]
    const name = m[2]
    if (sigil === '#' || sigil === '^') {
      const node = { t: 'sec', name, inverted: sigil === '^', children: [] }
      top.children.push(node)
      stack.push(node)
    } else if (sigil === '/') {
      if (stack.length > 1 && top.name === name) stack.pop()
      else top.children.push({ t: 'text', v: m[0] })
    } else {
      top.children.push({ t: 'tok', name })
    }
  }
  const top = stack[stack.length - 1]
  if (last < text.length) top.children.push({ t: 'text', v: text.slice(last) })
  return root
}

// Render a parsed tree. Sections evaluate innermost-first naturally because the
// inner content is rendered before the parent decides keep/drop.
function renderNodes(nodes, ctx, rec) {
  let out = ''
  for (const node of nodes) {
    if (node.t === 'text') {
      out += node.v
    } else if (node.t === 'tok') {
      const name = node.name
      if (isSet(ctx.values[name])) {
        rec.filled.add(name)
        out += String(ctx.values[name])
      } else if (isKnownVar(name)) {
        const dflt = defaultOf(name)
        if (isSet(dflt)) {
          rec.filled.add(name)
          out += String(dflt)
        } else if (requiredClassOf(name) === 'required') {
          rec.missingRequired.add(name)
          out += `{{${name}}}` // stays raw -> gate G1 blocks export
        } else {
          rec.missingRequired.add(name)
          out += `{{${name}}}`
        }
      } else {
        rec.unknownTokens.add(name) // true drift
        out += `{{${name}}}`
      }
    } else {
      let verdict = Object.prototype.hasOwnProperty.call(ctx.flags, node.name)
        ? !!ctx.flags[node.name]
        : null
      if (node.inverted && verdict !== null) verdict = !verdict
      const inner = renderNodes(node.children, ctx, rec)
      if (verdict === true) {
        rec.keptFlags.add(node.name)
        out += inner
      } else if (verdict === false) {
        rec.droppedFlags.add(node.name)
      } else {
        rec.unresolvedFlags.add(node.name)
        const sigil = node.inverted ? '^' : '#'
        out += `{{${sigil}${node.name}}}${inner}{{/${node.name}}}`
      }
    }
  }
  return out
}

// Render one template body against a resolved contract.
export function renderText(text, contract, flagMap) {
  const fm = flagMap || buildFlagMap(contract)
  const ctx = { values: (contract && contract.variable_map) || {}, flags: fm.flags }
  const rec = {
    filled: new Set(),
    missingRequired: new Set(),
    unknownTokens: new Set(),
    keptFlags: new Set(),
    droppedFlags: new Set(),
    unresolvedFlags: new Set(),
  }
  const tree = parse(preprocessSectionChoices(String(text || '')))
  const out = renderNodes(tree.children, ctx, rec)
  return {
    text: out,
    filled: [...rec.filled],
    missingRequired: [...rec.missingRequired],
    unknownTokens: [...rec.unknownTokens],
    keptFlags: [...rec.keptFlags],
    droppedFlags: [...rec.droppedFlags],
    unresolvedFlags: [...rec.unresolvedFlags],
  }
}

// ---- gates ----------------------------------------------------------------

// Run the export gates against final assembled output text.
// Returns { passed, failures: [{id, detail, samples?}] }.
export function runGates(outputText, contract) {
  const failures = []
  const text = String(outputText || '')

  const openTokens = text.match(/\{\{(?![#^/])\s*[A-Za-z0-9_]+\s*\}\}/g) || []
  const openConds = text.match(/\{\{[#^/]\s*[A-Za-z0-9_]+\s*\}\}/g) || []

  if (openTokens.length || openConds.length) {
    failures.push({
      id: 'G1_no_unresolved_tokens',
      detail: `${openTokens.length + openConds.length} unresolved {{...}} remain`,
      samples: [...new Set([...openTokens, ...openConds])].slice(0, 12),
    })
  }
  if (openConds.length) {
    failures.push({
      id: 'G2_no_open_conditionals',
      detail: `${openConds.length} open conditional markers remain`,
      samples: [...new Set(openConds)].slice(0, 12),
    })
  }
  const name = contract && contract.client && contract.client.name
  if (!isSet(name) || !text.includes(String(name))) {
    failures.push({ id: 'G3_client_name_present', detail: `client name "${name || ''}" not found in output` })
  }
  const missing = text.match(/\[MISSING:\s*[A-Za-z0-9_]+\]/g) || []
  if (missing.length) {
    failures.push({
      id: 'G7_required_vars',
      detail: `${missing.length} required variable(s) unfilled`,
      samples: [...new Set(missing)].slice(0, 12),
    })
  }
  return { passed: failures.length === 0, failures }
}

// ---- contract mapping -----------------------------------------------------

// Classify a "sick leave method" free-text/choice answer.
function sickMethod(str) {
  const s = String(str || '').toLowerCase()
  if (/accru/.test(s)) return 'accrual'
  if (/front|lump/.test(s)) return 'frontload'
  return null
}

// Resolve a set of accrual-vs-lump-sum flags from one method decision. Every
// flag naming ACCRUAL is true iff accrual; every flag naming LUMP_SUM/FRONT is
// true iff front-load. Flags that fit neither pattern are left untouched.
function applyMethodFlags(out, flags, method) {
  if (!method || !Array.isArray(flags)) return
  for (const f of flags) {
    if (/ACCRUAL/.test(f)) out[f] = method === 'accrual'
    else if (/LUMP_SUM|FRONT/.test(f)) out[f] = method === 'frontload'
  }
}

// Map the intake form's explicit decisions to conditional flags. The intake
// already collects these (as IF_* yes/no fields, exactly-one choices, or
// state-specific sick-method answers), so re-asking them in the resolve panel
// is redundant. Only decisions the form actually captures are set; anything the
// form does not ask (e.g. per-city ordinances, CA leave-integration options)
// is deliberately left unset so it surfaces for a consultant. A blank answer
// never sets a flag, and consultant flagAnswers always win over these.
function intakeConditionalFlags(intake) {
  const raw = (intake && intake.raw) || {}
  const out = {}
  const ynVal = (v) => {
    if (v == null || v === '') return null
    return String(v).trim().toUpperCase().startsWith('Y')
  }

  // 1. Direct IF_* yes/no fields the form asks (IF_COMPANY_VEHICLES,
  //    IF_TOBACCO_PROHIBITION, IF_VIRUS_FILTERING, IF_ONCALL_UNCONTROLLED_PAID,
  //    IF_PT_BENEFIT_EXCLUSIONS, IF_TEMP_HOLIDAY_PAY, IF_HOLIDAY_WAITING_PERIOD,
  //    IF_MILITARY_DIFFERENTIAL_COMP, IF_AI_WORK_ONLY, ...). These arrive as raw
  //    answers but were never promoted to conditional flags.
  for (const k of Object.keys(raw)) {
    if (!/^IF_[A-Z0-9_]+$/.test(k)) continue
    const b = ynVal(raw[k])
    if (b !== null) out[k] = b
  }

  // 2. National exactly-one groups declared in the manifest, keyed off the
  //    single intake field named in each group's `source`.
  const nationalMethod = sickMethod(raw.SICK_ACCRUAL_METHOD)
  const groups = (manifest && manifest.exactly_one_groups) || {}
  if (groups.sick_leave_method) {
    applyMethodFlags(out, groups.sick_leave_method.flags, nationalMethod)
  }
  if (groups.vacation_payout) {
    const payout = ynVal(raw.VACATION_PAYOUT)
    if (payout !== null) { out.IF_VACATION_PAYOUT = payout; out.IF_VACATION_NO_PAYOUT = !payout }
  }
  if (groups.ai_tool_disclosure) {
    const ai = String(raw.AI_TOOL_DISCLOSURE || '').toLowerCase()
    if (/list|inline/.test(ai)) { out.IF_AI_TOOLS_LISTED = true; out.IF_AI_TOOLS_REFERENCED = false }
    else if (/refer|location/.test(ai)) { out.IF_AI_TOOLS_LISTED = false; out.IF_AI_TOOLS_REFERENCED = true }
    else if (/^(none|no\b|n\/a)/.test(ai)) { out.IF_AI_TOOLS_LISTED = false; out.IF_AI_TOOLS_REFERENCED = false }
  }

  // 3. Optional policy opt-in the national body gates behind IF_POLICY_*.
  const bizTravel = ynVal(raw.POLICY_business_travel_reimbursement)
  if (bizTravel !== null) out.IF_POLICY_BUSINESS_TRAVEL = bizTravel

  // 3b. Presence-gated optional content: the form collects free text and the
  //     body includes the section only when the consultant supplied it.
  if (isSet(raw.APPEARANCE_GUIDELINES)) out.IF_APPEARANCE_GUIDELINES = true

  // 4. Per-state sick-leave method groups (registry). The accrual-vs-front-load
  //    choice is a company-wide policy decision, so use the state-specific
  //    answer (<ST>_PAID_SICK_LEAVE_METHOD) when the form collects one, else
  //    fall back to the national SICK_ACCRUAL_METHOD answer. This resolves the
  //    IF_<ST>_SECTION_ACCRUAL_METHOD / _LUMP_SUM_METHOD / _USING_ACCRUAL_METHOD
  //    flags across every selected state from answers the form already has.
  const stateGroups = (registry && registry.exactly_one_groups) || {}
  for (const g of Object.values(stateGroups)) {
    if (!g || !g.state || !/_sick_method$/.test(g.source || '')) continue
    const stateMethod = sickMethod(raw[`${g.state}_PAID_SICK_LEAVE_METHOD`]) || nationalMethod
    applyMethodFlags(out, g.flags, stateMethod)
  }

  return out
}

// Build a render contract from the wizard/intake.
//   intake            : parsed intake object (may carry intake.contract)
//   states            : selected supplement state codes (uppercase)
//   defaults          : token fallbacks (COMPANY_NAME, EFFECTIVE_DATE, ...)
//   variableOverrides : consultant manual token values  (win over intake)
//   flagAnswers       : consultant answers to asked flags/decisions
export function buildContract(intake, opts = {}) {
  const { states = [], defaults = {}, variableOverrides = {}, flagAnswers = {}, clientProfile = {} } = opts
  const fm = intakeFieldMap(intake)
  const existing = (intake && intake.contract) || {}
  const client = existing.client || {}
  const total = intakeHeadcount(intake)

  // The intake form answers are UPPERCASE token-keyed in `contract.variable_map`
  // (built by toContract in intakeDocx.js). `intakeFieldMap` only returns the
  // small lowercase wizard subset, so seed from the authoritative uppercase map
  // FIRST — otherwise every answered fill-in (ETHICS_HOTLINE, FT_HOURS,
  // HOLIDAY_LIST, PAY_DAYS, ...) is silently dropped and re-asked. Populating
  // these also lets buildFlagMap derive IF_HOTLINE / IF_HR_CONTACT_OVERRIDE.
  const variable_map = { ...fm, ...(existing.variable_map || {}) }
  for (const [k, v] of Object.entries(defaults)) {
    if (!isSet(variable_map[k]) && isSet(v)) variable_map[k] = v
  }
  for (const [k, v] of Object.entries(variableOverrides)) {
    if (isSet(v)) variable_map[k] = v
  }

  const name = variable_map.COMPANY_NAME || client.name || clientProfile.name || defaults.COMPANY_NAME
  if (isSet(name)) variable_map.COMPANY_NAME = name

  const operating = states.length ? states : (client.operating_states || clientProfile.states || [])
  const byState = { ...(client.headcount_by_state || {}) }
  // Exact (not a guess): a single-state employer has ALL its employees in that state,
  // so per-state size thresholds are decidable from the total. Multi-state stays unknown
  // (asked) — splitting headcount would be guessing, which the brief forbids.
  const total_client = num(client.headcount && client.headcount.total)
  const total_profile = num(clientProfile.headcount)
  const totalCount = total != null ? total : (total_client != null ? total_client : total_profile)
  if (operating.length === 1 && /^[A-Z]{2}$/.test(operating[0]) && !isSet(byState[operating[0]])) {
    byState[operating[0]] = totalCount
  }

  return {
    client: {
      name: name || '',
      headcount: { total: totalCount },
      headcount_by_state: byState,
      operating_states: operating,
      industry: client.industry || clientProfile.industry || (intake && intake.industry) || '',
    },
    variable_map,
    conditional_flags: {
      ...intakeConditionalFlags(intake),
      ...(existing.conditional_flags || {}),
      ...flagAnswers,
    },
  }
}

export { manifest, registry }
