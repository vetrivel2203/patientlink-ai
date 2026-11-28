import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { Shield, ShieldAlert } from 'lucide-react';
import { patientLinkApi } from '../api/client';
import { useApp } from '../context/AppContext';
import { BitVectorGrid } from '../components/charts/BitVectorGrid';
import { ResultBadge } from '../components/layout/ResultBadge';

export function Scene03DifferentialPrivacy() {
  const { epsilon, setEpsilon } = useApp();
  const [dpData, setDpData] = useState(null);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const enc = await patientLinkApi.encodeBloomFilter({
          field_name: 'name',
          value: 'Anitha Kumar',
          compare_value: 'Anita Kumar',
        });
        const res = await patientLinkApi.applyRandomizedResponse({
          bit_vector: enc.data.primary.bit_vector,
          compare_vector: enc.data.comparison.bit_vector,
          epsilon,
          seed: 42,
        });
        if (active) setDpData(res.data);
      } catch {
        // ignore transient errors while sliding
      }
    })();
    return () => {
      active = false;
    };
  }, [epsilon]);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <ResultBadge type="LIVE_SYNTHETIC_COMPUTATION" />
        <span className="rounded-full border border-amber-400/30 bg-amber-500/10 px-2.5 py-0.5 text-[11px] font-medium text-amber-200">
          Illustrative privacy-risk reduction (Not complete security)
        </span>
      </div>

      {/* Epsilon Slider */}
      <div className="glass-subtle rounded-xl p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <label htmlFor="scene3-eps" className="text-sm font-semibold text-white">
            Privacy Budget ε (Epsilon): <span className="font-mono text-cyan-300">{epsilon.toFixed(1)}</span>
          </label>
          <span className="text-xs text-slate-400">
            Lower ε = stronger noise / more bit flips | Higher ε = higher utility
          </span>
        </div>
        <input
          id="scene3-eps"
          type="range"
          min={0.5}
          max={8.0}
          step={0.5}
          value={epsilon}
          onChange={(e) => setEpsilon(Number(e.target.value))}
          className="w-full accent-cyan-400"
        />
      </div>

      {dpData && (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-4">
            <div className="glass-subtle rounded-xl p-3">
              <p className="text-[11px] text-slate-400">Theoretical Flip Prob</p>
              <p className="text-lg font-bold text-cyan-300">{(dpData.theoretical_flip_probability * 100).toFixed(1)}%</p>
            </div>
            <div className="glass-subtle rounded-xl p-3">
              <p className="text-[11px] text-slate-400">Observed Flip Rate</p>
              <p className="text-lg font-bold text-rose-300">{(dpData.observed_flip_rate * 100).toFixed(1)}%</p>
            </div>
            <div className="glass-subtle rounded-xl p-3">
              <p className="text-[11px] text-slate-400">Pre-Noise Dice (A vs B)</p>
              <p className="text-lg font-bold text-emerald-300">
                {dpData.pre_noise_similarity ? `${(dpData.pre_noise_similarity.dice * 100).toFixed(1)}%` : '—'}
              </p>
            </div>
            <div className="glass-subtle rounded-xl p-3">
              <p className="text-[11px] text-slate-400">Post-Noise Dice (A vs B)</p>
              <p className="text-lg font-bold text-amber-300">
                {dpData.post_noise_similarity ? `${(dpData.post_noise_similarity.dice * 100).toFixed(1)}%` : '—'}
              </p>
            </div>
          </div>

          <div className="glass-subtle rounded-xl p-4 space-y-4">
            <BitVectorGrid bits={dpData.original_vector} label="Original Bloom Filter Vector" highlightColor="cyan" />
            <BitVectorGrid
              bits={dpData.perturbed_vector}
              flippedIndices={dpData.flipped_indices}
              label="DP-Perturbed Bloom Vector (Rose = Flipped Bits)"
              highlightColor="emerald"
            />
          </div>

          <div className="flex items-start gap-2.5 rounded-xl border border-amber-500/30 bg-amber-950/20 p-3 text-xs text-amber-100">
            <ShieldAlert className="h-4 w-4 shrink-0 text-amber-400 mt-0.5" aria-hidden="true" />
            <p>{dpData.warning}</p>
          </div>
        </motion.div>
      )}
    </div>
  );
}
