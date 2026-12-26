import { create } from 'zustand';
import {
  ActiveAppMode,
  AspectGuideMode,
  ComparisonLayoutMode,
  DocumentaryTour,
  Language,
  MoleculeRenderStyle,
  QualityLevel,
  SolarSystemViewMode,
} from '../types/science';
import { PHYSICAL_CONSTANTS, PreferredUnitSystem } from '../utils/units';
import { clampLogScale, scaleEngine } from '../engine/scaleEngine';
import { findNearestEntity, getEntityById } from '../data/scienceDatabase';
import { DOCUMENTARY_TOURS } from '../data/tours';

interface ScaleStoreState {
  // Core scale state synced for UI HUD
  logScale: number;
  targetLogScale: number;
  zoomSpeed: number; // 0.5 | 1 | 2 | 4
  selectedEntityId: string;
  previousEntityId: string;

  // Modes & Preferences
  language: Language;
  unitSystem: PreferredUnitSystem;
  quality: QualityLevel;
  effectiveQuality: 'low' | 'medium' | 'high' | 'ultra';
  activeMode: ActiveAppMode;
  moleculeStyle: MoleculeRenderStyle;
  showBohrReferenceRing: boolean;
  solarSystemMode: SolarSystemViewMode;
  exaggerateOrbitalPlanets: boolean;

  // UI Panels & Photography
  leftPanelOpen: boolean;
  rightPanelOpen: boolean;
  uiHidden: boolean;
  aspectGuide: AspectGuideMode;
  encyclopediaOpen: boolean;
  shareModalOpen: boolean;
  onboardingDismissed: boolean;

  // Audio & Narration
  ambientAudioEnabled: boolean;
  voiceNarrationEnabled: boolean;

  // Comparison Lab State
  compareEntityIds: string[];
  compareLayout: ComparisonLayoutMode;

  // Documentary Auto-Cruise State
  activeTour: DocumentaryTour | null;
  tourStopIndex: number;
  tourPlaying: boolean;
  tourStopElapsed: number;
  customTours: DocumentaryTour[];

  // Actions
  syncLogScaleFromEngine: (logScale: number) => void;
  setTargetLogScale: (logScale: number, clearFocus?: boolean) => void;
  addScrollDelta: (deltaLog: number) => void;
  focusOnEntity: (entityId: string) => void;
  setZoomSpeed: (speed: number) => void;
  setLanguage: (lang: Language) => void;
  setUnitSystem: (sys: PreferredUnitSystem) => void;
  setQuality: (q: QualityLevel) => void;
  setEffectiveQuality: (q: 'low' | 'medium' | 'high' | 'ultra') => void;
  setActiveMode: (mode: ActiveAppMode) => void;
  setMoleculeStyle: (style: MoleculeRenderStyle) => void;
  setShowBohrReferenceRing: (show: boolean) => void;
  setSolarSystemMode: (mode: SolarSystemViewMode) => void;
  setExaggerateOrbitalPlanets: (exag: boolean) => void;
  setLeftPanelOpen: (open: boolean) => void;
  setRightPanelOpen: (open: boolean) => void;
  setUiHidden: (hidden: boolean) => void;
  setAspectGuide: (guide: AspectGuideMode) => void;
  setEncyclopediaOpen: (open: boolean) => void;
  setShareModalOpen: (open: boolean) => void;
  dismissOnboarding: () => void;
  setAmbientAudioEnabled: (enabled: boolean) => void;
  setVoiceNarrationEnabled: (enabled: boolean) => void;

  // Comparison Actions
  setCompareEntityIds: (ids: string[]) => void;
  toggleCompareEntity: (id: string) => void;
  setCompareLayout: (layout: ComparisonLayoutMode) => void;

  // Tour Actions
  startTour: (tourIdOrObj: string | DocumentaryTour) => void;
  pauseResumeTour: () => void;
  nextTourStop: () => void;
  prevTourStop: () => void;
  jumpToTourStop: (index: number) => void;
  exitTour: () => void;
  setTourStopElapsed: (sec: number) => void;
  saveCustomTour: (tour: DocumentaryTour) => void;
}

