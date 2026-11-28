import React from 'react';

export function BitVectorGrid({
  bits = [],
  flippedIndices = [],
  label = 'Bloom Filter Vector',
  highlightColor = 'cyan',
  compact = false,
}) {
  const flippedSet = new Set(flippedIndices);
  const activeBg =
    highlightColor === 'emerald'
      ? 'bg-emerald-400/90 text-slate-950 border-emerald-300'
      : highlightColor === 'amber'
        ? 'bg-amber-400/90 text-slate-950 border-amber-300'
        : 'bg-cyan-400/90 text-slate-950 border-cyan-300';

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between text-xs text-slate-300">
        <span className="font-medium">{label}</span>
        <span className="font-mono text-slate-400">
          {bits.filter((b) => b === 1).length}/{bits.length} bits set
        </span>
      </div>
      <div
        className={`grid gap-1 ${compact ? 'grid-cols-16' : 'grid-cols-8 sm:grid-cols-16'}`}
        role="img"
        aria-label={`${label}: ${bits.filter((b) => b === 1).length} of ${bits.length} bits active`}
      >
        {bits.map((b, idx) => {
          const isFlipped = flippedSet.has(idx);
          return (
            <div
              key={idx}
              title={`Bit ${idx}: ${b}${isFlipped ? ' (DP Flipped)' : ''}`}
              className={`flex items-center justify-center rounded border font-mono text-[10px] font-semibold transition-transform ${
                compact ? 'h-5' : 'h-6'
              } ${
                isFlipped
                  ? 'border-rose-400 bg-rose-500/80 text-white ring-1 ring-rose-300'
                  : b === 1
                    ? activeBg
                    : 'border-slate-700/80 bg-slate-900/80 text-slate-500'
              }`}
            >
              {b}
            </div>
          );
        })}
      </div>
    </div>
  );
}
