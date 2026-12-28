import { Check, XCircle, Clock } from 'lucide-react';
import { WORKFLOW_STEPS } from '../../utils/constants';
import { formatDateTime } from '../../utils/formatters';

export default function StatusTimeline({ status, statusHistory = [], rejectionReason = '' }) {
  const isRejected = status === 'Rejected';
  const currentIndex = WORKFLOW_STEPS.indexOf(status);

  return (
    <div className="space-y-6">
      {/* Visual Horizontal Stage Progress Tracker */}
      {isRejected ? (
        <div className="rounded-xl bg-red-50 border border-red-200 p-4 flex items-start gap-3">
          <XCircle className="w-5 h-5 text-red-600 shrink-0 mt-0.5" />
          <div>
            <p className="text-sm font-semibold text-red-800">Complaint Rejected</p>
            <p className="text-sm text-red-700 mt-0.5">
              {rejectionReason || 'This complaint was rejected during administrative review.'}
            </p>
          </div>
        </div>
      ) : (
        <div className="overflow-x-auto pb-2">
          <div className="flex items-center min-w-[520px]">
            {WORKFLOW_STEPS.map((step, idx) => {
              const completed = idx < currentIndex || status === 'Resolved';
              const active = idx === currentIndex && status !== 'Resolved';
              return (
                <div key={step} className="flex items-center flex-1 last:flex-none">
                  <div className="flex flex-col items-center">
                    <div
                      className={`w-9 h-9 rounded-full flex items-center justify-center border-2 text-xs font-bold transition ${
                        completed
                          ? 'bg-emerald-600 border-emerald-600 text-white'
                          : active
                          ? 'bg-navy-700 border-navy-700 text-white ring-4 ring-navy-100'
                          : 'bg-white border-slate-300 text-slate-400'
                      }`}
                    >
                      {completed ? <Check className="w-4 h-4" /> : idx + 1}
                    </div>
                    <span
                      className={`mt-2 text-xs font-medium whitespace-nowrap ${
                        completed || active ? 'text-navy-800' : 'text-slate-400'
                      }`}
                    >
                      {step}
                    </span>
                  </div>
                  {idx < WORKFLOW_STEPS.length - 1 && (
                    <div
                      className={`flex-1 h-0.5 mx-2 -mt-5 rounded-full ${
                        idx < currentIndex ? 'bg-emerald-500' : 'bg-slate-200'
                      }`}
                    />
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Chronological Activity History */}
      {statusHistory.length > 0 && (
        <div className="border-t border-slate-200 pt-5">
          <h4 className="text-xs font-semibold uppercase tracking-wide text-slate-500 mb-4">
            Activity Timeline
          </h4>
          <ol className="relative border-l border-slate-200 ml-2.5 space-y-4">
            {[...statusHistory].reverse().map((entry, idx) => (
              <li key={entry._id || idx} className="ml-5">
                <span
                  className={`absolute -left-2 w-4 h-4 rounded-full border-2 border-white flex items-center justify-center ${
                    entry.status === 'Resolved'
                      ? 'bg-emerald-500'
                      : entry.status === 'Rejected'
                      ? 'bg-red-500'
                      : entry.status === 'In Progress'
                      ? 'bg-amber-500'
                      : 'bg-navy-600'
                  }`}
                />
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-sm font-semibold text-slate-900">{entry.status}</span>
                  <span className="text-xs text-slate-500">
                    by {entry.updatedByName || 'System'} ({entry.updatedByRole || 'system'})
                  </span>
                </div>
                {entry.note && <p className="text-sm text-slate-600 mt-0.5">{entry.note}</p>}
                <p className="text-xs text-slate-400 mt-1 flex items-center gap-1">
                  <Clock className="w-3 h-3" />
                  {formatDateTime(entry.timestamp)}
                </p>
              </li>
            ))}
          </ol>
        </div>
      )}
    </div>
  );
}
