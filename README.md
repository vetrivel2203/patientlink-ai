# PatientLink AI

**Explainable and Differentially Private Patient Record Linkage Across Healthcare Databases Using Machine Learning**

> **Academic Prototype & Synthetic-Data Notice:** PatientLink AI is an educational research demonstrator operating exclusively on **100% synthetic patient records**. It is **not** a production clinical system and **never automatically merges patient records**. All match predictions are surfaced solely as recommendations for authorized human verification.

---

## Key Features

- **Presentation Mode (8-Chapter Cinematic Explainer):** Narrated chapter-by-chapter presentation with Play/Pause, Prev/Next, 8-chapter scrubber, `1x` / `1.5x` speed toggle, Live Demo Pause interactive widgets, and Simple English / Tanglish captions.
- **Explorer Mode (Interactive Research Labs):**
  - **Dataset Explorer:** Multi-hospital synthetic cohorts (Hospital A, B, C), data-quality profiling, CSV upload/validation, and exact-match failure demonstration.
  - **Bloom Filter Lab:** Field isolation (`Name`, `DOB`, `Phone`, `Address`), q-grams, Soundex phonetic encoding, and salted HMAC-SHA256 bit-vector generation.
  - **Differential Privacy Lab:** Local DP randomized response bit-flipping, interactive `ε` budget slider, flip-rate inspection, and privacy-vs-utility curves.
  - **LSH & Similarity Lab:** Multi-table bit-sampling LSH blocking to mitigate $O(N^2)$ comparisons, plus Dice, Jaccard, Cosine, and normalized Hamming features.
  - **ML Model Lab:** Real Scikit-learn training & evaluation (`threshold_baseline`, `logistic_regression`, `random_forest`, `mlp`) with fixed seed `42`, confusion matrices, and ROC curves.
  - **SHAP Explainability Lab:** Real `shap` feature attributions (`TreeExplainer`, `LinearExplainer`, `KernelExplainer`) with Simple English and Tanglish explanations.
  - **Human Verification Console:** Three-tier confidence routing (`Tier 1`, `Tier 2`, `Tier 3`), masked synthetic cards, active-learning feedback, PIN-gated (`1234` demo PIN) 60-second single-field break-glass reveal, and non-sensitive audit logging.
  - **Analytics & Reports:** Deduplication KPIs, hospital overlap charts, and real CSV / ReportLab PDF exports.
- **Demo Playground:** One-click 13-stage end-to-end synthetic pipeline runner with intermediate outputs and JSON trace export.
- **Honest Results Policy:** Every metric displays its classification (`SIMULATED ILLUSTRATION`, `LIVE SYNTHETIC COMPUTATION`, `TRAINED EXPERIMENT`, or `PROJECTED ESTIMATE`).

---

## Technology Stack

- **Frontend:** React 18, Vite, Tailwind CSS, Framer Motion, Recharts, Lucide React, Axios
- **Backend:** Python, Flask, Flask-CORS, SQLite, Pandas, NumPy, Scikit-learn, SHAP, Matplotlib, ReportLab, Pytest

---

## Architecture Diagram

```
+-----------------------+      +-----------------------+      +-----------------------+
|  Hospital A (Synth)   |      |  Hospital B (Synth)   |      |  Hospital C (Synth)   |
+-----------+-----------+      +-----------+-----------+      +-----------+-----------+
            |                              |                              |
            v                              v                              v
   [ Local Preprocessing + Field Isolation (Name, DOB, Phone, Address) ]
            |
            v
   [ Character Q-Grams + Soundex Phonetic + Salted HMAC-SHA256 Bloom Filters ]
            |
            v
   [ Differential Privacy Layer: Bitwise Randomized Response (Epsilon ε) ]
            |
            v
   [ Private Multi-Table LSH Blocking ] ---> Reduces O(N^2) Candidate Pairs
            |
            v
   [ Multi-Metric Similarity (Dice, Jaccard, Cosine, Hamming) ]
            |
            v
   [ ML Classifiers (Baseline / LogReg / Random Forest / MLP) + SHAP Explainer ]
            |
            v
   [ Confidence Tier Routing ] ---> NEVER AUTO-MERGES
            |
            +--> Tier 1 / Tier 2 / Tier 3 Human Verification Console (PIN 1234 Break-Glass + Audit Log)
            +--> Privacy-Aware Public Health Analytics + CSV / PDF Export
```

---

## Installation & Running Locally

### Prerequisites
- Python `3.10+`
- Node.js `18+` and `npm`

### 1. Backend Setup (Flask + SQLite)
```bash
cd backend
python -m venv .venv
# Windows PowerShell:
.\.venv\Scripts\Activate.ps1
# macOS/Linux:
# source .venv/bin/activate

pip install -r requirements.txt
python app.py
```
The Flask API runs on `http://localhost:5000`.

### 2. Frontend Setup (React + Vite)
```bash
cd frontend
npm install
npm run dev
```
The Vite frontend runs on `http://localhost:5173`.

