// Handbook compile engine.
// PORT SLOT: replace the mustache-lite renderer with the real project/src/lib/handbook/compile.ts
// logic when porting. The public signature below matches its contract:
// pure function, rules passed in (so they can come from the DB later).
//
// Template anchors: <!-- section:KEY --> marks the start of a section body.
// Rule modes:
//   override — replace the section body under the anchor
//   append   — add content at the end of the section body
//   addendum — collect into a per-state addendum appended to the document

const SECTION_RE = /<!--\s*section:([\w-]+)\s*-->/g

export function renderTemplate(md, data) {
  let out = md.replace(/\{\{#(\w+)\}\}([\s\S]*?)\{\{\/\1\}\}/g, (_, key, body) => (data[key] ? body : ''))
  out = out.replace(/\{\{\^(\w+)\}\}([\s\S]*?)\{\{\/\1\}\}/g, (_, key, body) => (data[key] ? '' : body))
  out = out.replace(/\{\{(\w+)\}\}/g, (_, key) => (data[key] != null ? String(data[key]) : ''))
  return out
}

function splitSections(md) {
  const parts = []
  let lastIndex = 0
  let lastKey = null
  for (const m of md.matchAll(SECTION_RE)) {
    parts.push({ key: lastKey, body: md.slice(lastIndex, m.index) })
    lastKey = m[1]
    lastIndex = m.index + m[0].length
  }
  parts.push({ key: lastKey, body: md.slice(lastIndex) })
  return parts
}

export function injectStateRules(md, rules, states) {
  const active = rules.filter((r) => states.includes(r.state))
  const applied = []
  const sections = splitSections(md)
  const addenda = []

  for (const rule of active) {
    if (rule.mode === 'addendum') {
      addenda.push(rule)
      applied.push(rule)
      continue
    }
    const section = sections.find((s) => s.key === rule.anchor)
    if (!section) continue
    if (rule.mode === 'override') section.body = '\n' + rule.content_md.trim() + '\n\n'
    if (rule.mode === 'append') section.body = section.body.replace(/\s*$/, '') + '\n\n' + rule.content_md.trim() + '\n\n'
    applied.push(rule)
  }

  let out = sections.map((s) => (s.key ? `<!-- section:${s.key} -->` : '') + s.body).join('')

  if (addenda.length > 0) {
    out += '\n\n---\n\n# State Law Addenda\n'
    const byState = {}
    for (const a of addenda) (byState[a.state] = byState[a.state] || []).push(a)
    for (const [state, items] of Object.entries(byState)) {
      out += `\n## ${state}\n`
      for (const item of items) out += '\n' + item.content_md.trim() + '\n'
    }
  }
  return { md: out, applied }
}

export function compileHandbook({ templateMd, profile, rules, policySections = [] }) {
  let md = renderTemplate(templateMd, profile)

  if (policySections.length > 0) {
    const optional = policySections.map((p) => p.content_md.trim()).join('\n\n')
    md = md.replace(/<!--\s*slot:optional-policies\s*-->/, optional)
  } else {
    md = md.replace(/<!--\s*slot:optional-policies\s*-->/, '')
  }

  const { md: injected, applied } = injectStateRules(md, rules, profile.states || [])
  const clean = injected.replace(SECTION_RE, '').replace(/\n{3,}/g, '\n\n')
  return { md: clean, appliedRules: applied }
}
