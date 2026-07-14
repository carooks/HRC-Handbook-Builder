import { useEffect, useMemo, useState } from 'react'
import Icon from '../../../components/Icons'
import { Card, Button, StateChip } from '../../../components/ui'
import { clients } from '../../clients/repo/clientsRepo'
import { getComplianceAlerts } from '../engine/policyLibrary'
import { NATIONAL_POLICIES, SUPPLEMENT_POLICIES, SECTIONS } from '../engine/policyMatrix'
import { saveDraft, getDraft } from '../repo/handbookRepo'
import ScopeUploads from '../components/ScopeUploads'
import { reconcile, resolveStates, derivePolicyTriggers, derivePolicyChoicesFromIntake } from '../lib/reconcile'
import { BASE_TEMPLATES, baseTemplateTitle } from '../lib/baseTemplates'
import { assembleHandbook } from '../lib/handbookAssembly'
import { manifest as RENDER_MANIFEST, registry as SUPP_REGISTRY } from '../lib/renderer'
import { deriveFactFlags, groupResolve } from '../lib/resolveGrouping'
import { buildReviewContext } from '../lib/reviewContext'
import ReviewAssistant from '../components/ReviewAssistant'

// Human-readable label for an unresolved flag/variable, from the registry/manifest.
function labelForFlag(name) {
  const d = SUPP_REGISTRY.decisions && SUPP_REGISTRY.decisions[name]
  if (d && d.prompt) return d.prompt
  const m = RENDER_MANIFEST.flags && RENDER_MANIFEST.flags[name]
  if (m && m.note) return m.note
  return name
}
function labelForVar(name) {
  const v = SUPP_REGISTRY.variables && SUPP_REGISTRY.variables[name]
  if (v && v.prompt) return v.prompt
  const m = RENDER_MANIFEST.variables && RENDER_MANIFEST.variables[name]
  if (m && m.note) return m.note
  return name
}

const steps = [
  { id: 1, label: 'Client & Scope' },
  { id: 2, label: 'Policy Selections' },
  { id: 3, label: 'State Supplements' },
  { id: 4, label: 'Review & Generate' },
]

const allStates = [
  'AL', 'AK', 'AZ', 'AR', 'CA', 'CO', 'CT', 'DE', 'DC', 'FL', 'GA', 'HI', 'ID', 'IL', 'IN', 'IA',
  'KS', 'KY', 'LA', 'ME', 'MD', 'MA', 'MI', 'MN', 'MS', 'MO', 'MT', 'NE', 'NV', 'NH', 'NJ', 'NM',
  'NY', 'NC', 'ND', 'OH', 'OK', 'OR', 'PA', 'RI', 'SC', 'SD', 'TN', 'TX', 'UT', 'VT', 'VA', 'WA',
  'WV', 'WI', 'WY',
]

// Policy designation tiers.
// - required: mandated (federal/near-universal). Always included, cannot be removed.
// - best-practice: strongly recommended. Included by default, but may be removed.
// - optional: available at the consultant's discretion. Off by default.
const tierMeta = {
  required: {
    label: 'Required',
    badge: 'bg-rose-50 text-rose-600 ring-1 ring-inset ring-rose-200',
    locked: true,
    defaultOn: true,
  },
  'best-practice': {
    label: 'Best Practice',
    badge: 'bg-brand-50 text-brand-700 ring-1 ring-inset ring-brand-200',
    locked: false,
    defaultOn: true,
  },
  optional: {
    label: 'Optional',
    badge: 'bg-slate-100 text-slate-500 ring-1 ring-inset ring-slate-200',
    locked: false,
    defaultOn: false,
  },
}

// Tier resolution. A national policy's effective tier is the strictest of its
// federal baseline and any override from the client's selected states. A
// supplement policy only applies when a selected state includes it, taking the
// strictest tier among those states.
const TIER_RANK = { optional: 1, 'best-practice': 2, required: 3 }
const strictest = (a, b) => {
  if (!a) return b
  if (!b) return a
  return TIER_RANK[a] >= TIER_RANK[b] ? a : b
}

function effectiveTier(policy, states) {
  let tier = policy.national || null
  const drivers = []
  for (const s of states) {
    const st = policy.states[s]
    if (st) {
      drivers.push(s)
      tier = strictest(tier, st)
    }
  }
  return { tier, drivers }
}

// Build the ordered, section-grouped list of policies to show for the given
// selected states: every national policy, plus supplement policies that at
// least one selected state includes.
function buildGroups(states) {
  const rows = []
  for (const p of NATIONAL_POLICIES) {
    const { tier, drivers } = effectiveTier(p, states)
    rows.push({ ...p, tier, drivers, supplement: false })
  }
  for (const p of SUPPLEMENT_POLICIES) {
    const drivers = states.filter((s) => p.states[s])
    if (!drivers.length) continue
    let tier = null
    for (const s of drivers) tier = strictest(tier, p.states[s])
    rows.push({ ...p, tier, drivers, supplement: true })
  }
  const bySection = new Map()
  for (const r of rows) {
    if (!bySection.has(r.section)) bySection.set(r.section, [])
    bySection.get(r.section).push(r)
  }
  const ordered = []
  for (const section of SECTIONS) {
    if (bySection.has(section)) ordered.push({ group: section, items: bySection.get(section) })
  }
  // any section not in SECTIONS ordering (safety net)
  for (const [section, items] of bySection) {
    if (!SECTIONS.includes(section)) ordered.push({ group: section, items })
  }
  return ordered
}

