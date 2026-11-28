import React, { useEffect, useState } from 'react';
import { Binary, ShieldAlert } from 'lucide-react';
import { patientLinkApi } from '../../api/client';
import { useApp } from '../../context/AppContext';
import { BitVectorGrid } from '../charts/BitVectorGrid';
import { ResultBadge } from '../layout/ResultBadge';

export function BloomFilterLab() {
  const { setInspectorContext } = useApp();
  const [fieldName, setFieldName] = useState('name');
  const [valA, setValA] = useState('Anitha Kumar');
  const [valB, setValB] = useState('Anita Kumar');
  const [qgramSize, setQgramSize] = useState(2);
  const [bfSize, setBfSize] = useState(64);
  const [hashCount, setHashCount] = useState(3);
  const [resData, setResData] = useState(null);

  useEffect(() => {
    setInspectorContext({
      title: 'Bloom Filter Lab',
      modeLabel: 'LIVE_SYNTHETIC_COMPUTATION',
      notes: [
        'Each demographic field is isolated in its own Bloom filter.',
        'Combines character q-grams + Soundex + salted HMAC-SHA256.',
        'Bloom filters are NOT encryption and remain vulnerable to frequency attacks if unperturbed.',
      ],
    });
  }, [setInspectorContext]);

  useEffect(() => {
    let active = true;
    patientLinkApi
      .encodeBloomFilter({
        field_name: fieldName,
        value: valA,
        compare_value: valB,
        qgram_size: qgramSize,
        bloom_filter_size: bfSize,
        hash_count: hashCount,
      })
      .then((res) => {
        if (active) setResData(res.data);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [fieldName, valA, valB, qgramSize, bfSize, hashCount]);

  return (
    <div className="space-y-5">
      <div className="glass-panel rounded-2xl p-5 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h1 className="text-xl font-bold text-white flex items-center gap-2">
              <Binary className="h-5 w-5 text-cyan-400" aria-hidden="true" />
              Field-Isolated Bloom Filter Lab
            </h1>
            <p className="text-xs text-slate-400 mt-0.5">
              Experiment with q-gram size, phonetic coding, filter width, and salted HMAC hash count.
            </p>
          </div>
          <ResultBadge type="LIVE_SYNTHETIC_COMPUTATION" />
        </div>

        <div className="grid gap-3 sm:grid-cols-3">
          <label className="text-xs space-y-1">
            <span className="text-slate-300 font-medium">Field</span>
            <select
              value={fieldName}
              onChange={(e) => {
                const f = e.target.value;
                setFieldName(f);
                if (f === 'name') { setValA('Anitha Kumar'); setValB('Anita Kumar'); }
                else if (f === 'date_of_birth') { setValA('12-05-1991'); setValB('1991-05-12'); }
                else if (f === 'phone') { setValA('9876543210'); setValB('9876543210'); }
                else { setValA('12 Sample Rd'); setValB('12 Sample Road'); }
              }}
              className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white"
            >
              <option value="name">Name</option>
              <option value="date_of_birth">DOB</option>
              <option value="phone">Phone</option>
              <option value="address">Address</option>
            </select>
          </label>
          <label className="text-xs space-y-1">
            <span className="text-slate-300 font-medium">Synthetic Record A</span>
            <input
              type="text"
              value={valA}
              onChange={(e) => setValA(e.target.value)}
              className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white"
            />
          </label>
          <label className="text-xs space-y-1">
            <span className="text-slate-300 font-medium">Synthetic Record B</span>
            <input
              type="text"
              value={valB}
              onChange={(e) => setValB(e.target.value)}
              className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white"
            />
          </label>
        </div>

        <div className="grid gap-4 sm:grid-cols-3">
          <label className="text-xs space-y-1">
            <span className="text-slate-300">Q-Gram Size: <strong className="text-cyan-300">{qgramSize}</strong></span>
            <input type="range" min={1} max={4} value={qgramSize} onChange={(e) => setQgramSize(Number(e.target.value))} className="w-full accent-cyan-400" />
          </label>
          <label className="text-xs space-y-1">
            <span className="text-slate-300">Bloom Filter Size: <strong className="text-cyan-300">{bfSize} bits</strong></span>
            <input type="range" min={32} max={128} step={16} value={bfSize} onChange={(e) => setBfSize(Number(e.target.value))} className="w-full accent-cyan-400" />
          </label>
          <label className="text-xs space-y-1">
            <span className="text-slate-300">Salted HMAC Hashes: <strong className="text-cyan-300">{hashCount}</strong></span>
            <input type="range" min={1} max={6} value={hashCount} onChange={(e) => setHashCount(Number(e.target.value))} className="w-full accent-cyan-400" />
          </label>
        </div>

        {resData?.primary && (
          <div className="space-y-4">
            <div className="grid gap-4 md:grid-cols-2">
              <div className="glass-subtle rounded-xl p-4 space-y-2">
                <h2 className="text-xs font-semibold uppercase tracking-wider text-cyan-300">
                  Salted HMAC Token-to-Bit Mappings (Record A)
                </h2>
                <p className="text-xs text-slate-400">
                  Phonetic code: <code className="text-emerald-300">{resData.primary.phonetic_code || 'N/A'}</code> | Fill ratio:{' '}
                  <code className="text-cyan-300">{(resData.primary.fill_ratio * 100).toFixed(1)}%</code>
                </p>
                <div className="max-h-40 overflow-y-auto space-y-1 text-xs font-mono">
                  {resData.primary.hmac_mappings.map((m, idx) => (
                    <div key={idx} className="flex justify-between rounded bg-slate-950/60 px-2.5 py-1">
                      <span className="text-cyan-200">"{m.token}"</span>
                      <span className="text-slate-400">→ bits [{m.bit_positions.join(', ')}]</span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="glass-subtle rounded-xl p-4 space-y-3">
                <h2 className="text-xs font-semibold uppercase tracking-wider text-emerald-300">
                  Original vs Encoded Similarity
                </h2>
                {resData.similarity && (
                  <div className="grid grid-cols-2 gap-2.5 text-center">
                    <div className="rounded-lg bg-slate-950/70 p-2.5">
                      <p className="text-[11px] text-slate-400">Dice</p>
                      <p className="text-lg font-bold text-emerald-400">{(resData.similarity.dice * 100).toFixed(1)}%</p>
                    </div>
                    <div className="rounded-lg bg-slate-950/70 p-2.5">
                      <p className="text-[11px] text-slate-400">Jaccard</p>
                      <p className="text-lg font-bold text-cyan-300">{(resData.similarity.jaccard * 100).toFixed(1)}%</p>
                    </div>
                    <div className="rounded-lg bg-slate-950/70 p-2.5">
                      <p className="text-[11px] text-slate-400">Cosine</p>
                      <p className="text-lg font-bold text-cyan-300">{(resData.similarity.cosine * 100).toFixed(1)}%</p>
                    </div>
                    <div className="rounded-lg bg-slate-950/70 p-2.5">
                      <p className="text-[11px] text-slate-400">Hamming Dist</p>
                      <p className="text-lg font-bold text-amber-300">{(resData.similarity.hamming * 100).toFixed(1)}%</p>
                    </div>
                  </div>
                )}
              </div>
            </div>

            <div className="glass-subtle rounded-xl p-4 space-y-4">
              <BitVectorGrid bits={resData.primary.bit_vector} label={`Encoded Vector A (${valA})`} highlightColor="cyan" />
              {resData.comparison && (
                <BitVectorGrid bits={resData.comparison.bit_vector} label={`Encoded Vector B (${valB})`} highlightColor="emerald" />
              )}
            </div>

            <div className="flex items-start gap-2.5 rounded-xl border border-amber-500/30 bg-amber-950/20 p-3 text-xs text-amber-100">
              <ShieldAlert className="h-4 w-4 shrink-0 text-amber-400 mt-0.5" aria-hidden="true" />
              <p>{resData.primary.security_notice}</p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
