import React, { createContext, useContext, useEffect, useState } from 'react';
import { patientLinkApi } from '../api/client';

const AppContext = createContext(null);

export const NAV_ITEMS = [
  { id: 'overview', label: 'Overview', group: 'Core' },
  { id: 'presentation', label: 'Cinematic Explainer', group: 'Core' },
  { id: 'workflow', label: 'Workflow Explorer', group: 'Core' },
  { id: 'datasets', label: 'Dataset Explorer', group: 'Labs' },
  { id: 'bloom', label: 'Bloom Filter Lab', group: 'Labs' },
  { id: 'privacy', label: 'Differential Privacy Lab', group: 'Labs' },
  { id: 'lsh', label: 'LSH & Similarity', group: 'Labs' },
  { id: 'models', label: 'ML Model Lab', group: 'Labs' },
  { id: 'shap', label: 'SHAP Explainability', group: 'Labs' },
  { id: 'review', label: 'Human Verification', group: 'Governance' },
  { id: 'analytics', label: 'Analytics', group: 'Governance' },
  { id: 'playground', label: 'Demo Playground', group: 'Governance' },
  { id: 'about', label: 'About & Limitations', group: 'Governance' },
];

export function AppProvider({ children }) {
  const [activeRoute, setActiveRoute] = useState('overview');
  const [userMode, setUserMode] = useState('explorer'); // 'presentation' | 'explorer' | 'playground'
  const [language, setLanguage] = useState('en'); // 'en' | 'tanglish'
  const [epsilon, setEpsilon] = useState(2.0);
  const [latestModelRunId, setLatestModelRunId] = useState(null);
  const [backendHealth, setBackendHealth] = useState({ connected: false, checking: true });
  const [inspectorContext, setInspectorContext] = useState({
    title: 'Research Safety Guardrails',
    modeLabel: 'LIVE SYNTHETIC COMPUTATION',
    notes: [
      '100% synthetic hospital datasets only.',
      'No records are ever merged automatically.',
      'High-confidence matches route to human approval.',
    ],
  });
  const [toast, setToast] = useState(null);

  useEffect(() => {
    let mounted = true;
    patientLinkApi
      .getHealth()
      .then((res) => {
        if (mounted) {
          setBackendHealth({ connected: Boolean(res?.success), checking: false, data: res?.data });
        }
      })
      .catch(() => {
        if (mounted) {
          setBackendHealth({ connected: false, checking: false });
        }
      });
    return () => {
      mounted = false;
    };
  }, []);

  const showToast = (message, tone = 'info') => {
    setToast({ id: Date.now(), message, tone });
    setTimeout(() => {
      setToast((curr) => (curr && Date.now() - curr.id >= 3800 ? null : curr));
    }, 4000);
  };

  const navigate = (routeId) => {
    setActiveRoute(routeId);
    if (routeId === 'presentation') setUserMode('presentation');
    else if (routeId === 'playground') setUserMode('playground');
    else setUserMode('explorer');
  };

  return (
    <AppContext.Provider
      value={{
        activeRoute,
        navigate,
        userMode,
        setUserMode,
        language,
        setLanguage,
        epsilon,
        setEpsilon,
        latestModelRunId,
        setLatestModelRunId,
        backendHealth,
        inspectorContext,
        setInspectorContext,
        toast,
        showToast,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
