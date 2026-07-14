// Builds the DISTILLED, read-only context handed to the Review Assistant.
//
// Guardrail: this must only ever expose already-distilled draft signals
// (grouped decisions, current answers, gate status, client profile). It must
// NOT include raw template sources (data/supplements/*.md, data/baseBodies/*.md).
// The assistant reasons over this JSON only, which structurally prevents it
// from seeing — or altering — approved template content.

function clip(s, max = 180) {
  if (!s) return ''
  const t = String(s).trim()
  return t.length > max ? t.slice(0, max - 1).trimEnd() + '…' : t
}

export function buildReviewContext({
  clientName,
  baseTemplateTitle,
  selectedStates = [],
  headcount = {},
  preview,
  grouped,
  factFlags = {},
  flagAnswers = {},
  variableOverrides = {},
}) {
  const g = grouped || { pickOne: [], flagBuckets: [], varBuckets: [] }

  // --- auto-decided facts (from intake) ---
  const autoDecided = Object.entries(factFlags).slice(0, 40).map(([name, f]) => ({
    label: f.label || name,
    value: f.value,
    reason: clip(f.reason, 140),
  }))

  // --- gate / unresolved status ---
  const unresolved = preview?.unresolved || {}
  const gate = {
    unresolvedFlags: (unresolved.unresolvedFlags || []).length,
    missingRequired: (unresolved.missingRequired || []).length,
    unknownTokens: unresolved.unknownTokens || [],
    ready: !(unresolved.unresolvedFlags?.length || unresolved.missingRequired?.length || unresolved.unknownTokens?.length),
  }

  // --- grouped decisions ---
  const pickOne = (g.pickOne || []).map((grp) => {
    const chosenName = (grp.options || []).find((o) => flagAnswers[o.name] === true)?.name
    return {
      label: grp.label,
      answered: !!chosenName,
      options: (grp.options || []).map((o) => ({
        label: o.label,
        desc: clip(o.desc, 220),
        chosen: o.name === chosenName,
      })),
    }
  })

  const flagBuckets = (g.flagBuckets || []).map((b) => {
    const flags = b.flags || []
    return {
      label: b.label,
      count: flags.length,
      examples: flags.slice(0, 8).map((f) => ({
        label: f.label,
        desc: clip(f.desc, 160),
        decision: f.name in flagAnswers ? (flagAnswers[f.name] ? 'include' : 'exclude') : 'undecided',
      })),
    }
  })

  const varBuckets = (g.varBuckets || []).map((b) => {
    const vars = b.vars || []
    return {
      label: b.label,
      count: vars.length,
      examples: vars.slice(0, 8).map((v) => ({
        label: v.label,
        desc: clip(v.desc, 160),
        filled: !!variableOverrides[v.name],
        value: clip(variableOverrides[v.name] || '', 80),
      })),
    }
  })

  return {
    client: clientName || 'Client',
    baseTemplate: baseTemplateTitle || '',
    states: selectedStates,
    headcount,
    gate,
    autoDecided,
    decisions: { pickOne, flagBuckets, varBuckets },
  }
}
