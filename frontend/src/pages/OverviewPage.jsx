import React, { useEffect } from 'react';
import { ArrowRight, CheckCircle2, Film, PlayCircle, ShieldAlert, Sparkles } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { ResultBadge } from '../components/layout/ResultBadge';

export function OverviewPage() {
  const { navigate, setInspectorContext } = useApp();

  useEffect(() => {
    setInspectorContext({
      title: 'PatientLink AI Architecture',
      modeLabel: 'LIVE_SYNTHETIC_COMPUTATION',
      notes: [
        'Combines animated storytelling with live Flask + Scikit-learn + SHAP labs.',
        'Operates exclusively on synthetic multi-hospital patient records.',
        'Never auto-merges: outputs recommendations for human review.',
      ],
    });
  }, [setInspectorContext]);

  return (
    <div className="space-y-6">
      {/* Hero */}
      <section className="glass-panel rounded-2xl p-6 sm:p-8 space-y-5">
        <div className="flex flex-wrap items-center gap-2">
          <ResultBadge type="LIVE_SYNTHETIC_COMPUTATION" customLabel="ACADEMIC RESEARCH PROTOTYPE" />
          <span className="rounded-full border border-rose-500/30 bg-rose-500/10 px-2.5 py-0.5 text-[11px] font-semibold text-rose-300">
            Synthetic Data Only • Not For Clinical Use
          </span>
        </div>

        <div className="space-y-2">
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-white">
            PatientLink AI: Explainable &amp; Differentially Private Patient Record Linkage
          </h1>
          <p className="max-w-3xl text-sm sm:text-base text-slate-300 leading-relaxed">
            An interactive research explorer demonstrating how multiple hospitals can identify potential
            duplicate patient records without exchanging raw plaintext identifiers — combining
            field-isolated Bloom filters, randomized-response differential privacy, private LSH blocking,
            ML classification, SHAP explainability, and mandatory human-in-the-loop review.
          </p>
        </div>

        <div className="flex flex-wrap gap-3 pt-1">
          <button
            type="button"
            onClick={() => navigate('presentation')}
            className="inline-flex items-center gap-2 rounded-xl bg-cyan-500 px-4 py-2.5 text-sm font-semibold text-slate-950 hover:bg-cyan-400"
          >
            <Film className="h-4 w-4" aria-hidden="true" />
            Launch 8-Chapter Presentation Mode
          </button>
          <button
            type="button"
            onClick={() => navigate('playground')}
            className="inline-flex items-center gap-2 rounded-xl border border-emerald-400/40 bg-emerald-500/15 px-4 py-2.5 text-sm font-semibold text-emerald-200 hover:bg-emerald-500/25"
          >
            <PlayCircle className="h-4 w-4" aria-hidden="true" />
            Open End-to-End Demo Playground
          </button>
          <button
            type="button"
            onClick={() => navigate('workflow')}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-700 px-4 py-2.5 text-sm font-medium text-slate-200 hover:bg-slate-800"
          >
            Explore 8-Step Workflow
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </section>

      {/* Problem, Existing vs Proposed */}
      <div className="grid gap-4 md:grid-cols-3">
        <article className="glass-subtle rounded-2xl p-5 space-y-2">
          <h2 className="text-sm font-bold uppercase tracking-wider text-rose-300">Problem Statement</h2>
          <p className="text-sm text-slate-300 leading-relaxed">
            Patients visit multiple hospitals where names have spelling variations, addresses use abbreviations,
            and dates differ in format. Exact matching misses duplicates, while sharing plaintext PII violates
            patient privacy.
          </p>
        </article>
        <article className="glass-subtle rounded-2xl p-5 space-y-2">
          <h2 className="text-sm font-bold uppercase tracking-wider text-amber-300">Existing System Gaps</h2>
          <p className="text-sm text-slate-300 leading-relaxed">
            Deterministic ID matching fails on typos. Naive pairwise comparisons scale as O(N²). Plain Bloom
            filters without noise can leak token frequencies, and black-box ML offers no rationale for reviewers.
          </p>
        </article>
        <article className="glass-subtle rounded-2xl p-5 space-y-2">
          <h2 className="text-sm font-bold uppercase tracking-wider text-emerald-300">Proposed Architecture</h2>
          <p className="text-sm text-slate-300 leading-relaxed">
            Field-isolated q-gram + phonetic Bloom filters perturbed via DP randomized response, scaled with
            LSH blocking, scored by ML models with SHAP attributions, and gated by human steward verification.
          </p>
        </article>
      </div>

      {/* Objectives & Innovations */}
      <div className="grid gap-4 md:grid-cols-2">
        <section className="glass-subtle rounded-2xl p-5 space-y-3">
          <h2 className="text-base font-bold text-white flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 text-emerald-400" aria-hidden="true" />
            Project Objectives &amp; Innovations
          </h2>
          <ul className="space-y-2 text-sm text-slate-300">
            <li>• Field-isolated salted HMAC Bloom filters combining character q-grams and Soundex phonetics.</li>
            <li>• Tunable ε-differential privacy via local bit-level randomized response.</li>
            <li>• Multi-table LSH blocking to cut O(N²) candidate comparisons.</li>
            <li>• Noise-aware ML classification (Baseline, Logistic Regression, Random Forest, MLP) + real SHAP values.</li>
            <li>• Three-tier confidence routing with PIN-gated single-field break-glass review &amp; zero auto-merging.</li>
          </ul>
        </section>

        <section className="glass-subtle rounded-2xl p-5 space-y-3">
          <h2 className="text-base font-bold text-white flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-cyan-400" aria-hidden="true" />
            End-to-End Pipeline Flow
          </h2>
          <div className="flex flex-wrap gap-2 text-xs">
            {[
              '1. Synthetic Datasets',
              '2. Preprocessing',
              '3. Field Isolation',
              '4. Q-Gram & Phonetic',
              '5. Bloom Filter',
              '6. DP Noise (ε)',
              '7. LSH Blocking',
              '8. Similarity Features',
              '9. ML Prediction',
              '10. SHAP Explanation',
              '11. Confidence Routing',
              '12. Human Review',
              '13. DP Analytics',
            ].map((step) => (
              <span
                key={step}
                className="rounded-lg border border-cyan-500/25 bg-cyan-500/10 px-2.5 py-1 font-medium text-cyan-200"
              >
                {step}
              </span>
            ))}
          </div>
        </section>
      </div>

      {/* Ethical Disclaimer */}
      <div className="flex items-start gap-3 rounded-2xl border border-amber-500/35 bg-amber-950/20 p-4 text-xs sm:text-sm text-amber-100">
        <ShieldAlert className="h-5 w-5 shrink-0 text-amber-400 mt-0.5" aria-hidden="true" />
        <div>
          <p className="font-semibold">Ethical, Privacy &amp; Academic Prototype Notice</p>
          <p className="mt-1 text-amber-200/90">
            PatientLink AI is an educational research demonstrator running solely on synthetic data. Neither Bloom
            filters nor differential privacy guarantee absolute cryptographic security. The system never automatically
            merges records — all match recommendations require authorized human verification.
          </p>
        </div>
      </div>
    </div>
  );
}
