// Lazy loader for the ingested state base-template markdown.
//
// The .docx templates under project-root `HRC Handbook - <State> Template/` are
// converted to Markdown by `Intake/convert_base_templates.py` and written to
// `../data/baseTemplates/<STATE>.md`. Vite bundles each as a lazily-imported raw
// string, so a template's ~250KB of text is only fetched when its state is picked.

// eager:false → each entry is a function returning a Promise<string>.
const modules = import.meta.glob('../data/baseTemplates/*.md', {
  query: '?raw',
  import: 'default',
})

// Map STATE code -> loader function.
const LOADERS = Object.fromEntries(
  Object.entries(modules).map(([path, load]) => {
    const state = path.replace(/.*\/([A-Z]{2})\.md$/, '$1')
    return [state, load]
  }),
)

// State codes that have an ingested base-template markdown available.
export const INGESTED_BASE_TEMPLATES = Object.keys(LOADERS).sort()

// True if the given base-template key resolves to ingested markdown text.
export function hasBaseTemplateText(key) {
  return Object.prototype.hasOwnProperty.call(LOADERS, key)
}

// Load the raw markdown for a base-template state code. Returns null when the
// template has no ingested text (e.g. national, california, NC).
export async function loadBaseTemplateText(key) {
  const load = LOADERS[key]
  if (!load) return null
  return load()
}
