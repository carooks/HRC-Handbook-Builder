// Registry of available handbook base templates.
//
// Two kinds:
//   - National / California: the compiled markdown templates the wizard already
//     generates from (engine/templateSample.js today).
//   - State base templates: full standalone state handbooks the user maintains as
//     .docx under project-root `HRC Handbook - <State> Template/` folders. These are
//     SEPARATE from the additive `State Supplements/` addenda. Each is filled from
//     the intake form via lib/baseTemplatePlaceholders.js `[Bracket]` mapping.
//
// `docFolder` / `docFile` are recorded for the (future) docx-ingestion step; the
// frontend does not read these files directly yet.
export const BASE_TEMPLATES = [
  {
    key: 'national',
    title: 'National Handbook 2026',
    state: null,
    rev: '2026',
    desc: 'Federal baseline with state supplements layered on top.',
  },
  {
    key: 'california',
    title: 'California Handbook 2026',
    state: 'CA',
    rev: '11.25',
    desc: 'CA-first template for California-headquartered clients.',
  },
  {
    key: 'CT', title: 'Connecticut Handbook', state: 'CT', rev: '02.26',
    desc: 'Connecticut standalone base template (rev. 02.26).',
    docFolder: 'HRC Handbook - Connecticut Template', docFile: 'Connecticut Handbook (rev. 02.26).docx',
  },
  {
    key: 'MD', title: 'Maryland Handbook', state: 'MD', rev: '06.26',
    desc: 'Maryland standalone base template (rev. 06.26).',
    docFolder: 'HRC Handbook - Maryland Template', docFile: 'Maryland Handbook (rev 06.26).docx',
  },
  {
    key: 'MA', title: 'Massachusetts Handbook', state: 'MA', rev: '06.26',
    desc: 'Massachusetts standalone base template (rev. 06.26).',
    docFolder: 'HRC Handbook - Massachusetts Template', docFile: 'Massachusetts Handbook (rev. 06.26).docx',
  },
  {
    key: 'NH', title: 'New Hampshire Handbook', state: 'NH', rev: '01.26',
    desc: 'New Hampshire standalone base template (rev. 01.26).',
    docFolder: 'HRC Handbook - New Hampshire Template', docFile: 'New Hampshire Handbook (rev 01.26).docx',
  },
  {
    key: 'NJ', title: 'New Jersey Handbook', state: 'NJ', rev: '06.26',
    desc: 'New Jersey standalone base template (rev. 06.2026).',
    docFolder: 'HRC Handbook - New Jersey Template', docFile: 'New Jersey Handbook (rev 06.2026).docx',
  },
  {
    key: 'NY', title: 'New York Handbook', state: 'NY', rev: '02.26',
    desc: 'New York standalone base template (rev. 02.26).',
    docFolder: 'HRC Handbook - New York Template', docFile: 'New York Handbook (rev. 02.26).docx',
  },
  {
    key: 'NC', title: 'North Carolina Handbook', state: 'NC', rev: null,
    desc: 'North Carolina reference materials (supplement + employment-law brief).',
    docFolder: 'HRC Handbook - North Carolina Template', docFile: 'North Carolina Supplement.doc',
  },
  {
    key: 'VT', title: 'Vermont Handbook', state: 'VT', rev: '12.25',
    desc: 'Vermont standalone base template (rev. 12.25).',
    docFolder: 'HRC Handbook - Vermont Template', docFile: 'Vermont Handbook Template (rev 12.25).docx',
  },
  {
    key: 'VA', title: 'Virginia Handbook', state: 'VA', rev: '07.26',
    desc: 'Virginia standalone base template (rev. 07.26).',
    docFolder: 'HRC Handbook - Virginia Template', docFile: 'Virginia Handbook Template (rev 07.26).docx',
  },
  {
    key: 'WA', title: 'Washington Handbook', state: 'WA', rev: '06.26',
    desc: 'Washington standalone base template (rev. 06.26).',
    docFolder: 'HRC Handbook - Washington Template', docFile: 'Washington Handbook Template (rev. 06.26).docx',
  },
]

export const BASE_TEMPLATE_MAP = Object.fromEntries(BASE_TEMPLATES.map((t) => [t.key, t]))

// The state-specific base templates (excludes national + california).
export const STATE_BASE_TEMPLATES = BASE_TEMPLATES.filter((t) => t.docFolder)

// Display title for a base-template key, falling back to the raw key.
export function baseTemplateTitle(key) {
  return BASE_TEMPLATE_MAP[key]?.title || key
}
