import React, { useEffect } from 'react';
import { Info, ShieldAlert } from 'lucide-react';
import { useApp } from '../context/AppContext';

export function AboutLimitationsPage() {
  const { setInspectorContext } = useApp();

  useEffect(() => {
    setInspectorContext({
      title: 'Limitations & Ethics',
      modeLabel: 'SIMULATED_ILLUSTRATION',
      notes: [
        'Explicit documentation of cryptographic, statistical, and clinical boundaries.',
        'Academic prototype only — synthetic records only.',
      ],
    });
  }, [setInspectorContext]);

  const sections = [
    {
      title: 'Academic Prototype & Synthetic-Data-Only Notice',
      body: 'PatientLink AI is built solely for academic evaluation, classroom demonstration, and research prototyping. All bundled hospital datasets are fabricated synthetic entities and must never be replaced with unprotected clinical PHI.',
    },
    {
      title: 'Bloom Filter Limitations',
      body: 'Bloom filters are one-way bit encodings for approximate set membership, NOT cryptographic encryption. Without perturbation and careful parameter selection, unperturbed Bloom filters remain vulnerable to bit-frequency and dictionary-style cryptanalysis.',
    },
    {
      title: 'Differential Privacy Limitations',
      body: 'Local randomized response reduces bit-level certainty mathematically, but it does NOT guarantee complete security. Repeated linkage queries across correlated demographics consume privacy budget ε and introduce accuracy trade-offs.',
    },
    {
      title: 'ML Model & SHAP Limitations',
      body: 'Classifiers trained on synthetic pairs reflect synthetic noise patterns and should not be extrapolated to real hospital populations. SHAP attributes importance to model similarity features — it explains model behavior, not real-world patient identity truth.',
    },
    {
      title: 'Mandatory Human-Review & Zero Auto-Merge Policy',
      body: 'No patient records are ever automatically linked or merged. Even Tier-1 high-confidence predictions are surfaced strictly as recommendations for authorized human stewards, backed by PIN-gated single-field break-glass controls and non-sensitive audit logging.',
    },
  ];

  return (
    <div className="space-y-5">
      <div className="glass-panel rounded-2xl p-6 space-y-4">
        <div className="flex items-center gap-2.5">
          <Info className="h-5 w-5 text-cyan-400" aria-hidden="true" />
          <h1 className="text-xl font-bold text-white">About, Privacy Boundaries &amp; Limitations</h1>
        </div>
        <div className="space-y-3">
          {sections.map((s) => (
            <article key={s.title} className="glass-subtle rounded-xl p-4 space-y-1.5">
              <h2 className="text-sm font-bold text-cyan-300">{s.title}</h2>
              <p className="text-sm text-slate-300 leading-relaxed">{s.body}</p>
            </article>
          ))}
        </div>
        <div className="flex items-start gap-2.5 rounded-xl border border-rose-500/35 bg-rose-950/20 p-4 text-xs text-rose-100">
          <ShieldAlert className="h-4 w-4 shrink-0 text-rose-400 mt-0.5" aria-hidden="true" />
          <p>
            Ethical Use Statement: This software is not certified under HIPAA, GDPR clinical processing rules, or
            medical device regulations and must not be deployed in production clinical environments.
          </p>
        </div>
      </div>
    </div>
  );
}
