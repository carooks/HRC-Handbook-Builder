import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import Icon from '../../../components/Icons'
import { Badge, Card, Avatar, Button, Progress, EmptyState } from '../../../components/ui'
import { leaveCases } from '../repo/leaveRepo'
import { leaveTypeStyles } from '../../../components/badgeStyles'
import { consultants, clients } from '../../clients/repo/clientsRepo'

const statusFilters = ['All', 'Open', 'Pending Docs', 'Interactive Process', 'Approved', 'Closed']

export default function LeaveCases() {
  const navigate = useNavigate()
  const [filter, setFilter] = useState('All')
  const [clientFilter, setClientFilter] = useState('All')
  const [selected, setSelected] = useState(null)

  // Distinct clients that have leave cases, for the client filter.
  const clientOptions = useMemo(
    () => ['All', ...[...new Set(leaveCases.map((c) => c.client))].sort()],
    [],
  )

  const filtered = leaveCases.filter(
    (c) =>
      (filter === 'All' || c.status === filter) &&
      (clientFilter === 'All' || c.client === clientFilter),
  )

  // Roll the visible cases up under their client so the list is organized by
  // client rather than a flat table.
  const grouped = useMemo(() => {
    const map = new Map()
    for (const c of filtered) {
      if (!map.has(c.client)) map.set(c.client, [])
      map.get(c.client).push(c)
    }
    return [...map.entries()].sort((a, b) => a[0].localeCompare(b[0]))
  }, [filtered])

  const detail = leaveCases.find((c) => c.id === selected)

  useEffect(() => {
    if (!selected) return
    const onKey = (e) => e.key === 'Escape' && setSelected(null)
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [selected])

  return (
    <div className="mx-auto max-w-6xl space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-slate-900">Leave Cases</h1>
          <p className="mt-1 text-sm text-slate-500">
            {leaveCases.filter((c) => c.status !== 'Closed').length} open cases ·{' '}
            {leaveCases.filter((c) => c.deadlineUrgent).length} urgent deadlines
          </p>
        </div>
        <Button icon="plus">New Case</Button>
      </div>

      {/* Filters */}
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex gap-1 overflow-x-auto rounded-lg bg-slate-100 p-1" role="group" aria-label="Filter cases by status">
          {statusFilters.map((f) => (
            <button
              key={f}
              onClick={() => setFilter(f)}
              aria-pressed={filter === f}
              className={`whitespace-nowrap rounded-md px-3 py-1.5 text-xs font-medium transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-400 ${
                filter === f ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              {f}
            </button>
          ))}
        </div>
        <label className="flex items-center gap-2 text-xs text-slate-500">
          <span className="font-medium">Client</span>
          <select
            value={clientFilter}
            onChange={(e) => setClientFilter(e.target.value)}
            aria-label="Filter cases by client"
            className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 focus:border-brand-400 focus:outline-none focus:ring-2 focus:ring-brand-100"
          >
            {clientOptions.map((name) => (
              <option key={name} value={name}>{name === 'All' ? 'All clients' : name}</option>
            ))}
          </select>
        </label>
      </div>

      {/* Table grouped by client */}
      <Card className="overflow-hidden">
        <table className="w-full text-left">
          <thead>
            <tr className="border-b border-slate-100 bg-slate-50/60 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              <th className="px-5 py-3">Case</th>
              <th className="px-4 py-3">Type</th>
              <th className="px-4 py-3">Status</th>
              <th className="hidden px-4 py-3 lg:table-cell">Leave Usage</th>
              <th className="hidden px-4 py-3 md:table-cell">Next Deadline</th>
              <th className="px-4 py-3" />
            </tr>
          </thead>
          {grouped.map(([clientName, cases]) => {
            const clientId = clients.find((cl) => cl.name === clientName)?.id
            return (
            <tbody key={clientName} className="divide-y divide-slate-100">
              <tr
                className={`group border-y border-slate-100 bg-slate-50/40 ${clientId ? 'cursor-pointer hover:bg-slate-100/70' : ''}`}
                onClick={clientId ? () => navigate(`/clients/${clientId}`) : undefined}
                title={clientId ? `Open ${clientName}` : undefined}
              >
                <td colSpan={6} className="px-5 py-2.5">
                  <div className="flex items-center gap-2">
                    <Icon name="building" className="h-3.5 w-3.5 text-slate-400" />
                    <span className="text-xs font-semibold text-slate-700 group-hover:text-brand-700">{clientName}</span>
                    <span className="flex h-4 min-w-4 items-center justify-center rounded-full bg-slate-200 px-1.5 text-[10px] font-semibold text-slate-600">
                      {cases.length}
                    </span>
                    {clientId && (
                      <Icon name="chevronRight" className="h-3.5 w-3.5 text-slate-300 group-hover:text-brand-500" />
                    )}
                  </div>
                </td>
              </tr>
              {cases.map((c) => (
                <tr
                  key={c.id}
                  onClick={() => setSelected(c.id)}
                  className="group cursor-pointer transition-colors hover:bg-slate-50/70"
                >
                  <td className="px-5 py-4">
                    <div className="flex items-center gap-3">
                      <Avatar name={c.employee} color="bg-slate-400" />
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-slate-900 group-hover:text-brand-700">{c.employee}</p>
                        <p className="truncate text-xs text-slate-500">{c.reason} · {c.id}</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-4"><Badge tone={leaveTypeStyles[c.type]}>{c.type}</Badge></td>
                  <td className="px-4 py-4"><Badge>{c.status}</Badge></td>
                  <td className="hidden px-4 py-4 lg:table-cell">
                    {c.daysTotal ? (
                      <div className="w-32">
                        <div className="mb-1 text-[11px] text-slate-400">{c.daysUsed} / {c.daysTotal} days</div>
                        <Progress value={(c.daysUsed / c.daysTotal) * 100} />
                      </div>
                    ) : (
                      <span className="text-xs text-slate-400">N/A</span>
                    )}
                  </td>
                  <td className="hidden px-4 py-4 md:table-cell">
                    <span className={`flex items-center gap-1.5 text-xs font-medium ${c.deadlineUrgent ? 'text-rose-600' : 'text-slate-600'}`}>
                      {c.deadlineUrgent && <Icon name="alert" className="h-3.5 w-3.5" />}
                      {c.nextDeadline}
                    </span>
                  </td>
                  <td className="px-4 py-4 text-right">
                    <Icon name="chevronRight" className="ml-auto h-4 w-4 text-slate-300 group-hover:text-brand-500" />
                  </td>
                </tr>
              ))}
            </tbody>
            )
          })}
        </table>
        {filtered.length === 0 && (
          <EmptyState
            icon="heart"
            title="No leave cases"
            subtitle={
              clientFilter !== 'All'
                ? `No “${filter}” cases for ${clientFilter}.`
                : `No cases with the “${filter}” status right now.`
            }
            action={
              (filter !== 'All' || clientFilter !== 'All') && (
                <Button variant="secondary" onClick={() => { setFilter('All'); setClientFilter('All') }}>Show all cases</Button>
              )
            }
          />
        )}
      </Card>

      {/* Detail drawer */}
      {detail && (
        <div className="fixed inset-0 z-40">
          <div className="absolute inset-0 bg-slate-900/30 backdrop-blur-[2px] animate-overlay-in" onClick={() => setSelected(null)} />
          <div className="absolute inset-y-0 right-0 flex w-full max-w-md flex-col bg-white shadow-2xl animate-drawer-in" role="dialog" aria-modal="true" aria-label={`Case details for ${detail.employee}`}>
            <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
              <div>
                <p className="text-xs font-medium text-slate-400">{detail.id}</p>
                <h2 className="text-base font-bold text-slate-900">{detail.employee}</h2>
              </div>
              <button
                onClick={() => setSelected(null)}
                aria-label="Close case details"
                className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-400"
              >
                <Icon name="x" className="h-4 w-4" />
              </button>
            </div>

            <div className="flex-1 space-y-6 overflow-y-auto px-6 py-5">
              <div className="flex gap-2">
                <Badge tone={leaveTypeStyles[detail.type]}>{detail.type}</Badge>
                <Badge>{detail.status}</Badge>
              </div>

              <div className="space-y-4">
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">Client</p>
                  <p className="mt-1 text-sm font-medium text-slate-900">{detail.client}</p>
                </div>
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">Reason</p>
                  <p className="mt-1 text-sm text-slate-700">{detail.reason}</p>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">Opened</p>
                    <p className="mt-1 text-sm text-slate-700">{detail.opened}</p>
                  </div>
                  <div>
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">Managed By</p>
                    <div className="mt-1.5 flex items-center gap-2">
                      <Avatar name={detail.consultant} color={consultants.find((p) => p.name === detail.consultant)?.color} size="h-6 w-6 text-[9px]" />
                      <span className="text-sm text-slate-700">{detail.consultant}</span>
                    </div>
                  </div>
                </div>
              </div>

              {detail.daysTotal && (
                <div className="rounded-xl border border-slate-200 p-4">
                  <div className="flex items-center justify-between">
                    <p className="text-sm font-semibold text-slate-900">Leave Entitlement</p>
                    <p className="text-xs text-slate-500">{detail.daysUsed} of {detail.daysTotal} days used</p>
                  </div>
                  <Progress value={(detail.daysUsed / detail.daysTotal) * 100} className="mt-3" />
                  <p className="mt-2 text-xs text-slate-500">{detail.daysTotal - detail.daysUsed} days remaining in entitlement period</p>
                </div>
              )}

              <div className={`flex items-start gap-2.5 rounded-xl px-4 py-3 ${detail.deadlineUrgent ? 'bg-rose-50' : 'bg-slate-50'}`}>
                <Icon name={detail.deadlineUrgent ? 'alert' : 'clock'} className={`mt-0.5 h-4 w-4 shrink-0 ${detail.deadlineUrgent ? 'text-rose-600' : 'text-slate-500'}`} />
                <div>
                  <p className={`text-sm font-semibold ${detail.deadlineUrgent ? 'text-rose-700' : 'text-slate-900'}`}>Next Action</p>
                  <p className={`mt-0.5 text-xs ${detail.deadlineUrgent ? 'text-rose-600' : 'text-slate-500'}`}>{detail.nextDeadline}</p>
                </div>
              </div>

              <div>
                <p className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-slate-400">Case Timeline</p>
                <ul className="space-y-3">
                  {[
                    { label: 'Case opened & designation notice sent', date: detail.opened, done: true },
                    { label: 'Medical certification received', date: detail.status === 'Pending Docs' ? 'Pending' : 'Complete', done: detail.status !== 'Pending Docs' },
                    { label: 'Leave in progress', date: detail.status === 'Closed' ? 'Complete' : 'Current', done: detail.status === 'Closed' },
                    { label: 'Return-to-work confirmed', date: detail.status === 'Closed' ? 'Complete' : 'Upcoming', done: detail.status === 'Closed' },
                  ].map((t, i) => (
                    <li key={i} className="flex items-start gap-3">
                      <span className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full ${t.done ? 'bg-emerald-100 text-emerald-600' : 'bg-slate-100 text-slate-300'}`}>
                        <Icon name="check" className="h-3 w-3" strokeWidth={3} />
                      </span>
                      <div>
                        <p className={`text-sm ${t.done ? 'text-slate-900' : 'text-slate-400'}`}>{t.label}</p>
                        <p className="text-xs text-slate-400">{t.date}</p>
                      </div>
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            <div className="flex gap-2 border-t border-slate-100 px-6 py-4">
              <Button variant="secondary" icon="file" className="flex-1 justify-center">Log Document</Button>
              <Button icon="check" className="flex-1 justify-center">Update Status</Button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
