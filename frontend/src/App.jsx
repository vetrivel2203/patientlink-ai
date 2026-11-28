import React from 'react';
import { MotionConfig } from 'framer-motion';
import { AppProvider, useApp } from './context/AppContext';
import { AppShell } from './components/layout/AppShell';
import { PresentationPlayer } from './components/presentation/PresentationPlayer';
import { WorkflowExplorer } from './components/workflow/WorkflowExplorer';
import { DatasetExplorer } from './components/labs/DatasetExplorer';
import { BloomFilterLab } from './components/labs/BloomFilterLab';
import { PrivacyLab } from './components/labs/PrivacyLab';
import { LSHSimilarityLab } from './components/labs/LSHSimilarityLab';
import { ModelLab } from './components/labs/ModelLab';
import { ShapLab } from './components/labs/ShapLab';
import { ReviewConsole } from './components/review/ReviewConsole';
import { AnalyticsDashboard } from './components/analytics/AnalyticsDashboard';
import { OverviewPage } from './pages/OverviewPage';
import { DemoPlayground } from './pages/DemoPlayground';
import { AboutLimitationsPage } from './pages/AboutLimitationsPage';

function ActiveView() {
  const { activeRoute } = useApp();

  switch (activeRoute) {
    case 'presentation':
      return <PresentationPlayer />;
    case 'workflow':
      return <WorkflowExplorer />;
    case 'datasets':
      return <DatasetExplorer />;
    case 'bloom':
      return <BloomFilterLab />;
    case 'privacy':
      return <PrivacyLab />;
    case 'lsh':
      return <LSHSimilarityLab />;
    case 'models':
      return <ModelLab />;
    case 'shap':
      return <ShapLab />;
    case 'review':
      return <ReviewConsole />;
    case 'analytics':
      return <AnalyticsDashboard />;
    case 'playground':
      return <DemoPlayground />;
    case 'about':
      return <AboutLimitationsPage />;
    case 'overview':
    default:
      return <OverviewPage />;
  }
}

export default function App() {
  return (
    <MotionConfig reducedMotion="user">
      <AppProvider>
        <AppShell>
          <ActiveView />
        </AppShell>
      </AppProvider>
    </MotionConfig>
  );
}
