import React, { useEffect, useState } from 'react';
import { Pause, Play, SkipBack, SkipForward, SlidersHorizontal, Subtitles } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { SCENES_META } from './scenesData';
import { SceneRenderer } from './SceneRenderer';

export function PresentationPlayer() {
  const { language, setLanguage, setInspectorContext } = useApp();
  const [sceneIdx, setSceneIdx] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isDemoPaused, setIsDemoPaused] = useState(true);
  const [speed, setSpeed] = useState(1); // 1 or 1.5
  const [elapsedSec, setElapsedSec] = useState(0);

  const currentScene = SCENES_META[sceneIdx];

  useEffect(() => {
    setInspectorContext({
      title: `${currentScene.chapter}: ${currentScene.title}`,
      modeLabel: isDemoPaused ? 'LIVE_SYNTHETIC_COMPUTATION' : 'SIMULATED_ILLUSTRATION',
      notes: [
        currentScene.subtitle,
        isDemoPaused
          ? 'Live Demo Pause active: interact directly with scene widgets.'
          : 'Auto-advancing presentation narration.',
        'All records are synthetic; no automatic merging occurs.',
      ],
    });
  }, [currentScene, isDemoPaused, setInspectorContext]);

  useEffect(() => {
    if (!isPlaying || isDemoPaused) return;
    const intervalMs = Math.round(1000 / speed);
    const timer = setInterval(() => {
      setElapsedSec((prev) => {
        if (prev + 1 >= currentScene.durationSec) {
          if (sceneIdx < SCENES_META.length - 1) {
            setSceneIdx((i) => i + 1);
            return 0;
          }
          setIsPlaying(false);
          return currentScene.durationSec;
        }
        return prev + 1;
      });
    }, intervalMs);
    return () => clearInterval(timer);
  }, [isPlaying, isDemoPaused, speed, sceneIdx, currentScene.durationSec]);

  const goToScene = (idx) => {
    setSceneIdx(idx);
    setElapsedSec(0);
  };

  const progressPct = Math.min(100, (elapsedSec / currentScene.durationSec) * 100);

  return (
    <div className="space-y-4 pb-24">
      {/* Chapter Header */}
      <div className="glass-panel rounded-2xl p-5 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="text-xs font-semibold uppercase tracking-widest text-cyan-400">
              {currentScene.chapter} of 8 — {currentScene.subtitle}
            </p>
            <h1 className="text-xl sm:text-2xl font-bold text-white mt-0.5">{currentScene.title}</h1>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setIsDemoPaused((v) => !v);
                if (!isDemoPaused) setIsPlaying(false);
              }}
              aria-pressed={isDemoPaused}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors ${
                isDemoPaused
                  ? 'border-cyan-400/50 bg-cyan-500/20 text-cyan-200'
                  : 'border-slate-700 bg-slate-900 text-slate-300 hover:text-white'
              }`}
            >
              <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
              {isDemoPaused ? 'Live Demo Pause: ON' : 'Live Demo Pause: OFF'}
            </button>
          </div>
        </div>

        {/* Active Scene Stage */}
        <SceneRenderer sceneId={currentScene.id} isDemoPaused={isDemoPaused} />

        {/* Synchronized Narration Caption Box */}
        <div className="rounded-xl border border-slate-700/80 bg-slate-950/80 p-3.5 space-y-2">
          <div className="flex items-center justify-between text-xs">
            <span className="inline-flex items-center gap-1.5 font-semibold text-cyan-300">
              <Subtitles className="h-4 w-4" aria-hidden="true" />
              Narration Caption ({language === 'en' ? 'Simple English' : 'Tanglish'})
            </span>
            <button
              type="button"
              onClick={() => setLanguage(language === 'en' ? 'tanglish' : 'en')}
              className="text-cyan-300 hover:underline"
            >
              Switch to {language === 'en' ? 'Tanglish' : 'English'}
            </button>
          </div>
          <p className="text-sm sm:text-base leading-relaxed text-slate-100">
            {language === 'en' ? currentScene.captionEn : currentScene.captionTanglish}
          </p>
        </div>
      </div>

      {/* Bottom Video-Control Bar */}
      <section
        aria-label="Presentation playback controls"
        className="glass-panel rounded-2xl p-3.5 space-y-3"
      >
        {/* 8-chapter clickable timeline scrubber */}
        <div className="grid grid-cols-4 sm:grid-cols-8 gap-1.5">
          {SCENES_META.map((sc, idx) => {
            const active = idx === sceneIdx;
            return (
              <button
                key={sc.id}
                type="button"
                onClick={() => goToScene(idx)}
                className={`rounded-lg border px-2 py-1.5 text-left text-[11px] transition-colors ${
                  active
                    ? 'border-cyan-400 bg-cyan-500/20 text-white font-semibold'
                    : 'border-slate-800 bg-slate-900/60 text-slate-400 hover:text-slate-200'
                }`}
              >
                <div className="truncate">Ch {sc.id}</div>
                <div className="truncate text-[10px] opacity-80">{sc.title}</div>
              </button>
            );
          })}
        </div>

        {/* Scrubber Progress Bar */}
        <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
          <div
            className="h-full bg-gradient-to-r from-cyan-400 to-emerald-400 transition-all"
            style={{ width: `${progressPct}%` }}
          />
        </div>

        {/* Play / Pause / Prev / Next / Speed */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => goToScene(Math.max(0, sceneIdx - 1))}
              disabled={sceneIdx === 0}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-700 px-3 py-1.5 text-xs font-medium text-slate-200 hover:bg-slate-800 disabled:opacity-40"
            >
              <SkipBack className="h-3.5 w-3.5" aria-hidden="true" />
              Prev
            </button>
            <button
              type="button"
              onClick={() => {
                if (!isPlaying) setIsDemoPaused(false);
                setIsPlaying((p) => !p);
              }}
              className="inline-flex items-center gap-1.5 rounded-lg bg-cyan-500 px-4 py-1.5 text-xs font-semibold text-slate-950 hover:bg-cyan-400"
            >
              {isPlaying && !isDemoPaused ? (
                <>
                  <Pause className="h-3.5 w-3.5" aria-hidden="true" /> Pause
                </>
              ) : (
                <>
                  <Play className="h-3.5 w-3.5" aria-hidden="true" /> Play Story
                </>
              )}
            </button>
            <button
              type="button"
              onClick={() => goToScene(Math.min(SCENES_META.length - 1, sceneIdx + 1))}
              disabled={sceneIdx === SCENES_META.length - 1}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-700 px-3 py-1.5 text-xs font-medium text-slate-200 hover:bg-slate-800 disabled:opacity-40"
            >
              Next
              <SkipForward className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>

          <div className="flex items-center gap-2 text-xs">
            <span className="text-slate-400 font-mono">
              {elapsedSec}s / {currentScene.durationSec}s
            </span>
            <button
              type="button"
              onClick={() => setSpeed((s) => (s === 1 ? 1.5 : 1))}
              className="rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1 font-mono font-semibold text-cyan-300 hover:border-cyan-400/50"
            >
              {speed}x
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}
