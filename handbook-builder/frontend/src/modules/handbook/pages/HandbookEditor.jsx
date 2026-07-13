import { useMemo, useState } from 'react'
import Icon from '../../../components/Icons'
import { Card, Button, StateChip, EmptyState } from '../../../components/ui'
import { getDraft, saveDraft } from '../repo/handbookRepo'
import { renderMarkdown } from '../../../lib/markdown'
import { downloadText } from '../../../lib/download'
import { parseHandbook, editUnit, reassembleHandbook, outlineFromUnits } from '../lib/handbookSections'
import { downloadHandbookDocx } from '../lib/docxExport'

const STATE_LABEL = (s) => (s ? `${s} supplement` : 'National')

// Lightweight token gate for the editor badge / export lock. Manual edits can
// add or remove raw {{...}}; keep the badge honest without re-running the whole
// contract (that lives in the wizard).
function scanGate(md) {
  const openTokens = md.match(/\{\{(?![#^/])\s*[A-Za-z0-9_]+\s*\}\}/g) || []
  const openConds = md.match(/\{\{[#^/]\s*[A-Za-z0-9_]+\s*\}\}/g) || []
  const failures = []
  if (openTokens.length || openConds.length)
    failures.push({ id: 'G1', detail: `${openTokens.length + openConds.length} unresolved {{…}} remain` })
  if (openConds.length) failures.push({ id: 'G2', detail: `${openConds.length} open conditional markers remain` })
  return { passed: failures.length === 0, failures, openTokens: openTokens.length, openConds: openConds.length }
}

// Render one policy unit (heading + body) to preview HTML, highlighting any
// unresolved {{...}} so the consultant can spot what still needs a decision.
function unitPreviewHtml(unit) {
  const md = (unit.level > 0 ? `${'#'.repeat(unit.level)} ${unit.title}\n\n` : '') + unit.body
  const html = renderMarkdown(md)
  return html.replace(/\{\{[^}]+\}\}/g, (m) => `<mark class="rounded bg-amber-100 px-1 text-amber-900">${m}</mark>`)
}

export default function HandbookEditor({ draftId, onBack, onResolve }) {
  const draft = getDraft(draftId)
  const [units, setUnits] = useState(() => (draft ? parseHandbook(draft.md).units : []))
  const outline = useMemo(() => outlineFromUnits(units), [units])
  const firstEditable = outline[0]?.items[0]?.id || null
  const [selectedId, setSelectedId] = useState(firstEditable)
  const [query, setQuery] = useState('')
  const [mode, setMode] = useState('preview') // 'preview' | 'edit'
  const [buffer, setBuffer] = useState(null) // { title, body }
  const [savedTick, setSavedTick] = useState(0)
  const [exporting, setExporting] = useState(false)

  const md = useMemo(() => reassembleHandbook(units), [units])
  const gate = useMemo(() => scanGate(md), [md])
  const filteredOutline = useMemo(() => {
    if (!query.trim()) return outline
    const q = query.toLowerCase()
    return outline
      .map((g) => ({
        ...g,
        items: g.items.filter((it) => (it.title || g.group).toLowerCase().includes(q) || it.body.toLowerCase().includes(q)),
      }))
      .filter((g) => g.items.length > 0)
  }, [outline, query])

  if (!draft) {
    return (
      <div className="mx-auto max-w-3xl">
        <EmptyState icon="book" title="No draft to edit" subtitle="Generate a handbook first, then edit it policy by policy here." />
        <div className="text-center">
          <Button icon="arrowLeft" onClick={onBack}>Back to handbooks</Button>
        </div>
      </div>
    )
  }

  const blocked = !gate.passed
  const selected = units.find((u) => u.id === selectedId) || null
  const totalPolicies = outline.reduce((n, g) => n + g.items.length, 0)
  const unresolvedPolicies = units.filter((u) => u.hasUnresolved).length

  const startEdit = () => {
    if (!selected) return
    setBuffer({ title: selected.title || '', body: selected.body })
    setMode('edit')
  }
  const cancelEdit = () => {
    setBuffer(null)
    setMode('preview')
  }
  const saveEdit = () => {
    if (!selected || !buffer) return
    const nextUnits = editUnit(units, selected.id, { title: selected.level > 0 ? buffer.title : null, body: buffer.body })
    setUnits(nextUnits)
    const nextMd = reassembleHandbook(nextUnits)
    const nextGate = scanGate(nextMd)
    saveDraft({
      id: draft.id,
      md: nextMd,
      gates: { passed: nextGate.passed, failures: nextGate.failures },
      status: nextGate.passed ? 'Ready' : 'Blocked',
    })
    setBuffer(null)
    setMode('preview')
    setSavedTick((t) => t + 1)
  }

  const selectPolicy = (id) => {
    if (mode === 'edit' && buffer) {
      if (!window.confirm('Discard unsaved changes to this policy?')) return
    }
    setSelectedId(id)
    setBuffer(null)
    setMode('preview')
  }

  const exportDocx = async () => {
    if (blocked) return
    setExporting(true)
    try {
      await downloadHandbookDocx({
        md,
        clientName: draft.client,
        effectiveDate: draft.config?.intake?.fields?.effective_date || undefined,
        states: draft.states || [],
      })
    } finally {
      setExporting(false)
    }
  }

  const exportMd = () => {
    if (blocked) return
    const name = String(draft.client || 'handbook').replace(/\W+/g, '-').toLowerCase() + '-handbook.md'
    downloadText(name, md)
  }

  return (
    <div className="mx-auto max-w-6xl space-y-5">
      {/* Header */}
      <div>
        <button onClick={onBack} className="mb-4 flex items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-slate-800">
          <Icon name="arrowLeft" className="h-3.5 w-3.5" /> Back to handbooks
        </button>
        <div className="flex flex-col items-start justify-between gap-4 lg:flex-row lg:items-end">
          <div>
            <h1 className="text-xl font-bold tracking-tight text-slate-900">{draft.client}</h1>
            <p className="mt-1 text-sm text-slate-500">
              Edit by policy · {totalPolicies} policies
              {unresolvedPolicies > 0 && <span className="text-amber-700"> · {unresolvedPolicies} need decisions</span>}
              {savedTick > 0 && <span className="text-emerald-600"> · saved</span>}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <span
              className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold ${
                blocked ? 'bg-rose-50 text-rose-700 ring-1 ring-inset ring-rose-200' : 'bg-emerald-50 text-emerald-700 ring-1 ring-inset ring-emerald-200'
              }`}
            >
              <Icon name={blocked ? 'lock' : 'check'} className="h-3.5 w-3.5" />
              {blocked ? 'Export blocked' : 'Ready to export'}
            </span>
            {blocked ? (
              <Button variant="secondary" icon="alert" onClick={() => onResolve?.(draft.id)}>Resolve decisions</Button>
            ) : (
              <>
                <Button variant="secondary" icon="download" onClick={exportMd}>Markdown</Button>
                <Button variant="accent" icon="download" onClick={exportDocx} disabled={exporting}>
                  {exporting ? 'Building…' : 'Export Word (.docx)'}
                </Button>
              </>
            )}
          </div>
        </div>
        {blocked && (
          <div className="mt-3 flex items-start gap-2 rounded-lg bg-rose-50 px-3.5 py-2.5 text-xs text-rose-800 ring-1 ring-inset ring-rose-200">
            <Icon name="alert" className="mt-0.5 h-3.5 w-3.5 shrink-0 text-rose-500" />
            <span>{gate.failures.map((f) => f.detail).join(' · ')} — resolve the outstanding decisions and fill-ins before exporting.</span>
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-[300px_1fr]">
        {/* Outline sidebar */}
        <Card className="flex max-h-[70vh] flex-col overflow-hidden p-0">
          <div className="border-b border-slate-100 p-3">
            <div className="relative">
              <Icon name="search" className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Find a policy…"
                aria-label="Find a policy"
                className="w-full rounded-md border border-slate-200 py-1.5 pl-8 pr-2 text-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-200"
              />
            </div>
          </div>
          <nav className="flex-1 overflow-y-auto p-2">
            {filteredOutline.length === 0 && <p className="px-2 py-6 text-center text-xs text-slate-400">No policies match “{query}”.</p>}
            {filteredOutline.map((g) => (
              <div key={g.key} className="mb-2">
                <p className="flex items-center gap-1.5 px-2 py-1 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                  {g.state && <StateChip code={g.state} />}
                  {g.group}
                </p>
                <ul>
                  {g.items.map((it) => (
                    <li key={it.id}>
                      <button
                        onClick={() => selectPolicy(it.id)}
                        className={`group flex w-full items-center gap-1.5 rounded-md px-2 py-1.5 text-left text-xs ${
                          selectedId === it.id ? 'bg-brand-50 font-semibold text-brand-800 ring-1 ring-inset ring-brand-200' : 'text-slate-600 hover:bg-slate-50'
                        }`}
                      >
                        <span className="flex-1 truncate">{it.level === 0 ? 'Cover & Front Matter' : it.title || '(untitled)'}</span>
                        {it.hasUnresolved && <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-amber-400" title="Has unresolved items" />}
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </nav>
        </Card>

        {/* Policy editor / preview */}
        <div className="space-y-4">
          {!selected && <EmptyState icon="file" title="Select a policy" subtitle="Choose a policy from the list to view or edit it." />}
          {selected && (
            <Card className="p-6">
              <div className="mb-4 flex items-start justify-between gap-4 border-b border-slate-100 pb-4">
                <div className="min-w-0">
                  <p className="flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-wider text-slate-400">
                    {selected.state && <StateChip code={selected.state} />}
                    {STATE_LABEL(selected.state)} · {selected.group}
                  </p>
                  <h2 className="mt-1 truncate text-lg font-bold text-slate-900">
                    {selected.level === 0 ? 'Cover & Front Matter' : selected.title || '(untitled)'}
                  </h2>
                </div>
                <div className="flex shrink-0 gap-2">
                  {mode === 'preview' ? (
                    <Button variant="secondary" icon="edit" onClick={startEdit}>Edit policy</Button>
                  ) : (
                    <>
                      <Button variant="ghost" onClick={cancelEdit}>Cancel</Button>
                      <Button variant="accent" icon="check" onClick={saveEdit}>Save policy</Button>
                    </>
                  )}
                </div>
              </div>

              {mode === 'preview' && (
                <div
                  className="prose-preview text-sm leading-relaxed text-slate-700 [&_h1]:text-lg [&_h1]:font-bold [&_h1]:text-navy-700 [&_h2]:mt-5 [&_h2]:text-base [&_h2]:font-bold [&_h2]:text-navy-700 [&_h3]:mt-4 [&_h3]:text-sm [&_h3]:font-semibold [&_h3]:text-slate-900 [&_p]:mt-2 [&_ul]:mt-2 [&_ul]:list-disc [&_ul]:pl-5 [&_li]:mt-1"
                  dangerouslySetInnerHTML={{ __html: unitPreviewHtml(selected) }}
                />
              )}

              {mode === 'edit' && buffer && (
                <div className="space-y-3">
                  {selected.level > 0 && (
                    <div>
                      <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-400">Policy title</label>
                      <input
                        value={buffer.title}
                        onChange={(e) => setBuffer((b) => ({ ...b, title: e.target.value }))}
                        className="mt-1 w-full rounded-md border border-slate-200 px-3 py-2 text-sm font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-200"
                      />
                    </div>
                  )}
                  <div>
                    <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                      Policy content (Markdown)
                    </label>
                    <textarea
                      value={buffer.body}
                      onChange={(e) => setBuffer((b) => ({ ...b, body: e.target.value }))}
                      spellCheck
                      className="mt-1 h-[46vh] w-full resize-y rounded-md border border-slate-200 p-3 font-mono text-[13px] leading-relaxed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-200"
                    />
                    <p className="mt-1.5 text-[11px] text-slate-400">
                      Use <code>##</code>/<code>###</code> for headings, <code>-</code> for bullets, <code>**bold**</code>. Only this
                      policy is affected — the rest of the handbook is untouched.
                    </p>
                  </div>
                </div>
              )}
            </Card>
          )}
        </div>
      </div>
    </div>
  )
}
