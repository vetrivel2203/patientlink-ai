import React, { useEffect, useState } from 'react';
import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { Shield, ShieldAlert } from 'lucide-react';
import { patientLinkApi } from '../../api/client';
import { useApp } from '../../context/AppContext';
import { BitVectorGrid } from '../charts/BitVectorGrid';
import { ResultBadge } from '../layout/ResultBadge';

export function PrivacyLab() {
  const { epsilon, setEpsilon, setInspectorContext } = useApp();
  const [dpData, setDpData] = useState(null);

  useEffect(() => {
    setInspectorContext({
      title: 'Differential Privacy Lab',
      modeLabel: 'LIVE_SYNTHETIC_COMPUTATION',
      notes: [
        'Applies local DP randomized response per Bloom filter bit.',
        'Flip probability p = 1 / (1 + exp(ε / 2)).',
        'DP reduces bit certainty but does NOT guarantee complete security.',
      ],
    });
  }, [setInspectorContext]);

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
        // ignore transient slider failures
      }
    })();
    return () => {
      active = false;
    };
  }, [epsilon]);

  return (
    <div className="space-y-5">
      <div className="glass-panel rounded-2xl p-5 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h1 className="text-xl font-bold text-white flex items-center gap-2">
              <Shield className="h-5 w-5 text-cyan-400" aria-hidden="true" />
              Differential Privacy &amp; Randomized Response Lab
            </h1>
            <p className="text-xs text-slate-400 mt-0.5">
              Adjust privacy budget ε to observe bit flipping and privacy-vs-utility trade-offs.
            </p>
          </div>
          <ResultBadge type="LIVE_SYNTHETIC_COMPUTATION" />
        </div>

        <div className="glass-subtle rounded-xl p-4 space-y-2">
          <div className="flex justify-between text-sm">
            <label htmlFor="dp-lab-eps" className="font-semibold text-white">
              Privacy Budget ε: <span className="font-mono text-cyan-300">{epsilon.toFixed(1)}</span>
            </label>
            <span className="text-xs text-slate-400">p = 1 / (1 + exp(ε/2))</span>
          </div>
          <input
            id="dp-lab-eps"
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
          <>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <div className="glass-subtle rounded-xl p-3">
                <p className="text-[11px] text-slate-400">Theoretical Flip Prob</p>
                <p className="text-lg font-bold text-cyan-300 font-mono">{(dpData.theoretical_flip_probability * 100).toFixed(1)}%</p>
              </div>
              <div className="glass-subtle rounded-xl p-3">
                <p className="text-[11px] text-slate-400">Observed Flip Rate</p>
                <p className="text-lg font-bold text-rose-300 font-mono">{(dpData.observed_flip_rate * 100).toFixed(1)}%</p>
              </div>
              <div className="glass-subtle rounded-xl p-3">
                <p className="text-[11px] text-slate-400">Bits Flipped</p>
                <p className="text-lg font-bold text-amber-300 font-mono">
                  {dpData.flipped_bit_count} / {dpData.total_bits}
                </p>
              </div>
              <div className="glass-subtle rounded-xl p-3">
                <p className="text-[11px] text-slate-400">Post-Noise Dice (A vs B)</p>
                <p className="text-lg font-bold text-emerald-300 font-mono">
                  {dpData.post_noise_similarity ? `${(dpData.post_noise_similarity.dice * 100).toFixed(1)}%` : '—'}
                </p>
              </div>
            </div>

            <div className="glass-subtle rounded-xl p-4 space-y-4">
              <BitVectorGrid bits={dpData.original_vector} label="Original Bloom Filter" highlightColor="cyan" />
              <BitVectorGrid
                bits={dpData.perturbed_vector}
                flippedIndices={dpData.flipped_indices}
                label="Perturbed Bloom Filter (Rose = Flipped Bits)"
                highlightColor="emerald"
              />
            </div>

            <div className="glass-subtle rounded-xl p-4">
              <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-400 mb-3">
                Privacy vs Retained Utility Trade-off Curve
              </h2>
              <div className="h-56 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={dpData.privacy_utility_curve}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#1E293B" />
                    <XAxis dataKey="epsilon" stroke="#94A3B8" fontSize={11} />
                    <YAxis domain={[0, 1]} stroke="#94A3B8" fontSize={11} />
                    <Tooltip contentStyle={{ backgroundColor: '#0F172A', borderColor: '#334155', fontSize: 12 }} />
                    <Line type="monotone" dataKey="retained_dice" name="Retained Self-Dice" stroke="#10B981" strokeWidth={2.5} />
                    <Line type="monotone" dataKey="flip_probability" name="Bit Flip Prob" stroke="#F43F5E" strokeWidth={2.5} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="flex items-start gap-2.5 rounded-xl border border-rose-500/35 bg-rose-950/20 p-3 text-xs text-rose-100">
              <ShieldAlert className="h-4 w-4 shrink-0 text-rose-400 mt-0.5" aria-hidden="true" />
              <p>{dpData.warning}</p>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
