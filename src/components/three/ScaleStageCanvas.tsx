import React, { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import { useScaleStore } from '../../store/useScaleStore';
import { scaleEngine, stepScaleEngine } from '../../engine/scaleEngine';
import { getVisibleEntitiesForScale } from '../../data/scienceDatabase';
import { preloadNearbyScaleResources, QUALITY_PROFILES } from '../../engine/resourceManager';
import { AtmosphereBackdrop } from './AtmosphereBackdrop';
import { ExhibitNode } from './ExhibitNode';
import { registerMainRenderer } from '../../services/screenshotService';
import { ambientAudioEngine } from '../../audio/ambientSynth';

const ScaleSceneController: React.FC = () => {
  const { gl, scene, camera } = useThree();
  const controlsRef = useRef<OrbitControlsImpl>(null);

  const logScale = useScaleStore((s) => s.logScale);
  const selectedEntityId = useScaleStore((s) => s.selectedEntityId);
  const language = useScaleStore((s) => s.language);
  const moleculeStyle = useScaleStore((s) => s.moleculeStyle);
  const showBohrReferenceRing = useScaleStore((s) => s.showBohrReferenceRing);
  const solarSystemMode = useScaleStore((s) => s.solarSystemMode);
  const exaggerateOrbitalPlanets = useScaleStore((s) => s.exaggerateOrbitalPlanets);
  const quality = useScaleStore((s) => s.quality);
  const effectiveQuality = useScaleStore((s) => s.effectiveQuality);
  const uiHidden = useScaleStore((s) => s.uiHidden);
  const activeMode = useScaleStore((s) => s.activeMode);
  const activeTour = useScaleStore((s) => s.activeTour);
  const tourStopIndex = useScaleStore((s) => s.tourStopIndex);
  const tourPlaying = useScaleStore((s) => s.tourPlaying);
  const voiceNarrationEnabled = useScaleStore((s) => s.voiceNarrationEnabled);
  const ambientAudioEnabled = useScaleStore((s) => s.ambientAudioEnabled);

  const syncLogScaleFromEngine = useScaleStore((s) => s.syncLogScaleFromEngine);
  const focusOnEntity = useScaleStore((s) => s.focusOnEntity);
  const nextTourStop = useScaleStore((s) => s.nextTourStop);
  const setTourStopElapsed = useScaleStore((s) => s.setTourStopElapsed);
  const setEffectiveQuality = useScaleStore((s) => s.setEffectiveQuality);

  // Register WebGL renderer for HD & True 4K screenshots
  useEffect(() => {
    registerMainRenderer({
      gl,
      scene,
      camera: camera as THREE.PerspectiveCamera,
    });
    return () => registerMainRenderer(null);
  }, [gl, scene, camera]);

  // Trigger optional Web Speech API narration whenever documentary stop changes
  useEffect(() => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    window.speechSynthesis.cancel();

    if (activeMode === 'tour' && activeTour && tourPlaying && voiceNarrationEnabled) {
      const stop = activeTour.stops[tourStopIndex];
      if (stop) {
        const text = language === 'zh' ? stop.narrationZh : stop.narrationEn;
        const utter = new SpeechSynthesisUtterance(text);
        utter.lang = language === 'zh' ? 'zh-CN' : 'en-US';
        utter.rate = 0.98;
        window.speechSynthesis.speak(utter);
      }
    }
  }, [activeMode, activeTour, tourStopIndex, tourPlaying, voiceNarrationEnabled, language]);

  // Compute candidate exhibits within ±2.8 orders of current synced logScale
  const visibleEntities = useMemo(
    () => getVisibleEntitiesForScale(logScale, -2.75, 2.05),
    [Math.round(logScale * 5)]
  );

  const hudSyncTimer = useRef(0);
  const tourTimerRef = useRef(0);
  const fpsAccumulator = useRef({ frames: 0, time: 0 });

  // Reset local stop timer when tourStopIndex changes
  useEffect(() => {
    tourTimerRef.current = 0;
  }, [tourStopIndex, activeTour?.id]);

  useFrame((_, dt) => {
    // 1. Step smooth logarithmic scale engine (gentle damping during documentary cruise, crisp during manual zoom)
    const damping = activeMode === 'tour' && tourPlaying ? 1.85 : 8.2;
    const { logScale: liveScale, changedSignificantly } = stepScaleEngine(
      dt,
      solarSystemMode,
      damping
    );

    // 2. Modulate generative Web Audio soundscape frequency by live scale
    if (ambientAudioEnabled) {
      ambientAudioEngine.updateScaleAtmosphere(liveScale);
    }

    // 3. Preload nearby scale resources proactively
    preloadNearbyScaleResources(liveScale, effectiveQuality);

    // 4. Sync Zustand HUD ~30 times/sec when changing, plus exact settle sync
    hudSyncTimer.current += dt;
    const storeDiff = Math.abs(useScaleStore.getState().logScale - liveScale);
    if (
      (changedSignificantly && hudSyncTimer.current >= 0.032) ||
      (!changedSignificantly && storeDiff > 1e-4)
    ) {
      hudSyncTimer.current = 0;
      syncLogScaleFromEngine(liveScale);
    }

    // 5. Documentary Auto-Cruise sequencer & cinematic camera orbit
    if (activeMode === 'tour' && activeTour && tourPlaying) {
      const stop = activeTour.stops[tourStopIndex];
      if (stop) {
        tourTimerRef.current += dt;
        const totalStopDuration = stop.transitionSeconds + stop.dwellSeconds;
        if (Math.floor(tourTimerRef.current * 4) !== Math.floor((tourTimerRef.current - dt) * 4)) {
          setTourStopElapsed(tourTimerRef.current);
        }

        // Gentle cinematic camera azimuth drift during cruise
        if (controlsRef.current) {
          controlsRef.current.setAzimuthalAngle(
            controlsRef.current.getAzimuthalAngle() + dt * 0.11
          );
        }

        if (tourTimerRef.current >= totalStopDuration) {
          tourTimerRef.current = 0;
          if (tourStopIndex < activeTour.stops.length - 1) {
            nextTourStop();
          } else {
            useScaleStore.getState().pauseResumeTour();
          }
        }
      }
    }

    // 6. Live GPU Performance Telemetry & Auto-Quality FPS Governor
    fpsAccumulator.current.frames += 1;
    fpsAccumulator.current.time += dt;
    if (fpsAccumulator.current.time >= 1.2) {
      const avgFps = fpsAccumulator.current.frames / fpsAccumulator.current.time;
      scaleEngine.fpsEstimate = Math.round(avgFps);
      scaleEngine.drawCalls = gl.info.render.calls;
      scaleEngine.triangles = gl.info.render.triangles;
      fpsAccumulator.current.frames = 0;
      fpsAccumulator.current.time = 0;

      if (quality === 'auto') {
        if (avgFps < 34 && effectiveQuality !== 'low') {
          setEffectiveQuality(
            effectiveQuality === 'ultra'
              ? 'high'
              : effectiveQuality === 'high'
              ? 'medium'
              : 'low'
          );
        } else if (avgFps > 57 && effectiveQuality === 'medium') {
          setEffectiveQuality('high');
        }
      }
    }
  });

  return (
    <>
      <ambientLight intensity={0.72} />
      <directionalLight position={[6, 9, 7]} intensity={1.38} color="#f8fafc" />
      <directionalLight position={[-6, -4, -5]} intensity={0.42} color="#38bdf8" />

      <AtmosphereBackdrop quality={effectiveQuality} />

      {visibleEntities.map((ent) => (
        <ExhibitNode
          key={ent.id}
          entity={ent}
          isSelected={ent.id === selectedEntityId}
          language={language}
          moleculeStyle={moleculeStyle}
          showBohrRing={showBohrReferenceRing}
          solarSystemMode={solarSystemMode}
          exaggerateOrbitalPlanets={exaggerateOrbitalPlanets}
          quality={effectiveQuality}
          uiHidden={uiHidden}
          onSelect={focusOnEntity}
        />
      ))}

      <OrbitControls
        ref={controlsRef}
        enableZoom={false} // Wheel & pinch drive our continuous 62-order logarithmic scale engine!
        enablePan={false}
        enableDamping
        dampingFactor={0.07}
        rotateSpeed={0.62}
        minPolarAngle={0.18}
        maxPolarAngle={Math.PI - 0.18}
      />
    </>
  );
};

