import React, { useEffect, useState } from 'react';
import { Bar, BarChart, CartesianGrid, Cell, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { ShieldAlert, Sparkles } from 'lucide-react';
import { patientLinkApi } from '../../api/client';
import { useApp } from '../../context/AppContext';
import { ResultBadge } from '../layout/ResultBadge';

const PRESET_PAIRS = {
  anitha_match: {
    label: 'H1-104 (Anitha Kumar) vs H2-892 (Anita Kumar)',
    record_a: { patient_id: 'H1-104', name: 'Anitha Kumar', date_of_birth: '12-05-1991', phone: '9876543210', address: '12 Sample Rd' },
    record_b: { patient_id: 'H2-892', name: 'Anita Kumar', date_of_birth: '12-05-1991', phone: '9876543210', address: '12 Sample Road' },
  },
  uncertain_pair: {
    label: 'H1-112 (Aravind Swamy) vs H2-900 (Arvind Swami — 1 digit phone diff)',
    record_a: { patient_id: 'H1-112', name: 'Aravind Swamy', date_of_birth: '1990-06-30', phone: '9677889900', address: '21 Riverfront Lane' },
    record_b: { patient_id: 'H2-900', name: 'Arvind Swami', date_of_birth: '30-06-1990', phone: '9677889901', address: '21 Riverfront Ln' },
  },
  non_match: {
    label: 'H1-104 (Anitha Kumar) vs H2-901 (Gowri Shankar)',
    record_a: { patient_id: 'H1-104', name: 'Anitha Kumar', date_of_birth: '12-05-1991', phone: '9876543210', address: '12 Sample Rd' },
    record_b: { patient_id: 'H2-901', name: 'Gowri Shankar', date_of_birth: '13-09-1980', phone: '9711223300', address: '78 Maple Ave' },
  },
};

export function ShapLab() {
  const { epsilon, language, latestModelRunId, setInspectorContext } = useApp();
  const [presetKey, setPresetKey] = useState('anitha_match');
  const [modelType, setModelType] = useState('random_forest');
  const [shapData, setShapData] = useState(null);

  useEffect(() => {
    setInspectorContext({
      title: 'SHAP Explainability Lab',
      modeLabel: 'TRAINED_EXPERIMENT',
      notes: [
        'Computes real SHAP TreeExplainer / LinearExplainer / KernelExplainer attributions.',
        'Provides Simple English and Tanglish explanations.',
        'SHAP reflects model reasoning, not real-world identity truth.',
      ],
    });
  }, [setInspectorContext]);

  useEffect(() => {
    const preset = PRESET_PAIRS[presetKey];
    let active = true;
    patientLinkApi
      .explainShap({
        record_a: preset.record_a,
        record_b: preset.record_b,
        model_type: modelType,
        model_run_id: modelType === 'random_forest' ? latestModelRunId : undefined,
        epsilon,
      })
      .then((res) => {
        if (active) setShapData(res.data);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [presetKey, modelType, epsilon, latestModelRunId]);

  return (
    <div className="space-y-5">
      <div className="glass-panel rounded-2xl p-5 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h1 className="text-xl font-bold text-white flex items-center gap-2">
              <Sparkles className="h-5 w-5 text-cyan-400" aria-hidden="true" />
              SHAP Noise-Aware Explainability Lab
            </h1>
            <p className="text-xs text-slate-400 mt-0.5">
              Inspect exact SHAP contributions per field and per similarity metric.
            </p>
          </div>
          <ResultBadge type="TRAINED_EXPERIMENT" />
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <label className="text-xs space-y-1">
            <span className="text-slate-300 font-medium">Synthetic Pair to Explain</span>
            <select
              value={presetKey}
              onChange={(e) => setPresetKey(e.target.value)}
              className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white"
            >
              {Object.entries(PRESET_PAIRS).map(([k, v]) => (
                <option key={k} value={k}>
                  {v.label}
                </option>
              ))}
            </select>
          </label>
          <label className="text-xs space-y-1">
            <span className="text-slate-300 font-medium">Supported Model</span>
            <select
              value={modelType}
              onChange={(e) => setModelType(e.target.value)}
              className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white"
            >
              <option value="random_forest">Random Forest (TreeExplainer)</option>
              <option value="logistic_regression">Logistic Regression (LinearExplainer)</option>
              <option value="mlp">MLP Neural Net (KernelExplainer)</option>
            </select>
          </label>
        </div>

        {shapData && (
          <>
            <div className="grid gap-4 lg:grid-cols-2">
              <div className="glass-subtle rounded-xl p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                    Field Contribution Waterfall Summary
                  </h2>
                  <span className="font-mono text-sm font-bold text-cyan-300">
                    P(Match): {(shapData.prediction_probability * 100).toFixed(1)}%
                  </span>
                </div>
                <div className="h-56 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart layout="vertical" data={shapData.field_contributions} margin={{ left: 20 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#1E293B" />
                      <XAxis type="number" stroke="#94A3B8" fontSize={11} />
                      <YAxis dataKey="field" type="category" stroke="#E2E8F0" fontSize={12} width={65} />
                      <Tooltip contentStyle={{ backgroundColor: '#0F172A', borderColor: '#334155', fontSize: 12 }} />
                      <Bar dataKey="shap_contribution" name="SHAP Impact" radius={[0, 4, 4, 0]}>
                        {shapData.field_contributions.map((entry, idx) => (
                          <Cell key={idx} fill={entry.shap_contribution >= 0 ? '#10B981' : '#F43F5E'} />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>

              <div className="glass-subtle rounded-xl p-4 space-y-3">
                <h2 className="text-xs font-semibold uppercase tracking-wider text-cyan-300">
                  {language === 'en' ? 'Simple English Explanation' : 'Tanglish Explanation'}
                </h2>
                <p className="text-sm text-slate-200 leading-relaxed">
                  {language === 'en' ? shapData.plain_english_explanation : shapData.tanglish_explanation}
                </p>
                <div className="rounded-lg border border-slate-800 bg-slate-950/60 p-3 text-xs space-y-1">
                  <p className="text-slate-400 font-semibold">
                    {language === 'en' ? 'Tanglish Preview:' : 'English Preview:'}
                  </p>
                  <p className="text-slate-300">
                    {language === 'en' ? shapData.tanglish_explanation : shapData.plain_english_explanation}
                  </p>
                </div>
              </div>
            </div>

            {/* Top individual feature SHAP values */}
            <div className="glass-subtle rounded-xl p-4 space-y-2">
              <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                Top Feature-Level SHAP Attributions
              </h2>
              <div className="grid gap-2 sm:grid-cols-3">
                {shapData.feature_contributions.slice(0, 9).map((fc) => (
                  <div key={fc.feature} className="flex items-center justify-between rounded-lg bg-slate-950/70 px-3 py-2 text-xs">
                    <span className="font-mono text-slate-200">{fc.feature}</span>
                    <span className={`font-mono font-semibold ${fc.shap_value >= 0 ? 'text-emerald-300' : 'text-rose-300'}`}>
                      {fc.shap_value >= 0 ? '+' : ''}
                      {fc.shap_value.toFixed(4)}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <div className="flex items-start gap-2.5 rounded-xl border border-amber-500/30 bg-amber-950/20 p-3 text-xs text-amber-100">
              <ShieldAlert className="h-4 w-4 shrink-0 text-amber-400 mt-0.5" aria-hidden="true" />
              <p>{shapData.disclaimer}</p>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
