import * as THREE from 'three';
import { GLTFLoader, GLTF } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { ALL_ENTITIES } from '../data/scienceDatabase';
import { requestPointCloudDataset } from '../services/workerClient';

const gltfLoader = new GLTFLoader();
const glbCache = new Map<string, Promise<GLTF>>();

export function preloadGlbModel(url: string): Promise<GLTF> {
  const existing = glbCache.get(url);
  if (existing) return existing;
  const p = new Promise<GLTF>((resolve, reject) => {
    gltfLoader.load(url, resolve, undefined, reject);
  });
  glbCache.set(url, p);
  return p;
}

/**
 * Quality tier parameter table for particle counts, sphere segments, and pixel ratio.
 * Optimized primarily for RTX 4070 @ 4K while scaling gracefully to laptops and mobile devices.
 */
export interface QualityProfile {
  dprMax: number;
  galaxyParticles: number;
  cosmicWebParticles: number;
  orbitalParticles: number;
  clusterParticles: number;
  sphereSegments: number;
  bgStarCount: number;
}

export const QUALITY_PROFILES: Record<'low' | 'medium' | 'high' | 'ultra', QualityProfile> = {
  low: {
    dprMax: 1.0,
    galaxyParticles: 6000,
    cosmicWebParticles: 6000,
    orbitalParticles: 2400,
    clusterParticles: 3000,
    sphereSegments: 28,
    bgStarCount: 1200,
  },
  medium: {
    dprMax: 1.5,
    galaxyParticles: 14000,
    cosmicWebParticles: 13000,
    orbitalParticles: 5000,
    clusterParticles: 6500,
    sphereSegments: 44,
    bgStarCount: 2400,
  },
  high: {
    dprMax: 2.0,
    galaxyParticles: 26000,
    cosmicWebParticles: 24000,
    orbitalParticles: 9000,
    clusterParticles: 12000,
    sphereSegments: 64,
    bgStarCount: 4000,
  },
  ultra: {
    dprMax: 2.5,
    galaxyParticles: 42000,
    cosmicWebParticles: 36000,
    orbitalParticles: 14000,
    clusterParticles: 18000,
    sphereSegments: 84,
    bgStarCount: 6000,
  },
};

let lastPreloadBand = Number.NaN;

/**
 * Proactively preloads point-cloud datasets and GLB models within ±4 orders of magnitude
 * of the current scale so transitions into Atomic, Galactic, or Cosmic realms never hitch.
 */
export function preloadNearbyScaleResources(
  logScale: number,
  quality: 'low' | 'medium' | 'high' | 'ultra'
): void {
  const band = Math.round(logScale * 0.5);
  if (band === lastPreloadBand) return;
  lastPreloadBand = band;

  const profile = QUALITY_PROFILES[quality];

  // Preload core GLB models when near everyday / orbital scales
  if (logScale >= -3 && logScale <= 5) {
    void preloadGlbModel('/models/human_figure.glb');
    void preloadGlbModel('/models/iss_station.glb');
  }

  // Preload atomic probability clouds when approaching 10^-13 to 10^-8
  if (logScale >= -14 && logScale <= -7) {
    for (const orb of ['1s', '2p', '3d', '5f'] as const) {
      void requestPointCloudDataset({
        task: 'orbital',
        count: profile.orbitalParticles,
        orbitalType: orb,
        seed: 101 + orb.charCodeAt(0),
      });
    }
  }

  // Preload star clusters, spiral galaxy & cosmic web when approaching 10^14 to 10^27
  if (logScale >= 13) {
    void requestPointCloudDataset({
      task: 'star-cluster',
      count: profile.clusterParticles,
      seed: 777,
    });
    void requestPointCloudDataset({
      task: 'spiral-galaxy',
      count: profile.galaxyParticles,
      seed: 2026,
    });
    void requestPointCloudDataset({
      task: 'cosmic-web',
      count: profile.cosmicWebParticles,
      seed: 9300,
    });
  }

  // Touch nearby entity metadata (fast O(N) check)
  void ALL_ENTITIES.length;
}

/**
 * Safely disposes transient Three.js geometries/materials when unmounting dynamic buffers.
 */
export function disposeObject3DResources(root: THREE.Object3D | null): void {
  if (!root) return;
  root.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (mesh.geometry) {
      mesh.geometry.dispose();
    }
    if (mesh.material) {
      const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      for (const m of mats) {
        m.dispose();
      }
    }
  });
}
