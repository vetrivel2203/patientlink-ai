import React, { useEffect, useState } from 'react';
import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { Download } from 'lucide-react';
import { patientLinkApi } from '../api/client';
import { useApp } from '../context/AppContext';
import { ResultBadge } from '../components/layout/ResultBadge';

export function Scene08Analytics() {
  const { epsilon, showToast } = useApp();
  const [summary, setSummary] = useState(null);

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

  const handleExport = (type) => {
    const url = type === 'csv' ? patientLinkApi.exportCsvUrl(epsilon) : patientLinkApi.exportPdfUrl(epsilon);
    window.open(url, '_blank', 'noopener,noreferrer');
    showToast(`Downloading synthetic summary ${type.toUpperCase()}...`, 'success');
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <ResultBadge type="LIVE_SYNTHETIC_COMPUTATION" />
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => handleExport('csv')}
            className="inline-flex items-center gap-1.5 rounded-lg border border-cyan-500/40 bg-cyan-500/15 px-3 py-1.5 text-xs font-semibold text-cyan-200 hover:bg-cyan-500/25"
          >
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            Export Summary CSV
          </button>
          <button
            type="button"
            onClick={() => handleExport('pdf')}
            className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-500 px-3 py-1.5 text-xs font-semibold text-slate-950 hover:bg-emerald-400"
          >
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            Export Summary PDF
          </button>
        </div>
      </div>

      {summary && (
        <>
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
            <div className="glass-subtle rounded-xl p-3">
              <p className="text-[11px] text-slate-400">Total Raw Records</p>
              <p className="text-xl font-bold text-white font-mono">{summary.kpis.total_raw_records}</p>
            </div>
            <div className="glass-subtle rounded-xl p-3">
              <p className="text-[11px] text-slate-400">Potential Duplicate Pairs</p>
              <p className="text-xl font-bold text-amber-300 font-mono">{summary.kpis.potential_duplicate_pairs}</p>
            </div>
            <div className="glass-subtle rounded-xl p-3">
              <p className="text-[11px] text-slate-400">Unique Estimate</p>
              <p className="text-xl font-bold text-emerald-300 font-mono">{summary.kpis.unique_record_estimate}</p>
            </div>
            <div className="glass-subtle rounded-xl p-3">
              <p className="text-[11px] text-slate-400">Duplicate %</p>
              <p className="text-xl font-bold text-cyan-300 font-mono">{summary.kpis.duplicate_percentage}%</p>
            </div>
            <div className="glass-subtle rounded-xl p-3">
              <p className="text-[11px] text-slate-400">Privacy Impact</p>
              <p className="text-xl font-bold text-rose-300 font-mono">{summary.kpis.privacy_budget_impact_pct}%</p>
            </div>
          </div>

          <div className="glass-subtle rounded-xl p-4">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400 mb-3">
              Hospital-Wise Synthetic Record Deduplication Breakdown
            </h3>
            <div className="h-52 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={summary.hospital_wise_stats}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#1E293B" />
                  <XAxis dataKey="hospital_id" stroke="#94A3B8" fontSize={12} />
                  <YAxis stroke="#94A3B8" fontSize={11} />
                  <Tooltip contentStyle={{ backgroundColor: '#0F172A', borderColor: '#334155', fontSize: 12 }} />
                  <Legend wrapperStyle={{ fontSize: 12 }} />
                  <Bar dataKey="cross_hospital_overlap" name="Cross-Hospital Overlap" fill="#F59E0B" stackId="a" />
                  <Bar dataKey="unique_to_hospital" name="Unique to Hospital" fill="#06B6D4" stackId="a" />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
