import React, { useEffect, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Cpu, Layers } from 'lucide-react';
import { extractErrorMessage, patientLinkApi } from '../../api/client';
import { useApp } from '../../context/AppContext';
import { ResultBadge } from '../layout/ResultBadge';

const ALL_MODELS = [
  { id: 'threshold_baseline', label: 'Threshold Baseline' },
  { id: 'logistic_regression', label: 'Logistic Regression' },
  { id: 'random_forest', label: 'Random Forest' },
  { id: 'mlp', label: 'Multi-Layer Perceptron (MLP)' },
];

export function ModelLab() {
  const { epsilon, setLatestModelRunId, setInspectorContext, showToast } = useApp();
  const [selectedModels, setSelectedModels] = useState(ALL_MODELS.map((m) => m.id));
  const [trainData, setTrainData] = useState(null);
  const [activeModelIdx, setActiveModelIdx] = useState(2);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    setInspectorContext({
      title: 'ML Model Lab',
      modeLabel: 'TRAINED_EXPERIMENT',
      notes: [
        'Runs actual scikit-learn training on synthetic Bloom-filter pairs (seed=42).',
        'Includes Threshold Baseline, Logistic Regression, Random Forest, and MLP.',
        'Shows confusion matrices, precision/recall/F1, and ROC curves.',
      ],
    });
  }, [setInspectorContext]);

  const handleTrain = async () => {
    if (selectedModels.length === 0) {
      showToast('Select at least one model to train.', 'error');
      return;
    }
    setLoading(true);
    try {
      const res = await patientLinkApi.trainModels({
        model_types: selectedModels,
        epsilon,
        seed: 42,
      });
      setTrainData(res.data);
      setActiveModelIdx(0);
      if (res.data.models?.[0]) {
        setLatestModelRunId(res.data.models[0].model_run_id);
      }
      showToast('Trained ML linkage models on synthetic test split.', 'success');
    } catch (err) {
      showToast(extractErrorMessage(err), 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    handleTrain();
  }, [epsilon]);

  const toggleModel = (id) => {
    setSelectedModels((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const activeModel = trainData?.models?.[activeModelIdx] || trainData?.models?.[0];
  const compChart =
    trainData?.models.map((m) => ({
      name: m.model_type.replace('_', ' '),
      Precision: Number((m.metrics.precision * 100).toFixed(1)),
      Recall: Number((m.metrics.recall * 100).toFixed(1)),
      F1: Number((m.metrics.f1_score * 100).toFixed(1)),
      Accuracy: Number((m.metrics.accuracy * 100).toFixed(1)),
    })) || [];

  return (
    <div className="space-y-6">
      <div className="glass-panel rounded-2xl p-5 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h1 className="text-xl font-bold text-white flex items-center gap-2">
              <Layers className="h-5 w-5 text-cyan-400" aria-hidden="true" />
              ML Model Training &amp; Evaluation Lab
            </h1>
            <p className="text-xs text-slate-400 mt-0.5">
              Real scikit-learn training on DP-perturbed synthetic pairs (Random Seed = 42, ε = {epsilon}).
            </p>
          </div>
          <ResultBadge type="TRAINED_EXPERIMENT" />
        </div>

        {/* Training controls */}
        <div className="flex flex-wrap items-center justify-between gap-3 glass-subtle rounded-xl p-4">
          <div className="flex flex-wrap gap-3">
            {ALL_MODELS.map((m) => (
              <label key={m.id} className="inline-flex items-center gap-2 text-xs text-slate-200 cursor-pointer">
                <input
                  type="checkbox"
                  checked={selectedModels.includes(m.id)}
                  onChange={() => toggleModel(m.id)}
                  className="accent-cyan-400 rounded"
                />
                <span>{m.label}</span>
              </label>
            ))}
          </div>
          <button
            type="button"
            onClick={handleTrain}
            disabled={loading}
            className="inline-flex items-center gap-1.5 rounded-lg bg-cyan-500 px-4 py-2 text-xs font-semibold text-slate-950 hover:bg-cyan-400 disabled:opacity-50"
          >
            <Cpu className="h-3.5 w-3.5" aria-hidden="true" />
            {loading ? 'Training...' : 'Train Selected Models'}
          </button>
        </div>

        {trainData && (
          <>
            <p className="text-xs text-slate-400">
              Dataset Split: <strong className="text-slate-200">{trainData.dataset_summary.train_pairs}</strong> train /{' '}
              <strong className="text-slate-200">{trainData.dataset_summary.test_pairs}</strong> test pairs (
              {trainData.dataset_summary.positive_pairs} positive, {trainData.dataset_summary.negative_pairs} negative).
            </p>

            {/* Model Metric Cards */}
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {trainData.models.map((m, idx) => (
                <button
                  key={m.model_run_id}
                  type="button"
                  onClick={() => {
                    setActiveModelIdx(idx);
                    setLatestModelRunId(m.model_run_id);
                  }}
                  className={`rounded-xl border p-3.5 text-left transition-colors ${
                    activeModel?.model_run_id === m.model_run_id
                      ? 'border-cyan-400 bg-cyan-500/15'
                      : 'border-slate-800 bg-slate-900/60 hover:border-slate-700'
                  }`}
                >
                  <p className="text-xs font-semibold uppercase text-cyan-300">{m.model_type.replace('_', ' ')}</p>
                  <p className="text-xl font-bold text-white font-mono mt-1">
                    F1 {(m.metrics.f1_score * 100).toFixed(1)}%
                  </p>
                  <p className="text-[11px] text-slate-300 mt-1">
                    P: {(m.metrics.precision * 100).toFixed(0)}% | R: {(m.metrics.recall * 100).toFixed(0)}% | AUC:{' '}
                    {m.metrics.roc_auc}
                  </p>
                </button>
              ))}
            </div>

            {/* Charts: Comparison + ROC / Confusion Matrix */}
            <div className="grid gap-4 lg:grid-cols-2">
              <div className="glass-subtle rounded-xl p-4">
                <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-400 mb-3">
                  Model Performance Comparison (%)
                </h2>
                <div className="h-56 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={compChart}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#1E293B" />
                      <XAxis dataKey="name" stroke="#94A3B8" fontSize={11} />
                      <YAxis domain={[0, 100]} stroke="#94A3B8" fontSize={11} />
                      <Tooltip contentStyle={{ backgroundColor: '#0F172A', borderColor: '#334155', fontSize: 12 }} />
                      <Legend wrapperStyle={{ fontSize: 11 }} />
                      <Bar dataKey="Precision" fill="#06B6D4" />
                      <Bar dataKey="Recall" fill="#10B981" />
                      <Bar dataKey="F1" fill="#F59E0B" />
                      <Bar dataKey="Accuracy" fill="#A78BFA" />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>

              {activeModel && (
                <div className="glass-subtle rounded-xl p-4 space-y-4">
                  <div className="flex items-center justify-between">
                    <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                      Confusion Matrix &amp; ROC ({activeModel.model_type.replace('_', ' ')})
                    </h2>
                    <span className="font-mono text-xs text-emerald-300">AUC: {activeModel.metrics.roc_auc}</span>
                  </div>

                  <div className="grid grid-cols-2 gap-2 text-center text-xs">
                    <div className="rounded-lg border border-emerald-500/30 bg-emerald-950/20 p-2">
                      <p className="text-slate-400">True Positive (TP)</p>
                      <p className="text-lg font-bold text-emerald-300 font-mono">{activeModel.confusion_matrix.tp}</p>
                    </div>
                    <div className="rounded-lg border border-rose-500/30 bg-rose-950/20 p-2">
                      <p className="text-slate-400">False Positive (FP)</p>
                      <p className="text-lg font-bold text-rose-300 font-mono">{activeModel.confusion_matrix.fp}</p>
                    </div>
                    <div className="rounded-lg border border-amber-500/30 bg-amber-950/20 p-2">
                      <p className="text-slate-400">False Negative (FN)</p>
                      <p className="text-lg font-bold text-amber-300 font-mono">{activeModel.confusion_matrix.fn}</p>
                    </div>
                    <div className="rounded-lg border border-cyan-500/30 bg-cyan-950/20 p-2">
                      <p className="text-slate-400">True Negative (TN)</p>
                      <p className="text-lg font-bold text-cyan-300 font-mono">{activeModel.confusion_matrix.tn}</p>
                    </div>
                  </div>

                  <div className="h-36 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <LineChart data={activeModel.roc_curve}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#1E293B" />
                        <XAxis dataKey="fpr" type="number" domain={[0, 1]} stroke="#94A3B8" fontSize={10} />
                        <YAxis domain={[0, 1]} stroke="#94A3B8" fontSize={10} />
                        <Tooltip contentStyle={{ backgroundColor: '#0F172A', borderColor: '#334155', fontSize: 11 }} />
                        <Line type="monotone" dataKey="tpr" name="TPR (Sensitivity)" stroke="#06B6D4" strokeWidth={2} dot={false} />
                      </LineChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
