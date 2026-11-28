import React, { useEffect, useState } from 'react';
import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { BarChart3, Download, ShieldAlert } from 'lucide-react';
import { patientLinkApi } from '../../api/client';
import { useApp } from '../../context/AppContext';
import { ResultBadge } from '../layout/ResultBadge';

export function AnalyticsDashboard() {
  const { epsilon, showToast, setInspectorContext } = useApp();
  const [summary, setSummary] = useState(null);

  useEffect(() => {
    setInspectorContext({
      title: 'Analytics Dashboard',
      modeLabel: 'LIVE_SYNTHETIC_COMPUTATION',
      notes: [
        'Aggregates live synthetic deduplication metrics across hospitals.',
        'Tracks cumulative privacy-budget impact.',
        'Exports real CSV and ReportLab PDF summaries.',
      ],
    });
  }, [setInspectorContext]);

  useEffect(() => {
    let active = true;
    patientLinkApi
      .aggregateAnalytics({ epsilon })
      .then((res) => {
        if (active) setSummary(res.data);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [epsilon]);

  const handleExport = (kind) => {
    const url = kind === 'csv' ? patientLinkApi.exportCsvUrl(epsilon) : patientLinkApi.exportPdfUrl(epsilon);
    window.open(url, '_blank', 'noopener,noreferrer');
    showToast(`Exporting synthetic summary ${kind.toUpperCase()}...`, 'success');
  };

  return (
    <div className="space-y-6">
      <div className="glass-panel rounded-2xl p-5 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h1 className="text-xl font-bold text-white flex items-center gap-2">
              <BarChart3 className="h-5 w-5 text-cyan-400" aria-hidden="true" />
              Privacy-Aware Public Health Analytics
            </h1>
            <p className="text-xs text-slate-400 mt-0.5">
              Cohort deduplication KPIs, hospital overlap charts, and CSV/PDF report exports.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <ResultBadge type="LIVE_SYNTHETIC_COMPUTATION" />
            <button
              type="button"
              onClick={() => handleExport('csv')}
              className="inline-flex items-center gap-1.5 rounded-lg border border-cyan-500/40 bg-cyan-500/15 px-3 py-1.5 text-xs font-semibold text-cyan-200 hover:bg-cyan-500/25"
            >
              <Download className="h-3.5 w-3.5" aria-hidden="true" />
              CSV Export
            </button>
            <button
              type="button"
              onClick={() => handleExport('pdf')}
              className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-500 px-3 py-1.5 text-xs font-semibold text-slate-950 hover:bg-emerald-400"
            >
              <Download className="h-3.5 w-3.5" aria-hidden="true" />
              PDF Export
            </button>
          </div>
        </div>

        {summary && (
          <>
            <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
              <div className="glass-subtle rounded-xl p-3.5">
                <p className="text-[11px] text-slate-400">Total Records</p>
                <p className="text-2xl font-bold text-white font-mono">{summary.kpis.total_raw_records}</p>
              </div>
              <div className="glass-subtle rounded-xl p-3.5">
                <p className="text-[11px] text-slate-400">Potential Duplicate Pairs</p>
                <p className="text-2xl font-bold text-amber-300 font-mono">{summary.kpis.potential_duplicate_pairs}</p>
              </div>
              <div className="glass-subtle rounded-xl p-3.5">
                <p className="text-[11px] text-slate-400">Unique Record Estimate</p>
                <p className="text-2xl font-bold text-emerald-300 font-mono">{summary.kpis.unique_record_estimate}</p>
              </div>
              <div className="glass-subtle rounded-xl p-3.5">
                <p className="text-[11px] text-slate-400">Duplicate %</p>
                <p className="text-2xl font-bold text-cyan-300 font-mono">{summary.kpis.duplicate_percentage}%</p>
              </div>
              <div className="glass-subtle rounded-xl p-3.5">
                <p className="text-[11px] text-slate-400">Privacy Impact (ε={epsilon})</p>
                <p className="text-2xl font-bold text-rose-300 font-mono">{summary.kpis.privacy_budget_impact_pct}%</p>
              </div>
            </div>

            <div className="grid gap-4 lg:grid-cols-2">
              <div className="glass-subtle rounded-xl p-4">
                <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-400 mb-3">
                  Hospital-Wise Deduplication Distribution
                </h2>
                <div className="h-60 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={summary.hospital_wise_stats}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#1E293B" />
                      <XAxis dataKey="hospital_id" stroke="#94A3B8" fontSize={12} />
                      <YAxis stroke="#94A3B8" fontSize={11} />
                      <Tooltip contentStyle={{ backgroundColor: '#0F172A', borderColor: '#334155', fontSize: 12 }} />
                      <Legend wrapperStyle={{ fontSize: 11 }} />
                      <Bar dataKey="cross_hospital_overlap" name="Cross-Hospital Overlap" fill="#F59E0B" stackId="a" />
                      <Bar dataKey="unique_to_hospital" name="Unique to Hospital" fill="#06B6D4" stackId="a" />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>

              <div className="glass-subtle rounded-xl p-4">
                <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-400 mb-3">
                  Latest Trained Model Metrics (If Trained)
                </h2>
                {summary.model_performance.length === 0 ? (
                  <p className="text-xs text-slate-400 py-10 text-center">
                    Visit ML Model Lab or Demo Playground to train models and populate performance comparisons.
                  </p>
                ) : (
                  <div className="h-60 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={summary.model_performance}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#1E293B" />
                        <XAxis dataKey="model_type" stroke="#94A3B8" fontSize={11} />
                        <YAxis domain={[0, 1]} stroke="#94A3B8" fontSize={11} />
                        <Tooltip contentStyle={{ backgroundColor: '#0F172A', borderColor: '#334155', fontSize: 12 }} />
                        <Legend wrapperStyle={{ fontSize: 11 }} />
                        <Bar dataKey="precision" name="Precision" fill="#06B6D4" />
                        <Bar dataKey="recall" name="Recall" fill="#10B981" />
                        <Bar dataKey="f1_score" name="F1 Score" fill="#F59E0B" />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                )}
              </div>
            </div>

            <div className="flex items-start gap-2.5 rounded-xl border border-amber-500/30 bg-amber-950/20 p-3 text-xs text-amber-100">
              <ShieldAlert className="h-4 w-4 shrink-0 text-amber-400 mt-0.5" aria-hidden="true" />
              <p>{summary.dp_limitations}</p>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
