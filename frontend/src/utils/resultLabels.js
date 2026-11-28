export const RESULT_LABELS = {
  SIMULATED_ILLUSTRATION: {
    text: 'SIMULATED ILLUSTRATION',
    description: 'Scripted cinematic visual value; not an experimental benchmark.',
    className: 'bg-amber-500/15 text-amber-300 border-amber-400/30',
  },
  LIVE_SYNTHETIC_COMPUTATION: {
    text: 'LIVE SYNTHETIC COMPUTATION',
    description: 'Calculated live on loaded synthetic demonstration records.',
    className: 'bg-cyan-500/15 text-cyan-300 border-cyan-400/30',
  },
  TRAINED_EXPERIMENT: {
    text: 'TRAINED EXPERIMENT',
    description: 'Produced by a real scikit-learn / SHAP run with fixed seed 42.',
    className: 'bg-emerald-500/15 text-emerald-300 border-emerald-400/30',
  },
  PROJECTED_ESTIMATE: {
    text: 'PROJECTED ESTIMATE',
    description: 'Estimate derived from assumptions or privacy-budget formulas.',
    className: 'bg-purple-500/15 text-purple-300 border-purple-400/30',
  },
};
