import Icon from '../../../components/Icons'
import { Badge, Card, Button, StateChip, EmptyState } from '../../../components/ui'
import { getDraft, deleteDraft } from '../repo/handbookRepo'
import { renderMarkdown } from '../../../lib/markdown'
import { downloadText } from '../../../lib/download'
import { downloadHandbookDocx } from '../lib/docxExport'
import { useState } from 'react'

export default function HandbookPreview({ draftId, onBack, onEdit, onEditPolicies, onDeleted }) {
  const draft = getDraft(draftId)
  const [exporting, setExporting] = useState(false)

  if (!draft) {
    return (
      <div className="mx-auto max-w-3xl">
        <EmptyState
          icon="book"
          title="No compiled draft"
          subtitle="Run the New Handbook wizard to generate a draft, then it will appear here for review."
        />
        <div className="text-center">
          <Button icon="plus" onClick={onBack}>Start a handbook</Button>
        </div>
      </div>
    )
  }

  const filename = draft.client.replace(/\W+/g, '-').toLowerCase() + '-handbook-draft.md'
  const summary = draft.fillSummary || {}
  const needsReview = summary.needsReview ?? 0

  // Export gate (G1..G7). Fall back to a raw {{ scan for older drafts that
  // predate stored gates. A blocked draft must never be downloaded.
  const gates = draft.gates
  const blocked = gates ? !gates.passed : /\{\{/.test(draft.md || '')
  const gateFailures = gates?.failures || (blocked ? [{ id: 'G1_no_unresolved_tokens', detail: 'Unresolved {{...}} remain in the draft' }] : [])
  const unresolved = draft.unresolved || {}

  const handleDelete = () => {
    if (!window.confirm('Delete this draft? This cannot be undone.')) return
    deleteDraft(draft.id)
    onDeleted?.()
  }

  const handleExportDocx = async () => {
    if (blocked) return
    setExporting(true)
    try {
      await downloadHandbookDocx({
        md: draft.md,
        clientName: draft.client,
        effectiveDate: draft.config?.intake?.fields?.effective_date || undefined,
        states: draft.states || [],
      })
    } finally {
      setExporting(false)
    }
  }

  return (
    <div className="mx-auto max-w-4xl space-y-5">
      <div>
        <button onClick={onBack} className="mb-4 flex items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-slate-800">
          <Icon name="arrowLeft" className="h-3.5 w-3.5" /> Back to handbooks
        </button>
        <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <div className="flex items-center gap-2.5">
              <h1 className="text-xl font-bold tracking-tight text-slate-900">{draft.client}</h1>
              <Badge>{draft.status || 'Drafting'}</Badge>
            </div>
            <p className="mt-1 text-sm text-slate-500">
              {draft.type} · compiled {new Date(draft.createdAt).toLocaleString()}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button variant="accent" icon="edit" onClick={() => onEditPolicies?.(draft.id)}>Edit by policy</Button>
            <Button variant="secondary" icon="swap" onClick={() => onEdit?.(draft.id)}>Scope &amp; decisions</Button>
            {blocked ? (
              <Button variant="secondary" icon="lock" onClick={() => onEdit?.(draft.id)} title="Export blocked until all gates pass" className="cursor-not-allowed opacity-60">Export blocked</Button>
            ) : (
              <>
                <Button variant="secondary" icon="download" onClick={handleExportDocx} disabled={exporting}>
                  {exporting ? 'Building…' : 'Word (.docx)'}
                </Button>
                <Button variant="ghost" icon="download" onClick={() => downloadText(filename, draft.md)}>.md</Button>
              </>
            )}
            <Button variant="ghost" icon="trash" onClick={handleDelete}>Delete</Button>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
        <Card className="p-8 lg:col-span-2">
          <div
            className="prose-preview text-sm leading-relaxed text-slate-700 [&_h1]:text-xl [&_h1]:font-bold [&_h1]:text-navy-700 [&_h2]:mt-6 [&_h2]:text-base [&_h2]:font-bold [&_h2]:text-navy-700 [&_h3]:mt-4 [&_h3]:text-sm [&_h3]:font-semibold [&_h3]:text-slate-900 [&_hr]:my-6 [&_hr]:border-slate-200 [&_p]:mt-2 [&_ul]:mt-2 [&_ul]:list-disc [&_ul]:pl-5"
            dangerouslySetInnerHTML={{ __html: renderMarkdown(draft.md) }}
          />
        </Card>

        <div className="space-y-5">
          <Card className={`p-5 ${blocked ? 'ring-1 ring-inset ring-rose-200' : ''}`}>
            <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">Export Gates</p>
            <div className={`mt-2 flex items-center gap-2 text-sm font-semibold ${blocked ? 'text-rose-700' : 'text-emerald-700'}`}>
              <Icon name={blocked ? 'lock' : 'check'} className="h-4 w-4 shrink-0" />
              {blocked ? 'Export blocked' : 'Ready to export'}
            </div>
            {blocked && (
              <>
                <ul className="mt-3 space-y-1.5">
                  {gateFailures.map((f) => (
                    <li key={f.id} className="flex items-start gap-2 text-xs leading-relaxed text-rose-700">
                      <Icon name="alert" className="mt-0.5 h-3.5 w-3.5 shrink-0 text-rose-500" /> {f.detail}
                    </li>
                  ))}
                </ul>
                {(unresolved.unresolvedFlags?.length > 0 || unresolved.missingRequired?.length > 0) && (
                  <p className="mt-3 text-[11px] leading-relaxed text-slate-500">
                    {(unresolved.unresolvedFlags?.length || 0)} decision{unresolved.unresolvedFlags?.length === 1 ? '' : 's'} and{' '}
                    {(unresolved.missingRequired?.length || 0)} fill-in{unresolved.missingRequired?.length === 1 ? '' : 's'} outstanding.
                    Use <span className="font-medium text-slate-700">Continue editing</span> to resolve them.
                  </p>
                )}
              </>
            )}
            {!blocked && (
              <p className="mt-3 text-[11px] leading-relaxed text-slate-500">
                No unresolved <code>{'{{'}…{'}}'}</code> remain and all required fields are filled.
              </p>
            )}
            {(draft.uncoveredStates || []).length > 0 && (
              <p className="mt-3 rounded bg-amber-50 px-2.5 py-2 text-[11px] leading-relaxed text-amber-800">
                No compiled supplement for {draft.uncoveredStates.join(', ')} — needs manual preparation.
              </p>
            )}
          </Card>

          <Card className="p-5">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">State Supplements Applied</p>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {(draft.states || []).map((s) => <StateChip key={s} code={s} />)}
            </div>
            <ul className="mt-3 space-y-2">
              {(draft.appliedRules || []).map((r) => (
                <li key={r.rule_code} className="flex items-start gap-2 text-xs text-slate-600">
                  <Icon name="check" className="mt-0.5 h-3.5 w-3.5 shrink-0 text-odgreen-600" />
                  <span>{r.title} <span className="text-slate-400">({r.mode})</span></span>
                </li>
              ))}
              {(draft.appliedRules || []).length === 0 && <li className="text-xs text-slate-400">No state clauses matched.</li>}
            </ul>
          </Card>

          <Card className="p-5">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">Fill Summary</p>
            <dl className="mt-3 space-y-2 text-xs">
              <div className="flex items-center justify-between">
                <dt className="text-slate-500">Tokens filled</dt>
                <dd className="font-semibold text-slate-900">{summary.filled ?? 0}</dd>
              </div>
              <div className="flex items-center justify-between">
                <dt className="text-slate-500">Sections kept</dt>
                <dd className="font-semibold text-slate-900">{summary.resolvedKept ?? 0}</dd>
              </div>
              <div className="flex items-center justify-between">
                <dt className="text-slate-500">Sections dropped</dt>
                <dd className="font-semibold text-slate-900">{summary.resolvedDropped ?? 0}</dd>
              </div>
              <div className="flex items-center justify-between border-t border-slate-100 pt-2">
                <dt className={needsReview > 0 ? 'font-medium text-amber-700' : 'text-slate-500'}>Needs review</dt>
                <dd className={needsReview > 0 ? 'font-bold text-amber-700' : 'font-semibold text-slate-900'}>{needsReview}</dd>
              </div>
            </dl>
            {needsReview > 0 && (
              <p className="mt-3 text-[11px] leading-relaxed text-slate-500">
                Unknown tokens and undecided option blocks were left in place (not guessed) and are marked in the draft for a
                consultant to resolve.
              </p>
            )}
          </Card>

          {(draft.alerts || []).length > 0 && (
            <Card className="p-5">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">Compliance Alerts</p>
              <ul className="mt-3 space-y-2">
                {draft.alerts.map((a, i) => (
                  <li key={i} className="flex items-start gap-2 text-xs leading-relaxed text-amber-700">
                    <Icon name="alert" className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-500" /> {a.alert}
                  </li>
                ))}
              </ul>
            </Card>
          )}
        </div>
      </div>
    </div>
  )
}
