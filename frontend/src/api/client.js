import axios from 'axios';

const API_BASE = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api/v1';

export const api = axios.create({
  baseURL: API_BASE,
  timeout: 30000,
  headers: {
    'Content-Type': 'application/json',
  },
});

export function extractErrorMessage(err) {
  const apiErrors = err?.response?.data?.errors;
  if (Array.isArray(apiErrors) && apiErrors.length > 0) {
    return apiErrors.join(' ');
  }
  return err?.message || 'Unexpected API communication error.';
}

export const patientLinkApi = {
  getHealth: () => api.get('/health').then((r) => r.data),
  getSampleDatasets: () => api.get('/datasets/samples').then((r) => r.data),
  uploadDatasetCsv: (csvText, fileName) =>
    api.post('/datasets/upload', { csv_text: csvText, file_name: fileName }).then((r) => r.data),
  preprocessRecords: (records) => api.post('/pipeline/preprocess', { records }).then((r) => r.data),
  encodeBloomFilter: (payload) => api.post('/encoding/bloom-filter', payload).then((r) => r.data),
  applyRandomizedResponse: (payload) =>
    api.post('/privacy/randomized-response', payload).then((r) => r.data),
  runLshBlocking: (payload) => api.post('/blocking/lsh', payload).then((r) => r.data),
  calculateSimilarity: (payload) => api.post('/similarity/calculate', payload).then((r) => r.data),
  trainModels: (payload) => api.post('/models/train', payload).then((r) => r.data),
  getModelMetrics: (modelId) => api.get(`/models/${modelId}/metrics`).then((r) => r.data),
  predictModels: (payload) => api.post('/models/predict', payload).then((r) => r.data),
  explainShap: (payload) => api.post('/explain/shap', payload).then((r) => r.data),
  getReviewQueue: () => api.get('/review/queue').then((r) => r.data),
  submitReviewDecision: (payload) => api.post('/review/decision', payload).then((r) => r.data),
  requestBreakGlass: (payload) => api.post('/review/break-glass', payload).then((r) => r.data),
  getAuditLogs: () => api.get('/review/audit').then((r) => r.data),
  aggregateAnalytics: (payload) => api.post('/analytics/aggregate', payload).then((r) => r.data),
  runPlayground: (payload) => api.post('/playground/run', payload).then((r) => r.data),
  exportCsvUrl: (epsilon = 2.0) => `${API_BASE}/export/csv?epsilon=${encodeURIComponent(epsilon)}`,
  exportPdfUrl: (epsilon = 2.0) => `${API_BASE}/export/pdf?epsilon=${encodeURIComponent(epsilon)}`,
};
