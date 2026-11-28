import React, { useEffect, useState } from 'react';
import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { Cpu } from 'lucide-react';
import { patientLinkApi } from '../api/client';
import { useApp } from '../context/AppContext';
import { ResultBadge } from '../components/layout/ResultBadge';

export function Scene05Classification() {
  const { epsilon, setLatestModelRunId } = useApp();
  const [modelsData, setModelsData] = useState(null);
  const [training, setTraining] = useState(false);

  const runTraining = async () => {
    setTraining(true);
    try {
      const res = await patientLinkApi.trainModels({
        model_types: ['threshold_baseline', 'logistic_regression', 'random_forest', 'mlp'],
        epsilon,
        seed: 42,
      });
      setModelsData(res.data);
      const rf = res.data.models.find((m) => m.model_type === 'random_forest') || res.data.models[0];
      if (rf) setLatestModelRunId(rf.model_run_id);
    } finally {
      setTraining(false);
    }
  };

  useEffect(() => {
    runTraining();
  }, [epsilon]);

  const chartData =
    modelsData?.models.map((m) => ({
      name: m.model_type.replace('_', ' '),
      Precision: Number((m.metrics.precision * 100).toFixed(1)),
      Recall: Number((m.metrics.recall * 100).toFixed(1)),
      F1: Number((m.metrics.f1_score * 100).toFixed(1)),
      Accuracy: Number((m.metrics.accuracy * 100).toFixed(1)),
    })) || [];

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <ResultBadge type="TRAINED_EXPERIMENT" />
        <button
          type="button"
          onClick={runTraining}
          disabled={training}
          className="inline-flex items-center gap-1.5 rounded-lg bg-cyan-500 px-3 py-1.5 text-xs font-semibold text-slate-950 hover:bg-cyan-400 disabled:opacity-50"
        >
          <Cpu className="h-3.5 w-3.5" aria-hidden="true" />
          {training ? 'Training Models (Seed 42)...' : 'Retrain All 4 Models'}
        </button>
      </div>

      {modelsData && (
        <>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {modelsData.models.map((m) => (
              <div key={m.model_run_id} className="glass-subtle rounded-xl p-3.5 space-y-1.5">
                <p className="text-xs font-semibold uppercase tracking-wider text-cyan-300">
                  {m.model_type.replace('_', ' ')}
                </p>
                <p className="text-xl font-bold text-white font-mono">
                  F1: {(m.metrics.f1_score * 100).toFixed(1)}%
                </p>
                <p className="text-[11px] text-slate-400">
                  P: {(m.metrics.precision * 100).toFixed(0)}% | R: {(m.metrics.recall * 100).toFixed(0)}% | Acc:{' '}
                  {(m.metrics.accuracy * 100).toFixed(0)}%
                </p>
                <p className="text-[10px] font-mono text-slate-500">
                  TP:{m.confusion_matrix.tp} FP:{m.confusion_matrix.fp} FN:{m.confusion_matrix.fn} TN:{m.confusion_matrix.tn}
                </p>
              </div>
            ))}
          </div>

          <div className="glass-subtle rounded-xl p-4">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400 mb-3">
              Trained Model Comparison (% on Held-Out Synthetic Test Split, Seed = 42, ε = {epsilon})
            </h3>
            <div className="h-56 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#1E293B" />
                  <XAxis dataKey="name" stroke="#94A3B8" fontSize={11} />
                  <YAxis domain={[0, 100]} stroke="#94A3B8" fontSize={11} />
                  <Tooltip contentStyle={{ backgroundColor: '#0F172A', borderColor: '#334155', fontSize: 12 }} />
                  <Legend wrapperStyle={{ fontSize: 12 }} />
                  <Bar dataKey="Precision" fill="#06B6D4" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="Recall" fill="#10B981" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="F1" fill="#F59E0B" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
