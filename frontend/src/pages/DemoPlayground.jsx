import React, { useEffect, useState } from 'react';
import { Download, PlayCircle, RotateCcw } from 'lucide-react';
import { extractErrorMessage, patientLinkApi } from '../api/client';
import { useApp } from '../context/AppContext';
import { BitVectorGrid } from '../components/charts/BitVectorGrid';
import { ResultBadge } from '../components/layout/ResultBadge';

export function DemoPlayground() {
  const { epsilon, setEpsilon, showToast, setInspectorContext } = useApp();
  const [modelType, setModelType] = useState('random_forest');
  const [bfSize, setBfSize] = useState(64);
  const [running, setRunning] = useState(false);
  const [result, setResult] = useState(null);

  useEffect(() => {
    setInspectorContext({
      title: 'End-to-End Demo Playground',
      modeLabel: 'LIVE_SYNTHETIC_COMPUTATION',
      notes: [
        'Executes every pipeline stage from raw synthetic CSV to DP analytics.',
        'Inspect intermediate outputs at every transformation step.',
        'No records are merged automatically.',
      ],
    });
  }, [setInspectorContext]);

  const handleRun = async () => {
    setRunning(true);
    try {
      const res = await patientLinkApi.runPlayground({
        epsilon,
        model_type: modelType,
        bloom_filter_size: bfSize,
      });
      setResult(res.data);
      showToast('Completed full 13-stage synthetic linkage pipeline.', 'success');
    } catch (err) {
      showToast(extractErrorMessage(err), 'error');
    } finally {
      setRunning(false);
    }
  };

  const handleDownloadJson = () => {
    if (!result) return;
    const blob = new Blob([JSON.stringify(result, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `patientlink_playground_${result.run_id}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('Downloaded full pipeline trace JSON.', 'success');
  };

  const st = result?.stages;

  return (
    <div className="space-y-6">
      <div className="glass-panel rounded-2xl p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h1 className="text-xl font-bold text-white flex items-center gap-2">
              <PlayCircle className="h-5 w-5 text-emerald-400" aria-hidden="true" />
              End-to-End Pipeline Demo Playground
            </h1>
            <p className="text-xs text-slate-400 mt-0.5">
              Run all stages live and inspect every intermediate privacy, blocking, ML, SHAP, and review output.
            </p>
          </div>
          <ResultBadge type="LIVE_SYNTHETIC_COMPUTATION" />
        </div>

        <div className="grid gap-3 sm:grid-cols-3 glass-subtle rounded-xl p-4">
          <label className="text-xs space-y-1">
            <span className="text-slate-300">DP Epsilon (ε): <strong className="text-cyan-300">{epsilon.toFixed(1)}</strong></span>
            <input type="range" min={0.5} max={8.0} step={0.5} value={epsilon} onChange={(e) => setEpsilon(Number(e.target.value))} className="w-full accent-cyan-400" />
          </label>
          <label className="text-xs space-y-1">
            <span className="text-slate-300">Classifier</span>
            <select value={modelType} onChange={(e) => setModelType(e.target.value)} className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-1.5 text-sm text-white">
              <option value="random_forest">Random Forest</option>
              <option value="logistic_regression">Logistic Regression</option>
              <option value="mlp">MLP Neural Net</option>
              <option value="threshold_baseline">Threshold Baseline</option>
            </select>
          </label>
          <label className="text-xs space-y-1">
            <span className="text-slate-300">Bloom Filter Bits</span>
            <select value={bfSize} onChange={(e) => setBfSize(Number(e.target.value))} className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-1.5 text-sm text-white">
              <option value={32}>32 bits</option>
              <option value={64}>64 bits</option>
              <option value={128}>128 bits</option>
            </select>
          </label>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={handleRun}
            disabled={running}
            className="inline-flex items-center gap-2 rounded-xl bg-emerald-500 px-4 py-2 text-xs font-semibold text-slate-950 hover:bg-emerald-400 disabled:opacity-50"
          >
            <PlayCircle className="h-4 w-4" aria-hidden="true" />
            {running ? 'Running End-to-End Pipeline...' : 'Run Full Pipeline'}
          </button>
          <button
            type="button"
            onClick={() => setResult(null)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 px-3.5 py-2 text-xs font-medium text-slate-300 hover:bg-slate-800"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            Reset
          </button>
          {result && (
            <button
              type="button"
              onClick={handleDownloadJson}
              className="inline-flex items-center gap-1.5 rounded-xl border border-cyan-500/40 bg-cyan-500/15 px-3.5 py-2 text-xs font-semibold text-cyan-200 hover:bg-cyan-500/25"
            >
              <Download className="h-3.5 w-3.5" aria-hidden="true" />
              Download Stage Trace JSON
            </button>
          )}
        </div>
      </div>

      {st && (
        <div className="grid gap-4 md:grid-cols-2">
          <div className="glass-subtle rounded-xl p-4 space-y-2 text-xs">
            <h2 className="font-bold text-cyan-300 uppercase">Stage 1–2: Raw &amp; Preprocessed Sample</h2>
            <p className="text-slate-300">
              Hospital A ({st['1_raw_dataset'].hospital_a_count} recs) vs Hospital B ({st['1_raw_dataset'].hospital_b_count} recs)
            </p>
            <pre className="overflow-x-auto rounded bg-slate-950 p-2 text-[11px] text-slate-300">
              {JSON.stringify(st['2_preprocessing'].preprocessed_a, null, 2)}
            </pre>
          </div>

          <div className="glass-subtle rounded-xl p-4 space-y-2 text-xs">
            <h2 className="font-bold text-cyan-300 uppercase">Stage 3–5: Q-Gram, Phonetic &amp; DP Vector</h2>
            <p className="text-slate-300">
              Phonetic: <code className="text-emerald-300">{st['3_4_encoding_bloom'].sample_phonetic}</code> | Q-grams:{' '}
              {st['3_4_encoding_bloom'].sample_name_qgrams.slice(0, 6).join(', ')}
            </p>
            <BitVectorGrid compact bits={st['5_differential_privacy'].sample_perturbed_bits} label="DP Perturbed Name Vector" />
          </div>

          <div className="glass-subtle rounded-xl p-4 space-y-2 text-xs">
            <h2 className="font-bold text-cyan-300 uppercase">Stage 6–8: LSH Blocking &amp; Similarity</h2>
            <p className="text-slate-200">
              Naive: <strong className="text-rose-300">{st['6_7_lsh_blocking'].naive_comparisons}</strong> → Candidate pairs:{' '}
              <strong className="text-emerald-300">{st['6_7_lsh_blocking'].candidate_pairs}</strong> (
              {st['6_7_lsh_blocking'].reduction_percentage}% reduction across {st['6_7_lsh_blocking'].bucket_count} buckets).
            </p>
            {st['8_similarity_features'].sample_aggregate && (
              <p className="font-mono text-cyan-200">
                Spotlight {st['8_similarity_features'].sample_pair_id}: Weighted Sim ={' '}
                {st['8_similarity_features'].sample_aggregate.weighted_similarity}
              </p>
            )}
          </div>

          <div className="glass-subtle rounded-xl p-4 space-y-2 text-xs">
            <h2 className="font-bold text-emerald-300 uppercase">Stage 9–10: ML Prediction &amp; SHAP</h2>
            <p className="text-slate-200">
              Model: <strong>{st['9_ml_prediction'].model_type}</strong> | F1:{' '}
              <strong className="text-emerald-300">{(st['9_ml_prediction'].metrics.f1_score * 100).toFixed(1)}%</strong> | Precision:{' '}
              {(st['9_ml_prediction'].metrics.precision * 100).toFixed(1)}%
            </p>
            {st['10_shap_explainability'] && (
              <p className="text-slate-300">{st['10_shap_explainability'].plain_english_explanation}</p>
            )}
          </div>

          <div className="glass-subtle rounded-xl p-4 space-y-2 text-xs md:col-span-2">
            <h2 className="font-bold text-amber-300 uppercase">Stage 11–13: Human Review Recommendations &amp; Analytics</h2>
            <p className="text-slate-200">
              Auto-merged count: <strong className="text-emerald-300">{st['11_12_human_review'].auto_merged_count}</strong> —{' '}
              {st['11_12_human_review'].policy_notice}
            </p>
            <p className="text-slate-300">
              Analytics KPIs: Total={st['13_privacy_analytics'].kpis.total_raw_records}, Unique Estimate=
              {st['13_privacy_analytics'].kpis.unique_record_estimate}, Duplicate %=
              {st['13_privacy_analytics'].kpis.duplicate_percentage}%
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
