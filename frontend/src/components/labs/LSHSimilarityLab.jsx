import React, { useEffect, useState } from 'react';
import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { Network } from 'lucide-react';
import { patientLinkApi } from '../../api/client';
import { useApp } from '../../context/AppContext';
import { ResultBadge } from '../layout/ResultBadge';

export function LSHSimilarityLab() {
  const { epsilon, setInspectorContext } = useApp();
  const [lshData, setLshData] = useState(null);
  const [selectedPair, setSelectedPair] = useState(null);
  const [numTables, setNumTables] = useState(2);
  const [sigBits, setSigBits] = useState(4);
  const [blockingField, setBlockingField] = useState('phone');

  useEffect(() => {
    setInspectorContext({
      title: 'LSH & Similarity Lab',
      modeLabel: 'LIVE_SYNTHETIC_COMPUTATION',
      notes: [
        'Compares O(N²) naive Cartesian matching against multi-table LSH buckets.',
        'Computes Dice, Jaccard, Cosine, and Hamming metrics across isolated fields.',
      ],
    });
  }, [setInspectorContext]);

  useEffect(() => {
    let active = true;
    patientLinkApi
      .runLshBlocking({
        epsilon,
        num_tables: numTables,
        signature_bits: sigBits,
        blocking_field: blockingField,
      })
      .then((res) => {
        if (active) {
          setLshData(res.data);
          setSelectedPair(res.data.candidate_pairs?.[0] || null);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [epsilon, numTables, sigBits, blockingField]);

  const fieldChartData = selectedPair
    ? Object.entries(selectedPair.similarity).map(([field, m]) => ({
        field: field.replace(/_/g, ' '),
        Dice: m.dice,
        Jaccard: m.jaccard,
        Cosine: m.cosine,
        Hamming: m.hamming,
      }))
    : [];

  return (
    <div className="space-y-5">
      <div className="glass-panel rounded-2xl p-5 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h1 className="text-xl font-bold text-white flex items-center gap-2">
              <Network className="h-5 w-5 text-cyan-400" aria-hidden="true" />
              Private LSH Blocking &amp; Multi-Metric Similarity Lab
            </h1>
            <p className="text-xs text-slate-400 mt-0.5">
              Inspect LSH buckets, candidate pair reduction, and field-level similarity features.
            </p>
          </div>
          <ResultBadge type="LIVE_SYNTHETIC_COMPUTATION" />
        </div>

        <div className="grid gap-3 sm:grid-cols-3">
          <label className="text-xs space-y-1">
            <span className="text-slate-300">Primary LSH Field</span>
            <select
              value={blockingField}
              onChange={(e) => setBlockingField(e.target.value)}
              className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white"
            >
              <option value="phone">Phone (+ Name fallback)</option>
              <option value="name">Name</option>
              <option value="date_of_birth">DOB</option>
            </select>
          </label>
          <label className="text-xs space-y-1">
            <span className="text-slate-300">LSH Tables: <strong className="text-cyan-300">{numTables}</strong></span>
            <input type="range" min={1} max={4} value={numTables} onChange={(e) => setNumTables(Number(e.target.value))} className="w-full accent-cyan-400" />
          </label>
          <label className="text-xs space-y-1">
            <span className="text-slate-300">Signature Bits: <strong className="text-cyan-300">{sigBits}</strong></span>
            <input type="range" min={2} max={8} value={sigBits} onChange={(e) => setSigBits(Number(e.target.value))} className="w-full accent-cyan-400" />
          </label>
        </div>

        {lshData && (
          <>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <div className="glass-subtle rounded-xl p-3">
                <p className="text-[11px] text-slate-400">Without Blocking (O(N²))</p>
                <p className="text-lg font-bold text-rose-300 font-mono">{lshData.naive_cartesian_comparisons}</p>
              </div>
              <div className="glass-subtle rounded-xl p-3">
                <p className="text-[11px] text-slate-400">Candidate Pairs</p>
                <p className="text-lg font-bold text-emerald-300 font-mono">{lshData.candidate_pair_count}</p>
              </div>
              <div className="glass-subtle rounded-xl p-3">
                <p className="text-[11px] text-slate-400">Comparison Reduction</p>
                <p className="text-lg font-bold text-cyan-300 font-mono">{lshData.reduction_percentage}%</p>
              </div>
              <div className="glass-subtle rounded-xl p-3">
                <p className="text-[11px] text-slate-400">LSH Buckets</p>
                <p className="text-lg font-bold text-amber-300 font-mono">{lshData.bucket_count}</p>
              </div>
            </div>

            <div className="grid gap-4 lg:grid-cols-2">
              <div className="glass-subtle rounded-xl p-4 space-y-2">
                <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                  Candidate Pairs Inside LSH Buckets
                </h2>
                <div className="max-h-60 space-y-1.5 overflow-y-auto pr-1">
                  {lshData.candidate_pairs.map((cp) => (
                    <button
                      key={cp.pair_id}
                      type="button"
                      onClick={() => setSelectedPair(cp)}
                      className={`flex w-full items-center justify-between rounded-lg border px-3 py-2 text-xs ${
                        selectedPair?.pair_id === cp.pair_id
                          ? 'border-cyan-400 bg-cyan-500/15 text-white'
                          : 'border-slate-800 bg-slate-900/60 text-slate-300'
                      }`}
                    >
                      <span className="font-mono">{cp.pair_id}</span>
                      <span className="text-slate-400">{cp.bucket_id}</span>
                      <span className="font-mono text-emerald-300">{cp.aggregate.weighted_similarity}</span>
                    </button>
                  ))}
                </div>
              </div>

              <div className="glass-subtle rounded-xl p-4 space-y-3">
                <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                  Field-Level Similarity Metrics {selectedPair ? `(${selectedPair.pair_id})` : ''}
                </h2>
                <div className="h-56 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={fieldChartData}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#1E293B" />
                      <XAxis dataKey="field" stroke="#94A3B8" fontSize={11} />
                      <YAxis domain={[0, 1]} stroke="#94A3B8" fontSize={11} />
                      <Tooltip contentStyle={{ backgroundColor: '#0F172A', borderColor: '#334155', fontSize: 12 }} />
                      <Legend wrapperStyle={{ fontSize: 11 }} />
                      <Bar dataKey="Dice" fill="#10B981" />
                      <Bar dataKey="Jaccard" fill="#06B6D4" />
                      <Bar dataKey="Cosine" fill="#38BDF8" />
                      <Bar dataKey="Hamming" fill="#F43F5E" />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
