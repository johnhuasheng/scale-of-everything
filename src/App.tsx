import React, { useEffect } from 'react';
import { BookOpen, Compass, Film, Scale } from 'lucide-react';
import { useScaleStore } from './store/useScaleStore';
import { ScaleStageCanvas } from './components/three/ScaleStageCanvas';
import { TopHeaderBar } from './components/ui/TopHeaderBar';
import { LeftKnowledgePanel } from './components/ui/LeftKnowledgePanel';
import { RightQuickNavPanel } from './components/ui/RightQuickNavPanel';
import { BottomScaleTimeline } from './components/ui/BottomScaleTimeline';
import { ComparisonLabOverlay } from './components/ui/ComparisonLabOverlay';
import { DocumentaryCruiseOverlay } from './components/ui/DocumentaryCruiseOverlay';
import {
  CaptureAndShareModal,
  EncyclopediaModal,
  OnboardingHintPill,
  PurePhotographyRestorePill,
} from './components/ui/EncyclopediaAndShareModals';
import { loadSavedCustomTours } from './services/cacheDb';
import { DocumentaryTour } from './types/science';
import { getEntityById } from './data/scienceDatabase';
import { scaleEngine } from './engine/scaleEngine';

export const App: React.FC = () => {
  const activeMode = useScaleStore((s) => s.activeMode);
  const activeTour = useScaleStore((s) => s.activeTour);
  const uiHidden = useScaleStore((s) => s.uiHidden);
  const language = useScaleStore((s) => s.language);

  const setActiveMode = useScaleStore((s) => s.setActiveMode);
  const setEncyclopediaOpen = useScaleStore((s) => s.setEncyclopediaOpen);

  // Hydrate URL scene parameters & persisted custom tours on mount
  useEffect(() => {
    const state = useScaleStore.getState();
    const params = new URLSearchParams(window.location.search);

    const langParam = params.get('lang');
    if (langParam === 'en' || langParam === 'zh') {
      state.setLanguage(langParam);
    }

    const entityParam = params.get('entity');
    const scaleParam = params.get('scale');

    if (entityParam && getEntityById(entityParam)) {
      state.focusOnEntity(entityParam);
      const ent = getEntityById(entityParam)!;
      scaleEngine.currentLogScale = ent.logScale;
    }

    if (scaleParam) {
      const parsed = parseFloat(scaleParam);
      if (Number.isFinite(parsed)) {
        state.setTargetLogScale(parsed, !entityParam);
        scaleEngine.currentLogScale = parsed;
        state.syncLogScaleFromEngine(parsed);
      }
    }

    const modeParam = params.get('mode');
    if (modeParam === 'compare' || modeParam === 'tour' || modeParam === 'explore') {
      state.setActiveMode(modeParam);
    }

    void loadSavedCustomTours<DocumentaryTour[]>([]).then((saved) => {
      saved.forEach((t) => useScaleStore.getState().saveCustomTour(t));
    });
  }, []);

  // Global keyboard shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

      const st = useScaleStore.getState();
      if (e.key === 'h' || e.key === 'H') {
        st.setUiHidden(!st.uiHidden);
      } else if (e.key === 'Escape') {
        if (st.uiHidden) st.setUiHidden(false);
        else if (st.shareModalOpen) st.setShareModalOpen(false);
        else if (st.encyclopediaOpen) st.setEncyclopediaOpen(false);
        else if (st.activeMode === 'tour') st.exitTour();
      } else if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') {
        st.addScrollDelta(-0.35);
      } else if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') {
        st.addScrollDelta(0.35);
      } else if (e.key === ' ' && st.activeMode === 'tour' && st.activeTour) {
        e.preventDefault();
        st.pauseResumeTour();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const zh = language === 'zh';
  const inActiveTourPlayback = activeMode === 'tour' && Boolean(activeTour);

  return (
    <main className="relative w-screen h-screen overflow-hidden bg-[#03060c] select-none">
      {/* Central Fullscreen 3D Logarithmic Universe Stage */}
      <ScaleStageCanvas />

      {/* Framing Guides & UI Restore Pill */}
      <PurePhotographyRestorePill />

      {/* Standard Museum Exploration UI (Hidden in Pure Photography Mode or Active Cruise Playback) */}
      {!uiHidden && !inActiveTourPlayback && (
        <>
          <TopHeaderBar />

          {/* Compact Mobile Mode Bar (< lg) */}
          <div className="fixed top-16 left-3 right-3 z-20 flex lg:hidden justify-center pointer-events-none">
            <div className="museum-glass rounded-xl p-1 flex items-center gap-1 pointer-events-auto">
              <button
                type="button"
                onClick={() => setActiveMode('explore')}
                className={`px-2.5 py-1 rounded-lg text-[11px] flex items-center gap-1 ${
                  activeMode === 'explore' ? 'bg-sky-500/25 text-sky-200' : 'text-slate-300'
                }`}
              >
                <Compass className="w-3 h-3" />
                {zh ? '探索' : 'Explore'}
              </button>
              <button
                type="button"
                onClick={() => setActiveMode('compare')}
                className={`px-2.5 py-1 rounded-lg text-[11px] flex items-center gap-1 ${
                  activeMode === 'compare' ? 'bg-amber-500/25 text-amber-200' : 'text-slate-300'
                }`}
              >
                <Scale className="w-3 h-3" />
                {zh ? '比较' : 'Compare'}
              </button>
              <button
                type="button"
                onClick={() => setActiveMode('tour')}
                className={`px-2.5 py-1 rounded-lg text-[11px] flex items-center gap-1 ${
                  activeMode === 'tour' ? 'bg-purple-500/25 text-purple-200' : 'text-slate-300'
                }`}
              >
                <Film className="w-3 h-3" />
                {zh ? '巡航' : 'Cruise'}
              </button>
              <button
                type="button"
                onClick={() => setEncyclopediaOpen(true)}
                className="px-2.5 py-1 rounded-lg text-[11px] flex items-center gap-1 text-slate-300"
              >
                <BookOpen className="w-3 h-3" />
                {zh ? '数据库' : 'DB'}
              </button>
            </div>
          </div>

          {activeMode === 'explore' && (
            <>
              <OnboardingHintPill />
              <LeftKnowledgePanel />
              <RightQuickNavPanel />
              <BottomScaleTimeline />
            </>
          )}
        </>
      )}

      {/* Universal Size Comparison Laboratory */}
      {!uiHidden && activeMode === 'compare' && <ComparisonLabOverlay />}

      {/* Immersive Documentary Auto-Cruise Mode */}
      {!uiHidden && activeMode === 'tour' && <DocumentaryCruiseOverlay />}

      {/* Modals */}
      <EncyclopediaModal />
      <CaptureAndShareModal />
    </main>
  );
};

export default App;
