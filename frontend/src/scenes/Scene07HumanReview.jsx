import React, { useEffect, useState } from 'react';
import { CheckCircle2, Eye, Flag, ShieldCheck, XCircle } from 'lucide-react';
import { patientLinkApi } from '../api/client';
import { useApp } from '../context/AppContext';
import { ResultBadge } from '../components/layout/ResultBadge';
import { BreakGlassDialog } from '../components/review/BreakGlassDialog';

export function Scene07HumanReview() {
  const { showToast } = useApp();
  const [queue, setQueue] = useState(null);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [activePairId, setActivePairId] = useState('');
  const [revealed, setRevealed] = useState(null);
  const [countdown, setCountdown] = useState(0);

  const loadQueue = async () => {
    const res = await patientLinkApi.getReviewQueue();
    setQueue(res.data);
  };

  useEffect(() => {
    loadQueue();
  }, []);

  useEffect(() => {
    if (countdown <= 0) {
      if (revealed) setRevealed(null);
      return;
    }
    const t = setTimeout(() => setCountdown((c) => c - 1), 1000);
    return () => clearTimeout(t);
  }, [countdown, revealed]);

  const handleAction = async (item, decision) => {
    await patientLinkApi.submitReviewDecision({
      prediction_id: item.prediction_id,
      pair_id: item.pair_id,
      decision,
    });
    showToast(`Logged ${decision.replace('_', ' ')} for active learning (no auto-merge).`, 'success');
    loadQueue();
  };

  const uncertainCard = queue?.queues?.tier_2_uncertain?.[0];

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <ResultBadge type="LIVE_SYNTHETIC_COMPUTATION" />
        <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-0.5 text-xs font-medium text-emerald-300">
          <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
          Zero Auto-Merge Policy Enforced
        </span>
      </div>

      {/* 3 Confidence Lanes */}
      {queue && (
        <div className="grid gap-3 md:grid-cols-3">
          <div className="rounded-xl border border-emerald-500/30 bg-emerald-950/20 p-3.5">
            <p className="text-xs font-semibold text-emerald-300">Tier 1: High-Confidence Lane</p>
            <p className="text-2xl font-bold text-white font-mono mt-1">
              {queue.queues.tier_1_high_confidence.length} pairs
            </p>
            <p className="text-[11px] text-slate-300 mt-1">
              High-confidence recommendation: eligible for authorized human approval.
            </p>
          </div>
          <div className="rounded-xl border border-amber-500/30 bg-amber-950/20 p-3.5">
            <p className="text-xs font-semibold text-amber-300">Tier 2: Uncertain Queue</p>
            <p className="text-2xl font-bold text-white font-mono mt-1">
              {queue.queues.tier_2_uncertain.length} pairs
            </p>
            <p className="text-[11px] text-slate-300 mt-1">
              Masked steward review + optional PIN-gated single-field unmask.
            </p>
          </div>
          <div className="rounded-xl border border-rose-500/30 bg-rose-950/20 p-3.5">
            <p className="text-xs font-semibold text-rose-300">Tier 3: Likely Non-Match</p>
            <p className="text-2xl font-bold text-white font-mono mt-1">
              {queue.queues.tier_3_likely_non_match.length} pairs
            </p>
            <p className="text-[11px] text-slate-300 mt-1">
              No linkage recommended. Preserved for auditability.
            </p>
          </div>
        </div>
      )}

      {/* Spotlight Masked Reviewer Card */}
      {uncertainCard && (
        <div className="glass-subtle rounded-xl border-amber-500/30 p-4 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-semibold text-white">
                Masked Reviewer Card — <span className="font-mono text-cyan-300">{uncertainCard.pair_id}</span>
              </h3>
              <p className="text-xs text-slate-400">
                Match Probability: <strong className="text-amber-300">{(uncertainCard.probability * 100).toFixed(1)}%</strong> | Status:{' '}
                <strong className="text-white">{uncertainCard.review_status}</strong>
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                setActivePairId(uncertainCard.pair_id);
                setDialogOpen(true);
              }}
              className="inline-flex items-center gap-1.5 rounded-lg border border-rose-500/40 bg-rose-500/15 px-3 py-1.5 text-xs font-semibold text-rose-200 hover:bg-rose-500/25"
            >
              <Eye className="h-3.5 w-3.5" aria-hidden="true" />
              Request Tier-3 Break-the-Glass Unmask
            </button>
          </div>

          <div className="grid gap-3 sm:grid-cols-2 text-xs">
            {[uncertainCard.record_a_masked, uncertainCard.record_b_masked].map((rec) => (
              <div key={rec.patient_id} className="rounded-lg bg-slate-950/70 p-3 space-y-1">
                <p className="font-mono text-cyan-300 font-semibold">
                  {rec.patient_id} ({rec.hospital_id})
                </p>
                <p>Name: <span className="font-mono text-slate-200">{rec.masked_name}</span></p>
                <p>Phone: <span className="font-mono text-slate-200">{rec.masked_phone}</span></p>
                <p>Birth Year: <span className="font-mono text-slate-200">{rec.year_of_birth}</span></p>
              </div>
            ))}
          </div>

          {revealed && revealed.pair_id === uncertainCard.pair_id && (
            <div className="rounded-lg border border-cyan-500/40 bg-cyan-950/30 p-3 text-xs space-y-1">
              <p className="font-semibold text-cyan-200">
                Temporary Single-Field Reveal ({revealed.field_category}) — Expires in {countdown}s
              </p>
              <p className="font-mono text-white">
                {revealed.revealed_values.record_a.patient_id}: {revealed.revealed_values.record_a.value} |{' '}
                {revealed.revealed_values.record_b.patient_id}: {revealed.revealed_values.record_b.value}
              </p>
            </div>
          )}

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => handleAction(uncertainCard, 'confirm_match')}
              className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-500 px-3 py-1.5 text-xs font-semibold text-slate-950 hover:bg-emerald-400"
            >
              <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
              Confirm Match
            </button>
            <button
              type="button"
              onClick={() => handleAction(uncertainCard, 'reject_match')}
              className="inline-flex items-center gap-1.5 rounded-lg bg-rose-500 px-3 py-1.5 text-xs font-semibold text-white hover:bg-rose-400"
            >
              <XCircle className="h-3.5 w-3.5" aria-hidden="true" />
              Reject Match
            </button>
            <button
              type="button"
              onClick={() => handleAction(uncertainCard, 'flag_supervisor')}
              className="inline-flex items-center gap-1.5 rounded-lg border border-amber-400/40 bg-amber-500/15 px-3 py-1.5 text-xs font-semibold text-amber-200 hover:bg-amber-500/25"
            >
              <Flag className="h-3.5 w-3.5" aria-hidden="true" />
              Flag for Supervisor
            </button>
          </div>
        </div>
      )}

      <BreakGlassDialog
        open={dialogOpen}
        pairId={activePairId}
        onClose={() => setDialogOpen(false)}
        onSuccess={(data) => {
          setRevealed(data);
          setCountdown(data.ttl_seconds || 60);
          showToast('Single synthetic field revealed for 60s; audit entry logged.', 'info');
        }}
      />
    </div>
  );
}
