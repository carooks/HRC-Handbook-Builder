import { useState } from 'react'
import Icon from '../../../components/Icons'
import { Card, Avatar, Button, StateChip, Progress } from '../../../components/ui'
import { handbooks, listDrafts, deleteDraft } from '../repo/handbookRepo'
import { consultants } from '../../clients/repo/clientsRepo'

const columns = [
  { key: 'Intake', label: 'Intake', hint: 'Gathering client info' },
  { key: 'Drafting', label: 'Drafting', hint: 'Compiling policies' },
  { key: 'In Review', label: 'In Review', hint: 'Client / legal review' },
  { key: 'Delivered', label: 'Delivered', hint: 'Signed off' },
]

export default function Handbooks({ onNewHandbook, onOpenDraft, onEditDraft }) {
  // Saved (generated) drafts are interactive; mock pipeline items are seed data.
  const [drafts, setDrafts] = useState(() => listDrafts())

  const handleDelete = (id) => {
    if (!window.confirm('Delete this draft? This cannot be undone.')) return
    deleteDraft(id)
    setDrafts(listDrafts())
  }

  // Merge real drafts (marked editable) with the mock pipeline items.
  const editableDrafts = drafts.map((d) => ({ ...d, editable: true }))
  const allItems = [...editableDrafts, ...handbooks]

  return (
    <div className="mx-auto max-w-7xl space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-slate-900">Handbooks</h1>
          <p className="mt-1 text-sm text-slate-500">Pipeline of handbook engagements from intake to delivery</p>
        </div>
        <Button icon="plus" onClick={onNewHandbook}>New Handbook</Button>
      </div>

      {/* Kanban */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
        {columns.map((col) => {
          const items = allItems.filter((h) => (h.status || 'Drafting') === col.key)
          return (
            <div key={col.key} className="flex flex-col">
              <div className="mb-3 flex items-center justify-between px-1">
                <div className="flex items-center gap-2">
                  <span className="text-sm font-semibold text-slate-900">{col.label}</span>
                  <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-slate-200 px-1.5 text-[11px] font-semibold text-slate-600">
                    {items.length}
                  </span>
                </div>
              </div>
              <div className="flex flex-1 flex-col gap-3 rounded-2xl bg-slate-100/60 p-3 ring-1 ring-inset ring-slate-200/50">
                {items.map((h) => {
                  const owner = h.owner
                  return (
                    <Card key={h.editable ? h.id : `mock-${h.id}`} className="p-4 transition-shadow hover:shadow-md">
                      <div
                        role={h.editable ? 'button' : undefined}
                        tabIndex={h.editable ? 0 : undefined}
                        onClick={h.editable ? () => onOpenDraft(h.id) : undefined}
                        onKeyDown={h.editable ? (e) => (e.key === 'Enter' || e.key === ' ') && (e.preventDefault(), onOpenDraft(h.id)) : undefined}
                        className={h.editable ? 'cursor-pointer rounded-md focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-400' : ''}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <p className="text-sm font-semibold leading-snug text-slate-900">{h.client}</p>
                          <Avatar name={owner} color={consultants.find((c) => c.name === owner)?.color} size="h-6 w-6 text-[9px]" />
                        </div>
                        <p className="mt-1 text-xs text-slate-500">
                          {h.type}
                          {h.version ? ` · ${h.version}` : ''}
                          {h.editable && (
                            <span className="ml-1.5 rounded bg-odgreen-500/10 px-1 py-0.5 text-[9px] font-bold uppercase tracking-wide text-odgreen-600">Draft</span>
                          )}
                        </p>
                        <div className="mt-3 flex flex-wrap gap-1">
                          {(h.states || []).map((s) => <StateChip key={s} code={s} />)}
                        </div>
                        <div className="mt-3">
                          <Progress value={h.progress ?? 60} />
                        </div>
                        <div className="mt-3 flex items-center justify-between">
                          <span className="flex items-center gap-1 text-[11px] text-slate-400">
                            <Icon name="calendar" className="h-3 w-3" />{' '}
                            {h.editable
                              ? `Updated ${new Date(h.updatedAt).toLocaleDateString()}`
                              : h.due}
                          </span>
                          <span className="text-[11px] font-medium text-slate-500">{h.progress ?? 60}%</span>
                        </div>
                      </div>
                      {h.editable && (
                        <div className="mt-3 flex items-center gap-2 border-t border-slate-100 pt-3">
                          <Button variant="secondary" icon="book" className="!px-2.5 !py-1 !text-xs" onClick={() => onOpenDraft(h.id)}>Open</Button>
                          <Button variant="ghost" icon="edit" className="!px-2.5 !py-1 !text-xs" onClick={() => onEditDraft(h.id)}>Edit</Button>
                          <button
                            onClick={() => handleDelete(h.id)}
                            aria-label="Delete draft"
                            className="ml-auto flex h-7 w-7 items-center justify-center rounded-lg text-slate-400 hover:bg-rose-50 hover:text-rose-600 focus:outline-none focus-visible:ring-2 focus-visible:ring-rose-300"
                          >
                            <Icon name="trash" className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      )}
                    </Card>
                  )
                })}
                {items.length === 0 && (
                  <div className="flex flex-col items-center gap-1 rounded-xl border border-dashed border-slate-300 py-8 text-center">
                    <Icon name="book" className="h-5 w-5 text-slate-300" />
                    <span className="text-xs text-slate-400">No handbooks here</span>
                  </div>
                )}
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
