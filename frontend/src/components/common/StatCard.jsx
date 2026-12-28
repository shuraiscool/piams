export default function StatCard({
  label,
  value,
  icon: Icon,
  subtitle,
  tone = 'navy',
  onClick,
}) {
  const toneClasses = {
    navy: 'bg-navy-50 text-navy-700',
    blue: 'bg-blue-50 text-blue-700',
    emerald: 'bg-emerald-50 text-emerald-700',
    amber: 'bg-amber-50 text-amber-700',
    red: 'bg-red-50 text-red-700',
    indigo: 'bg-indigo-50 text-indigo-700',
    slate: 'bg-slate-100 text-slate-700',
  };

  const Component = onClick ? 'button' : 'div';

  return (
    <Component
      type={onClick ? 'button' : undefined}
      onClick={onClick}
      className={`card p-5 text-left w-full ${
        onClick ? 'hover:shadow-card-hover hover:border-navy-200 transition cursor-pointer' : ''
      }`}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs font-medium uppercase tracking-wide text-slate-500 truncate">
            {label}
          </p>
          <p className="mt-2 text-2xl font-bold text-slate-900 tabular-nums">{value}</p>
          {subtitle && <p className="mt-1 text-xs text-slate-500 truncate">{subtitle}</p>}
        </div>
        {Icon && (
          <div className={`p-2.5 rounded-xl shrink-0 ${toneClasses[tone] || toneClasses.navy}`}>
            <Icon className="w-5 h-5" />
          </div>
        )}
      </div>
    </Component>
  );
}
