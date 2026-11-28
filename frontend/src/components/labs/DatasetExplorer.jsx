import React, { useEffect, useState } from 'react';
import { Database, Upload, XCircle } from 'lucide-react';
import { extractErrorMessage, patientLinkApi } from '../../api/client';
import { useApp } from '../../context/AppContext';
import { ResultBadge } from '../layout/ResultBadge';

const SAMPLE_CSV = `patient_id,hospital_id,name,date_of_birth,phone,address,ground_truth_entity_id
H1-991,H1,Karthikeya Rao,05-08-1992,9840011223,14 Lake View Rd,ENT-991
H2-991,H2,Karthikeyan Rao,1992-08-05,9840011223,14 Lakeview Road,ENT-991`;

export function DatasetExplorer() {
  const { showToast, setInspectorContext } = useApp();
  const [data, setData] = useState(null);
  const [activeHospital, setActiveHospital] = useState('H1');
  const [csvText, setCsvText] = useState(SAMPLE_CSV);
  const [uploadError, setUploadError] = useState('');
  const [loading, setLoading] = useState(true);

  const loadSamples = async () => {
    setLoading(true);
    try {
      const res = await patientLinkApi.getSampleDatasets();
      setData(res.data);
    } catch (err) {
      showToast(extractErrorMessage(err), 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadSamples();
    setInspectorContext({
      title: 'Dataset Explorer',
      modeLabel: 'LIVE_SYNTHETIC_COMPUTATION',
      notes: [
        'Inspect synthetic records across Hospital A, B, and C.',
        'Upload custom synthetic CSVs with required schema columns.',
        'Exact-match failure motivates fuzzy privacy-preserving linkage.',
      ],
    });
  }, [setInspectorContext]);

  const handleFileUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      setCsvText(String(ev.target?.result || ''));
    };
    reader.readAsText(file);
  };

  const handleIngest = async () => {
    setUploadError('');
    try {
      const res = await patientLinkApi.uploadDatasetCsv(csvText, 'custom_synthetic.csv');
      showToast(`Ingested ${res.data.ingested_count} synthetic records.`, 'success');
      await loadSamples();
    } catch (err) {
      setUploadError(extractErrorMessage(err));
    }
  };

  const rows = data?.datasets?.[activeHospital] || [];
  const qp = data?.quality_profile;
  const em = data?.exact_match_failure_demo;

  return (
    <div className="space-y-6">
      <div className="glass-panel rounded-2xl p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h1 className="text-xl font-bold text-white flex items-center gap-2">
              <Database className="h-5 w-5 text-cyan-400" aria-hidden="true" />
              Synthetic Multi-Hospital Dataset Explorer
            </h1>
            <p className="text-xs text-slate-400 mt-0.5">
              100% synthetic hospital cohorts demonstrating spelling variants, missing fields, and format inconsistencies.
            </p>
          </div>
          <ResultBadge type="LIVE_SYNTHETIC_COMPUTATION" />
        </div>

        {loading && <p className="text-sm text-slate-400">Loading synthetic cohorts...</p>}

        {qp && (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div className="glass-subtle rounded-xl p-3">
              <p className="text-[11px] text-slate-400">Total Synthetic Records</p>
              <p className="text-xl font-bold text-white font-mono">{qp.total_records}</p>
            </div>
            <div className="glass-subtle rounded-xl p-3">
              <p className="text-[11px] text-slate-400">Known Duplicate Entities</p>
              <p className="text-xl font-bold text-amber-300 font-mono">{qp.known_duplicate_entities}</p>
            </div>
            <div className="glass-subtle rounded-xl p-3">
              <p className="text-[11px] text-slate-400">Missing Phone / Address</p>
              <p className="text-xl font-bold text-rose-300 font-mono">
                {qp.missing_values.phone} / {qp.missing_values.address}
              </p>
            </div>
            <div className="glass-subtle rounded-xl p-3">
              <p className="text-[11px] text-slate-400">Inconsistent DOB Formats</p>
              <p className="text-xl font-bold text-cyan-300 font-mono">{qp.inconsistent_dob_formats}</p>
            </div>
          </div>
        )}

        {/* Hospital Tabs */}
        {data?.hospitals && (
          <div className="flex flex-wrap gap-2" role="tablist" aria-label="Hospital synthetic datasets">
            {data.hospitals.map((h) => (
              <button
                key={h.hospital_id}
                type="button"
                role="tab"
                aria-selected={activeHospital === h.hospital_id}
                onClick={() => setActiveHospital(h.hospital_id)}
                className={`rounded-lg border px-3 py-1.5 text-xs font-medium ${
                  activeHospital === h.hospital_id
                    ? 'border-cyan-400 bg-cyan-500/20 text-white'
                    : 'border-slate-800 bg-slate-900/70 text-slate-300 hover:text-white'
                }`}
              >
                {h.hospital_name} ({data.datasets[h.hospital_id]?.length || 0})
              </button>
            ))}
          </div>
        )}

        {/* Data Table */}
        <div className="overflow-x-auto rounded-xl border border-slate-800">
          <table className="w-full text-left text-xs">
            <caption className="visually-hidden">Synthetic patient records for {activeHospital}</caption>
            <thead className="bg-slate-900/90 text-slate-400 uppercase">
              <tr>
                <th scope="col" className="px-3 py-2.5">Patient ID</th>
                <th scope="col" className="px-3 py-2.5">Name</th>
                <th scope="col" className="px-3 py-2.5">DOB</th>
                <th scope="col" className="px-3 py-2.5">Phone</th>
                <th scope="col" className="px-3 py-2.5">Address</th>
                <th scope="col" className="px-3 py-2.5">Synthetic Entity</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/80">
              {rows.slice(0, 15).map((r) => (
                <tr key={r.patient_id} className="hover:bg-slate-900/50">
                  <td className="px-3 py-2 font-mono text-cyan-300">{r.patient_id}</td>
                  <td className="px-3 py-2 text-white">{r.name}</td>
                  <td className="px-3 py-2 font-mono text-slate-300">{r.date_of_birth}</td>
                  <td className="px-3 py-2 font-mono text-slate-300">
                    {r.phone || <span className="text-rose-400">[MISSING]</span>}
                  </td>
                  <td className="px-3 py-2 text-slate-300">
                    {r.address || <span className="text-rose-400">[MISSING]</span>}
                  </td>
                  <td className="px-3 py-2 font-mono text-amber-300">{r.ground_truth_entity_id || '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Exact Match Failure + CSV Upload */}
      <div className="grid gap-5 lg:grid-cols-2">
        {em && (
          <section className="glass-subtle rounded-2xl p-5 space-y-3">
            <h2 className="text-sm font-bold text-white flex items-center gap-2">
              <XCircle className="h-4 w-4 text-rose-400" aria-hidden="true" />
              Exact-Match Failure Demonstration (H1 vs H2)
            </h2>
            <p className="text-xs text-slate-300">
              Found <strong className="text-emerald-300">{em.exact_matches_found}</strong> exact matches but missed{' '}
              <strong className="text-rose-300">{em.missed_true_duplicates}</strong> true duplicates (Recall:{' '}
              <strong className="text-amber-300">{(em.exact_match_recall * 100).toFixed(1)}%</strong>).
            </p>
            <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
              {em.missed_examples.map((ex) => (
                <div key={ex.entity_id} className="rounded-lg border border-rose-500/25 bg-rose-950/15 p-2.5 text-xs space-y-1">
                  <p className="font-mono text-rose-200">
                    {ex.record_a.patient_id}: "{ex.record_a.name}" / {ex.record_a.address}
                  </p>
                  <p className="font-mono text-amber-200">
                    {ex.record_b.patient_id}: "{ex.record_b.name}" / {ex.record_b.address}
                  </p>
                </div>
              ))}
            </div>
          </section>
        )}

        <section className="glass-subtle rounded-2xl p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-white flex items-center gap-2">
              <Upload className="h-4 w-4 text-cyan-400" aria-hidden="true" />
              Upload Synthetic CSV
            </h2>
            <label className="cursor-pointer rounded-lg border border-slate-700 px-2.5 py-1 text-xs text-cyan-300 hover:bg-slate-800">
              Choose CSV File
              <input type="file" accept=".csv,text/csv" onChange={handleFileUpload} className="sr-only" />
            </label>
          </div>
          <label htmlFor="csv-textarea" className="block text-xs text-slate-400">
            Required columns: patient_id, hospital_id, name, date_of_birth, phone, address
          </label>
          <textarea
            id="csv-textarea"
            rows={5}
            value={csvText}
            onChange={(e) => setCsvText(e.target.value)}
            className="w-full rounded-xl border border-slate-700 bg-slate-950 p-2.5 font-mono text-xs text-slate-200"
          />
          {uploadError && (
            <p role="alert" className="rounded-lg border border-rose-500/40 bg-rose-950/40 p-2 text-xs text-rose-200">
              {uploadError}
            </p>
          )}
          <button
            type="button"
            onClick={handleIngest}
            className="rounded-lg bg-cyan-500 px-4 py-2 text-xs font-semibold text-slate-950 hover:bg-cyan-400"
          >
            Validate &amp; Ingest Synthetic CSV
          </button>
        </section>
      </div>
    </div>
  );
}
