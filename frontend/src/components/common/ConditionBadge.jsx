import { CONDITION_STYLES } from '../../utils/constants';

export default function ConditionBadge({ condition, className = '' }) {
  const style = CONDITION_STYLES[condition] || 'bg-slate-100 text-slate-700 border-slate-200';
  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border whitespace-nowrap ${style} ${className}`}
    >
      {condition}
    </span>
  );
}