---

## Environment Variables

See `.env.example` at the project root:

| Variable | Default | Purpose |
|---|---|---|
| `FLASK_ENV` | `development` | Flask runtime mode |
| `SECRET_KEY` | dev key | Flask secret key |
| `HMAC_SECRET_KEY` | demo salt | Salted HMAC key for Bloom filter demo |
| `DATABASE_PATH` | `database/patientlink.db` | SQLite database file path |
| `CORS_ORIGIN` | `http://localhost:5173` | Allowed frontend origin |
| `PORT` | `5000` | Flask server port |
| `SUPERVISOR_DEMO_PIN` | `1234` | Demo PIN for Tier-3 break-glass unmask |
| `VITE_API_BASE_URL` | `http://localhost:5000/api/v1` | Backend API base URL for Vite |

---

## Running Tests

### Backend Unit & API Integration Tests
```bash
cd backend
.\.venv\Scripts\python.exe -m pytest -v
```

### Frontend Production Build Check
```bash
cd frontend
npm run build
```

---

## API Documentation (v1)

All endpoints return a standardized envelope:
```json
{
  "success": true,
  "data": {},
  "metadata": {
    "run_id": "string",
    "mode": "live_synthetic_computation",
    "generated_at": "ISO-8601",
    "warnings": []
  },
  "errors": []
}
```

- `GET /api/v1/health` — API health & safety status (`auto_merge_disabled: true`)
- `GET /api/v1/datasets/samples` — Synthetic Hospital A/B/C cohorts, quality profile, exact-match benchmark
- `POST /api/v1/datasets/upload` — Validate and ingest synthetic CSV data
- `POST /api/v1/pipeline/preprocess` — Normalize synthetic demographic records
- `POST /api/v1/encoding/bloom-filter` — Generate field-isolated Bloom filter bit vectors
- `POST /api/v1/privacy/randomized-response` — Apply $\varepsilon$-DP bit-flipping
- `POST /api/v1/blocking/lsh` — Run private LSH blocking across Hospital A & B
- `POST /api/v1/similarity/calculate` — Compute Dice, Jaccard, Cosine, and Hamming metrics
- `POST /api/v1/models/train` — Train Baseline, Logistic Regression, Random Forest, and MLP models
- `GET /api/v1/models/{model_id}/metrics` — Fetch metrics & confusion matrix for a trained run
- `POST /api/v1/models/predict` — Score candidate pairs with confidence tier routing
- `POST /api/v1/explain/shap` — Compute real SHAP attributions + English/Tanglish explanations
- `GET /api/v1/review/queue` — Fetch masked human-verification lanes
- `POST /api/v1/review/decision` — Submit reviewer decision (`confirm_match`, `reject_match`, `flag_supervisor`)
- `POST /api/v1/review/break-glass` — Authorize 60s single-field synthetic reveal (`PIN: 1234`)
- `GET /api/v1/review/audit` — Retrieve non-sensitive audit log entries
- `POST /api/v1/analytics/aggregate` — Compute cohort analytics KPIs
- `GET /api/v1/export/csv` — Download CSV summary
- `GET /api/v1/export/pdf` — Download ReportLab PDF report
- `POST /api/v1/playground/run` — Execute full end-to-end synthetic pipeline

---

## Privacy & Model Limitations

- **Bloom Filters Are Not Encryption:** Unperturbed Bloom filters can leak frequency patterns. Salted HMAC hashing + DP noise mitigate exposure risk in this demonstration, but do not provide complete cryptographic security.
- **Differential Privacy Limitations:** Lower $\varepsilon$ increases bit-flip probability and degrades linkage accuracy; repeated queries consume cumulative privacy budget.
- **Model & SHAP Limitations:** Models are trained strictly on synthetic pairs and should not be treated as clinical benchmarks. SHAP explains model feature attributions on noisy bit vectors rather than real-world identity truth.

---

## Deployment Instructions

### GitHub Setup
```bash
git init
git add .
git commit -m "Initial PatientLink AI academic prototype"
git remote add origin <your-github-repo-url>
git push -u origin main
```

### Vercel Frontend Deployment
1. Import the GitHub repository in Vercel.
2. Root configuration is defined in `vercel.json` (builds `frontend/` and outputs `frontend/dist`).
3. Set `VITE_API_BASE_URL` in Vercel Project Environment Variables to your deployed Flask API URL (e.g., `https://your-flask-api.example.com/api/v1`).

### Python Backend Deployment (Render / Railway / Fly.io)
1. Deploy `backend/` with `pip install -r requirements.txt`.
2. Start command: `python app.py` (or `gunicorn -w 2 -b 0.0.0.0:$PORT app:app` on Linux hosts).
3. Configure `CORS_ORIGIN` to match your Vercel frontend URL.

---

## Academic-Use Disclaimer

This project is intended exclusively for academic coursework, research demonstrations, and privacy-preserving linkage education. It is not validated for real patient data or clinical workflows.
