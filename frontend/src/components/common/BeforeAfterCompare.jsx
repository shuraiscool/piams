import { useState } from 'react';
import { resolveImageUrl } from '../../utils/formatters';

export default function BeforeAfterCompare({ beforeUrl, afterUrl, beforeLabel = 'Before', afterLabel = 'After' }) {
  const [position, setPosition] = useState(50);

  if (!beforeUrl || !afterUrl) return null;

  return (
    <div className="space-y-2">
      <div className="relative w-full h-72 sm:h-80 rounded-xl overflow-hidden border border-slate-200 bg-slate-100 select-none">
        <img
          src={resolveImageUrl(afterUrl)}
          alt={afterLabel}
          className="absolute inset-0 w-full h-full object-cover"
          draggable={false}
        />
        <div
          className="absolute inset-0 overflow-hidden"
          style={{ width: `${position}%` }}
        >
          <img
            src={resolveImageUrl(beforeUrl)}
            alt={beforeLabel}
            className="h-full object-cover"
            style={{ width: `${position > 0 ? (10000 / position) : 100}%`, maxWidth: 'none' }}
            draggable={false}
          />
        </div>

        {/* Labels */}
        <span className="absolute top-3 left-3 px-2.5 py-1 rounded-md bg-navy-900/75 text-white text-xs font-medium">
          {beforeLabel}
        </span>
        <span className="absolute top-3 right-3 px-2.5 py-1 rounded-md bg-emerald-700/85 text-white text-xs font-medium">
          {afterLabel}
        </span>

        {/* Divider line */}
        <div
          className="absolute top-0 bottom-0 w-0.5 bg-white shadow-md pointer-events-none"
          style={{ left: `${position}%` }}
        >
          <div className="w-8 h-8 rounded-full bg-white text-navy-700 shadow-lg border border-slate-200 flex items-center justify-center absolute top-1/2 -translate-y-1/2 -translate-x-1/2 text-xs font-bold">
            ↔
          </div>
        </div>

        <input
          type="range"
          min={5}
          max={95}
          value={position}
          onChange={(e) => setPosition(Number(e.target.value))}
          aria-label="Compare before and after repair photos"
          className="absolute inset-0 w-full h-full opacity-0 cursor-ew-resize"
        />
      </div>
      <p className="text-xs text-slate-500 text-center">
        Drag the slider horizontally to compare before and after repair photographs.
      </p>
    </div>
  );
}
