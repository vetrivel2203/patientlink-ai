import React, { useState } from 'react';
import {
  Activity,
  BarChart3,
  Binary,
  BookOpen,
  CheckCircle2,
  Database,
  Film,
  GitBranch,
  Info,
  Layers,
  Menu,
  Network,
  PlayCircle,
  Shield,
  Sparkles,
  UserCheck,
  X,
} from 'lucide-react';
import { NAV_ITEMS, useApp } from '../../context/AppContext';
import { ResultBadge } from './ResultBadge';

const ICONS = {
  overview: BookOpen,
  presentation: Film,
  workflow: GitBranch,
  datasets: Database,
  bloom: Binary,
  privacy: Shield,
  lsh: Network,
  models: Layers,
  shap: Sparkles,
  review: UserCheck,
  analytics: BarChart3,
  playground: PlayCircle,
  about: Info,
};

export function AppShell({ children }) {
  const {
    activeRoute,
    navigate,
    userMode,
    language,
    setLanguage,
    backendHealth,
    inspectorContext,
    toast,
  } = useApp();
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  const groups = ['Core', 'Labs', 'Governance'];

  const renderNavContent = () => (
    <nav aria-label="Primary modules" className="flex-1 space-y-5 overflow-y-auto px-3 py-4">
      {groups.map((group) => (
        <div key={group}>
          <p className="mb-1.5 px-2.5 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
            {group}
          </p>
          <ul className="space-y-1">
            {NAV_ITEMS.filter((item) => item.group === group).map((item) => {
              const Icon = ICONS[item.id] || Activity;
              const isActive = activeRoute === item.id;
              return (
                <li key={item.id}>
                  <button
                    type="button"
                    onClick={() => {
                      navigate(item.id);
                      setMobileNavOpen(false);
                    }}
                    aria-current={isActive ? 'page' : undefined}
                    className={`flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-sm font-medium transition-colors ${
                      isActive
                        ? 'bg-cyan-500/15 text-cyan-200 ring-1 ring-cyan-400/30'
                        : 'text-slate-300 hover:bg-slate-800/70 hover:text-white'
                    }`}
                  >
                    <Icon className={`h-4 w-4 shrink-0 ${isActive ? 'text-cyan-400' : 'text-slate-400'}`} aria-hidden="true" />
                    <span className="truncate">{item.label}</span>
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </nav>
  );

  return (
    <div className="min-h-screen bg-[#0B1120] text-slate-100 research-grid-bg flex flex-col">
      <a
        href="#main-stage"
        className="visually-hidden fixed left-3 top-3 z-50 rounded-lg bg-cyan-500 px-3 py-2 text-sm font-semibold text-slate-950"
      >
        Skip to main content
      </a>

      {/* Top Application Bar */}
      <header className="sticky top-0 z-30 border-b border-slate-800/80 bg-[#0B1120]/85 backdrop-blur-xl">
        <div className="flex h-14 items-center justify-between gap-3 px-4">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileNavOpen((v) => !v)}
              className="rounded-lg border border-slate-700/80 p-1.5 text-slate-300 hover:bg-slate-800 lg:hidden"
              aria-label={mobileNavOpen ? 'Close navigation menu' : 'Open navigation menu'}
              aria-expanded={mobileNavOpen}
            >
              {mobileNavOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
            <div className="flex items-center gap-2.5">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-cyan-400 to-emerald-400 text-slate-950 shadow-lg shadow-cyan-500/20">
                <Shield className="h-4 w-4" aria-hidden="true" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-sm font-bold tracking-tight text-white sm:text-base">
                    PatientLink AI
                  </span>
                  <span className="hidden rounded border border-cyan-500/30 bg-cyan-500/10 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-cyan-300 sm:inline-block">
                    Academic Prototype
                  </span>
                </div>
                <p className="hidden text-[11px] text-slate-400 md:block">
                  Explainable &amp; Differentially Private Patient Record Linkage (Synthetic Only)
                </p>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-3">
            {/* Mode switcher pills */}
            <div className="hidden rounded-lg border border-slate-800 bg-slate-900/80 p-0.5 md:flex" role="group" aria-label="User modes">
              {[
                { id: 'presentation', label: 'Presentation', target: 'presentation' },
                { id: 'explorer', label: 'Explorer', target: activeRoute === 'presentation' || activeRoute === 'playground' ? 'overview' : activeRoute },
                { id: 'playground', label: 'Playground', target: 'playground' },
              ].map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => navigate(m.target)}
                  aria-pressed={userMode === m.id}
                  className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${
                    userMode === m.id
                      ? 'bg-cyan-500/20 text-cyan-200'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>

            {/* Language toggle: English / Tanglish */}
            <button
              type="button"
              onClick={() => setLanguage(language === 'en' ? 'tanglish' : 'en')}
              className="rounded-lg border border-slate-700/80 bg-slate-900/70 px-2.5 py-1 text-xs font-medium text-slate-200 hover:border-cyan-500/40"
              aria-label="Toggle explanation language between Simple English and Tanglish"
            >
              {language === 'en' ? 'Lang: English' : 'Lang: Tanglish'}
            </button>

            {/* Backend connectivity badge */}
            <div
              className={`flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium ${
                backendHealth.connected
                  ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300'
                  : 'border-amber-500/30 bg-amber-500/10 text-amber-300'
              }`}
            >
              <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">
                {backendHealth.checking ? 'Checking API...' : backendHealth.connected ? 'Flask API Live' : 'API Offline'}
              </span>
            </div>
          </div>
        </div>
      </header>

      <div className="flex flex-1 overflow-hidden">
        {/* Desktop Sidebar */}
        <aside className="hidden w-60 shrink-0 flex-col border-r border-slate-800/80 bg-[#0D1526]/90 lg:flex">
          {renderNavContent()}
          <div className="border-t border-slate-800/80 p-3 text-[11px] text-slate-400">
            <p className="font-semibold text-amber-300">Safety Policy Active</p>
            <p className="mt-0.5">No auto-merging. Human verification required for all links.</p>
          </div>
        </aside>

        {/* Mobile Nav Drawer */}
        {mobileNavOpen && (
          <div className="fixed inset-0 z-40 flex lg:hidden">
            <div className="w-64 bg-[#0D1526] border-r border-slate-800 flex flex-col">
              {renderNavContent()}
            </div>
            <button
              type="button"
              aria-label="Dismiss navigation overlay"
              className="flex-1 bg-black/60"
              onClick={() => setMobileNavOpen(false)}
            />
          </div>
        )}

        {/* Main Stage */}
        <main id="main-stage" tabIndex={-1} className="flex-1 overflow-y-auto p-4 sm:p-6">
          <div className="mx-auto max-w-6xl space-y-6">{children}</div>
        </main>

        {/* Right Contextual Inspector Panel (desktop xl) */}
        <aside
          aria-label="Contextual research inspector"
          className="hidden w-72 shrink-0 flex-col gap-4 border-l border-slate-800/80 bg-[#0D1526]/75 p-4 xl:flex"
        >
          <div className="glass-subtle rounded-xl p-3.5 space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                Context Inspector
              </span>
            </div>
            <h2 className="text-sm font-semibold text-white">{inspectorContext.title}</h2>
            <ResultBadge type={inspectorContext.modeLabel || 'LIVE_SYNTHETIC_COMPUTATION'} />
            <ul className="space-y-1.5 pt-1 text-xs text-slate-300">
              {(inspectorContext.notes || []).map((note, idx) => (
                <li key={idx} className="flex items-start gap-2">
                  <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-cyan-400" />
                  <span>{note}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="glass-subtle rounded-xl p-3.5 space-y-2 text-xs">
            <h3 className="font-semibold text-slate-200">Honest Results Policy</h3>
            <p className="text-slate-400 leading-relaxed">
              Every metric distinguishes between scripted cinematic visuals, live synthetic math,
              seeded ML training runs, and projected privacy-utility estimates.
            </p>
          </div>

          <div className="glass-subtle rounded-xl border-rose-500/20 p-3.5 space-y-1.5 text-xs">
            <h3 className="font-semibold text-rose-300">Zero Auto-Merge Policy</h3>
            <p className="text-slate-400 leading-relaxed">
              PatientLink AI never automatically merges patient records. Even high-confidence matches
              require authorized human review.
            </p>
          </div>
        </aside>
      </div>

      {/* Polite Toast Live Region */}
      <div aria-live="polite" className="pointer-events-none fixed bottom-20 right-4 z-50">
        {toast && (
          <div
            className={`pointer-events-auto rounded-xl border px-4 py-2.5 text-sm font-medium shadow-2xl backdrop-blur-xl ${
              toast.tone === 'error'
                ? 'border-rose-500/40 bg-rose-950/90 text-rose-100'
                : toast.tone === 'success'
                  ? 'border-emerald-500/40 bg-emerald-950/90 text-emerald-100'
                  : 'border-cyan-500/40 bg-slate-900/95 text-cyan-100'
            }`}
          >
            {toast.message}
          </div>
        )}
      </div>
    </div>
  );
}
