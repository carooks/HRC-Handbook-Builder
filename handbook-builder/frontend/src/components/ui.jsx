import { statusStyles } from './badgeStyles'
import Icon from './Icons'

export function Badge({ children, tone }) {
  const cls = tone || statusStyles[children] || 'bg-slate-100 text-slate-600 ring-slate-500/20'
  return (
    <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset ${cls}`}>
      {children}
    </span>
  )
}

export function StateChip({ code }) {
  return (
    <span className="inline-flex items-center rounded-md bg-slate-100 px-1.5 py-0.5 text-[11px] font-semibold text-slate-600 ring-1 ring-inset ring-slate-200">
      {code}
    </span>
  )
}

export function Card({ children, className = '' }) {
  return (
    <div className={`rounded-2xl border border-slate-200/80 bg-white shadow-[0_1px_2px_rgba(15,23,42,0.04),0_10px_30px_-16px_rgba(15,23,42,0.18)] ${className}`}>
      {children}
    </div>
  )
}

export function SectionHeader({ title, subtitle, action }) {
  return (
    <div className="mb-4 flex items-end justify-between gap-4">
      <div>
        <h2 className="text-sm font-semibold text-slate-900">{title}</h2>
        {subtitle && <p className="mt-0.5 text-xs text-slate-500">{subtitle}</p>}
      </div>
      {action}
    </div>
  )
}

export function StatCard({ label, value, delta, deltaTone = 'positive', icon, iconBg = 'bg-brand-50 text-brand-600' }) {
  return (
    <Card className="group relative overflow-hidden p-5 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-[0_1px_2px_rgba(15,23,42,0.04),0_18px_40px_-20px_rgba(15,23,42,0.28)]">
      <div className="pointer-events-none absolute -right-8 -top-10 h-28 w-28 rounded-full bg-gradient-to-br from-slate-100/80 to-transparent opacity-60 transition-opacity group-hover:opacity-100" />
      <div className="relative flex items-start justify-between">
        <div>
          <p className="text-xs font-medium text-slate-500">{label}</p>
          <p className="mt-1.5 text-[26px] font-bold leading-none tracking-tight text-slate-900">{value}</p>
          {delta && (
            <p className={`mt-2 text-xs font-medium ${deltaTone === 'positive' ? 'text-emerald-600' : deltaTone === 'negative' ? 'text-rose-600' : 'text-slate-500'}`}>
              {delta}
            </p>
          )}
        </div>
        <div className={`flex h-10 w-10 items-center justify-center rounded-xl shadow-sm ring-1 ring-inset ring-white/50 ${iconBg}`}>
          <Icon name={icon} className="h-[19px] w-[19px]" />
        </div>
      </div>
    </Card>
  )
}

export function Progress({ value, className = '' }) {
  const tone =
    value >= 100
      ? 'bg-gradient-to-r from-odgreen-500 to-odgreen-600'
      : value >= 70
        ? 'bg-gradient-to-r from-brand-400 to-brand-600'
        : 'bg-gradient-to-r from-brand-300 to-brand-400'
  return (
    <div className={`h-1.5 w-full overflow-hidden rounded-full bg-slate-100 ring-1 ring-inset ring-slate-200/60 ${className}`}>
      <div className={`h-full rounded-full ${tone} transition-all duration-500`} style={{ width: `${Math.min(value, 100)}%` }} />
    </div>
  )
}

export function Avatar({ name, color = 'bg-brand-600', size = 'h-8 w-8 text-xs' }) {
  const initials = name.split(' ').map((n) => n[0]).slice(0, 2).join('')
  return (
    <span className={`inline-flex shrink-0 items-center justify-center rounded-full font-semibold text-white ${color} ${size}`}>
      {initials}
    </span>
  )
}

export function Button({ children, variant = 'primary', icon, onClick, className = '', type = 'button', disabled = false, ...rest }) {
  const styles = {
    primary: 'bg-gradient-to-b from-navy-700 to-navy-800 text-white shadow-sm shadow-navy-900/20 hover:from-navy-800 hover:to-navy-900 active:translate-y-px',
    accent: 'bg-gradient-to-b from-odorange-500 to-odorange-600 text-white shadow-sm shadow-odorange-700/25 hover:from-odorange-600 hover:to-odorange-700 active:translate-y-px',
    secondary: 'bg-white text-slate-700 ring-1 ring-inset ring-slate-300 hover:bg-slate-50 hover:ring-slate-400 active:translate-y-px',
    white: 'bg-white/10 text-white ring-1 ring-inset ring-white/25 backdrop-blur-sm hover:bg-white/20 active:translate-y-px',
    ghost: 'text-slate-600 hover:bg-slate-100 active:translate-y-px',
    danger: 'bg-gradient-to-b from-rose-500 to-rose-600 text-white shadow-sm shadow-rose-700/25 hover:from-rose-600 hover:to-rose-700 active:translate-y-px',
  }
  return (
    <button
      type={type}
      onClick={onClick}
      disabled={disabled}
      className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-sm font-medium transition-all duration-150 focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-400 focus-visible:ring-offset-1 disabled:cursor-not-allowed disabled:opacity-50 ${styles[variant]} ${className}`}
      {...rest}
    >
      {icon && <Icon name={icon} className="h-4 w-4" />}
      {children}
    </button>
  )
}

export function EmptyState({ icon = 'sparkles', title, subtitle, action }) {
  return (
    <div className="flex flex-col items-center justify-center px-6 py-16 text-center">
      <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-xl bg-slate-100 text-slate-400">
        <Icon name={icon} className="h-6 w-6" />
      </div>
      <p className="text-sm font-semibold text-slate-900">{title}</p>
      {subtitle && <p className="mt-1 max-w-sm text-xs text-slate-500">{subtitle}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  )
}

export function Skeleton({ className = '' }) {
  return <div className={`animate-pulse rounded-md bg-slate-200/70 ${className}`} />
}

export function StatCardSkeleton() {
  return (
    <Card className="p-5">
      <div className="flex items-start justify-between">
        <div className="space-y-2.5">
          <Skeleton className="h-3 w-24" />
          <Skeleton className="h-6 w-12" />
          <Skeleton className="h-3 w-20" />
        </div>
        <Skeleton className="h-10 w-10 rounded-xl" />
      </div>
    </Card>
  )
}

export function RowSkeleton() {
  return (
    <div className="flex items-center gap-4 px-5 py-4">
      <Skeleton className="h-9 w-9 shrink-0 rounded-lg" />
      <div className="flex-1 space-y-2">
        <Skeleton className="h-3.5 w-40" />
        <Skeleton className="h-3 w-28" />
      </div>
      <Skeleton className="h-6 w-16 rounded-full" />
    </div>
  )
}
