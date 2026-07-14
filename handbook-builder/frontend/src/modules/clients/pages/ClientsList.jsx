import { useState } from 'react'
import Icon from '../../../components/Icons'
import { Badge, Card, Avatar, Button, StateChip, EmptyState } from '../../../components/ui'
import { clients, consultants } from '../repo/clientsRepo'
import { leaveRollupForClient } from '../../leave/repo/leaveRepo'

const filters = ['All', 'Active', 'Onboarding', 'Renewal']

export default function ClientsList({ onSelectClient, onNewHandbook }) {
  const [query, setQuery] = useState('')
  const [filter, setFilter] = useState('All')

  const filtered = clients.filter((c) => {
    const matchesFilter = filter === 'All' || c.status === filter
    const matchesQuery = c.name.toLowerCase().includes(query.toLowerCase()) || c.industry.toLowerCase().includes(query.toLowerCase())
    return matchesFilter && matchesQuery
  })

  return (
    <div className="mx-auto max-w-6xl space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-slate-900">Clients</h1>
          <p className="mt-1 text-sm text-slate-500">{clients.length} client engagements · {clients.reduce((s, c) => s + c.headcount, 0).toLocaleString()} covered employees</p>
        </div>
        <Button icon="plus">Add Client</Button>
      </div>

      {/* Toolbar */}
      <div className="flex items-center justify-between gap-4">
        <div className="flex gap-1 rounded-lg bg-slate-100 p-1" role="group" aria-label="Filter clients by status">
          {filters.map((f) => (
            <button
              key={f}
              onClick={() => setFilter(f)}
              aria-pressed={filter === f}
              className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-400 ${
                filter === f ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              {f}
            </button>
          ))}
        </div>
        <div className="relative">
          <Icon name="search" className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            type="search"
            aria-label="Filter clients by name"
            placeholder="Filter clients…"
            className="w-64 rounded-lg border border-slate-200 bg-white py-2 pl-9 pr-3 text-sm placeholder:text-slate-400 focus:border-brand-400 focus:outline-none focus:ring-2 focus:ring-brand-100"
          />
        </div>
      </div>

      {/* Table */}
      <Card className="overflow-hidden">
        <table className="w-full text-left">
          <thead>
            <tr className="border-b border-slate-100 bg-slate-50/60 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              <th className="px-5 py-3">Client</th>
              <th className="px-4 py-3">Status</th>
              <th className="hidden px-4 py-3 lg:table-cell">States</th>
              <th className="hidden px-4 py-3 md:table-cell">Headcount</th>
              <th className="hidden px-4 py-3 lg:table-cell">Leave Cases</th>
              <th className="hidden px-4 py-3 xl:table-cell">Handbook</th>
              <th className="px-4 py-3">Consultant</th>
              <th className="px-4 py-3" />
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {filtered.map((c) => {
              const cases = leaveRollupForClient(c.name)
              return (
              <tr
                key={c.id}
                onClick={() => onSelectClient(c.id)}
                className="group cursor-pointer transition-colors hover:bg-slate-50/70"
              >
                <td className="px-5 py-4">
                  <div className="flex items-center gap-3">
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-500">
                      <Icon name="building" className="h-[18px] w-[18px]" />
                    </div>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-slate-900 group-hover:text-brand-700">{c.name}</p>
                      <p className="text-xs text-slate-500">{c.industry} · since {c.since}</p>
                    </div>
                  </div>
                </td>
                <td className="px-4 py-4"><Badge>{c.status}</Badge></td>
                <td className="hidden px-4 py-4 lg:table-cell">
                  <div className="flex flex-wrap gap-1">
                    {c.states.map((s) => <StateChip key={s} code={s} />)}
                  </div>
                </td>
                <td className="hidden px-4 py-4 text-sm text-slate-600 md:table-cell">{c.headcount}</td>
                <td className="hidden px-4 py-4 lg:table-cell">
                  {cases.open > 0 ? (
                    <span className="inline-flex items-center gap-1.5">
                      <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-slate-100 px-1.5 text-xs font-semibold text-slate-700">{cases.open}</span>
                      <span className="text-xs text-slate-500">open</span>
                      {cases.urgent > 0 && (
                        <span className="inline-flex items-center gap-1 text-xs font-medium text-rose-600">
                          <Icon name="alert" className="h-3.5 w-3.5" />{cases.urgent}
                        </span>
                      )}
                    </span>
                  ) : (
                    <span className="text-xs text-slate-300">—</span>
                  )}
                </td>
                <td className="hidden px-4 py-4 xl:table-cell"><Badge>{c.handbookStatus}</Badge></td>
                <td className="px-4 py-4">
                  <div className="flex items-center gap-2">
                    <Avatar name={c.consultant} color={consultants.find((p) => p.name === c.consultant)?.color} size="h-7 w-7 text-[10px]" />
                    <span className="hidden text-sm text-slate-600 2xl:inline">{c.consultant}</span>
                  </div>
                </td>
                <td className="px-4 py-4 text-right">
                  <Icon name="chevronRight" className="ml-auto h-4 w-4 text-slate-300 group-hover:text-brand-500" />
                </td>
              </tr>
              )
            })}
          </tbody>
        </table>
        {filtered.length === 0 && (
          <EmptyState
            icon="building"
            title="No clients found"
            subtitle={query ? `Nothing matches “${query}”. Try a different search or filter.` : 'No clients in this status yet.'}
            action={
              (query || filter !== 'All') && (
                <Button variant="secondary" onClick={() => { setQuery(''); setFilter('All') }}>Clear filters</Button>
              )
            }
          />
        )}
      </Card>
    </div>
  )
}
