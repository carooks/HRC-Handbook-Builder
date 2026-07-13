import { useEffect, useState } from 'react'
import Icon from '../../../components/Icons'
import { Badge, Card, SectionHeader, StatCard, StatCardSkeleton, RowSkeleton, Progress, Avatar, Button, StateChip } from '../../../components/ui'
import { handbooks } from '../../handbook/repo/handbookRepo'
import { leaveCases } from '../../leave/repo/leaveRepo'
import { consultants } from '../../clients/repo/clientsRepo'
import { complianceAlerts, recentActivity } from '../repo/dashboardRepo'

const severityStyles = {
  high: 'bg-rose-50 text-rose-600',
  medium: 'bg-amber-50 text-amber-600',
  low: 'bg-slate-100 text-slate-500',
}

export default function Dashboard({ onNavigate }) {
  const [loading, setLoading] = useState(true)
  useEffect(() => {
    const t = setTimeout(() => setLoading(false), 450)
    return () => clearTimeout(t)
  }, [])

  const activeHandbooks = handbooks.filter((h) => h.status !== 'Delivered')
  const openCases = leaveCases.filter((c) => c.status !== 'Closed')
  const urgentDeadlines = leaveCases.filter((c) => c.deadlineUrgent)

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      {/* Greeting hero */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-navy-700 via-navy-700 to-navy-800 px-6 py-6 shadow-[0_10px_30px_-16px_rgba(8,31,51,0.6)]">
        <div className="pointer-events-none absolute -right-10 -top-16 h-52 w-52 rounded-full bg-brand-500/20 blur-2xl" />
        <div className="pointer-events-none absolute -bottom-20 right-24 h-44 w-44 rounded-full bg-odgreen-500/10 blur-2xl" />
        <div className="relative flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="text-xl font-bold tracking-tight text-white">Good morning, Chad</h1>
            <p className="mt-1.5 text-sm text-navy-100">
              {urgentDeadlines.length} deadlines need attention this week · {activeHandbooks.length} handbooks in flight
            </p>
          </div>
          <div className="flex gap-2">
            <Button variant="white" icon="users" onClick={() => onNavigate('clients')}>Add Client</Button>
            <Button variant="accent" icon="plus" onClick={() => onNavigate('wizard')}>New Handbook</Button>
          </div>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {loading ? (
          <>
            <StatCardSkeleton />
            <StatCardSkeleton />
            <StatCardSkeleton />
            <StatCardSkeleton />
          </>
        ) : (
          <>
            <StatCard label="Active Clients" value="8" delta="+2 this quarter" icon="users" />
            <StatCard label="Handbooks in Progress" value={activeHandbooks.length} delta="2 due this week" deltaTone="neutral" icon="book" iconBg="bg-blue-50 text-blue-600" />
            <StatCard label="Open Leave Cases" value={openCases.length} delta="2 urgent deadlines" deltaTone="negative" icon="heart" iconBg="bg-rose-50 text-rose-600" />
            <StatCard label="Compliance Alerts" value={complianceAlerts.filter((a) => a.severity === 'high').length} delta="2 high priority" deltaTone="negative" icon="shield" iconBg="bg-amber-50 text-amber-600" />
          </>
        )}
      </div>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
        {/* Handbooks in progress */}
        <div className="xl:col-span-2">
          <SectionHeader
            title="Handbooks in Progress"
            subtitle="Active engagements across the team"
            action={
              <button onClick={() => onNavigate('handbooks')} className="flex items-center gap-1 text-xs font-medium text-brand-600 hover:text-brand-700">
                View all <Icon name="chevronRight" className="h-3.5 w-3.5" />
              </button>
            }
          />
          <Card>
            <ul className="divide-y divide-slate-100">
              {loading ? (
                <>
                  <li><RowSkeleton /></li>
                  <li><RowSkeleton /></li>
                  <li><RowSkeleton /></li>
                </>
              ) : (
                activeHandbooks.map((h) => (
                <li key={h.id} className="flex items-center gap-4 px-5 py-4 transition-colors hover:bg-slate-50/60">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-brand-50 text-brand-600">
                    <Icon name="book" className="h-[18px] w-[18px]" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <p className="truncate text-sm font-semibold text-slate-900">{h.client}</p>
                      <Badge>{h.status}</Badge>
                    </div>
                    <p className="mt-0.5 truncate text-xs text-slate-500">{h.type} · {h.version} · Due {h.due}</p>
                  </div>
                  <div className="hidden w-32 shrink-0 sm:block">
                    <div className="mb-1 flex justify-between text-[11px] text-slate-400">
                      <span>{h.progress}%</span>
                    </div>
                    <Progress value={h.progress} />
                  </div>
                  <Avatar name={h.owner} color={consultants.find((c) => c.name === h.owner)?.color} />
                </li>
                ))
              )}
            </ul>
          </Card>

          {/* Upcoming deadlines */}
          <div className="mt-6">
            <SectionHeader title="Upcoming Deadlines" subtitle="Leave case actions due soon" />
            <Card>
              <ul className="divide-y divide-slate-100">
                {leaveCases
                  .filter((c) => c.status !== 'Closed')
                  .slice(0, 4)
                  .map((c) => (
                    <li key={c.id} className="flex items-center gap-4 px-5 py-3.5">
                      <div className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${c.deadlineUrgent ? 'bg-rose-50 text-rose-600' : 'bg-slate-100 text-slate-500'}`}>
                        <Icon name={c.deadlineUrgent ? 'alert' : 'clock'} className="h-4 w-4" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-medium text-slate-900">{c.nextDeadline}</p>
                        <p className="truncate text-xs text-slate-500">{c.employee} · {c.client} · {c.id}</p>
                      </div>
                      <Badge tone={c.deadlineUrgent ? 'bg-rose-50 text-rose-700 ring-rose-600/20' : undefined}>
                        {c.type}
                      </Badge>
                    </li>
                  ))}
              </ul>
            </Card>
          </div>
        </div>

        {/* Right rail */}
        <div className="space-y-6">
          {/* Compliance alerts */}
          <div>
            <SectionHeader title="Compliance Alerts" subtitle="Regulatory changes affecting clients" />
            <Card>
              <ul className="divide-y divide-slate-100">
                {complianceAlerts.map((a) => (
                  <li key={a.id} className="px-4 py-3.5">
                    <div className="flex items-start gap-3">
                      <div className={`mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-md ${severityStyles[a.severity]}`}>
                        <Icon name="shield" className="h-3.5 w-3.5" />
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <StateChip code={a.state} />
                          <p className="text-xs font-semibold leading-snug text-slate-900">{a.title}</p>
                        </div>
                        <p className="mt-1 text-xs leading-relaxed text-slate-500">{a.detail}</p>
                      </div>
                    </div>
                  </li>
                ))}
              </ul>
            </Card>
          </div>

          {/* Recent activity */}
          <div>
            <SectionHeader title="Recent Activity" />
            <Card className="px-4 py-2">
              <ul>
                {recentActivity.map((a, i) => (
                  <li key={a.id} className="relative flex gap-3 pb-5 pt-2">
                    {i < recentActivity.length - 1 && (
                      <span className="absolute left-[15px] top-10 h-[calc(100%-2rem)] w-px bg-slate-100" />
                    )}
                    <Avatar name={a.actor} color={consultants.find((c) => c.name === a.actor)?.color} size="h-8 w-8 text-[10px]" />
                    <div className="min-w-0">
                      <p className="text-xs leading-relaxed text-slate-600">
                        <span className="font-semibold text-slate-900">{a.actor}</span> {a.action}
                      </p>
                      <p className="mt-0.5 text-[11px] text-slate-400">{a.time}</p>
                    </div>
                  </li>
                ))}
              </ul>
            </Card>
          </div>
        </div>
      </div>
    </div>
  )
}
