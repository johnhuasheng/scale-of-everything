import * as THREE from 'three';
import { PHYSICAL_CONSTANTS } from '../utils/units';
import { ScienceEntity } from '../types/science';
import { getEntityById } from '../data/scienceDatabase';

export interface ScaleEngineRuntime {
  currentLogScale: number;
  targetLogScale: number;
  velocityLog: number;
  focusedEntityId: string | null;
  currentFocusOffset: THREE.Vector3;
  targetFocusOffset: THREE.Vector3;
  cameraDistance: number;
  lastFrameTime: number;
  fpsEstimate: number;
  drawCalls: number;
  triangles: number;
}

export const scaleEngine: ScaleEngineRuntime = {
  currentLogScale: PHYSICAL_CONSTANTS.INITIAL_LOG_SCALE,
  targetLogScale: PHYSICAL_CONSTANTS.INITIAL_LOG_SCALE,
  velocityLog: 0,
  focusedEntityId: 'adult-human',
  currentFocusOffset: new THREE.Vector3(0, 0, 0),
  targetFocusOffset: new THREE.Vector3(0, 0, 0),
  cameraDistance: 2.85,
  lastFrameTime: performance.now(),
  fpsEstimate: 60,
  drawCalls: 0,
  triangles: 0,
};

export function clampLogScale(val: number): number {
  return Math.max(
    PHYSICAL_CONSTANTS.MIN_LOG_SCALE,
    Math.min(PHYSICAL_CONSTANTS.MAX_LOG_SCALE, val)
  );
}

export function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

/**
 * Computes normalized 3D position of an entity at a given viewport logScale S,
 * BEFORE subtracting the global focus pan offset.
 * Uses relative exponent (entity.logScale - S) so extreme 10^-35 or 10^27 values
 * never suffer floating-point underflow/overflow or camera jitter.
 */
export function computeEntityRawNormalizedPosition(
  entity: ScienceEntity,
  logScale: number,
  solarSystemMode: 'size-comparison' | 'orbital-scale',
  out: THREE.Vector3
): THREE.Vector3 {
  const delta = entity.logScale - logScale;
  // Clamp exponent safely for off-screen objects
  const clampedDelta = Math.max(-6, Math.min(4, delta));
  const normalizedSize = Math.pow(10, clampedDelta);

  if (
    solarSystemMode === 'orbital-scale' &&
    entity.orbitalRadiusMeters &&
    entity.id !== 'earth' &&
    logScale >= 7.5 &&
    logScale <= 14.5
  ) {
    // True orbital distance placement around the Sun at (0,0,0)!
    const orbitLog = Math.log10(entity.orbitalRadiusMeters);
    const orbitNormalizedRadius = Math.pow(
      10,
      Math.max(-6, Math.min(4.5, orbitLog - logScale))
    );
    const angleRad = ((entity.companionSlot?.angleDeg ?? 25) * Math.PI) / 180;
    out.set(
      Math.cos(angleRad) * orbitNormalizedRadius,
      0,
      Math.sin(angleRad) * orbitNormalizedRadius
    );
    return out;
  }

  if (entity.isAxisSpine || !entity.companionSlot) {
    out.set(0, 0, 0);
    return out;
  }

  const { radiusFactor, angleDeg, elevationFactor = 0 } = entity.companionSlot;
  const rad = (angleDeg * Math.PI) / 180;
  // Ensure generous museum gallery separation so neighbor spheres never intersect or occlude (0,0,0)
  const clearedFactor = Math.max(1.78, radiusFactor * 1.35);
  const r = clearedFactor * normalizedSize;
  const x = Math.cos(rad) * r;
  const rawSin = Math.sin(rad);
  // Fold foreground (+Z) angles into a panoramic rear/lateral amphitheater arc so camera sightline stays clear
  const z = (rawSin > 0.14 ? -rawSin * 0.72 : rawSin * 0.85) * r;
  out.set(x, elevationFactor * normalizedSize, z);
  return out;
}

/**
 * Computes smooth cross-scale opacity for an exhibit based on Δ = L_i - S.
 * Δ = 0 means entity size equals the normalized viewport unit (1.0).
 */
export function computeEntityOpacity(
  delta: number,
  isAxisSpine: boolean,
  isFocused: boolean
): number {
  if (delta < -2.35 || delta > 1.65) return 0;

  // Fade in smoothly when growing from tiny speck (~0.5% of viewport)
  const fadeIn = smoothstep(-2.3, -1.35, delta);

  // Fade out smoothly as camera dives through / past the object
  const outStart = isFocused ? 0.85 : isAxisSpine ? 0.58 : 0.72;
  const outEnd = isFocused ? 1.6 : isAxisSpine ? 1.38 : 1.48;
  const fadeOut = 1.0 - smoothstep(outStart, outEnd, delta);

  return Math.max(0, Math.min(1, fadeIn * fadeOut));
}

const _tempFocusVec = new THREE.Vector3();

/**
 * Advances the continuous logarithmic scale engine by dt seconds with exponential damping
 * and smooth focal-point panning.
 */
export function stepScaleEngine(
  dt: number,
  solarSystemMode: 'size-comparison' | 'orbital-scale',
  dampingStrength = 7.5
): { logScale: number; changedSignificantly: boolean } {
  const safeDt = Math.min(dt, 0.06);

  // Apply inertial scroll velocity if present
  if (Math.abs(scaleEngine.velocityLog) > 1e-5) {
    scaleEngine.targetLogScale = clampLogScale(
      scaleEngine.targetLogScale + scaleEngine.velocityLog * safeDt
    );
    scaleEngine.velocityLog *= Math.exp(-9.0 * safeDt);
    if (Math.abs(scaleEngine.velocityLog) < 1e-4) {
      scaleEngine.velocityLog = 0;
    }
  }

  const prev = scaleEngine.currentLogScale;
  const alpha = 1 - Math.exp(-dampingStrength * safeDt);
  scaleEngine.currentLogScale += (scaleEngine.targetLogScale - scaleEngine.currentLogScale) * alpha;

  if (Math.abs(scaleEngine.targetLogScale - scaleEngine.currentLogScale) < 1e-5) {
    scaleEngine.currentLogScale = scaleEngine.targetLogScale;
  }

  // Update focus pan offset so focused off-axis companion objects center smoothly,
  // and blend back to (0,0,0) when user scrolls away from that scale band.
  if (scaleEngine.focusedEntityId) {
    const focused = getEntityById(scaleEngine.focusedEntityId);
    if (focused) {
      const distFromFocusedScale = Math.abs(scaleEngine.currentLogScale - focused.logScale);
      const focusWeight = 1.0 - smoothstep(0.65, 1.65, distFromFocusedScale);
      if (focusWeight > 0.001) {
        computeEntityRawNormalizedPosition(
          focused,
          scaleEngine.currentLogScale,
          solarSystemMode,
          _tempFocusVec
        );
        scaleEngine.targetFocusOffset.copy(_tempFocusVec).multiplyScalar(focusWeight);
      } else {
        scaleEngine.targetFocusOffset.set(0, 0, 0);
      }
    } else {
      scaleEngine.targetFocusOffset.set(0, 0, 0);
    }
  } else {
    scaleEngine.targetFocusOffset.set(0, 0, 0);
  }

  const panAlpha = 1 - Math.exp(-8.5 * safeDt);
  scaleEngine.currentFocusOffset.lerp(scaleEngine.targetFocusOffset, panAlpha);

  return {
    logScale: scaleEngine.currentLogScale,
    changedSignificantly: Math.abs(scaleEngine.currentLogScale - prev) > 0.0005,
  };
}
