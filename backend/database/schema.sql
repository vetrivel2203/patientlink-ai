-- PatientLink AI — SQLite Database Schema (Academic Synthetic Prototype)

CREATE TABLE IF NOT EXISTS hospitals (
    hospital_id TEXT PRIMARY KEY,
    hospital_name TEXT NOT NULL,
    created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS patients (
    patient_id TEXT PRIMARY KEY,
    hospital_id TEXT NOT NULL,
    name TEXT NOT NULL,
    date_of_birth TEXT NOT NULL,
    phone TEXT NOT NULL,
    address TEXT NOT NULL,
    is_synthetic INTEGER NOT NULL DEFAULT 1,
    ground_truth_entity_id TEXT,
    created_at TEXT NOT NULL,
    FOREIGN KEY (hospital_id) REFERENCES hospitals(hospital_id)
);

CREATE TABLE IF NOT EXISTS dataset_runs (
    run_id TEXT PRIMARY KEY,
    source_type TEXT NOT NULL,
    file_name TEXT,
    record_count INTEGER NOT NULL,
    created_at TEXT NOT NULL,
    status TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS encoding_runs (
    run_id TEXT PRIMARY KEY,
    patient_id TEXT NOT NULL,
    field_name TEXT NOT NULL,
    qgram_size INTEGER NOT NULL,
    bloom_filter_size INTEGER NOT NULL,
    hash_count INTEGER NOT NULL,
    bit_vector TEXT NOT NULL,
    created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS privacy_runs (
    run_id TEXT PRIMARY KEY,
    encoding_run_id TEXT NOT NULL,
    epsilon REAL NOT NULL,
    flip_probability REAL NOT NULL,
    original_vector TEXT NOT NULL,
    perturbed_vector TEXT NOT NULL,
    created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS lsh_buckets (
    bucket_id TEXT PRIMARY KEY,
    run_id TEXT NOT NULL,
    signature TEXT NOT NULL,
    member_count INTEGER NOT NULL,
    created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS candidate_pairs (
    pair_id TEXT PRIMARY KEY,
    run_id TEXT NOT NULL,
    record_a_id TEXT NOT NULL,
    record_b_id TEXT NOT NULL,
    bucket_id TEXT NOT NULL,
    created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS similarity_features (
    pair_id TEXT PRIMARY KEY,
    dice_name REAL NOT NULL,
    jaccard_name REAL NOT NULL,
    cosine_name REAL NOT NULL,
    hamming_name REAL NOT NULL,
    dice_dob REAL NOT NULL,
    jaccard_dob REAL NOT NULL,
    cosine_dob REAL NOT NULL,
    hamming_dob REAL NOT NULL,
    dice_phone REAL NOT NULL,
    jaccard_phone REAL NOT NULL,
    cosine_phone REAL NOT NULL,
    hamming_phone REAL NOT NULL,
    dice_address REAL NOT NULL,
    jaccard_address REAL NOT NULL,
    cosine_address REAL NOT NULL,
    hamming_address REAL NOT NULL,
    aggregate_features TEXT NOT NULL,
    created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS model_runs (
    model_run_id TEXT PRIMARY KEY,
    model_type TEXT NOT NULL,
    training_config TEXT NOT NULL,
    metrics TEXT NOT NULL,
    confusion_matrix TEXT NOT NULL,
    created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS predictions (
    prediction_id TEXT PRIMARY KEY,
    pair_id TEXT NOT NULL,
    model_run_id TEXT NOT NULL,
    probability REAL NOT NULL,
    predicted_label INTEGER NOT NULL,
    confidence_tier TEXT NOT NULL,
    created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS shap_explanations (
    explanation_id TEXT PRIMARY KEY,
    prediction_id TEXT NOT NULL,
    feature_name TEXT NOT NULL,
    shap_value REAL NOT NULL,
    contribution_direction TEXT NOT NULL,
    created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS review_decisions (
    review_id TEXT PRIMARY KEY,
    prediction_id TEXT NOT NULL,
    reviewer_role TEXT NOT NULL,
    decision TEXT NOT NULL,
    feedback_label INTEGER,
    created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS audit_logs (
    audit_id TEXT PRIMARY KEY,
    pair_id TEXT NOT NULL,
    reviewer_role TEXT NOT NULL,
    field_category TEXT NOT NULL,
    action TEXT NOT NULL,
    timestamp TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS analytics_snapshots (
    snapshot_id TEXT PRIMARY KEY,
    run_id TEXT NOT NULL,
    total_records INTEGER NOT NULL,
    potential_duplicate_pairs INTEGER NOT NULL,
    unique_record_estimate INTEGER NOT NULL,
    duplicate_percentage REAL NOT NULL,
    privacy_budget_impact REAL NOT NULL,
    created_at TEXT NOT NULL
);
