import Icon from '../../../components/Icons'
import { Badge, Card, SectionHeader, Avatar, Button, StateChip, Progress } from '../../../components/ui'
import { clients, consultants, clientDocuments } from '../repo/clientsRepo'
import { handbooks } from '../../handbook/repo/handbookRepo'
import { leaveCases, leaveRollupForClient } from '../../leave/repo/leaveRepo'

export default function ClientDetail({ clientId, onBack, onNewHandbook }) {
  const client = clients.find((c) => String(c.id) === String(clientId)) || clients[0]
  const clientHandbooks = handbooks.filter((h) => h.client === client.name)
  const clientCases = leaveCases.filter((c) => c.client === client.name)
  const caseRollup = leaveRollupForClient(client.name)

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      {/* Breadcrumb + header */}
      <div>
        <button onClick={onBack} className="mb-4 flex items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-slate-800">
          <Icon name="arrowLeft" className="h-3.5 w-3.5" /> Back to clients
        </button>
        <div className="flex flex-col items-start gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div className="flex items-center gap-4">
            <div className="flex h-14 w-14 items-center justify-center rounded-xl bg-navy-700 text-white shadow-sm">
              <Icon name="building" className="h-7 w-7" />
            </div>
            <div>
              <div className="flex items-center gap-2.5">
                <h1 className="text-xl font-bold tracking-tight text-slate-900">{client.name}</h1>
                <Badge>{client.status}</Badge>
              </div>
              <p className="mt-1 text-sm text-slate-500">
                {client.industry} · {client.headcount} employees · Client since {client.since}
              </p>
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button variant="secondary" icon="file">Upload Document</Button>
            <Button icon="plus" onClick={onNewHandbook}>New Handbook</Button>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
        <div className="space-y-6 xl:col-span-2">
          {/* Handbooks */}
          <div>
            <SectionHeader title="Handbooks" subtitle="Handbook engagements for this client" />
            <Card>
              {clientHandbooks.length > 0 ? (
                <ul className="divide-y divide-slate-100">
                  {clientHandbooks.map((h) => (
                    <li key={h.id} className="flex items-center gap-4 px-5 py-4">
                      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-brand-50 text-brand-600">
                        <Icon name="book" className="h-[18px] w-[18px]" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2">
                          <p className="truncate text-sm font-semibold text-slate-900">{h.type}</p>
                          <Badge>{h.status}</Badge>
                        </div>
                        <p className="mt-0.5 text-xs text-slate-500">{h.version} · Due {h.due}</p>
                      </div>
                      <div className="hidden w-28 sm:block">
                        <Progress value={h.progress} />
                      </div>
                      <Button variant="ghost" icon="chevronRight" className="!px-2" />
                    </li>
                  ))}
                </ul>
              ) : (
                <div className="px-5 py-10 text-center">
                  <p className="text-sm font-medium text-slate-900">No handbooks yet</p>
                  <p className="mt-1 text-xs text-slate-500">Start an intake to build this client's first handbook.</p>
                  <Button icon="plus" className="mt-4" onClick={onNewHandbook}>Start Intake</Button>
                </div>
              )}
            </Card>
          </div>

          {/* Leave cases */}
          <div>
            <SectionHeader title="Leave Cases" subtitle="Active and recent cases for this client" />
            <Card>
              {clientCases.length > 0 ? (
                <>
                  <div className="grid grid-cols-3 divide-x divide-slate-100 border-b border-slate-100">
                    <div className="px-5 py-3">
                      <p className="text-lg font-bold text-slate-900">{caseRollup.open}</p>
                      <p className="text-[11px] font-medium uppercase tracking-wider text-slate-400">Open</p>
                    </div>
                    <div className="px-5 py-3">
                      <p className={`text-lg font-bold ${caseRollup.urgent > 0 ? 'text-rose-600' : 'text-slate-900'}`}>{caseRollup.urgent}</p>
                      <p className="text-[11px] font-medium uppercase tracking-wider text-slate-400">Urgent</p>
                    </div>
                    <div className="px-5 py-3">
                      <p className="text-lg font-bold text-slate-900">{caseRollup.closed}</p>
                      <p className="text-[11px] font-medium uppercase tracking-wider text-slate-400">Closed</p>
                    </div>
                  </div>
                  <ul className="divide-y divide-slate-100">
                  {clientCases.map((c) => (
                    <li key={c.id} className="flex items-center gap-4 px-5 py-4">
                      <Avatar name={c.employee} color="bg-slate-400" />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2">
                          <p className="truncate text-sm font-semibold text-slate-900">{c.employee}</p>
                          <Badge>{c.type}</Badge>
                          <Badge>{c.status}</Badge>
                        </div>
                        <p className="mt-0.5 truncate text-xs text-slate-500">{c.reason} · {c.nextDeadline}</p>
                      </div>
                      <span className="text-xs text-slate-400">{c.id}</span>
                    </li>
                  ))}
                  </ul>
                </>
              ) : (
                <div className="px-5 py-8 text-center text-sm text-slate-500">No leave cases on file.</div>
              )}
            </Card>
          </div>

          {/* Documents */}
          <div>
            <SectionHeader title="Documents" />
            <Card>
              <ul className="divide-y divide-slate-100">
                {clientDocuments.map((d) => (
                  <li key={d.id} className="flex items-center gap-4 px-5 py-3.5">
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-500">
                      <Icon name="file" className="h-[18px] w-[18px]" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium text-slate-900">{d.name}</p>
                      <p className="text-xs text-slate-500">{d.kind} · Updated {d.updated} · {d.size}</p>
                    </div>
                    <button className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-700">
                      <Icon name="download" className="h-4 w-4" />
                    </button>
                  </li>
                ))}
              </ul>
            </Card>
          </div>
        </div>

        {/* Right rail */}
        <div className="space-y-6">
          <div>
            <SectionHeader title="Engagement Details" />
            <Card className="divide-y divide-slate-100">
              <div className="px-5 py-4">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">Operating States</p>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {client.states.map((s) => <StateChip key={s} code={s} />)}
                </div>
              </div>
              <div className="px-5 py-4">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">Lead Consultant</p>
                <div className="mt-2.5 flex items-center gap-2.5">
                  <Avatar name={client.consultant} color={consultants.find((p) => p.name === client.consultant)?.color} />
                  <div>
                    <p className="text-sm font-semibold text-slate-900">{client.consultant}</p>
                    <p className="text-xs text-slate-400">Senior HR Consultant</p>
                  </div>
                </div>
              </div>
              <div className="px-5 py-4">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">Primary Contact</p>
                <p className="mt-2 text-sm font-semibold text-slate-900">{client.contact.name}</p>
                <p className="text-xs text-slate-500">{client.contact.title}</p>
                <div className="mt-3 space-y-1.5">
                  <p className="flex items-center gap-2 text-xs text-slate-600">
                    <Icon name="mail" className="h-3.5 w-3.5 text-slate-400" /> {client.contact.email}
                  </p>
                  <p className="flex items-center gap-2 text-xs text-slate-600">
                    <Icon name="phone" className="h-3.5 w-3.5 text-slate-400" /> {client.contact.phone}
                  </p>
                </div>
              </div>
              <div className="px-5 py-4">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">Last Activity</p>
                <p className="mt-1.5 text-sm text-slate-600">{client.lastActivity}</p>
              </div>
            </Card>
          </div>
        </div>
      </div>
    </div>
  )
}
