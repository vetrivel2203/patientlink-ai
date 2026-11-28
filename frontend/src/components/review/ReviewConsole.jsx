import React, { useEffect, useState } from 'react';
import { CheckCircle2, Eye, Flag, ShieldCheck, UserCheck, XCircle } from 'lucide-react';
import { patientLinkApi } from '../../api/client';
import { useApp } from '../../context/AppContext';
import { ResultBadge } from '../layout/ResultBadge';
import { BreakGlassDialog } from './BreakGlassDialog';

export function ReviewConsole() {
  const { showToast, setInspectorContext } = useApp();
  const [queueData, setQueueData] = useState(null);
  const [auditLogs, setAuditLogs] = useState([]);
  const [activeLane, setActiveLane] = useState('tier_1_high_confidence');
  const [dialogPairId, setDialogPairId] = useState('');
  const [dialogOpen, setDialogOpen] = useState(false);
  const [revealed, setRevealed] = useState(null);
  const [countdown, setCountdown] = useState(0);

  useEffect(() => {
    setInspectorContext({
      title: 'Human Verification Console',
      modeLabel: 'LIVE_SYNTHETIC_COMPUTATION',
      notes: [
        'High-confidence matches are recommendations only — never auto-merged.',
        'PIN-gated break-glass reveals one synthetic field for 60 seconds.',
        'Audit log records metadata only without sensitive synthetic values.',
      ],
    });
  }, [setInspectorContext]);

  const refreshAll = async () => {
    const [qRes, aRes] = await Promise.all([
      patientLinkApi.getReviewQueue(),
      patientLinkApi.getAuditLogs(),
    ]);
    setQueueData(qRes.data);
    setAuditLogs(aRes.data.logs || []);
  };

  useEffect(() => {
    refreshAll();
  }, []);

  useEffect(() => {
    if (countdown <= 0) {
      if (revealed) setRevealed(null);
      return;
    }
    const timer = setTimeout(() => setCountdown((c) => c - 1), 1000);
    return () => clearTimeout(timer);
  }, [countdown, revealed]);

  const submitDecision = async (item, decision) => {
    await patientLinkApi.submitReviewDecision({
      prediction_id: item.prediction_id,
      pair_id: item.pair_id,
      decision,
      reviewer_role: 'Clinical Data Steward',
    });
    showToast(`Recorded "${decision.replace('_', ' ')}" for active-learning feedback.`, 'success');
    refreshAll();
  };

  const lanes = [
    { id: 'tier_1_high_confidence', label: 'Tier 1: High Confidence', color: 'emerald' },
    { id: 'tier_2_uncertain', label: 'Tier 2: Uncertain Queue', color: 'amber' },
    { id: 'tier_3_likely_non_match', label: 'Tier 3: Likely Non-Match', color: 'rose' },
  ];

  const items = queueData?.queues?.[activeLane] || [];

  return (
    <div className="space-y-6">
      <div className="glass-panel rounded-2xl p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h1 className="text-xl font-bold text-white flex items-center gap-2">
              <UserCheck className="h-5 w-5 text-cyan-400" aria-hidden="true" />
              Human-in-the-Loop Verification Console
            </h1>
            <p className="text-xs text-slate-400 mt-0.5">
              Masked synthetic review lanes, active-learning feedback, and PIN-gated break-glass governance.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <ResultBadge type="LIVE_SYNTHETIC_COMPUTATION" />
            <span className="inline-flex items-center gap-1 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-300">
              <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
              No Auto-Merge
            </span>
          </div>
        </div>

        {/* Confidence Lane Selector */}
        <div className="flex flex-wrap gap-2" role="tablist" aria-label="Confidence queues">
          {lanes.map((l) => {
            const count = queueData?.queues?.[l.id]?.length || 0;
            const active = activeLane === l.id;
            return (
              <button
                key={l.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setActiveLane(l.id)}
                className={`rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors ${
                  active
                    ? 'border-cyan-400 bg-cyan-500/20 text-white'
                    : 'border-slate-800 bg-slate-900/60 text-slate-300 hover:text-white'
                }`}
              >
                {l.label} ({count})
              </button>
            );
          })}
        </div>

        {/* Queue Cards */}
        <div className="space-y-3">
          {items.map((item) => (
            <article key={item.prediction_id} className="glass-subtle rounded-xl p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="text-sm font-semibold text-white">
                    Pair <span className="font-mono text-cyan-300">{item.pair_id}</span> —{' '}
                    <span className="font-mono text-emerald-300">{(item.probability * 100).toFixed(1)}%</span>
                  </p>
                  <p className="text-xs text-amber-200 mt-0.5">{item.safety_notice}</p>
                </div>
                <span className="rounded-full border border-slate-700 bg-slate-900 px-2.5 py-0.5 text-[11px] font-mono text-slate-300">
                  Status: {item.review_status}
                </span>
              </div>

              <div className="grid gap-3 sm:grid-cols-2 text-xs">
                {[item.record_a_masked, item.record_b_masked].map((r) => (
                  <div key={r.patient_id} className="rounded-lg bg-slate-950/70 p-3 space-y-1">
                    <p className="font-mono font-semibold text-cyan-300">{r.patient_id} ({r.hospital_id})</p>
                    <p>Name: <span className="font-mono text-slate-200">{r.masked_name}</span></p>
                    <p>Phone: <span className="font-mono text-slate-200">{r.masked_phone}</span></p>
                    <p>Birth Year: <span className="font-mono text-slate-200">{r.year_of_birth}</span></p>
                    <p>Address: <span className="font-mono text-slate-200">{r.masked_address}</span></p>
                  </div>
                ))}
              </div>

              {revealed && revealed.pair_id === item.pair_id && (
                <div className="rounded-lg border border-cyan-500/40 bg-cyan-950/30 p-3 text-xs">
                  <p className="font-semibold text-cyan-200">
                    Temporary Break-Glass Reveal ({revealed.field_category}) — {countdown}s left
                  </p>
                  <p className="font-mono text-white mt-1">
                    {revealed.revealed_values.record_a.patient_id}: {revealed.revealed_values.record_a.value} |{' '}
                    {revealed.revealed_values.record_b.patient_id}: {revealed.revealed_values.record_b.value}
                  </p>
                </div>
              )}

              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => submitDecision(item, 'confirm_match')}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-500 px-3 py-1.5 text-xs font-semibold text-slate-950 hover:bg-emerald-400"
                >
                  <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                  Confirm Match
                </button>
                <button
                  type="button"
                  onClick={() => submitDecision(item, 'reject_match')}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-rose-500 px-3 py-1.5 text-xs font-semibold text-white hover:bg-rose-400"
                >
                  <XCircle className="h-3.5 w-3.5" aria-hidden="true" />
                  Reject Match
                </button>
                <button
                  type="button"
                  onClick={() => submitDecision(item, 'flag_supervisor')}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-amber-400/40 bg-amber-500/15 px-3 py-1.5 text-xs font-semibold text-amber-200 hover:bg-amber-500/25"
                >
                  <Flag className="h-3.5 w-3.5" aria-hidden="true" />
                  Flag for Supervisor
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setDialogPairId(item.pair_id);
                    setDialogOpen(true);
                  }}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-rose-500/40 bg-rose-500/10 px-3 py-1.5 text-xs font-semibold text-rose-200 hover:bg-rose-500/20"
                >
                  <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                  Break-Glass Reveal
                </button>
              </div>
            </article>
          ))}
        </div>
      </div>

      {/* Immutable-style Audit Log */}
      <section className="glass-panel rounded-2xl p-5 space-y-3">
        <h2 className="text-sm font-bold text-white">Immutable-Style Audit Log (No Sensitive Values Logged)</h2>
        <div className="overflow-x-auto rounded-xl border border-slate-800">
          <table className="w-full text-left text-xs">
            <caption className="visually-hidden">Audit log of reviewer and break-glass actions</caption>
            <thead className="bg-slate-900 text-slate-400 uppercase">
              <tr>
                <th scope="col" className="px-3 py-2">Pair ID</th>
                <th scope="col" className="px-3 py-2">Reviewer</th>
                <th scope="col" className="px-3 py-2">Field Category</th>
                <th scope="col" className="px-3 py-2">Action</th>
                <th scope="col" className="px-3 py-2">Timestamp</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/80">
              {auditLogs.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-3 py-4 text-center text-slate-400">
                    No reviewer or break-glass actions recorded yet in this session.
                  </td>
                </tr>
              ) : (
                auditLogs.map((log) => (
                  <tr key={log.audit_id}>
                    <td className="px-3 py-2 font-mono text-cyan-300">{log.pair_id}</td>
                    <td className="px-3 py-2 text-slate-200">{log.reviewer_role}</td>
                    <td className="px-3 py-2 font-mono text-slate-300">{log.field_category}</td>
                    <td className="px-3 py-2 text-emerald-300">{log.action}</td>
                    <td className="px-3 py-2 font-mono text-slate-400">{log.timestamp}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>

      <BreakGlassDialog
        open={dialogOpen}
        pairId={dialogPairId}
        onClose={() => setDialogOpen(false)}
        onSuccess={(data) => {
          setRevealed(data);
          setCountdown(data.ttl_seconds || 60);
          showToast('Break-glass single-field reveal authorized (60s).', 'info');
          refreshAll();
        }}
      />
    </div>
  );
}