export const ScaleStageCanvas: React.FC = () => {
  const containerRef = useRef<HTMLDivElement>(null);
  const effectiveQuality = useScaleStore((s) => s.effectiveQuality);
  const addScrollDelta = useScaleStore((s) => s.addScrollDelta);

  const pinchDistRef = useRef<number | null>(null);

  // Continuous Wheel + Two-Finger Touch Pinch Zoom + Keyboard Navigation
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      // Normalize trackpad pixel deltas vs mouse wheel notches cleanly
      const rawDelta = e.deltaMode === 1 ? e.deltaY * 32 : e.deltaY;
      const logStep = THREE.MathUtils.clamp(rawDelta * 0.0016, -0.65, 0.65);
      // Add smooth velocity impulse + direct target step
      scaleEngine.velocityLog = THREE.MathUtils.clamp(
        scaleEngine.velocityLog + logStep * 1.4,
        -6.0,
        6.0
      );
      addScrollDelta(logStep * 0.65);
    };

    const onTouchStart = (e: TouchEvent) => {
      if (e.touches.length === 2) {
        const dx = e.touches[0].clientX - e.touches[1].clientX;
        const dy = e.touches[0].clientY - e.touches[1].clientY;
        pinchDistRef.current = Math.hypot(dx, dy);
      }
    };

    const onTouchMove = (e: TouchEvent) => {
      if (e.touches.length === 2 && pinchDistRef.current !== null) {
        e.preventDefault();
        const dx = e.touches[0].clientX - e.touches[1].clientX;
        const dy = e.touches[0].clientY - e.touches[1].clientY;
        const dist = Math.hypot(dx, dy);
        const ratio = pinchDistRef.current / Math.max(10, dist);
        // Pinch apart (dist increases -> ratio < 1 -> log10(ratio) < 0 -> zoom into micro world!)
        const deltaLog = Math.log10(ratio) * 1.8;
        pinchDistRef.current = dist;
        addScrollDelta(deltaLog);
      }
    };

    const onTouchEnd = () => {
      pinchDistRef.current = null;
    };

    el.addEventListener('wheel', onWheel, { passive: false });
    el.addEventListener('touchstart', onTouchStart, { passive: true });
    el.addEventListener('touchmove', onTouchMove, { passive: false });
    el.addEventListener('touchend', onTouchEnd);

    return () => {
      el.removeEventListener('wheel', onWheel);
      el.removeEventListener('touchstart', onTouchStart);
      el.removeEventListener('touchmove', onTouchMove);
      el.removeEventListener('touchend', onTouchEnd);
    };
  }, [addScrollDelta]);

  const dprMax = QUALITY_PROFILES[effectiveQuality].dprMax;

  return (
    <div ref={containerRef} className="w-full h-full relative touch-none">
      <Canvas
        dpr={[1, dprMax]}
        camera={{ position: [0, 0.42, 2.85], fov: 45, near: 0.015, far: 180 }}
        gl={{
          antialias: true,
          preserveDrawingBuffer: true,
          powerPreference: 'high-performance',
        }}
      >
        <ScaleSceneController />
      </Canvas>
    </div>
  );
};
