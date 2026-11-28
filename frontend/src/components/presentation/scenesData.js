export const SCENES_META = [
  {
    id: 1,
    chapter: 'Chapter 1',
    title: 'Multi-Hospital Duplicate Crisis',
    subtitle: 'The Real-World Problem',
    durationSec: 18,
    captionEn:
      'Hospital A and Hospital B hold fragmented records for the same synthetic patient. Minor spelling and format variations break exact matching, while privacy rules forbid sharing raw plaintext.',
    captionTanglish:
      'Hospital A matrum Hospital B-la ore patient-oda record spelling difference-naala exact match fail aagudhu. Aana privacy-naala raw data-va direct-aa share panna mudiyaadhu.',
  },
  {
    id: 2,
    chapter: 'Chapter 2',
    title: 'Private Field-Level Encoding',
    subtitle: 'Field-Isolated Bloom Filter Encoding',
    durationSec: 18,
    captionEn:
      'Each field (Name, DOB, Phone, Address) is isolated, split into q-grams plus phonetic codes, and mapped via salted HMAC hashes into binary Bloom filter vectors.',
    captionTanglish:
      'Name, DOB, Phone, Address ellam thani-thaniyaa q-gram matrum phonetic code-aa maari salted HMAC vazhiyaa binary Bloom filter bits-aa encode aagudhu.',
  },
  {
    id: 3,
    chapter: 'Chapter 3',
    title: 'Privacy Noise Injection',
    subtitle: 'Differential Privacy via Randomized Response',
    durationSec: 18,
    captionEn:
      'Randomized response flips Bloom-filter bits based on privacy budget epsilon (ε), providing an illustrative privacy-risk reduction at a controllable accuracy trade-off.',
    captionTanglish:
      'Epsilon (ε) privacy budget-ku yetha maari Bloom filter bits-a random-aa flip pannuvom. Idhu privacy risk-a koraikkum, aana accuracy-la chinna trade-off irukkum.',
  },
  {
    id: 4,
    chapter: 'Chapter 4',
    title: 'Solving the O(N²) Scalability Problem',
    subtitle: 'Private LSH Blocking',
    durationSec: 18,
    captionEn:
      'Comparing every record across hospitals scales as O(N²). Locality-Sensitive Hashing routes noisy Bloom vectors into candidate buckets, dramatically cutting unnecessary pairs.',
    captionTanglish:
      'Ella records-aiyum compare panna O(N²) time aagum. LSH blocking use panni similar bit patterns-a ore bucket-la pottu comparisons-a perusa koraikkalaam.',
  },
  {
    id: 5,
    chapter: 'Chapter 5',
    title: 'Machine Learning Duplicate Detection',
    subtitle: 'Multi-Metric Similarity & Classification',
    durationSec: 18,
    captionEn:
      'Dice, Jaccard, Cosine, and Hamming features feed into trained models (Logistic Regression, Random Forest, MLP) to score match probability without inspecting plaintext.',
    captionTanglish:
      'Dice, Jaccard, Cosine, Hamming similarity scores-a vachu ML models (Logistic Regression, Random Forest, MLP) plaintext paakkaamale match probability-a kanikkudhu.',
  },
  {
    id: 6,
    chapter: 'Chapter 6',
    title: 'Noise-Aware Explainable AI',
    subtitle: 'SHAP-Based Explainability',
    durationSec: 18,
    captionEn:
      'SHAP values decompose every ML prediction into field-level positive and negative contributions so reviewers understand why the model flagged a candidate pair.',
    captionTanglish:
      'Indha match prediction-ku Name, DOB, Phone, Address endha alavu support pannuchu-nu SHAP chart clear-aa kaattudhu.',
  },
  {
    id: 7,
    chapter: 'Chapter 7',
    title: 'Confidence Routing & Human Review',
    subtitle: 'Human-in-the-Loop Verification & Active Learning',
    durationSec: 20,
    captionEn:
      'Predictions route into three confidence lanes. Records are never auto-merged: human stewards verify masked cards, optionally trigger PIN-gated single-field break-glass review, and log active-learning feedback.',
    captionTanglish:
      'Records eppovum auto-merge aagaadhu! High, Uncertain, Non-match lanes-ku poittu human reviewer confirm/reject panni active-learning feedback anuppuraanga.',
  },
  {
    id: 8,
    chapter: 'Chapter 8',
    title: 'Privacy-Aware Public Health Dashboard',
    subtitle: 'DP-Protected Public Health Analytics',
    durationSec: 18,
    captionEn:
      'Finally, aggregate deduplication KPIs, hospital-wise overlap metrics, and privacy-budget impacts are summarized into downloadable CSV and PDF research reports.',
    captionTanglish:
      'Kadaisiyaa total records, duplicate estimate, hospital-wise stats ellam privacy-aware dashboard-aa kaatti CSV matrum PDF report-aa export pannalaam.',
  },
];
