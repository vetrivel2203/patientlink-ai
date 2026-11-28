import React, { useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { ResultBadge } from '../layout/ResultBadge';

const WORKFLOW_STEPS = [
  {
    step: 1,
    title: 'Multi-Hospital Ingestion & Preprocessing',
    what: 'Collects synthetic patient demographics from isolated hospital silos and standardizes dates, phone digits, case, and street abbreviations.',
    why: 'Raw hospital records contain formatting mismatches (12-05-1991 vs 1991-05-12, Rd vs Road) that cause naive matching to fail.',
    how: 'Applies deterministic normalization rules locally inside each hospital boundary before any encoding occurs.',
    algorithm: 'Regex phone sanitization, ISO date parsing, lowercase token & street expansion.',
    inputExample: 'Name: "Anitha Kumar", DOB: "12/05/1991", Addr: "12 Sample Rd"',
    outputExample: 'Name: "anitha kumar", DOB: "1991-05-12", Addr: "12 sample road"',
    realWorld: 'State health exchanges normalizing clinic EHR exports before regional deduplication.',
    advantages: 'Eliminates trivial punctuation/format noise without altering underlying identity.',
    limitations: 'Cannot fix severe spelling errors or completely missing fields on its own.',
    nextStep: 'Isolated fields proceed to q-gram tokenization and phonetic encoding.',
    simpleEn: 'First, each hospital cleans up messy dates, spaces, and abbreviations locally.',
    tanglish: 'First step-la ella hospital-um dates, phone hyphens, Rd/Road mari abbreviations-a clean pannudhu.',
  },
  {
    step: 2,
    title: 'Field Isolation, Q-Grams & Phonetic Encoding',
    what: 'Splits each record into separate Name, DOB, Phone, and Address streams and converts text into overlapping character q-grams plus a Soundex phonetic code.',
    why: 'A single typo in a full-record hash changes everything; q-grams and phonetics preserve partial similarity across spelling variants.',
    how: 'Slides a window of size q (e.g., q=2) across normalized text and appends a 4-char Soundex code for Name/Address.',
    algorithm: 'Character q-gram sliding window + Soundex phonetic coding.',
    inputExample: '"anitha kumar"',
    outputExample: 'q-grams: ["an","ni","it","th","ha","a "," k","ku","um","ma","ar"] + ph:A530',
    realWorld: 'Handling transliterated names (Anitha/Anita, Karthik/Karthick) in public registries.',
    advantages: 'Tolerates insertions, deletions, and phonetic spelling differences.',
    limitations: 'Very short strings yield few q-grams, reducing statistical robustness.',
    nextStep: 'Tokens are hashed into fixed-length binary Bloom filter arrays.',
    simpleEn: 'Words are broken into small overlapping letter pairs and sound codes so minor typos still overlap.',
    tanglish: 'Periya word-a chinna 2-letter pieces (q-grams) matrum sound code-aa maathuvom, appo dhaan chinna spelling mistake irundhaalum match theriyum.',
  },
  {
    step: 3,
    title: 'Salted HMAC Bloom Filter Generation',
    what: 'Maps each field’s tokens into an m-bit binary array using k salted HMAC-SHA256 hash functions.',
    why: 'Allows hospitals to compare structural overlap without transmitting raw plaintext names or phone numbers.',
    how: 'For each token and hash index i ∈ [0, k-1], sets bit_vector[HMAC(salt, i:token) mod m] = 1.',
    algorithm: 'Field-Isolated Bloom Filter with HMAC-SHA256 double-keyed hashing.',
    inputExample: 'Tokens ["an", "ni", ..., "ph:A530"], m=64, k=3',
    outputExample: '64-bit vector: 010011010010... (24 active bits)',
    realWorld: 'Privacy-preserving record linkage (PPRL) across regional immunization or cancer registries.',
    advantages: 'Fast bitwise comparison; hides direct plaintext strings.',
    limitations: 'NOT cryptographic encryption: frequency analysis can still attack low-entropy unperturbed Bloom filters.',
    nextStep: 'Differential privacy noise is injected to mitigate bit-level reconstruction risk.',
    simpleEn: 'Each letter piece lights up specific 1s in a 64-bit grid using a secret keyed hash.',
    tanglish: 'Ovvoru letter piece-aiyum secret HMAC hash use panni 64-bit array-la 1-aa light up pannuvom. Idhu encryption illa, oru privacy encoding dhaan.',
  },
  {
    step: 4,
    title: 'Differential Privacy via Randomized Response',
    what: 'Perturbs each Bloom filter bit probabilistically according to privacy budget ε (epsilon).',
    why: 'Unperturbed Bloom filters can leak frequent bit positions; local DP adds calibrated plausible deniability.',
    how: 'Each bit flips with probability p = 1 / (1 + exp(ε / 2)). Lower ε flips more bits.',
    algorithm: 'Bitwise Local Differential Privacy (Randomized Response).',
    inputExample: 'Original 64-bit vector, ε = 2.0 (p ≈ 26.9%)',
    outputExample: 'Perturbed 64-bit vector (~17 flipped bits)',
    realWorld: 'Protecting sensitive demographic bit vectors before sending them to a central linkage hub.',
    advantages: 'Mathematically bounds single-bit distinguishability with a tunable privacy knob.',
    limitations: 'Lower ε degrades similarity signal and lowers ML recall; DP does not offer absolute security.',
    nextStep: 'Perturbed vectors enter LSH blocking to avoid O(N²) comparisons.',
    simpleEn: 'Random bits are flipped according to privacy slider ε so no attacker can be sure of any single bit.',
    tanglish: 'Epsilon (ε) slider-ku yetha maari konjam bits-a random-aa flip pannuvom. Idhu privacy-a koottum, aana romba noise potta accuracy koraiyum.',
  },
  {
    step: 5,
    title: 'Private LSH Blocking',
    what: 'Groups noisy Bloom vectors into candidate buckets using sampled bit-position signatures.',
    why: 'Comparing N records from Hospital A against M records from Hospital B takes O(N·M) comparisons, which explodes at scale.',
    how: 'Extracts short signatures from deterministic bit indices across multiple hash tables and pairs records sharing a bucket.',
    algorithm: 'Multi-Table Bit-Sampling Locality-Sensitive Hashing (LSH).',
    inputExample: '36 Hospital A × 36 Hospital B records (1,296 naive pairs)',
    outputExample: 'Bucket_T1_1011, Bucket_T2_0100 → reduced candidate pairs',
    realWorld: 'Scaling linkage from clinic prototypes to millions of regional health records.',
    advantages: 'Cuts unnecessary comparisons drastically while keeping likely matches together.',
    limitations: 'Strong DP noise (very low ε) can flip signature bits and cause missed candidates if tables are too few.',
    nextStep: 'Candidate pairs move to multi-metric similarity feature extraction.',
    simpleEn: 'Similar bit patterns are sorted into buckets so we only compare plausible pairs instead of everyone against everyone.',
    tanglish: 'Ella records-aiyum compare panna O(N²) aagum. Adha thavirka LSH buckets use panni similar vectors-a mattum pair pannuvom.',
  },
  {
    step: 6,
    title: 'Multi-Metric Similarity & ML Classification',
    what: 'Computes Dice, Jaccard, Cosine, and Hamming metrics for each isolated field and feeds the 18 features into ML classifiers.',
    why: 'Fixed thresholds break under varying DP noise; trained models learn weighted trade-offs across Name, DOB, Phone, and Address.',
    how: 'Trains Threshold Baseline, Logistic Regression, Random Forest, and MLP on labeled synthetic Bloom-filter pairs.',
    algorithm: 'Scikit-learn LogisticRegression, RandomForestClassifier, MLPClassifier (seed=42).',
    inputExample: '18-element feature vector [dice_name, ..., weighted_similarity]',
    outputExample: 'Match Probability = 0.91 (Random Forest)',
    realWorld: 'Adaptive duplicate scoring under noisy multi-hospital demographics.',
    advantages: 'Captures non-linear interactions (e.g., matching DOB + Phone compensating for a Name typo).',
    limitations: 'Trained on synthetic data only; performance varies with ε and domain shift.',
    nextStep: 'SHAP explains which field similarities drove the probability.',
    simpleEn: 'Four similarity scores per field are passed to ML models to predict the duplicate probability.',
    tanglish: 'Dice, Jaccard, Cosine, Hamming scores-a vachu ML models indha pair duplicate-aa illaiyaa-nu probability calculate pannudhu.',
  },
  {
    step: 7,
    title: 'SHAP Explainability & Human Verification',
    what: 'Decomposes each prediction into SHAP field contributions and routes pairs to Tier 1/2/3 human review queues.',
    why: 'Clinical data stewards must inspect why a match was suggested before any linkage decision is approved.',
    how: 'Computes Tree/Linear/Kernel SHAP values, masks PII, enforces PIN-gated single-field 60s break-glass reveal, and logs decisions.',
    algorithm: 'SHAP (TreeExplainer / LinearExplainer / KernelExplainer) + Confidence Tier Routing.',
    inputExample: 'Predicted probability 0.64 (Uncertain Queue)',
    outputExample: 'DOB +0.18, Phone +0.14, Name +0.05 → Steward confirms or rejects',
    realWorld: 'Hospital Health Information Management (HIM) steward queues with zero auto-merging.',
    advantages: 'Transparent decisions, active-learning feedback loop, strict non-sensitive audit trail.',
    limitations: 'SHAP explains model reasoning on noisy features, not real-world ground-truth identity.',
    nextStep: 'Approved/flagged statistics feed privacy-aware public health analytics.',
    simpleEn: 'SHAP shows which fields helped the score, and a human reviewer always makes the final decision.',
    tanglish: 'SHAP chart endha field support pannuchu-nu kaattum. Human reviewer dhaan confirm/reject pannuvaanga — auto-merge eppovum kidaiyaadhu.',
  },
  {
    step: 8,
    title: 'DP-Protected Public Health Analytics & Export',
    what: 'Aggregates total raw records, potential duplicate pairs, unique patient estimates, and privacy-budget impact into charts and reports.',
    why: 'Public health agencies need accurate unique-patient counts without exposing raw hospital registries.',
    how: 'Summarizes live synthetic metrics across hospitals and exports structured CSV and ReportLab PDF reports.',
    algorithm: 'Privacy-aware cohort aggregation + CSV/PDF reporting.',
    inputExample: 'Multi-hospital deduplication run + ε budget',
    outputExample: 'KPIs, hospital overlap bars, CSV & PDF summary artifacts',
    realWorld: 'Epidemiological surveillance estimating unique disease incidence across clinics.',
    advantages: 'Actionable deduplicated counts with explicit uncertainty and privacy-budget tracking.',
    limitations: 'Repeated aggregate queries accumulate privacy loss; synthetic metrics here are illustrative.',
    nextStep: 'End of pipeline — iterate in Demo Playground or retrain with reviewer feedback.',
    simpleEn: 'Finally, deduplicated health statistics are visualized and exported safely as CSV or PDF.',
    tanglish: 'Kadaisiyaa unique patient estimate matrum hospital stats-a dashboard-la paathu CSV/PDF report-aa download pannalaam.',
  },
];

export function WorkflowExplorer() {
  const { language, setInspectorContext } = useApp();
  const [stepIdx, setStepIdx] = useState(0);
  const current = WORKFLOW_STEPS[stepIdx];

  useEffect(() => {
    setInspectorContext({
      title: `Workflow Step ${current.step} of 8`,
      modeLabel: 'LIVE_SYNTHETIC_COMPUTATION',
      notes: [current.title, current.algorithm, `Next: ${current.nextStep}`],
    });
  }, [current, setInspectorContext]);

  return (
    <div className="space-y-5">
      <div className="glass-panel rounded-2xl p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-cyan-400">
              Interactive 8-Step Research Workflow
            </p>
            <h1 className="text-xl sm:text-2xl font-bold text-white mt-0.5">
              Step {current.step}: {current.title}
            </h1>
          </div>
          <ResultBadge type="LIVE_SYNTHETIC_COMPUTATION" customLabel="METHODOLOGY GUIDE" />
        </div>

        {/* Progress Indicator */}
        <div className="grid grid-cols-4 sm:grid-cols-8 gap-1.5">
          {WORKFLOW_STEPS.map((s, idx) => (
            <button
              key={s.step}
              type="button"
              onClick={() => setStepIdx(idx)}
              className={`rounded-lg border px-2 py-1.5 text-xs font-medium transition-colors ${
                idx === stepIdx
                  ? 'border-cyan-400 bg-cyan-500/20 text-white'
                  : idx < stepIdx
                    ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300'
                    : 'border-slate-800 bg-slate-900/60 text-slate-400'
              }`}
            >
              Step {s.step}
            </button>
          ))}
        </div>

        {/* Language Callout */}
        <div className="rounded-xl border border-cyan-500/30 bg-cyan-950/20 p-3.5 text-sm text-cyan-100">
          <span className="font-semibold text-cyan-300 mr-2">
            {language === 'en' ? 'Simple English:' : 'Tanglish:'}
          </span>
          {language === 'en' ? current.simpleEn : current.tanglish}
        </div>

        {/* Facet Grid */}
        <div className="grid gap-3 md:grid-cols-2">
          <div className="glass-subtle rounded-xl p-4 space-y-1">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-cyan-300">What is this step?</h2>
            <p className="text-sm text-slate-200">{current.what}</p>
          </div>
          <div className="glass-subtle rounded-xl p-4 space-y-1">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-cyan-300">Why do we need it?</h2>
            <p className="text-sm text-slate-200">{current.why}</p>
          </div>
          <div className="glass-subtle rounded-xl p-4 space-y-1">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-cyan-300">How does it work?</h2>
            <p className="text-sm text-slate-200">{current.how}</p>
          </div>
          <div className="glass-subtle rounded-xl p-4 space-y-1">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-cyan-300">Algorithm Used</h2>
            <p className="text-sm font-mono text-emerald-300">{current.algorithm}</p>
          </div>
          <div className="glass-subtle rounded-xl p-4 space-y-1">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-400">Input → Output Example</h2>
            <p className="text-xs font-mono text-slate-300">IN: {current.inputExample}</p>
            <p className="text-xs font-mono text-cyan-300 mt-1">OUT: {current.outputExample}</p>
          </div>
          <div className="glass-subtle rounded-xl p-4 space-y-1">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-400">Real-World Application</h2>
            <p className="text-sm text-slate-200">{current.realWorld}</p>
          </div>
          <div className="rounded-xl border border-emerald-500/25 bg-emerald-950/15 p-4 space-y-1">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-emerald-300">Advantages</h2>
            <p className="text-sm text-slate-200">{current.advantages}</p>
          </div>
          <div className="rounded-xl border border-rose-500/25 bg-rose-950/15 p-4 space-y-1">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-rose-300">Limitations</h2>
            <p className="text-sm text-slate-200">{current.limitations}</p>
          </div>
        </div>

        <div className="flex items-center justify-between pt-2">
          <button
            type="button"
            onClick={() => setStepIdx((i) => Math.max(0, i - 1))}
            disabled={stepIdx === 0}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 px-3.5 py-2 text-xs font-medium text-slate-200 hover:bg-slate-800 disabled:opacity-40"
          >
            <ChevronLeft className="h-4 w-4" aria-hidden="true" />
            Previous Step
          </button>
          <p className="hidden sm:block text-xs text-slate-400">Next: {current.nextStep}</p>
          <button
            type="button"
            onClick={() => setStepIdx((i) => Math.min(WORKFLOW_STEPS.length - 1, i + 1))}
            disabled={stepIdx === WORKFLOW_STEPS.length - 1}
            className="inline-flex items-center gap-1.5 rounded-lg bg-cyan-500 px-3.5 py-2 text-xs font-semibold text-slate-950 hover:bg-cyan-400 disabled:opacity-40"
          >
            Next Step
            <ChevronRight className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </div>
    </div>
  );
}