export const useScaleStore = create<ScaleStoreState>((set, get) => ({
  logScale: PHYSICAL_CONSTANTS.INITIAL_LOG_SCALE,
  targetLogScale: PHYSICAL_CONSTANTS.INITIAL_LOG_SCALE,
  zoomSpeed: 1,
  selectedEntityId: 'adult-human',
  previousEntityId: 'basketball',

  language: 'zh',
  unitSystem: 'auto',
  quality: 'high',
  effectiveQuality: 'high',
  activeMode: 'explore',
  moleculeStyle: 'ball-stick',
  showBohrReferenceRing: true,
  solarSystemMode: 'size-comparison',
  exaggerateOrbitalPlanets: false,

  leftPanelOpen: true,
  rightPanelOpen: true,
  uiHidden: false,
  aspectGuide: 'none',
  encyclopediaOpen: false,
  shareModalOpen: false,
  onboardingDismissed: false,

  ambientAudioEnabled: false,
  voiceNarrationEnabled: false,

  compareEntityIds: ['adult-human', 'trex', 'blue-whale', 'boeing-747'],
  compareLayout: 'side-by-side',

  activeTour: null,
  tourStopIndex: 0,
  tourPlaying: false,
  tourStopElapsed: 0,
  customTours: [],

  syncLogScaleFromEngine: (logScale) => {
    const state = get();
    let nextSelectedId = state.selectedEntityId;
    let nextPrevId = state.previousEntityId;

    // If user explicitly focused an exhibit and targetLogScale is still locked near it, preserve selection!
    const focusedEnt = scaleEngine.focusedEntityId
      ? getEntityById(scaleEngine.focusedEntityId)
      : undefined;

    if (
      focusedEnt &&
      Math.abs(scaleEngine.targetLogScale - focusedEnt.logScale) < 0.22
    ) {
      if (state.selectedEntityId !== focusedEnt.id) {
        nextPrevId = state.selectedEntityId;
        nextSelectedId = focusedEnt.id;
      }
    } else {
      if (focusedEnt && Math.abs(scaleEngine.targetLogScale - focusedEnt.logScale) >= 0.22) {
        scaleEngine.focusedEntityId = null;
      }
      const currentEntity = getEntityById(state.selectedEntityId);
      const nearest = findNearestEntity(logScale);
      const currentDist = currentEntity ? Math.abs(currentEntity.logScale - logScale) : Infinity;
      const nearestDist = Math.abs(nearest.logScale - logScale);

      if (nearest.id !== state.selectedEntityId && nearestDist + 0.04 < currentDist) {
        nextPrevId = state.selectedEntityId;
        nextSelectedId = nearest.id;
      }
    }

    set({
      logScale,
      selectedEntityId: nextSelectedId,
      previousEntityId: nextPrevId,
    });
  },

  setTargetLogScale: (logScale, clearFocus = false) => {
    const clamped = clampLogScale(logScale);
    scaleEngine.targetLogScale = clamped;
    scaleEngine.velocityLog = 0;
    if (clearFocus) {
      scaleEngine.focusedEntityId = null;
    }
    set({ targetLogScale: clamped });
  },

  addScrollDelta: (deltaLog) => {
    const { zoomSpeed, activeMode, tourPlaying } = get();
    if (activeMode === 'tour' && tourPlaying) {
      set({ tourPlaying: false });
    }
    const next = clampLogScale(scaleEngine.targetLogScale + deltaLog * zoomSpeed);
    scaleEngine.targetLogScale = next;
    set({ targetLogScale: next, onboardingDismissed: true });
  },

  focusOnEntity: (entityId) => {
    const entity = getEntityById(entityId);
    if (!entity) return;
    const prevId = get().selectedEntityId;
    scaleEngine.focusedEntityId = entity.id;
    scaleEngine.targetLogScale = clampLogScale(entity.logScale);
    scaleEngine.velocityLog = 0;
    set({
      selectedEntityId: entity.id,
      previousEntityId: prevId !== entity.id ? prevId : get().previousEntityId,
      targetLogScale: entity.logScale,
      onboardingDismissed: true,
    });
  },

  setZoomSpeed: (zoomSpeed) => set({ zoomSpeed }),
  setLanguage: (language) => set({ language }),
  setUnitSystem: (unitSystem) => set({ unitSystem }),
  setQuality: (quality) => {
    if (quality !== 'auto') {
      set({ quality, effectiveQuality: quality });
    } else {
      set({ quality });
    }
  },
  setEffectiveQuality: (effectiveQuality) => set({ effectiveQuality }),
  setActiveMode: (activeMode) => set({ activeMode }),
  setMoleculeStyle: (moleculeStyle) => set({ moleculeStyle }),
  setShowBohrReferenceRing: (showBohrReferenceRing) => set({ showBohrReferenceRing }),
  setSolarSystemMode: (solarSystemMode) => set({ solarSystemMode }),
  setExaggerateOrbitalPlanets: (exaggerateOrbitalPlanets) => set({ exaggerateOrbitalPlanets }),
  setLeftPanelOpen: (leftPanelOpen) => set({ leftPanelOpen }),
  setRightPanelOpen: (rightPanelOpen) => set({ rightPanelOpen }),
  setUiHidden: (uiHidden) => set({ uiHidden }),
  setAspectGuide: (aspectGuide) => set({ aspectGuide }),
  setEncyclopediaOpen: (encyclopediaOpen) => set({ encyclopediaOpen }),
  setShareModalOpen: (shareModalOpen) => set({ shareModalOpen }),
  dismissOnboarding: () => set({ onboardingDismissed: true }),
  setAmbientAudioEnabled: (ambientAudioEnabled) => set({ ambientAudioEnabled }),
  setVoiceNarrationEnabled: (voiceNarrationEnabled) => set({ voiceNarrationEnabled }),

  setCompareEntityIds: (ids) => {
    if (ids.length === 0) return;
    set({ compareEntityIds: ids.slice(0, 4) });
  },

  toggleCompareEntity: (id) => {
    const current = get().compareEntityIds;
    if (current.includes(id)) {
      if (current.length <= 2) return; // keep at least 2 items for comparison
      set({ compareEntityIds: current.filter((x) => x !== id) });
    } else {
      const next = current.length >= 4 ? [...current.slice(1), id] : [...current, id];
      set({ compareEntityIds: next });
    }
  },

  setCompareLayout: (compareLayout) => set({ compareLayout }),

  startTour: (tourIdOrObj) => {
    const allTours = [...DOCUMENTARY_TOURS, ...get().customTours];
    const tour =
      typeof tourIdOrObj === 'string'
        ? allTours.find((t) => t.id === tourIdOrObj) ?? DOCUMENTARY_TOURS[0]
        : tourIdOrObj;

    const firstStop = tour.stops[0];
    if (firstStop) {
      const ent = getEntityById(firstStop.entityId);
      if (ent) {
        scaleEngine.focusedEntityId = ent.id;
        scaleEngine.targetLogScale = firstStop.targetLogScale ?? ent.logScale;
      }
    }

    set({
      activeMode: 'tour',
      activeTour: tour,
      tourStopIndex: 0,
      tourPlaying: true,
      tourStopElapsed: 0,
      selectedEntityId: firstStop?.entityId ?? get().selectedEntityId,
      onboardingDismissed: true,
    });
  },

  pauseResumeTour: () => set((s) => ({ tourPlaying: !s.tourPlaying })),

  nextTourStop: () => {
    const { activeTour, tourStopIndex } = get();
    if (!activeTour) return;
    const nextIdx = Math.min(activeTour.stops.length - 1, tourStopIndex + 1);
    const stop = activeTour.stops[nextIdx];
    const ent = getEntityById(stop.entityId);
    if (ent) {
      scaleEngine.focusedEntityId = ent.id;
      scaleEngine.targetLogScale = stop.targetLogScale ?? ent.logScale;
    }
    set({
      tourStopIndex: nextIdx,
      tourStopElapsed: 0,
      selectedEntityId: stop.entityId,
    });
  },

  prevTourStop: () => {
    const { activeTour, tourStopIndex } = get();
    if (!activeTour) return;
    const prevIdx = Math.max(0, tourStopIndex - 1);
    const stop = activeTour.stops[prevIdx];
    const ent = getEntityById(stop.entityId);
    if (ent) {
      scaleEngine.focusedEntityId = ent.id;
      scaleEngine.targetLogScale = stop.targetLogScale ?? ent.logScale;
    }
    set({
      tourStopIndex: prevIdx,
      tourStopElapsed: 0,
      selectedEntityId: stop.entityId,
    });
  },

  jumpToTourStop: (index) => {
    const { activeTour } = get();
    if (!activeTour || !activeTour.stops[index]) return;
    const stop = activeTour.stops[index];
    const ent = getEntityById(stop.entityId);
    if (ent) {
      scaleEngine.focusedEntityId = ent.id;
      scaleEngine.targetLogScale = stop.targetLogScale ?? ent.logScale;
    }
    set({
      tourStopIndex: index,
      tourStopElapsed: 0,
      selectedEntityId: stop.entityId,
    });
  },

  exitTour: () => {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    set({
      activeMode: 'explore',
      activeTour: null,
      tourPlaying: false,
      tourStopElapsed: 0,
    });
  },

  setTourStopElapsed: (tourStopElapsed) => set({ tourStopElapsed }),

  saveCustomTour: (tour) =>
    set((s) => ({
      customTours: [...s.customTours.filter((t) => t.id !== tour.id), tour],
    })),
}));
