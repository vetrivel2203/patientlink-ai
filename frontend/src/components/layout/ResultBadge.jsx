import React from 'react';
import { Activity, Cpu, FlaskConical, ShieldAlert } from 'lucide-react';
import { RESULT_LABELS } from '../../utils/resultLabels';

export function ResultBadge({ type = 'LIVE_SYNTHETIC_COMPUTATION', customLabel }) {
  const meta = RESULT_LABELS[type] || RESULT_LABELS.LIVE_SYNTHETIC_COMPUTATION;
  const Icon =
    type === 'TRAINED_EXPERIMENT'
      ? Cpu
      : type === 'SIMULATED_ILLUSTRATION'
        ? Activity
        : type === 'PROJECTED_ESTIMATE'
          ? ShieldAlert
          : FlaskConical;

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold tracking-wide ${meta.className}`}
      title={meta.description}
    >
      <Icon className="h-3 w-3 shrink-0" aria-hidden="true" />
      <span>{customLabel || meta.text}</span>
    </span>
  );
}
