// Mustache-style token renderer for the National Handbook body and the compiled
// state supplements (data/baseBodies/*.md and data/supplements/*.md).
//
// Those files use two constructs:
//   - Simple substitution:   {{COMPANY_NAME}}, {{HOLIDAY_LIST}}, {{PAY_DAYS}} ...
//   - Conditional sections:  {{#IF_FMLA}} ... {{/IF_FMLA}}  (and inverted {{^...}})
//
// The token names are the SAME identifiers used as intake-form field keys, so a
// value map can be built directly from the intake.
//
// SAFETY MODEL (legal document): we never silently drop content on ambiguity and
// never guess an unknown value.
//   - A simple token with a known value  -> substituted.
//   - A simple token with no value        -> left RAW ({{TOKEN}}) and reported.
//   - A conditional we can decide from facts -> kept (content, tags removed) or
//     dropped, deterministically.
//   - A conditional we cannot decide      -> left RAW (both tags + inner content
//     preserved) and reported for consultant review. Nothing is dropped, nothing
//     is decided. Option-selector groups therefore stay intact for a human pick.

// Deterministic conditional rules, keyed by exact section name. Each returns
// true | false | null(unknown) from the resolved facts. Only non-discretionary,
// fact-driven toggles are listed; every other section resolves to null (review).
export const CONDITIONAL_FACT_RULES = {
  IF_FMLA: (f) => (f.headcount == null ? null : f.headcount >= 50),
  IF_SICK_ACCRUAL: (f) => (f.accrualMethod == null ? null : f.accrualMethod === 'accrual'),
  IF_SICK_FRONTLOAD: (f) => (f.accrualMethod == null ? null : f.accrualMethod === 'frontload'),
  IF_STATE_SUPPLEMENT: (f) => (f.hasStateSupplement == null ? null : !!f.hasStateSupplement),
}

const TAG_RE = /\{\{\s*([#^/]?)\s*([A-Za-z0-9_]+)\s*\}\}/g

// Parse the template into a tree of text / token / section nodes. Unmatched
// close tags and unclosed sections are tolerated (rendered raw) so a malformed
// template never throws or loses content.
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
      else top.children.push({ t: 'text', v: m[0] }) // stray close -> literal
    } else {
      top.children.push({ t: 'tok', name })
    }
  }
  const top = stack[stack.length - 1]
  if (last < text.length) top.children.push({ t: 'text', v: text.slice(last) })
  return root
}

function isKnown(v) {
  return v != null && v !== ''
}

function invert(v) {
  return v == null ? null : !v
}

// Render a parsed tree against { values, facts }, accumulating audit records.
function renderNodes(nodes, ctx, rec) {
  let out = ''
  for (const node of nodes) {
    if (node.t === 'text') {
      out += node.v
    } else if (node.t === 'tok') {
      const v = ctx.values[node.name]
      if (isKnown(v)) {
        rec.filled.add(node.name)
        out += String(v)
      } else {
        rec.unknownTokens.add(node.name)
        out += `{{${node.name}}}`
      }
    } else {
      // section
      const rule = CONDITIONAL_FACT_RULES[node.name]
      let verdict = rule ? rule(ctx.facts) : null
      if (node.inverted) verdict = invert(verdict)
      const inner = renderNodes(node.children, ctx, rec)
      if (verdict === true) {
        rec.resolvedKept.add(node.name)
        out += inner
      } else if (verdict === false) {
        rec.resolvedDropped.add(node.name)
        // dropped: emit nothing
      } else {
        rec.unknownConditionals.add(node.name)
        const sigil = node.inverted ? '^' : '#'
        out += `{{${sigil}${node.name}}}${inner}{{/${node.name}}}`
      }
    }
  }
  return out
}

// Fill a mustache template.
//   opts.values : { TOKEN_NAME -> string }  known field values
//   opts.facts  : { headcount, accrualMethod, hasStateSupplement }
// Returns { text, filled, unknownTokens, resolvedKept, resolvedDropped, unknownConditionals }
// where the list fields are arrays of distinct names (for auditability).
export function fillTokens(text, opts = {}) {
  const ctx = { values: opts.values || {}, facts: opts.facts || {} }
  const rec = {
    filled: new Set(),
    unknownTokens: new Set(),
    resolvedKept: new Set(),
    resolvedDropped: new Set(),
    unknownConditionals: new Set(),
  }
  const tree = parse(String(text || ''))
  const outText = renderNodes(tree.children, ctx, rec)
  return {
    text: outText,
    filled: [...rec.filled],
    unknownTokens: [...rec.unknownTokens],
    resolvedKept: [...rec.resolvedKept],
    resolvedDropped: [...rec.resolvedDropped],
    unknownConditionals: [...rec.unknownConditionals],
  }
}

// Summary counts for a fillTokens result.
export function summarizeTokens(result) {
  return {
    filled: result.filled.length,
    unknownTokens: result.unknownTokens.length,
    resolvedKept: result.resolvedKept.length,
    resolvedDropped: result.resolvedDropped.length,
    unknownConditionals: result.unknownConditionals.length,
    needsReview: result.unknownTokens.length + result.unknownConditionals.length,
  }
}
