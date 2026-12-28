import { SEVERITY_STYLES } from '../../utils/constants';

export default function SeverityBadge({ level, className = '' }) {
  const style = SEVERITY_STYLES[level] || 'bg-slate-100 text-slate-700 border-slate-200';
  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium border whitespace-nowrap ${style} ${className}`}
    >
      <span
        className={`w-1.5 h-1.5 rounded-full ${
          level === 'Critical'
            ? 'bg-red-500'
            : level === 'High'
            ? 'bg-orange-500'
            : level === 'Medium'
            ? 'bg-sky-500'
            : 'bg-slate-400'
        }`}
      />
      {level}
    </span>
  );
}