export default function HandbookWizard({ draftId, onCancel, onComplete }) {
  // When editing, hydrate the wizard from the saved draft's config snapshot.
  const editing = draftId ? getDraft(draftId) : null
  const cfg = editing?.config || {}

  const [step, setStep] = useState(1)
  const [clientId, setClientId] = useState(() => cfg.clientId ?? '')
  const [handbookType, setHandbookType] = useState(() => cfg.handbookType ?? 'national')
  // Intake/roster/handbook uploads and their reconciliation.
  const [intake, setIntake] = useState(() => cfg.intake ?? null)
  const [roster, setRoster] = useState(() => cfg.roster ?? null)
  const [existingHandbook, setExistingHandbook] = useState(null)
  const [resolutions, setResolutions] = useState(() => cfg.resolutions ?? {})
  // Manual step-3 state overrides layered on top of the derived selection.
  const [manualOverrides, setManualOverrides] = useState(() => cfg.manualOverrides ?? {})
  // Explicit user toggles only. A policy not present here uses its tier default.
  const [policyChoices, setPolicyChoices] = useState(() => cfg.policyChoices ?? {})
  // Consultant answers that resolve the strict renderer's outstanding items.
  const [flagAnswers, setFlagAnswers] = useState(() => cfg.flagAnswers ?? {})
  const [variableOverrides, setVariableOverrides] = useState(() => cfg.variableOverrides ?? {})
  // Live render preview (unresolved lists + export gates) for the Review step.
  const [preview, setPreview] = useState(null)
  const [previewing, setPreviewing] = useState(false)
  const [generating, setGenerating] = useState(false)

  const client = clients.find((c) => c.id === Number(clientId))

  // Reconcile the intake against the roster: discrepancies + derived facts.
  const recon = useMemo(() => reconcile({ intake, roster }), [intake, roster])

  // States derived from the client profile + intake, with roster discrepancies
  // resolved. Manual step-3 toggles are then layered on top.
  const autoStates = useMemo(() => {
    const base = [...new Set([
      ...(client?.states || []).filter((s) => allStates.includes(s)),
      ...(intake?.states || []),
    ])]
    return resolveStates({ baseStates: base, discrepancies: recon.discrepancies, resolutions })
  }, [client, intake, recon, resolutions])

  const selectedStates = useMemo(() => {
    const set = new Set(autoStates)
    for (const [s, on] of Object.entries(manualOverrides)) {
      if (on) set.add(s)
      else set.delete(s)
    }
    return [...set]
  }, [autoStates, manualOverrides])

  // Policy generators forced on by derived facts (e.g. FMLA when 50+ employees).
  const forcedGenKeys = useMemo(
    () => new Set(derivePolicyTriggers(recon.facts).map((t) => t.genKey)),
    [recon.facts],
  )

  // Opt-in policies pre-selected by the intake form (YES => on, NO => off).
  // The consultant can still override any of these in step 3.
  const intakePolicyChoices = useMemo(() => derivePolicyChoicesFromIntake(intake), [intake])

  // Policies grouped by section, with tiers resolved against the selected states.
  const groups = useMemo(() => buildGroups(selectedStates), [selectedStates])
  const visiblePolicies = useMemo(() => groups.flatMap((g) => g.items), [groups])

  const isForced = (p) => Boolean(p.genKey && forcedGenKeys.has(p.genKey))
  const isOn = (p) => {
    if (p.tier === 'required') return true
    if (p.key in policyChoices) return policyChoices[p.key]
    if (isForced(p)) return true
    if (p.key in intakePolicyChoices) return intakePolicyChoices[p.key]
    return tierMeta[p.tier].defaultOn
  }

  const pickClient = (id) => {
    setClientId(id)
    setManualOverrides({})
  }

  const toggleState = (s) =>
    setManualOverrides((prev) => ({ ...prev, [s]: !selectedStates.includes(s) }))

  const onResolve = (id, value) => setResolutions((prev) => ({ ...prev, [id]: value }))

  const togglePolicy = (p) => {
    if (p.tier === 'required') return
    const next = !isOn(p)
    setPolicyChoices((prev) => ({ ...prev, [p.key]: next }))
  }

  const canNext = step === 1 ? Boolean(clientId) : step === 3 ? selectedStates.length > 0 : true
  const selectedPolicies = visiblePolicies.filter(isOn)
  const selectedPolicyCount = selectedPolicies.length

  // Blocking validation errors from the intake form prevent draft generation.
  const intakeErrors = intake?.validation?.errors || []
  const intakeBlocked = intakeErrors.length > 0

  const companyName = intake?.fields?.company_name || client?.name || 'New Client'
  const genDefaults = {
    COMPANY_NAME: companyName,
    EFFECTIVE_DATE: new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' }),
  }

  // Facts already captured by the intake (city ordinances, headcount thresholds,
  // industry) are decided from the contract rather than asked. The consultant can
  // still override any of them; explicit answers in flagAnswers win.
  const factFlags = useMemo(() => deriveFactFlags(intake, selectedStates), [intake, selectedStates])
  const effectiveFlagAnswers = useMemo(() => {
    const out = {}
    for (const [name, f] of Object.entries(factFlags)) out[name] = f.value
    return { ...out, ...flagAnswers }
  }, [factFlags, flagAnswers])

  // Live-render the current selection on the Review step so the consultant can
  // see (and resolve) every outstanding flag/variable before export.
  useEffect(() => {
    if (step !== 4) return
    let cancelled = false
    setPreviewing(true)
    assembleHandbook({
      baseKey: handbookType,
      states: selectedStates,
      intake,
      defaults: genDefaults,
      variableOverrides,
      flagAnswers: effectiveFlagAnswers,
      clientProfile: client || {},
    })
      .then((res) => {
        if (!cancelled) setPreview(res)
      })
      .finally(() => {
        if (!cancelled) setPreviewing(false)
      })
    return () => {
      cancelled = true
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [step, handbookType, selectedStates, intake, variableOverrides, effectiveFlagAnswers])

  const setFlagAnswer = (name, value) =>
    setFlagAnswers((prev) => {
      const next = { ...prev }
      if (value === undefined) delete next[name]
      else next[name] = value
      return next
    })
  const setVariableOverride = (name, value) =>
    setVariableOverrides((prev) => ({ ...prev, [name]: value }))

  // Set every flag in a group at once (bucket bulk-apply, or "clear" with undefined).
  const setFlagsBulk = (names, value) =>
    setFlagAnswers((prev) => {
      const next = { ...prev }
      for (const n of names) {
        if (value === undefined) delete next[n]
        else next[n] = value
      }
      return next
    })
  // Pick-one: choose one flag true, its siblings false.
  const setPickOne = (options, chosenName) =>
    setFlagAnswers((prev) => {
      const next = { ...prev }
      for (const o of options) next[o.name] = o.name === chosenName
      return next
    })
  // Fan one answer out to every variable sharing an answer in a bucket.
  const setVarsBulk = (names, value) =>
    setVariableOverrides((prev) => {
      const next = { ...prev }
      for (const n of names) next[n] = value
      return next
    })

  // The effective value shown for a flag: an explicit consultant answer wins,
  // otherwise the auto-decided fact value (if any).
  const effectiveFlag = (name) => (name in flagAnswers ? flagAnswers[name] : factFlags[name]?.value)

  // Collapse the flat unresolved lists into ~10-20 grouped controls.
  //
  // The grouped controls are built from a STABLE "universe" of items — the union
  // of everything the renderer has ever reported unresolved for the current scope
  // — NOT from the live `preview.unresolved` lists. Those lists shrink the instant
  // an item is answered, which would unmount an input mid-typing (you could only
  // ever type one character). Keeping items in the universe once discovered means
  // the input/toggle stays mounted; its value reads from flagAnswers/
  // variableOverrides (the source of truth), and the export gate independently
  // reflects the real resolved state.
  const [resolveUniverse, setResolveUniverse] = useState({ flags: [], vars: [] })

  // Plain-language descriptions (flag prose + fill-in context) pulled from the
  // raw templates by assembleHandbook. Accumulated like the universe so a
  // description learned once stays available even after the item is resolved.
  const [resolveHints, setResolveHints] = useState({ flagHints: {}, varHints: {} })

  // Reset the universe whenever the scope that determines relevant items changes.
  useEffect(() => {
    setResolveUniverse({ flags: [], vars: [] })
    setResolveHints({ flagHints: {}, varHints: {} })
  }, [handbookType, selectedStates, intake])

  // Grow the universe with any newly-seen unresolved items from the live preview.
  useEffect(() => {
    if (!preview?.unresolved) return
    setResolveUniverse((prev) => {
      const f = new Set(prev.flags)
      const v = new Set(prev.vars)
      for (const x of preview.unresolved.unresolvedFlags || []) f.add(x)
      for (const x of preview.unresolved.missingRequired || []) v.add(x)
      if (f.size === prev.flags.length && v.size === prev.vars.length) return prev
      return { flags: [...f], vars: [...v] }
    })
    if (preview.hints) {
      setResolveHints((prev) => {
        let changed = false
        const flagHints = { ...prev.flagHints }
        const varHints = { ...prev.varHints }
        for (const [k, val] of Object.entries(preview.hints.flagHints || {})) {
          if (!flagHints[k]) { flagHints[k] = val; changed = true }
        }
        for (const [k, val] of Object.entries(preview.hints.varHints || {})) {
          if (!varHints[k]) { varHints[k] = val; changed = true }
        }
        return changed ? { flagHints, varHints } : prev
      })
    }
  }, [preview])

  const grouped = useMemo(() => {
    if (!resolveUniverse.flags.length && !resolveUniverse.vars.length) return null
    return groupResolve({
      flags: resolveUniverse.flags,
      vars: resolveUniverse.vars,
      registry: SUPP_REGISTRY,
      manifest: RENDER_MANIFEST,
      labelFlag: labelForFlag,
      labelVar: labelForVar,
      flagHints: resolveHints.flagHints,
      varHints: resolveHints.varHints,
    })
  }, [resolveUniverse, resolveHints])

  // Auto-decided facts relevant to the current draft (for the review list).
  const autoDecided = useMemo(
    () => Object.entries(factFlags).map(([name, f]) => ({ name, ...f })),
    [factFlags],
  )

  // Live "still outstanding" sets (from the current preview) — used only to show
  // progress on the grouped controls; the controls themselves come from the
  // stable universe so inputs never unmount mid-edit.
  const outstandingFlags = useMemo(
    () => new Set(preview?.unresolved?.unresolvedFlags || []),
    [preview],
  )
  const outstandingVars = useMemo(
    () => new Set(preview?.unresolved?.missingRequired || []),
    [preview],
  )
  const groupDone = {
    pickOne: (g) => !g.options.some((o) => outstandingFlags.has(o.name)),
    flags: (b) => !b.flags.some((f) => outstandingFlags.has(f.name)),
    vars: (b) => !b.vars.some((v) => outstandingVars.has(v.name)),
  }
  const outstandingGroupCount = grouped
    ? grouped.pickOne.filter((g) => !groupDone.pickOne(g)).length +
      grouped.flagBuckets.filter((b) => !groupDone.flags(b)).length +
      grouped.varBuckets.filter((b) => !groupDone.vars(b)).length
    : 0

  // Read-only context snapshot for the Review Assistant. Built on demand so it
  // always reflects the consultant's latest selections. Never includes raw
  // template sources — only distilled decisions, answers, and gate status.
  const buildContext = () =>
    buildReviewContext({
      clientName: client?.name,
      baseTemplateTitle: baseTemplateTitle(handbookType),
      selectedStates,
      headcount: { total: client?.headcount ?? roster?.total ?? null, industry: client?.industry ?? null },
      preview,
      grouped,
      factFlags,
      flagAnswers,
      variableOverrides,
    })

  const generate = async () => {
    setGenerating(true)
    const genKeys = selectedPolicies.map((p) => p.genKey).filter(Boolean)

    // Assemble the full draft with the strict, manifest-driven renderer. Every
    // conditional is resolved from the contract or an explicit consultant answer;
    // outstanding items are reported (not guessed) and the export gates decide
    // whether the draft may be downloaded.
    const { md, summary, gates, unresolved, supplementStates, uncoveredStates } = await assembleHandbook({
      baseKey: handbookType,
      states: selectedStates,
      intake,
      defaults: genDefaults,
      variableOverrides,
      flagAnswers: effectiveFlagAnswers,
      clientProfile: client || {},
    })

    const saved = saveDraft({
      id: draftId || undefined,
      client: client?.name || 'New Client',
      clientId,
      type: baseTemplateTitle(handbookType),
      handbookType,
      states: selectedStates,
      md,
      appliedRules: [],
      fillSummary: summary,
      gates,
      unresolved,
      uncoveredStates,
      status: gates?.passed ? 'Ready' : 'Blocked',
      supplementStates,
      alerts: getComplianceAlerts(selectedStates, genKeys),
      owner: client?.consultant || 'Unassigned',
      // Snapshot everything needed to resume/continue editing this draft.
      config: { clientId, handbookType, manualOverrides, policyChoices, flagAnswers, variableOverrides, intake, roster, resolutions },
    })
    setTimeout(() => onComplete(saved.id), 1200)
  }

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      {/* Header */}
      <div>
        <button onClick={onCancel} className="mb-4 flex items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-slate-800">
          <Icon name="arrowLeft" className="h-3.5 w-3.5" /> Back to handbooks
        </button>
        <h1 className="text-xl font-bold tracking-tight text-slate-900">{editing ? 'Edit Handbook' : 'New Handbook'}</h1>
        <p className="mt-1 text-sm text-slate-500">
          {editing
            ? `Continue building ${editing.client}'s draft — adjust scope, policies, or states and regenerate.`
            : 'Walk through intake to generate a compiled handbook draft.'}
        </p>
      </div>

      {/* Stepper */}
      <div className="flex items-center">
        {steps.map((s, i) => (
          <div key={s.id} className="flex flex-1 items-center last:flex-none">
            <div className="flex items-center gap-2.5">
              <div
                className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-semibold ${
                  step > s.id
                    ? 'bg-brand-600 text-white'
                    : step === s.id
                      ? 'bg-brand-600 text-white ring-4 ring-brand-100'
                      : 'bg-slate-200 text-slate-500'
                }`}
              >
                {step > s.id ? <Icon name="check" className="h-3.5 w-3.5" /> : s.id}
              </div>
              <span className={`hidden text-xs font-medium sm:block ${step >= s.id ? 'text-slate-900' : 'text-slate-400'}`}>
                {s.label}
              </span>
            </div>
            {i < steps.length - 1 && <div className={`mx-3 h-px flex-1 ${step > s.id ? 'bg-brand-400' : 'bg-slate-200'}`} />}
          </div>
        ))}
      </div>

      {/* Step content */}
      <Card className="p-6">
        {step === 1 && (
          <div className="space-y-5">
            <div>
              <label className="mb-1.5 block text-sm font-semibold text-slate-900">Client</label>
              <select
                value={clientId}
                onChange={(e) => pickClient(e.target.value)}
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm focus:border-brand-400 focus:outline-none focus:ring-2 focus:ring-brand-100"
              >
                <option value="">Select a client…</option>
                {clients.map((c) => (
                  <option key={c.id} value={c.id}>{c.name} — {c.industry}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1.5 block text-sm font-semibold text-slate-900">Handbook Base</label>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {BASE_TEMPLATES.map((opt) => (
                  <button
                    key={opt.key}
                    onClick={() => setHandbookType(opt.key)}
                    className={`rounded-xl border p-4 text-left transition-colors ${
                      handbookType === opt.key
                        ? 'border-brand-500 bg-brand-50/50 ring-2 ring-brand-100'
                        : 'border-slate-200 hover:border-slate-300'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <Icon name="book" className={`h-5 w-5 ${handbookType === opt.key ? 'text-brand-600' : 'text-slate-400'}`} />
                      {handbookType === opt.key && <Icon name="check" className="h-4 w-4 text-brand-600" />}
                    </div>
                    <p className="mt-2.5 text-sm font-semibold text-slate-900">{opt.title}</p>
                    <p className="mt-1 text-xs leading-relaxed text-slate-500">{opt.desc}</p>
                  </button>
                ))}
              </div>
            </div>
            {client && (
              <div className="rounded-lg bg-slate-50 px-4 py-3 text-xs text-slate-600">
                <span className="font-semibold text-slate-900">{client.name}</span> · {client.headcount} employees · operates in{' '}
                {client.states.join(', ')} — states pre-selected from client profile.
              </div>
            )}

            <div className="border-t border-slate-100 pt-5">
              <p className="text-sm font-semibold text-slate-900">Documents</p>
              <p className="mt-0.5 mb-3 text-xs text-slate-500">
                Upload the intake and roster to auto-fill company details, pre-select states, and size policies.
              </p>
              <ScopeUploads
                intake={intake}
                roster={roster}
                existingHandbook={existingHandbook}
                onIntakeParsed={setIntake}
                onRosterParsed={setRoster}
                onExistingHandbook={setExistingHandbook}
                discrepancies={recon.discrepancies}
                resolutions={resolutions}
                onResolve={onResolve}
                facts={recon.facts}
              />
            </div>
          </div>
        )}

        {step === 2 && selectedStates.length > 0 && getComplianceAlerts(selectedStates).length > 0 && (
          <div className="mb-5 space-y-2 rounded-lg bg-amber-50 px-4 py-3">
            <p className="text-xs font-semibold text-amber-800">Compliance alerts for {selectedStates.join(', ')}</p>
            {getComplianceAlerts(selectedStates).map((a, i) => (
              <p key={i} className="flex items-start gap-2 text-xs leading-relaxed text-amber-700">
                <Icon name="alert" className="mt-0.5 h-3.5 w-3.5 shrink-0" /> {a.alert}
              </p>
            ))}
          </div>
        )}
        {step === 2 && (
          <div className="space-y-6">
            <div className="flex flex-wrap items-center gap-2 rounded-lg bg-slate-50 px-4 py-2.5 text-[11px] text-slate-500">
              <span className="font-semibold uppercase tracking-wider text-slate-400">Designation</span>
              {Object.entries(tierMeta).map(([tier, meta]) => (
                <span key={tier} className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 font-semibold ${meta.badge}`}>
                  {meta.locked && <Icon name="shield" className="h-2.5 w-2.5" />}
                  {meta.label}
                </span>
              ))}
              <span className="ml-auto hidden sm:block">Tiers adjust to the selected states; required policies can't be removed.</span>
            </div>
            {groups.map((g) => (
              <div key={g.group}>
                <p className="mb-2.5 text-[11px] font-semibold uppercase tracking-wider text-slate-400">{g.group}</p>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {g.items.map((p) => {
                    const meta = tierMeta[p.tier]
                    const on = isOn(p)
                    const subParts = [p.applies, p.note].filter(Boolean)
                    return (
                    <button
                      key={p.key}
                      onClick={() => togglePolicy(p)}
                      aria-pressed={on}
                      aria-disabled={meta.locked}
                      title={meta.locked ? `Required — always included${subParts.length ? ` · ${subParts.join(' · ')}` : ''}` : subParts.join(' · ') || undefined}
                      className={`flex items-center gap-3 rounded-lg border px-3.5 py-2.5 text-left transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-400 ${
                        on ? 'border-brand-300 bg-brand-50/50' : 'border-slate-200 hover:border-slate-300'
                      } ${meta.locked ? 'cursor-default' : ''}`}
                    >
                      <span
                        className={`flex h-[18px] w-[18px] shrink-0 items-center justify-center rounded border ${
                          on ? 'border-brand-600 bg-brand-600 text-white' : 'border-slate-300 bg-white'
                        }`}
                      >
                        {(meta.locked || on) && <Icon name="check" className="h-3 w-3" strokeWidth={3} />}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="flex items-center gap-1.5">
                          <span className="truncate text-sm font-medium text-slate-800">{p.label}</span>
                          {p.supplement && <span className="shrink-0 rounded bg-odorange-500/10 px-1 py-0.5 text-[9px] font-bold uppercase tracking-wide text-odorange-600">State</span>}
                          {isForced(p) && <span className="shrink-0 rounded bg-brand-500/10 px-1 py-0.5 text-[9px] font-bold uppercase tracking-wide text-brand-600" title="Triggered by intake/roster">Auto</span>}
                        </span>
                        {(subParts.length > 0 || p.drivers.length > 0) && (
                          <span className="block truncate text-[11px] text-slate-400">
                            {subParts.join(' · ')}
                            {p.drivers.length > 0 && `${subParts.length ? ' · ' : ''}via ${p.drivers.join(', ')}`}
                          </span>
                        )}
                      </span>
                      <span className={`ml-auto shrink-0 rounded-full px-2 py-0.5 text-[10px] font-semibold ${meta.badge}`}>
                        {meta.label}
                      </span>
                    </button>
                    )
                  })}
                </div>
              </div>
            ))}
          </div>
        )}

        {step === 3 && (
          <div>
            <p className="text-sm font-semibold text-slate-900">Select operating states</p>
            <p className="mt-1 text-xs text-slate-500">
              A compiled state supplement is appended for each selection. {client ? 'Pre-filled from the client profile.' : ''}
            </p>
            <div className="mt-4 flex flex-wrap gap-2">
              {allStates.map((s) => {
                const active = selectedStates.includes(s)
                return (
                  <button
                    key={s}
                    onClick={() => toggleState(s)}
                    className={`rounded-lg border px-3.5 py-2 text-sm font-semibold transition-colors ${
                      active
                        ? 'border-brand-500 bg-brand-600 text-white shadow-sm'
                        : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300'
                    }`}
                  >
                    {s}
                  </button>
                )
              })}
            </div>
            <div className="mt-5 rounded-lg bg-slate-50 px-4 py-3 text-xs text-slate-600">
              {selectedStates.length} state supplement{selectedStates.length === 1 ? '' : 's'} will be compiled
              {selectedStates.length > 0 && <> : <span className="font-semibold text-slate-900">{selectedStates.join(', ')}</span></>}
            </div>
          </div>
        )}

        {step === 4 && !generating && (
          <div className="space-y-4">
            <p className="text-sm font-semibold text-slate-900">Review configuration</p>
            <dl className="divide-y divide-slate-100 rounded-lg border border-slate-200">
              <div className="flex justify-between px-4 py-3">
                <dt className="text-sm text-slate-500">Client</dt>
                <dd className="text-sm font-semibold text-slate-900">{client?.name || '—'}</dd>
              </div>
              <div className="flex justify-between px-4 py-3">
                <dt className="text-sm text-slate-500">Base template</dt>
                <dd className="text-sm font-semibold text-slate-900">
                  {baseTemplateTitle(handbookType)}
                </dd>
              </div>
              <div className="flex justify-between px-4 py-3">
                <dt className="text-sm text-slate-500">Policies included</dt>
                <dd className="text-sm font-semibold text-slate-900">{selectedPolicyCount}</dd>
              </div>
              {roster && (
                <div className="flex justify-between px-4 py-3">
                  <dt className="text-sm text-slate-500">Roster</dt>
                  <dd className="text-sm font-semibold text-slate-900">{roster.total} employees · {roster.states.length} state{roster.states.length === 1 ? '' : 's'}</dd>
                </div>
              )}
              {recon.facts.fmlaCovered && (
                <div className="flex justify-between px-4 py-3">
                  <dt className="text-sm text-slate-500">FMLA</dt>
                  <dd className="text-sm font-semibold text-brand-700">Applies (50+ employees)</dd>
                </div>
              )}
              <div className="flex items-start justify-between gap-6 px-4 py-3">
                <dt className="shrink-0 text-sm text-slate-500">State supplements</dt>
                <dd className="flex flex-wrap justify-end gap-1">
                  {selectedStates.map((s) => <StateChip key={s} code={s} />)}
                </dd>
              </div>
            </dl>
            <div className="flex items-start gap-2.5 rounded-lg bg-amber-50 px-4 py-3">
              <Icon name="alert" className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
              <p className="text-xs leading-relaxed text-amber-800">
                Generated drafts require consultant review before client delivery. State supplements are compiled from the
                2026 supplement library and flagged items appear in the judgment log.
              </p>
            </div>
            {intakeBlocked && (
              <div className="flex items-start gap-2.5 rounded-lg bg-rose-50 px-4 py-3 ring-1 ring-inset ring-rose-200">
                <Icon name="alert" className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
                <div className="text-xs leading-relaxed text-rose-800">
                  <p className="font-semibold">Resolve {intakeErrors.length} intake issue{intakeErrors.length === 1 ? '' : 's'} before generating:</p>
                  <ul className="ml-1 mt-1 list-disc space-y-0.5 pl-4">
                    {intakeErrors.map((e, i) => <li key={i}>{e}</li>)}
                  </ul>
                </div>
              </div>
            )}

            {/* Strict-renderer resolution + export gates */}
            {previewing && !preview && <p className="text-xs text-slate-500">Rendering preview…</p>}
            {preview && (
              <div className="space-y-3">
                {preview.uncoveredStates?.length > 0 && (
                  <div className="rounded-lg bg-amber-50 px-4 py-3 text-xs leading-relaxed text-amber-800 ring-1 ring-inset ring-amber-200">
                    <p className="font-semibold">No compiled supplement for: {preview.uncoveredStates.join(', ')}</p>
                    <p className="mt-0.5">These states need manual supplement preparation. They are not silently omitted — nothing is emitted for them yet.</p>
                  </div>
                )}

                <div className={`flex items-start gap-2.5 rounded-lg px-4 py-3 ring-1 ring-inset ${preview.gates?.passed ? 'bg-emerald-50 ring-emerald-200' : 'bg-rose-50 ring-rose-200'}`}>
                  <Icon name={preview.gates?.passed ? 'check' : 'alert'} className={`mt-0.5 h-4 w-4 shrink-0 ${preview.gates?.passed ? 'text-emerald-600' : 'text-rose-600'}`} />
                  <div className="text-xs leading-relaxed">
                    {preview.gates?.passed ? (
                      <p className="font-semibold text-emerald-800">All export gates pass — this draft is ready to download.</p>
                    ) : (
                      <div className="text-rose-800">
                        <p className="font-semibold">Export blocked — resolve the items below. A handbook with any unresolved {'{{'}…{'}}'} must never ship.</p>
                        <ul className="ml-1 mt-1 list-disc space-y-0.5 pl-4">
                          {preview.gates?.failures?.map((f) => <li key={f.id}>{f.detail}</li>)}
                        </ul>
                      </div>
                    )}
                  </div>
                </div>

                {grouped && grouped.decisionCount > 0 && (
                  <p className="px-1 text-[11px] font-medium text-slate-500">
                    {outstandingGroupCount > 0
                      ? `${outstandingGroupCount} of ${grouped.decisionCount} grouped decisions still need attention — one control settles many sections.`
                      : `All ${grouped.decisionCount} grouped decisions resolved.`}
                  </p>
                )}

                {/* Auto-decided from intake facts (reviewable, overridable) */}
                {autoDecided.length > 0 && (
                  <details className="rounded-lg border border-slate-200">
                    <summary className="cursor-pointer list-none px-4 py-2.5 text-xs font-semibold text-slate-700">
                      Auto-decided from your intake ({autoDecided.length}) — click to review
                    </summary>
                    <ul className="divide-y divide-slate-100 border-t border-slate-100">
                      {autoDecided.map(({ name, label, reason }) => {
                        const val = effectiveFlag(name)
                        const overridden = name in flagAnswers
                        return (
                          <li key={name} className="flex items-center justify-between gap-4 px-4 py-2.5">
                            <div className="min-w-0">
                              <p className="truncate text-xs font-medium text-slate-700">{label}</p>
                              <p className="truncate text-[11px] text-slate-400">{reason}</p>
                            </div>
                            <div className="flex shrink-0 items-center gap-1">
                              <span className={`rounded px-1.5 py-0.5 text-[10px] font-semibold ${val ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-500'}`}>
                                {val ? 'Included' : 'Excluded'}
                              </span>
                              {[['Include', true], ['Exclude', false]].map(([lbl, v]) => (
                                <button
                                  key={lbl}
                                  onClick={() => setFlagAnswer(name, v)}
                                  className={`rounded px-2 py-1 text-[11px] font-medium ring-1 ring-inset ${
                                    overridden && flagAnswers[name] === v ? 'bg-brand-600 text-white ring-brand-600' : 'bg-white text-slate-500 ring-slate-200 hover:bg-slate-50'
                                  }`}
                                >
                                  {lbl}
                                </button>
                              ))}
                              {overridden && (
                                <button onClick={() => setFlagAnswer(name, undefined)} className="rounded px-2 py-1 text-[11px] font-medium text-slate-400 hover:text-slate-600">
                                  Auto
                                </button>
                              )}
                            </div>
                          </li>
                        )
                      })}
                    </ul>
                  </details>
                )}

                {/* Either/or legal choices — pick exactly one */}
                {grouped?.pickOne?.length > 0 && (
                  <div className="rounded-lg border border-slate-200">
                    <p className="border-b border-slate-100 px-4 py-2.5 text-xs font-semibold text-slate-700">
                      Pick one ({grouped.pickOne.length}) — mutually-exclusive legal options
                    </p>
                    <ul className="divide-y divide-slate-100">
                      {grouped.pickOne.map((g) => {
                        const chosen = g.options.find((o) => flagAnswers[o.name] === true)?.name
                        const done = groupDone.pickOne(g)
                        return (
                          <li key={g.id} className="px-4 py-2.5">
                            <p className="flex items-center gap-1.5 text-xs font-medium text-slate-700">
                              {done && <Icon name="check" className="h-3.5 w-3.5 shrink-0 text-emerald-600" />}
                              {g.label}
                            </p>
                            <div className="mt-1.5 space-y-1">
                              {g.options.map((o) => {
                                const active = chosen === o.name
                                return (
                                  <button
                                    key={o.name}
                                    onClick={() => setPickOne(g.options, o.name)}
                                    className={`flex w-full items-start gap-2 rounded px-2.5 py-1.5 text-left ring-1 ring-inset ${
                                      active ? 'bg-brand-50 ring-brand-300' : 'bg-white ring-slate-200 hover:bg-slate-50'
                                    }`}
                                  >
                                    <span className={`mt-0.5 flex h-3.5 w-3.5 shrink-0 items-center justify-center rounded-full border ${active ? 'border-brand-600 bg-brand-600' : 'border-slate-300'}`}>
                                      {active && <span className="h-1.5 w-1.5 rounded-full bg-white" />}
                                    </span>
                                    <span className="min-w-0">
                                      <span className={`block text-[11px] font-semibold ${active ? 'text-brand-700' : 'text-slate-600'}`}>{o.label}</span>
                                      {o.desc && <span className="mt-0.5 block text-[11px] leading-snug text-slate-500">{o.desc}</span>}
                                    </span>
                                  </button>
                                )
                              })}
                            </div>
                          </li>
                        )
                      })}
                    </ul>
                  </div>
                )}

                {/* Themed review flags — bulk apply per bucket, expand for detail */}
                {grouped?.flagBuckets?.length > 0 && (
                  <div className="rounded-lg border border-slate-200">
                    <p className="border-b border-slate-100 px-4 py-2.5 text-xs font-semibold text-slate-700">
                      Include or exclude ({grouped.flagBuckets.length} group{grouped.flagBuckets.length === 1 ? '' : 's'})
                    </p>
                    <ul className="divide-y divide-slate-100">
                      {grouped.flagBuckets.map((b) => {
                        const names = b.flags.map((f) => f.name)
                        const allIn = names.every((n) => flagAnswers[n] === true)
                        const allOut = names.every((n) => flagAnswers[n] === false)
                        const done = groupDone.flags(b)
                        return (
                          <li key={b.id} className="px-4 py-2.5">
                            <div className="flex items-center justify-between gap-4">
                              <div className="min-w-0">
                                <p className="flex items-center gap-1.5 text-xs font-medium text-slate-700">{done && <Icon name="check" className="h-3.5 w-3.5 shrink-0 text-emerald-600" />}{b.label} <span className="text-slate-400">({b.flags.length})</span></p>
                                {b.hint && <p className="text-[11px] text-slate-400">{b.hint}</p>}
                              </div>
                              <div className="flex shrink-0 gap-1">
                                <button onClick={() => setFlagsBulk(names, true)} className={`rounded px-2 py-1 text-[11px] font-medium ring-1 ring-inset ${allIn ? 'bg-brand-600 text-white ring-brand-600' : 'bg-white text-slate-500 ring-slate-200 hover:bg-slate-50'}`}>Include all</button>
                                <button onClick={() => setFlagsBulk(names, false)} className={`rounded px-2 py-1 text-[11px] font-medium ring-1 ring-inset ${allOut ? 'bg-brand-600 text-white ring-brand-600' : 'bg-white text-slate-500 ring-slate-200 hover:bg-slate-50'}`}>Exclude all</button>
                              </div>
                            </div>
                            <details className="mt-1.5">
                              <summary className="cursor-pointer list-none text-[11px] font-medium text-brand-600">Review individually</summary>
                              <ul className="mt-1 divide-y divide-slate-50 rounded border border-slate-100">
                                {b.flags.map((f) => (
                                  <li key={f.name} className="flex items-start justify-between gap-3 px-3 py-1.5">
                                    <span className="min-w-0">
                                      <span className="block truncate text-[11px] text-slate-600">{f.label}</span>
                                      {f.desc && <span className="block text-[11px] leading-snug text-slate-400">{f.desc}</span>}
                                    </span>
                                    <div className="flex shrink-0 gap-1">
                                      {[['Include', true], ['Exclude', false], ['—', undefined]].map(([lbl, v]) => (
                                        <button
                                          key={lbl}
                                          onClick={() => setFlagAnswer(f.name, v)}
                                          className={`rounded px-1.5 py-0.5 text-[10px] font-medium ring-1 ring-inset ${
                                            flagAnswers[f.name] === v || (v === undefined && !(f.name in flagAnswers)) ? 'bg-brand-600 text-white ring-brand-600' : 'bg-white text-slate-500 ring-slate-200 hover:bg-slate-50'
                                          }`}
                                        >
                                          {lbl}
                                        </button>
                                      ))}
                                    </div>
                                  </li>
                                ))}
                              </ul>
                            </details>
                          </li>
                        )
                      })}
                    </ul>
                  </div>
                )}

                {/* Fill-in variables grouped by shared answer */}
                {grouped?.varBuckets?.length > 0 && (
                  <div className="rounded-lg border border-slate-200">
                    <p className="border-b border-slate-100 px-4 py-2.5 text-xs font-semibold text-slate-700">
                      Fill-ins ({grouped.varBuckets.length} group{grouped.varBuckets.length === 1 ? '' : 's'}) — one answer fills every matching spot
                    </p>
                    <ul className="divide-y divide-slate-100">
                      {grouped.varBuckets.map((b) => {
                        const names = b.vars.map((v) => v.name)
                        const vals = names.map((n) => variableOverrides[n])
                        const common = vals.every((x) => x === vals[0]) ? (vals[0] || '') : ''
                        const done = groupDone.vars(b)
                        return (
                          <li key={b.id} className="px-4 py-2.5">
                            <label className="flex items-center gap-1.5 text-xs font-medium text-slate-700">{done && <Icon name="check" className="h-3.5 w-3.5 shrink-0 text-emerald-600" />}{b.label} <span className="text-slate-400">({b.vars.length})</span></label>
                            {b.vars.length === 1 && b.vars[0].desc && (
                              <p className="mt-0.5 text-[11px] leading-snug text-slate-500">{b.vars[0].desc}</p>
                            )}
                            {b.vars.length > 1 && (
                              <p className="mt-0.5 text-[11px] leading-snug text-slate-400">One answer fills all {b.vars.length} spots below — expand to see each in context or set them separately.</p>
                            )}
                            <input
                              value={common}
                              onChange={(e) => setVarsBulk(names, e.target.value)}
                              className="mt-1 w-full rounded border border-slate-200 px-2 py-1 text-xs"
                              placeholder={b.hint || 'Applies to all in this group'}
                            />
                            {b.vars.length > 1 && (
                              <details className="mt-1.5">
                                <summary className="cursor-pointer list-none text-[11px] font-medium text-brand-600">Override individually</summary>
                                <ul className="mt-1 space-y-1.5 rounded border border-slate-100 p-2">
                                  {b.vars.map((v) => (
                                    <li key={v.name}>
                                      <label className="block text-[11px] font-medium text-slate-600">{v.label}</label>
                                      {v.desc && <span className="block text-[11px] leading-snug text-slate-400">{v.desc}</span>}
                                      <input
                                        value={variableOverrides[v.name] || ''}
                                        onChange={(e) => setVariableOverride(v.name, e.target.value)}
                                        className="mt-0.5 w-full rounded border border-slate-200 px-2 py-1 text-[11px]"
                                        placeholder={v.name}
                                      />
                                    </li>
                                  ))}
                                </ul>
                              </details>
                            )}
                          </li>
                        )
                      })}
                    </ul>
                  </div>
                )}

                {preview.unresolved?.unknownTokens?.length > 0 && (
                  <div className="rounded-lg bg-rose-50 px-4 py-3 text-xs leading-relaxed text-rose-800 ring-1 ring-inset ring-rose-200">
                    <p className="font-semibold">Unknown tokens (template/manifest drift): {preview.unresolved.unknownTokens.join(', ')}</p>
                    <p className="mt-0.5">These appear in a template but in neither the manifest nor the registry — a build error to fix upstream.</p>
                  </div>
                )}
              </div>
            )}

            <ReviewAssistant buildContext={buildContext} />
          </div>
        )}

        {step === 4 && generating && (
          <div className="flex flex-col items-center py-10">
            <div className="h-10 w-10 animate-spin rounded-full border-[3px] border-slate-200 border-t-brand-600" />
            <p className="mt-4 text-sm font-semibold text-slate-900">Compiling handbook…</p>
            <p className="mt-1 text-xs text-slate-500">Merging base template with {selectedStates.length} state supplements</p>
          </div>
        )}
      </Card>

      {/* Footer nav */}
      {!generating && (
        <div className="flex items-center justify-between">
          <Button variant="ghost" onClick={step === 1 ? onCancel : () => setStep(step - 1)}>
            {step === 1 ? 'Cancel' : 'Back'}
          </Button>
          {step < 4 ? (
            <Button onClick={() => canNext && setStep(step + 1)} className={canNext ? '' : 'cursor-not-allowed opacity-50'}>
              Continue
            </Button>
          ) : (
            <Button variant="accent" icon="sparkles" onClick={() => !intakeBlocked && generate()} className={intakeBlocked ? 'cursor-not-allowed opacity-50' : ''}>{editing ? 'Regenerate Draft' : 'Generate Draft'}</Button>
          )}
        </div>
      )}
    </div>
  )
}
