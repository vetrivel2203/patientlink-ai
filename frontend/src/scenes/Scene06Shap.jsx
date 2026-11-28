import React, { useEffect, useState } from 'react';
import { Bar, BarChart, CartesianGrid, Cell, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { Sparkles } from 'lucide-react';
import { patientLinkApi } from '../api/client';
import { useApp } from '../context/AppContext';
import { ResultBadge } from '../components/layout/ResultBadge';

export function Scene06Shap() {
  const { epsilon, language, latestModelRunId } = useApp();
  const [shapData, setShapData] = useState(null);
  const [selectedPairPreset, setSelectedPairPreset] = useState('match');

  useEffect(() => {
    const presetPayloads = {
      match: {
        record_a: { patient_id: 'H1-104', name: 'Anitha Kumar', date_of_birth: '12-05-1991', phone: '9876543210', address: '12 Sample Rd' },
        record_b: { patient_id: 'H2-892', name: 'Anita Kumar', date_of_birth: '12-05-1991', phone: '9876543210', address: '12 Sample Road' },
      },
      non_match: {
        record_a: { patient_id: 'H1-104', name: 'Anitha Kumar', date_of_birth: '12-05-1991', phone: '9876543210', address: '12 Sample Rd' },
        record_b: { patient_id: 'H2-901', name: 'Gowri Shankar', date_of_birth: '13-09-1980', phone: '9711223300', address: '78 Maple Ave' },
      },
    };
    let active = true;
    patientLinkApi
      .explainShap({
        ...presetPayloads[selectedPairPreset],
        model_run_id: latestModelRunId,
        model_type: 'random_forest',
        epsilon,
      })
      .then((res) => {
        if (active) setShapData(res.data);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [selectedPairPreset, epsilon, latestModelRunId]);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <ResultBadge type="TRAINED_EXPERIMENT" customLabel="REAL SHAP ATTRIBUTION" />
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => setSelectedPairPreset('match')}
            className={`rounded-lg px-3 py-1 text-xs font-medium border ${
              selectedPairPreset === 'match'
                ? 'border-emerald-400/50 bg-emerald-500/15 text-emerald-200'
                : 'border-slate-700 text-slate-300'
            }`}
          >
            Likely Match Pair (Anitha / Anita)
          </button>
          <button
            type="button"
            onClick={() => setSelectedPairPreset('non_match')}
            className={`rounded-lg px-3 py-1 text-xs font-medium border ${
              selectedPairPreset === 'non_match'
                ? 'border-rose-400/50 bg-rose-500/15 text-rose-200'
                : 'border-slate-700 text-slate-300'
            }`}
          >
            Likely Non-Match Pair
          </button>
        </div>
      </div>

      {shapData && (
        <div className="grid gap-4 lg:grid-cols-2">
          <div className="glass-subtle rounded-xl p-4 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                Field-Level SHAP Contributions
              </h3>
              <span className="font-mono text-sm font-bold text-cyan-300">
                P(Match) = {(shapData.prediction_probability * 100).toFixed(1)}%
              </span>
            </div>
            <div className="h-52 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart layout="vertical" data={shapData.field_contributions} margin={{ left: 20 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#1E293B" />
                  <XAxis type="number" stroke="#94A3B8" fontSize={11} />
                  <YAxis dataKey="field" type="category" stroke="#E2E8F0" fontSize={12} width={65} />
                  <Tooltip contentStyle={{ backgroundColor: '#0F172A', borderColor: '#334155', fontSize: 12 }} />
                  <Bar dataKey="shap_contribution" radius={[0, 4, 4, 0]}>
                    {shapData.field_contributions.map((entry, idx) => (
                      <Cell key={idx} fill={entry.shap_contribution >= 0 ? '#10B981' : '#F43F5E'} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="glass-subtle rounded-xl p-4 space-y-3">
            <div className="flex items-center gap-2 text-xs font-semibold text-cyan-300">
              <Sparkles className="h-4 w-4" aria-hidden="true" />
              {language === 'en' ? 'Simple English Explanation' : 'Tanglish Explanation'}
            </div>
            <p className="text-sm leading-relaxed text-slate-200">
              {language === 'en' ? shapData.plain_english_explanation : shapData.tanglish_explanation}
            </p>
            <div className="rounded-lg border border-amber-500/30 bg-amber-950/20 p-2.5 text-xs text-amber-200">
              {shapData.disclaimer}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
