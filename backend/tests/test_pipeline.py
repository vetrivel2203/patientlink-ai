"""Automated unit and API integration tests for PatientLink AI."""

import sys
from pathlib import Path
import pytest

BACKEND_ROOT = Path(__file__).resolve().parents[1]
if str(BACKEND_ROOT) not in sys.path:
    sys.path.insert(0, str(BACKEND_ROOT))

from app import create_app
from services.encoding_service import encode_field_bloom_filter, soundex
from services.privacy_service import apply_randomized_response
from services.similarity_service import dice_similarity, jaccard_similarity, cosine_similarity


@pytest.fixture()
def client(tmp_path, monkeypatch):
    db_file = tmp_path / "test_patientlink.db"
    monkeypatch.setenv("DATABASE_PATH", str(db_file))
    import config
    config.Config.DATABASE_PATH = str(db_file)
    app = create_app()
    app.config["TESTING"] = True
    return app.test_client()


def test_bloom_filter_and_phonetic():
    assert soundex("Anitha") == soundex("Anita")
    bf_a = encode_field_bloom_filter("name", "Anitha Kumar")
    bf_b = encode_field_bloom_filter("name", "Anita Kumar")
    assert len(bf_a["bit_vector"]) == 64
    assert dice_similarity(bf_a["bit_vector"], bf_b["bit_vector"]) > 0.75
    assert jaccard_similarity(bf_a["bit_vector"], bf_b["bit_vector"]) > 0.60
    assert cosine_similarity(bf_a["bit_vector"], bf_b["bit_vector"]) > 0.75


def test_differential_privacy_flip_behavior():
    bf = encode_field_bloom_filter("name", "Anitha Kumar")["bit_vector"]
    low_eps = apply_randomized_response(bf, epsilon=0.5, seed=42)
    high_eps = apply_randomized_response(bf, epsilon=6.0, seed=42)
    assert low_eps["observed_flip_rate"] > high_eps["observed_flip_rate"]


def test_api_health_and_datasets(client):
    res = client.get("/api/v1/health")
    assert res.status_code == 200
    body = res.get_json()
    assert body["success"] is True
    assert body["data"]["auto_merge_disabled"] is True

    ds = client.get("/api/v1/datasets/samples")
    assert ds.status_code == 200
    ds_body = ds.get_json()
    assert ds_body["data"]["total_records"] >= 40
    assert ds_body["data"]["exact_match_failure_demo"]["missed_true_duplicates"] > 0


def test_api_models_shap_review_and_playground(client):
    train_res = client.post("/api/v1/models/train", json={"model_types": ["logistic_regression", "random_forest"], "epsilon": 2.0})
    assert train_res.status_code == 200
    train_data = train_res.get_json()["data"]
    assert len(train_data["models"]) == 2
    model_id = train_data["models"][1]["model_run_id"]

    metrics_res = client.get(f"/api/v1/models/{model_id}/metrics")
    assert metrics_res.status_code == 200

    shap_res = client.post("/api/v1/explain/shap", json={"model_run_id": model_id, "epsilon": 2.0})
    assert shap_res.status_code == 200
    shap_data = shap_res.get_json()["data"]
    assert len(shap_data["field_contributions"]) == 4
    assert "tanglish_explanation" in shap_data

    # Break-glass wrong PIN rejected
    bad_bg = client.post("/api/v1/review/break-glass", json={"pair_id": "H1-104__H2-892", "field_category": "name", "supervisor_pin": "0000"})
    assert bad_bg.status_code == 403

    # Break-glass demo PIN 1234 succeeds and logs non-sensitive audit entry
    ok_bg = client.post("/api/v1/review/break-glass", json={"pair_id": "H1-104__H2-892", "field_category": "name", "supervisor_pin": "1234"})
    assert ok_bg.status_code == 200
    assert ok_bg.get_json()["data"]["ttl_seconds"] == 60

    audit_res = client.get("/api/v1/review/audit")
    assert audit_res.status_code == 200
    logs = audit_res.get_json()["data"]["logs"]
    assert len(logs) >= 1
    assert "Anitha" not in str(logs)

    play_res = client.post("/api/v1/playground/run", json={"epsilon": 2.0, "model_type": "random_forest"})
    assert play_res.status_code == 200
    play_data = play_res.get_json()["data"]
    assert play_data["stages"]["11_12_human_review"]["auto_merged_count"] == 0

    csv_res = client.get("/api/v1/export/csv?epsilon=2.0")
    assert csv_res.status_code == 200
    assert b"PatientLink AI" in csv_res.data

    pdf_res = client.get("/api/v1/export/pdf?epsilon=2.0")
    assert pdf_res.status_code == 200
    assert pdf_res.data.startswith(b"%PDF")
