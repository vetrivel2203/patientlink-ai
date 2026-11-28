import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { AlertTriangle, Building2, CheckCircle2, Lock, ShieldAlert, XCircle } from 'lucide-react';
import { patientLinkApi } from '../api/client';
import { ResultBadge } from '../components/layout/ResultBadge';

export function Scene01Problem({ isDemoPaused }) {
  const [exactResult, setExactResult] = useState(null);
  const [loading, setLoading] = useState(false);

  const runExactCheck = async () => {
    setLoading(true);
    try {
      const res = await patientLinkApi.getSampleDatasets();
      setExactResult(res.data.exact_match_failure_demo);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    runExactCheck();
  }, []);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <ResultBadge type="SIMULATED_ILLUSTRATION" customLabel="CINEMATIC SCENE + LIVE EXACT CHECK" />
        <span className="text-xs text-slate-400">Synthetic Sample Pair: H1-104 vs H2-892</span>
      </div>

      {/* Animated Hospital Flow */}
      <div className="grid gap-4 lg:grid-cols-3 items-center">
        {/* Hospital A Card */}
        <motion.div
          initial={{ opacity: 0, x: -24 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.5 }}
          className="glass-subtle rounded-xl border-cyan-500/25 p-4 space-y-2.5"
        >
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-cyan-300">
              <Building2 className="h-4 w-4" aria-hidden="true" />
              Hospital A
            </span>
            <span className="font-mono text-xs text-slate-400">ID: H1-104</span>
          </div>
          <dl className="space-y-1 text-sm">
            <div className="flex justify-between"><dt className="text-slate-400">Name:</dt><dd className="font-medium text-white">Anitha Kumar</dd></div>
            <div className="flex justify-between"><dt className="text-slate-400">DOB:</dt><dd className="font-mono text-slate-200">12-05-1991</dd></div>
            <div className="flex justify-between"><dt className="text-slate-400">Phone:</dt><dd className="font-mono text-slate-200">9876543210</dd></div>
            <div className="flex justify-between"><dt className="text-slate-400">Address:</dt><dd className="text-amber-300">12 Sample Rd</dd></div>
          </dl>
        </motion.div>

        {/* Privacy Barrier & Exact Match Failure */}
        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.5, delay: 0.2 }}
          className="flex flex-col items-center justify-center gap-3 rounded-xl border border-rose-500/35 bg-rose-950/25 p-4 text-center"
        >
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-full bg-rose-500/20 text-rose-400 ring-1 ring-rose-500/40">
              <XCircle className="h-6 w-6" aria-hidden="true" />
            </div>
            <div className="flex h-11 w-11 items-center justify-center rounded-full bg-rose-500/20 text-rose-400 ring-1 ring-rose-500/40">
              <Lock className="h-6 w-6" aria-hidden="true" />
            </div>
          </div>
          <p className="text-sm font-semibold text-rose-200">Exact Match Failed &amp; Plaintext Blocked</p>
          <p className="text-xs text-slate-300">
            <code className="text-amber-300">Anitha</code> ≠ <code className="text-amber-300">Anita</code> &amp;{' '}
            <code className="text-amber-300">Rd</code> ≠ <code className="text-amber-300">Road</code>.
            Central Public Health Registry cannot receive raw PII.
          </p>
        </motion.div>

        {/* Hospital B Card */}
        <motion.div
          initial={{ opacity: 0, x: 24 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.5 }}
          className="glass-subtle rounded-xl border-cyan-500/25 p-4 space-y-2.5"
        >
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-cyan-300">
              <Building2 className="h-4 w-4" aria-hidden="true" />
              Hospital B
            </span>
            <span className="font-mono text-xs text-slate-400">ID: H2-892</span>
          </div>
          <dl className="space-y-1 text-sm">
            <div className="flex justify-between"><dt className="text-slate-400">Name:</dt><dd className="font-medium text-amber-300">Anita Kumar</dd></div>
            <div className="flex justify-between"><dt className="text-slate-400">DOB:</dt><dd className="font-mono text-slate-200">12-05-1991</dd></div>
            <div className="flex justify-between"><dt className="text-slate-400">Phone:</dt><dd className="font-mono text-slate-200">9876543210</dd></div>
            <div className="flex justify-between"><dt className="text-slate-400">Address:</dt><dd className="text-amber-300">12 Sample Road</dd></div>
          </dl>
        </motion.div>
      </div>

      {/* Live Demo Pause Interactive Widget */}
      <div className={`rounded-xl border p-4 transition-colors ${isDemoPaused ? 'border-cyan-400/50 bg-cyan-950/20' : 'border-slate-800 bg-slate-900/50'}`}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-sm font-semibold text-white flex items-center gap-2">
              <AlertTriangle className="h-4 w-4 text-amber-400" aria-hidden="true" />
              Interactive Exact-Match Benchmark on Loaded Synthetic Data
            </h3>
            <p className="text-xs text-slate-400 mt-0.5">
              Tests strict equality across Hospital A and Hospital B synthetic patient records.
            </p>
          </div>
          <button
            type="button"
            onClick={runExactCheck}
            disabled={loading}
            className="rounded-lg bg-cyan-500 px-3 py-1.5 text-xs font-semibold text-slate-950 hover:bg-cyan-400 disabled:opacity-50"
          >
            {loading ? 'Checking...' : 'Re-run Exact Match Check'}
          </button>
        </div>

        {exactResult && (
          <div className="mt-3 grid grid-cols-3 gap-3 text-center">
            <div className="rounded-lg bg-slate-950/60 p-2.5">
              <p className="text-[11px] text-slate-400">Exact Matches Found</p>
              <p className="text-lg font-bold text-emerald-400">{exactResult.exact_matches_found}</p>
            </div>
            <div className="rounded-lg bg-slate-950/60 p-2.5">
              <p className="text-[11px] text-slate-400">Missed True Duplicates</p>
              <p className="text-lg font-bold text-rose-400">{exactResult.missed_true_duplicates}</p>
            </div>
            <div className="rounded-lg bg-slate-950/60 p-2.5">
              <p className="text-[11px] text-slate-400">Exact-Match Recall</p>
              <p className="text-lg font-bold text-amber-300">{(exactResult.exact_match_recall * 100).toFixed(1)}%</p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
