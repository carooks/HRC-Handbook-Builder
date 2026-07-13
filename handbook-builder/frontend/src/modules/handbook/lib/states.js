// Shared US state helpers used by the intake/roster parsers and reconciliation.
export const STATE_NAMES = {
  AL: 'Alabama', AK: 'Alaska', AZ: 'Arizona', AR: 'Arkansas', CA: 'California',
  CO: 'Colorado', CT: 'Connecticut', DE: 'Delaware', DC: 'District of Columbia',
  FL: 'Florida', GA: 'Georgia', HI: 'Hawaii', ID: 'Idaho', IL: 'Illinois',
  IN: 'Indiana', IA: 'Iowa', KS: 'Kansas', KY: 'Kentucky', LA: 'Louisiana',
  ME: 'Maine', MD: 'Maryland', MA: 'Massachusetts', MI: 'Michigan', MN: 'Minnesota',
  MS: 'Mississippi', MO: 'Missouri', MT: 'Montana', NE: 'Nebraska', NV: 'Nevada',
  NH: 'New Hampshire', NJ: 'New Jersey', NM: 'New Mexico', NY: 'New York',
  NC: 'North Carolina', ND: 'North Dakota', OH: 'Ohio', OK: 'Oklahoma', OR: 'Oregon',
  PA: 'Pennsylvania', RI: 'Rhode Island', SC: 'South Carolina', SD: 'South Dakota',
  TN: 'Tennessee', TX: 'Texas', UT: 'Utah', VT: 'Vermont', VA: 'Virginia',
  WA: 'Washington', WV: 'West Virginia', WI: 'Wisconsin', WY: 'Wyoming',
}

export const STATE_CODES = Object.keys(STATE_NAMES)

const NAME_TO_CODE = Object.fromEntries(
  Object.entries(STATE_NAMES).map(([code, name]) => [name.toLowerCase(), code]),
)

// Resolve a free-text value ("CA", "California", "calif.") to a USPS code, or null.
export function toStateCode(raw) {
  if (!raw) return null
  const v = String(raw).trim()
  if (!v) return null
  const upper = v.toUpperCase()
  if (STATE_NAMES[upper]) return upper
  const lower = v.toLowerCase().replace(/\.$/, '')
  if (NAME_TO_CODE[lower]) return NAME_TO_CODE[lower]
  // Common abbreviations / partials
  const partial = Object.entries(STATE_NAMES).find(([, name]) =>
    name.toLowerCase().startsWith(lower) && lower.length >= 4,
  )
  return partial ? partial[0] : null
}

// Extract every state code found in a free-text string ("CA, NV and Arizona").
export function extractStateCodes(raw) {
  if (!raw) return []
  const found = new Set()
  const text = String(raw)
  // Split on common delimiters, resolve each token.
  for (const token of text.split(/[,;/|]|\band\b|\n/i)) {
    const code = toStateCode(token)
    if (code) found.add(code)
  }
  // Also scan for full state names embedded without delimiters.
  const lower = text.toLowerCase()
  for (const [code, name] of Object.entries(STATE_NAMES)) {
    if (lower.includes(name.toLowerCase())) found.add(code)
  }
  return [...found]
}
