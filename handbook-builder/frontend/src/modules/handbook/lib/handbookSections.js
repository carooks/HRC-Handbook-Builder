// Splits an assembled handbook (one big markdown string) into editable POLICY
// units so the consultant can revise one policy at a time instead of scrolling
// the whole book. It is the inverse-able counterpart of handbookAssembly: parse
// -> edit a unit -> reassemble, and the reassembled markdown is byte-for-byte
// identical to the original when nothing was edited.
//
// Anchoring model (matches the National Handbook + supplement structure):
//   #   (h1)  -> a PART / category   ("General Information", "Workplace Conduct")
//   ##  (h2)  -> a POLICY            -> the editable unit
//   ###+ (h3) -> a subsection        -> stays inside the enclosing policy body
// Content before the first heading is a "Cover & Front Matter" unit. Appended
// state supplements are detected from the `<!-- supplement:XX -->` markers that
// handbookAssembly injects, so every unit is tagged with its state (or national).

const HEADING_RE = /^(#{1,6})\s+(.*?)\s*#*\s*$/
const SUPP_COMMENT_RE = /<!--\s*supplement:([A-Z]{2})\s*-->/
// Structural lines that separate policies (blank lines, `---` dividers, the
// supplement HTML comments). These are re-attached to the FOLLOWING unit so a
// policy's editable body is just its own prose.
const STRUCTURAL_RE = /^\s*$|^\s*-{3,}\s*$|^\s*<!--.*-->\s*$/

const PREAMBLE_TITLE = 'Cover & Front Matter'
const UNGROUPED = 'General'

function headingLine(level, title) {
  return `${'#'.repeat(level)} ${title}`
}

// Parse the assembled markdown into ordered, editable units.
// Returns { units } where each unit is:
//   { id, level, title, body, group, state, pre, heading, dirty, hasUnresolved }
// `pre`/`heading`/`body` are the exact line arrays that reconstruct the source.
export function parseHandbook(md) {
  const lines = (md || '').split('\n')

  // Per-line state map (null = national base, else supplement code).
  const lineState = new Array(lines.length)
  {
    let st = null
    for (let i = 0; i < lines.length; i++) {
      const cm = lines[i].match(SUPP_COMMENT_RE)
      if (cm) st = cm[1]
      lineState[i] = st
    }
  }

  // Level 1/2 heading anchors define unit boundaries.
  const anchors = []
  for (let i = 0; i < lines.length; i++) {
    const m = lines[i].match(HEADING_RE)
    if (m && m[1].length <= 2) anchors.push(i)
  }

  // Contiguous partition of `lines` into raw units (concatenation == original).
  const raw = []
  const firstAnchor = anchors.length ? anchors[0] : lines.length
  if (firstAnchor > 0 || anchors.length === 0) {
    raw.push({ headingIdx: -1, start: 0, end: firstAnchor })
  }
  for (let a = 0; a < anchors.length; a++) {
    raw.push({ headingIdx: anchors[a], start: anchors[a], end: a + 1 < anchors.length ? anchors[a + 1] : lines.length })
  }

  const units = raw.map((seg) => {
    if (seg.headingIdx === -1) {
      return { level: 0, title: null, heading: null, pre: [], body: lines.slice(seg.start, seg.end), state: lineState[seg.start] || null, anchorIdx: seg.start }
    }
    const hm = lines[seg.headingIdx].match(HEADING_RE)
    return {
      level: hm[1].length,
      title: hm[2],
      heading: lines[seg.headingIdx],
      pre: [],
      body: lines.slice(seg.headingIdx + 1, seg.end),
      state: lineState[seg.headingIdx] || null,
      anchorIdx: seg.headingIdx,
    }
  })

  // Move each unit's trailing structural lines onto the next unit's `pre` so a
  // policy body ends at its last line of prose (dividers belong to the next).
  for (let u = 1; u < units.length; u++) {
    const prev = units[u - 1]
    const cur = units[u]
    const moved = []
    while (prev.body.length && STRUCTURAL_RE.test(prev.body[prev.body.length - 1])) {
      moved.unshift(prev.body.pop())
    }
    cur.pre = moved
  }

  // Assign group labels + stable ids.
  let group = null
  const seen = new Map()
  const out = units.map((u, i) => {
    if (u.level === 1) group = u.title
    const groupLabel = u.level === 0 ? PREAMBLE_TITLE : u.level === 1 ? u.title : group || UNGROUPED
    const titleForId = u.level === 0 ? 'front-matter' : u.title || 'section'
    const base = `${u.state || 'national'}:${slug(titleForId)}`
    const n = (seen.get(base) || 0) + 1
    seen.set(base, n)
    // `bodyLines` is the exact source array (source of truth for byte-for-byte
    // reassembly of an unedited unit). `body` is a display/edit string with the
    // CR stripped so the textarea shows clean text; editing switches to it.
    const bodyText = u.body.map((l) => l.replace(/\r$/, '')).join('\n')
    return {
      id: n > 1 ? `${base}:${n}` : base,
      index: i,
      level: u.level,
      title: u.title,
      body: bodyText,
      bodyLines: u.body,
      group: groupLabel,
      state: u.state,
      pre: u.pre,
      heading: u.heading,
      dirty: false,
      hasUnresolved: /\{\{/.test(bodyText) || (u.title ? /\{\{/.test(u.title) : false),
    }
  })

  return { units: out }
}

// Apply an edit to a single unit (returns a new units array; pure).
export function editUnit(units, id, { title, body }) {
  return units.map((u) => {
    if (u.id !== id) return u
    const nextTitle = title != null ? title : u.title
    const nextBody = body != null ? body : u.body
    const heading = u.level > 0 ? headingLine(u.level, nextTitle) : null
    return {
      ...u,
      title: nextTitle,
      body: nextBody,
      heading,
      dirty: true,
      hasUnresolved: /\{\{/.test(nextBody) || (nextTitle ? /\{\{/.test(nextTitle) : false),
    }
  })
}

// Reassemble the units back into a single markdown string. When no unit was
// edited this reproduces the source exactly (only whole lines were relocated).
// Unedited units emit their raw source lines; edited units emit the new text.
export function reassembleHandbook(units) {
  const lines = []
  for (const u of units) {
    for (const p of u.pre) lines.push(p)
    if (u.heading != null) lines.push(u.heading)
    if (u.dirty) {
      const body = String(u.body).split('\n')
      for (const b of body) lines.push(b)
    } else {
      for (const b of u.bodyLines) lines.push(b)
    }
  }
  return lines.join('\n')
}

// Group the units for the outline sidebar: ordered by appearance, bucketed by
// state then by part/group. Level-1 parts become group headers; level-2 (+ the
// preamble) become the selectable, editable rows.
export function outlineFromUnits(units) {
  const groups = []
  const byKey = new Map()
  for (const u of units) {
    const stateKey = u.state || 'national'
    const key = `${stateKey}::${u.group}`
    if (!byKey.has(key)) {
      const g = { key, state: u.state, group: u.group, items: [] }
      byKey.set(key, g)
      groups.push(g)
    }
    // A level-1 part with no body is just a header; skip it as a row unless it
    // carries editable prose. Everything else is a selectable row.
    const isEmptyPart = u.level === 1 && !String(u.body).trim()
    if (!isEmptyPart) byKey.get(key).items.push(u)
  }
  return groups.filter((g) => g.items.length > 0)
}

function slug(s) {
  return String(s)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48) || 'section'
}
