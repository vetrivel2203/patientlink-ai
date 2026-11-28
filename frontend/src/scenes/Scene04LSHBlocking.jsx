import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { AlertCircle, Boxes, Network } from 'lucide-react';
import { patientLinkApi } from '../api/client';
import { useApp } from '../context/AppContext';
import { ResultBadge } from '../components/layout/ResultBadge';

export function Scene04LSHBlocking() {
  const { epsilon } = useApp();
  const [lshData, setLshData] = useState(null);
  const [selectedPair, setSelectedPair] = useState(null);
  const [numTables, setNumTables] = useState(2);

  useEffect(() => {
    let active = true;
    patientLinkApi
      .runLshBlocking({ epsilon, num_tables: numTables, signature_bits: 4, blocking_field: 'phone' })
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
  }, [epsilon, numTables]);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <ResultBadge type="LIVE_SYNTHETIC_COMPUTATION" />
        <label className="flex items-center gap-2 text-xs text-slate-300">
          <span>LSH Hash Tables:</span>
          <select
            value={numTables}
            onChange={(e) => setNumTables(Number(e.target.value))}
            className="rounded-lg border border-slate-700 bg-slate-950 px-2 py-1 text-xs text-white"
          >
            <option value={1}>1 Table</option>
            <option value={2}>2 Tables</option>
            <option value={3}>3 Tables</option>
          </select>
        </label>
      </div>

      {/* Left vs Right O(N^2) vs LSH visual comparison */}
      <div className="grid gap-4 md:grid-cols-2">
        <motion.div
          initial={{ opacity: 0, x: -12 }}
          animate={{ opacity: 1, x: 0 }}
          className="rounded-xl border border-rose-500/30 bg-rose-950/20 p-4 space-y-2"
        >
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-rose-200 flex items-center gap-2">
              <AlertCircle className="h-4 w-4 text-rose-400" aria-hidden="true" />
              Without Blocking — O(N²) Cartesian Web
            </h3>
            <ResultBadge type="LIVE_SYNTHETIC_COMPUTATION" />
          </div>
          <p className="text-2xl font-bold text-rose-300 font-mono">
            {lshData ? lshData.naive_cartesian_comparisons : '—'} pairs
          </p>
          <p className="text-xs text-slate-300">
            Every record in Hospital A is compared against every record in Hospital B, creating severe runtime bottlenecks at scale.
          </p>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, x: 12 }}
          animate={{ opacity: 1, x: 0 }}
          className="rounded-xl border border-emerald-500/30 bg-emerald-950/20 p-4 space-y-2"
        >
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-emerald-200 flex items-center gap-2">
              <Network className="h-4 w-4 text-emerald-400" aria-hidden="true" />
              With Private LSH Blocking
            </h3>
            <span className="rounded bg-emerald-500/20 px-2 py-0.5 font-mono text-xs text-emerald-300">
              -{lshData ? lshData.reduction_percentage : 0}% work
            </span>
          </div>
          <p className="text-2xl font-bold text-emerald-300 font-mono">
            {lshData ? lshData.candidate_pair_count : '—'} candidate pairs
          </p>
          <p className="text-xs text-slate-300">
            Bit-sampled LSH signatures route records into {lshData?.bucket_count ?? '—'} private buckets (e.g. Bucket_T1_1011).
          </p>
        </motion.div>
      </div>

      {/* Candidate Pairs & Similarity Inspector */}
      {lshData && (
        <div className="grid gap-4 lg:grid-cols-2">
          <div className="glass-subtle rounded-xl p-4 space-y-2">
            <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
              <Boxes className="h-3.5 w-3.5 text-cyan-400" aria-hidden="true" />
              Sample LSH Candidate Pairs (Click to Inspect)
            </h4>
            <div className="max-h-48 space-y-1.5 overflow-y-auto pr-1">
              {lshData.candidate_pairs.slice(0, 12).map((cp) => (
                <button
                  key={cp.pair_id}
                  type="button"
                  onClick={() => setSelectedPair(cp)}
                  className={`flex w-full items-center justify-between rounded-lg border px-3 py-2 text-left text-xs transition-colors ${
                    selectedPair?.pair_id === cp.pair_id
                      ? 'border-cyan-400/50 bg-cyan-500/15 text-white'
                      : 'border-slate-800 bg-slate-900/60 text-slate-300 hover:bg-slate-800/70'
                  }`}
                >
                  <span className="font-mono">{cp.pair_id}</span>
                  <span className="text-slate-400">{cp.bucket_id}</span>
                  <span className="font-mono text-cyan-300">{(cp.aggregate.weighted_similarity * 100).toFixed(0)}%</span>
                </button>
              ))}
            </div>
          </div>

          {selectedPair && (
            <div className="glass-subtle rounded-xl p-4 space-y-3">
              <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                Field-Level Similarity: <span className="text-cyan-300 font-mono">{selectedPair.pair_id}</span>
              </h4>
              <div className="grid grid-cols-2 gap-2 text-xs">
                {Object.entries(selectedPair.similarity).map(([field, metrics]) => (
                  <div key={field} className="rounded-lg bg-slate-950/70 p-2.5 space-y-1">
                    <p className="font-semibold capitalize text-white">{field.replace(/_/g, ' ')}</p>
                    <div className="flex justify-between text-slate-400">
                      <span>Dice: <strong className="text-emerald-300">{metrics.dice}</strong></span>
                      <span>Jaccard: <strong className="text-cyan-300">{metrics.jaccard}</strong></span>
                    </div>
                    <div className="flex justify-between text-slate-400">
                      <span>Cosine: <strong className="text-cyan-300">{metrics.cosine}</strong></span>
                      <span>Hamming: <strong className="text-amber-300">{metrics.hamming}</strong></span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
