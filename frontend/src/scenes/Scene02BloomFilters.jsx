import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { Binary, KeyRound, Split } from 'lucide-react';
import { patientLinkApi } from '../api/client';
import { BitVectorGrid } from '../components/charts/BitVectorGrid';
import { ResultBadge } from '../components/layout/ResultBadge';

export function Scene02BloomFilters() {
  const [fieldName, setFieldName] = useState('name');
  const [value, setValue] = useState('Anitha Kumar');
  const [compareValue, setCompareValue] = useState('Anita Kumar');
  const [qgramSize, setQgramSize] = useState(2);
  const [bfSize, setBfSize] = useState(64);
  const [hashCount, setHashCount] = useState(3);
  const [result, setResult] = useState(null);

  useEffect(() => {
    let active = true;
    patientLinkApi
      .encodeBloomFilter({
        field_name: fieldName,
        value,
        compare_value: compareValue,
        qgram_size: qgramSize,
        bloom_filter_size: bfSize,
        hash_count: hashCount,
      })
      .then((res) => {
        if (active) setResult(res.data);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [fieldName, value, compareValue, qgramSize, bfSize, hashCount]);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <ResultBadge type="LIVE_SYNTHETIC_COMPUTATION" />
        <span className="text-xs text-slate-400">
          Warning: Bloom filters are encodings, NOT cryptographic encryption.
        </span>
      </div>

      {/* Interactive Field Controls */}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 glass-subtle rounded-xl p-4">
        <label className="text-xs space-y-1">
          <span className="text-slate-300 font-medium">Isolated Field</span>
          <select
            value={fieldName}
            onChange={(e) => {
              const f = e.target.value;
              setFieldName(f);
              if (f === 'name') {
                setValue('Anitha Kumar');
                setCompareValue('Anita Kumar');
              } else if (f === 'date_of_birth') {
                setValue('12-05-1991');
                setCompareValue('1991-05-12');
              } else if (f === 'phone') {
                setValue('9876543210');
                setCompareValue('9876543210');
              } else {
                setValue('12 Sample Rd');
                setCompareValue('12 Sample Road');
              }
            }}
            className="w-full rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-sm text-white"
          >
            <option value="name">Name</option>
            <option value="date_of_birth">Date of Birth</option>
            <option value="phone">Phone</option>
            <option value="address">Address</option>
          </select>
        </label>

        <label className="text-xs space-y-1">
          <span className="text-slate-300 font-medium">Synthetic Value A</span>
          <input
            type="text"
            value={value}
            onChange={(e) => setValue(e.target.value)}
            className="w-full rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-sm text-white"
          />
        </label>

        <label className="text-xs space-y-1">
          <span className="text-slate-300 font-medium">Synthetic Value B</span>
          <input
            type="text"
            value={compareValue}
            onChange={(e) => setCompareValue(e.target.value)}
            className="w-full rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-sm text-white"
          />
        </label>

        <label className="text-xs space-y-1">
          <span className="text-slate-300 font-medium">Q-Gram Size: {qgramSize}</span>
          <input
            type="range"
            min={1}
            max={4}
            value={qgramSize}
            onChange={(e) => setQgramSize(Number(e.target.value))}
            className="w-full accent-cyan-400"
          />
        </label>

        <label className="text-xs space-y-1">
          <span className="text-slate-300 font-medium">Filter Bits: {bfSize}</span>
          <input
            type="range"
            min={32}
            max={128}
            step={16}
            value={bfSize}
            onChange={(e) => setBfSize(Number(e.target.value))}
            className="w-full accent-cyan-400"
          />
        </label>

        <label className="text-xs space-y-1">
          <span className="text-slate-300 font-medium">Salted HMAC Hashes (k): {hashCount}</span>
          <input
            type="range"
            min={1}
            max={6}
            value={hashCount}
            onChange={(e) => setHashCount(Number(e.target.value))}
            className="w-full accent-cyan-400"
          />
        </label>
      </div>

      {result?.primary && (
        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          className="space-y-4"
        >
          <div className="grid gap-4 md:grid-cols-2">
            <div className="glass-subtle rounded-xl p-4 space-y-2">
              <div className="flex items-center gap-2 text-xs font-semibold text-cyan-300">
                <Split className="h-4 w-4" aria-hidden="true" />
                Q-Grams &amp; Phonetic Token (Value A)
              </div>
              <p className="text-xs text-slate-400">
                Normalized: <code className="text-slate-200">{result.primary.normalized_value}</code> | Phonetic:{' '}
                <code className="text-emerald-300">{result.primary.phonetic_code || 'N/A'}</code>
              </p>
              <div className="flex flex-wrap gap-1.5 pt-1">
                {result.primary.qgrams.slice(0, 16).map((q, i) => (
                  <span key={i} className="rounded bg-cyan-500/15 px-2 py-0.5 font-mono text-xs text-cyan-200 border border-cyan-500/30">
                    {q}
                  </span>
                ))}
              </div>
            </div>

            <div className="glass-subtle rounded-xl p-4 space-y-2">
              <div className="flex items-center gap-2 text-xs font-semibold text-emerald-300">
                <KeyRound className="h-4 w-4" aria-hidden="true" />
                Salted HMAC-SHA256 Mapping &amp; Similarity
              </div>
              {result.similarity && (
                <div className="grid grid-cols-3 gap-2 text-center pt-1">
                  <div className="rounded-lg bg-slate-950/70 p-2">
                    <p className="text-[11px] text-slate-400">Dice</p>
                    <p className="text-base font-bold text-emerald-400">{(result.similarity.dice * 100).toFixed(1)}%</p>
                  </div>
                  <div className="rounded-lg bg-slate-950/70 p-2">
                    <p className="text-[11px] text-slate-400">Jaccard</p>
                    <p className="text-base font-bold text-cyan-300">{(result.similarity.jaccard * 100).toFixed(1)}%</p>
                  </div>
                  <div className="rounded-lg bg-slate-950/70 p-2">
                    <p className="text-[11px] text-slate-400">Cosine</p>
                    <p className="text-base font-bold text-cyan-300">{(result.similarity.cosine * 100).toFixed(1)}%</p>
                  </div>
                </div>
              )}
              <p className="text-[11px] text-slate-400">Plaintext fades out — only binary bit vectors move to the DP stage.</p>
            </div>
          </div>

          <div className="glass-subtle rounded-xl p-4 space-y-4">
            <BitVectorGrid bits={result.primary.bit_vector} label={`Record A (${value}) Bloom Vector`} highlightColor="cyan" />
            {result.comparison && (
              <BitVectorGrid bits={result.comparison.bit_vector} label={`Record B (${compareValue}) Bloom Vector`} highlightColor="emerald" />
            )}
          </div>
        </motion.div>
      )}
    </div>
  );
}
