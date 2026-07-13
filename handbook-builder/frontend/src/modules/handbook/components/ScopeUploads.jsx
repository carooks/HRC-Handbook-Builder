import { useRef, useState } from 'react'
import Icon from '../../../components/Icons'
import { StateChip } from '../../../components/ui'
import { parseIntakeFile } from '../lib/intakeParser'
import { parseRosterFile } from '../lib/rosterParser'
import { STATE_NAMES } from '../lib/states'

const ACCEPT = '.xlsx,.xls,.csv'
const INTAKE_ACCEPT = '.docx,.xlsx,.xls,.csv'

function UploadCard({ icon, title, hint, accept = ACCEPT, filled, busy, error, onFile, onClear, disabled, children }) {
  const inputRef = useRef(null)
  const [drag, setDrag] = useState(false)

  const pick = (files) => {
    const f = files?.[0]
    if (f) onFile(f)
  }

  return (
    <div
      className={`rounded-xl border p-4 transition-colors ${
        error ? 'border-rose-300 bg-rose-50/40'
          : filled ? 'border-brand-300 bg-brand-50/40'
            : drag ? 'border-brand-400 bg-brand-50/60'
              : 'border-dashed border-slate-300 bg-slate-50/40'
      } ${disabled ? 'opacity-60' : ''}`}
      onDragOver={(e) => { if (!disabled) { e.preventDefault(); setDrag(true) } }}
      onDragLeave={() => setDrag(false)}
      onDrop={(e) => { e.preventDefault(); setDrag(false); if (!disabled) pick(e.dataTransfer.files) }}
    >
      <div className="flex items-start gap-3">
        <div className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${filled ? 'bg-brand-100 text-brand-600' : 'bg-white text-slate-400 ring-1 ring-inset ring-slate-200'}`}>
          <Icon name={busy ? 'clock' : filled ? 'check' : icon} className="h-[18px] w-[18px]" />
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex items-center justify-between gap-2">
            <p className="text-sm font-semibold text-slate-900">{title}</p>
            {filled && !disabled && (
              <button onClick={onClear} className="text-slate-400 hover:text-rose-500" title="Remove">
                <Icon name="trash" className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
          <p className="mt-0.5 text-xs leading-relaxed text-slate-500">{hint}</p>

          {!filled && !disabled && (
            <div className="mt-2.5">
              <input
                ref={inputRef}
                type="file"
                accept={accept}
                className="hidden"
                onChange={(e) => { pick(e.target.files); e.target.value = '' }}
              />
              <button
                onClick={() => inputRef.current?.click()}
                disabled={busy}
                className="inline-flex items-center gap-1.5 rounded-lg bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 ring-1 ring-inset ring-slate-300 transition hover:bg-slate-50 hover:ring-slate-400 disabled:opacity-50"
              >
                <Icon name="upload" className="h-3.5 w-3.5" />
                {busy ? 'Parsing…' : 'Choose file or drop here'}
              </button>
            </div>
          )}

          {error && <p className="mt-2 text-xs font-medium text-rose-600">{error}</p>}
          {children}
        </div>
      </div>
    </div>
  )
}

function KeyVal({ label, value }) {
  if (value == null || value === '') return null
  return (
    <div className="flex items-baseline justify-between gap-3 py-1">
      <dt className="shrink-0 text-[11px] text-slate-400">{label}</dt>
      <dd className="truncate text-[11px] font-medium text-slate-700">{value}</dd>
    </div>
  )
}

export default function ScopeUploads({
  intake, roster, existingHandbook,
  onIntakeParsed, onRosterParsed, onExistingHandbook,
  discrepancies = [], resolutions = {}, onResolve, facts,
}) {
  const [busy, setBusy] = useState({})
  const [errors, setErrors] = useState({})

  const setBusyFor = (k, v) => setBusy((p) => ({ ...p, [k]: v }))
  const setErrorFor = (k, v) => setErrors((p) => ({ ...p, [k]: v }))

  const handleIntake = async (file) => {
    setErrorFor('intake', null); setBusyFor('intake', true)
    try {
      const parsed = await parseIntakeFile(file)
      onIntakeParsed({ ...parsed, fileName: file.name })
    } catch (e) {
      setErrorFor('intake', e.message || 'Could not parse intake form')
    } finally { setBusyFor('intake', false) }
  }

  const handleRoster = async (file) => {
    setErrorFor('roster', null); setBusyFor('roster', true)
    try {
      const parsed = await parseRosterFile(file)
      onRosterParsed({ ...parsed, fileName: file.name })
    } catch (e) {
      setErrorFor('roster', e.message || 'Could not parse roster')
    } finally { setBusyFor('roster', false) }
  }

  const handleHandbook = (file) => {
    setErrorFor('handbook', null)
    onExistingHandbook({ fileName: file.name, size: file.size })
  }

  const f = intake?.fields || {}

  return (
    <div className="space-y-3">
      {/* Intake form */}
      <UploadCard
        icon="file"
        title="Intake form"
        hint="Upload the completed client intake (.docx preferred, or .xlsx/.csv). Fills company details and pre-selects states and policies."
        accept={INTAKE_ACCEPT}
        filled={Boolean(intake)}
        busy={busy.intake}
        error={errors.intake}
        onFile={handleIntake}
        onClear={() => { onIntakeParsed(null); setErrorFor('intake', null) }}
      >
        {intake && (
          <div className="mt-3 rounded-lg bg-white p-3 ring-1 ring-inset ring-slate-200">
            <div className="mb-1.5 flex items-center justify-between gap-2 text-[11px] font-semibold text-slate-500">
              <span className="flex items-center gap-1.5"><Icon name="file" className="h-3 w-3" /> {intake.fileName}</span>
              {intake.kind === 'docx' && intake.totalFields != null && (
                <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-500">
                  {intake.answered}/{intake.totalFields} answered
                </span>
              )}
            </div>
            <dl className="grid grid-cols-1 gap-x-6 sm:grid-cols-2">
              <KeyVal label="Company" value={f.company_name} />
              <KeyVal label="EIN" value={f.ein} />
              <KeyVal label="Employees" value={f.employee_count} />
              <KeyVal label="Industry" value={f.industry} />
              <KeyVal label="HR contact" value={f.hr_contact} />
              <KeyVal label="HR email" value={f.hr_email} />
              <KeyVal label="Pay frequency" value={f.pay_frequency} />
              <KeyVal label="Effective date" value={f.effective_date} />
              <KeyVal label="Fed. contractor" value={f.federal_contractor == null ? undefined : f.federal_contractor ? 'Yes' : 'No'} />
            </dl>
            {intake.states.length > 0 && (
              <div className="mt-2 flex flex-wrap items-center gap-1 border-t border-slate-100 pt-2">
                <span className="mr-1 text-[11px] text-slate-400">States:</span>
                {intake.states.map((s) => <StateChip key={s} code={s} />)}
              </div>
            )}
            {intake.localities?.length > 0 && (
              <div className="mt-2 flex flex-wrap items-center gap-1 border-t border-slate-100 pt-2">
                <span className="mr-1 text-[11px] text-slate-400">Localities:</span>
                {intake.localities.map((l, i) => (
                  <span key={i} className="rounded-md bg-slate-100 px-1.5 py-0.5 text-[10px] font-medium text-slate-600">
                    {l.city}, {l.state}
                  </span>
                ))}
              </div>
            )}
            {intake.headcount && (intake.headcount.full_time != null || intake.headcount.part_time != null) && (
              <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 border-t border-slate-100 pt-2 text-[11px] text-slate-500">
                <span>FT <b className="text-slate-700">{intake.headcount.full_time ?? '—'}</b></span>
                <span>PT <b className="text-slate-700">{intake.headcount.part_time ?? '—'}</b></span>
                <span>Temp <b className="text-slate-700">{intake.headcount.temporary ?? '—'}</b></span>
                <span>Total <b className="text-slate-700">{intake.headcount.total ?? '—'}</b></span>
              </div>
            )}
            {intake.policySelections && Object.values(intake.policySelections).some(Boolean) && (
              <div className="mt-2 flex flex-wrap items-center gap-1 border-t border-slate-100 pt-2">
                <span className="mr-1 text-[11px] text-slate-400">Opted-in policies:</span>
                {Object.entries(intake.policySelections).filter(([, v]) => v).map(([k]) => (
                  <span key={k} className="rounded-md bg-brand-50 px-1.5 py-0.5 text-[10px] font-medium capitalize text-brand-700">
                    {k.replace(/_/g, ' ')}
                  </span>
                ))}
              </div>
            )}
            {intake.kind === 'sheet' && Object.keys(f).length === 0 && (
              <p className="text-[11px] text-amber-600">No standard fields were recognized — check the intake format, then map columns.</p>
            )}
          </div>
        )}

        {/* Validation gate (docx intake) */}
        {intake?.validation && (intake.validation.errors.length > 0 || intake.validation.warnings.length > 0) && (
          <div className="mt-2 space-y-2">
            {intake.validation.errors.length > 0 && (
              <div className="rounded-lg border border-rose-200 bg-rose-50/70 p-2.5">
                <p className="mb-1 flex items-center gap-1.5 text-[11px] font-semibold text-rose-700">
                  <Icon name="alert" className="h-3.5 w-3.5" /> {intake.validation.errors.length} blocking issue{intake.validation.errors.length === 1 ? '' : 's'} — must resolve before generating
                </p>
                <ul className="ml-1 list-disc space-y-0.5 pl-4 text-[11px] leading-relaxed text-rose-700">
                  {intake.validation.errors.map((e, i) => <li key={i}>{e}</li>)}
                </ul>
              </div>
            )}
            {intake.validation.warnings.length > 0 && (
              <div className="rounded-lg border border-amber-200 bg-amber-50/70 p-2.5">
                <p className="mb-1 flex items-center gap-1.5 text-[11px] font-semibold text-amber-700">
                  <Icon name="swap" className="h-3.5 w-3.5" /> {intake.validation.warnings.length} item{intake.validation.warnings.length === 1 ? '' : 's'} to raise with the client
                </p>
                <ul className="ml-1 list-disc space-y-0.5 pl-4 text-[11px] leading-relaxed text-amber-700">
                  {intake.validation.warnings.map((w, i) => <li key={i}>{w}</li>)}
                </ul>
              </div>
            )}
          </div>
        )}
      </UploadCard>

      {/* Roster */}
      <UploadCard
        icon="users"
        title="Employee roster"
        hint="Upload the roster (.xlsx or .csv). Verifies locality against the intake and checks FMLA thresholds."
        filled={Boolean(roster)}
        busy={busy.roster}
        error={errors.roster}
        onFile={handleRoster}
        onClear={() => { onRosterParsed(null); setErrorFor('roster', null) }}
      >
        {roster && (
          <div className="mt-3 rounded-lg bg-white p-3 ring-1 ring-inset ring-slate-200">
            <div className="mb-2 flex items-center gap-1.5 text-[11px] font-semibold text-slate-500">
              <Icon name="users" className="h-3 w-3" /> {roster.fileName} · {roster.total} employees
            </div>
            <div className="flex flex-wrap gap-1.5">
              {roster.states.map((s) => (
                <span key={s} className="inline-flex items-center gap-1 rounded-md bg-slate-100 px-1.5 py-0.5 text-[11px] font-semibold text-slate-600 ring-1 ring-inset ring-slate-200">
                  {s} <span className="text-slate-400">{roster.byState[s]}</span>
                </span>
              ))}
            </div>
            <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 border-t border-slate-100 pt-2 text-[11px] text-slate-500">
              <span className={roster.fmla.covered ? 'font-semibold text-brand-700' : ''}>
                FMLA: {roster.fmla.covered ? 'Covered (50+)' : 'Not triggered'}
              </span>
              {roster.fmla.eligibleApprox != null && <span>~{roster.fmla.eligibleApprox} eligible (12+ mo)</span>}
              {roster.unresolved.count > 0 && (
                <span className="text-amber-600">{roster.unresolved.count} row{roster.unresolved.count === 1 ? '' : 's'} without a state</span>
              )}
              {!roster.columns.state && !roster.columns.location && (
                <span className="text-amber-600">No state/location column detected</span>
              )}
            </div>
          </div>
        )}
      </UploadCard>

      {/* Reconciliation */}
      {discrepancies.length > 0 && (
        <div className="rounded-xl border border-amber-200 bg-amber-50/60 p-4">
          <div className="mb-2.5 flex items-center gap-2">
            <Icon name="swap" className="h-4 w-4 text-amber-600" />
            <p className="text-sm font-semibold text-amber-900">Resolve {discrepancies.length} difference{discrepancies.length === 1 ? '' : 's'} between intake and roster</p>
          </div>
          <div className="space-y-2">
            {discrepancies.map((d) => {
              const chosen = resolutions[d.id] ?? d.recommended
              return (
                <div key={d.id} className="rounded-lg bg-white p-3 ring-1 ring-inset ring-amber-200/70">
                  <p className="text-xs font-semibold text-slate-800">{d.title}</p>
                  <p className="mt-0.5 text-[11px] leading-relaxed text-slate-500">{d.detail}</p>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {d.options.map((o) => {
                      const active = chosen === o.value
                      return (
                        <button
                          key={o.value}
                          onClick={() => onResolve(d.id, o.value)}
                          className={`rounded-md px-2.5 py-1 text-[11px] font-semibold transition ${
                            active
                              ? 'bg-navy-700 text-white shadow-sm'
                              : 'bg-slate-100 text-slate-600 ring-1 ring-inset ring-slate-200 hover:bg-slate-200'
                          }`}
                        >
                          {o.label}
                        </button>
                      )
                    })}
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      )}

      {facts?.fmlaCovered && (
        <div className="flex items-start gap-2.5 rounded-lg bg-brand-50 px-4 py-2.5">
          <Icon name="check" className="mt-0.5 h-3.5 w-3.5 shrink-0 text-brand-600" />
          <p className="text-[11px] leading-relaxed text-brand-800">
            FMLA criteria met{facts.headcount ? ` (${facts.headcount} employees)` : ''} — Family &amp; Medical Leave policies are switched on automatically in the next step.
          </p>
        </div>
      )}

      {/* Existing handbook (comparison — later) */}
      <UploadCard
        icon="book"
        title="Existing handbook"
        hint="Optional. Upload the client's current handbook to preserve branding, tone, and client-specific policies. Comparison against approved templates is coming soon."
        accept=".pdf,.docx,.doc,.md,.txt"
        filled={Boolean(existingHandbook)}
        error={errors.handbook}
        onFile={handleHandbook}
        onClear={() => onExistingHandbook(null)}
      >
        {existingHandbook && (
          <div className="mt-3 flex items-center gap-1.5 rounded-lg bg-white p-2.5 text-[11px] text-slate-600 ring-1 ring-inset ring-slate-200">
            <Icon name="book" className="h-3 w-3 text-slate-400" /> {existingHandbook.fileName}
            <span className="ml-auto rounded-full bg-slate-100 px-2 py-0.5 font-semibold text-slate-500">Stored for comparison</span>
          </div>
        )}
      </UploadCard>
    </div>
  )
}
