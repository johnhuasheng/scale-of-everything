import React, { useEffect, useMemo, useState } from 'react';
import * as THREE from 'three';
import { ScienceEntity } from '../../../types/science';
import { QUALITY_PROFILES } from '../../../engine/resourceManager';
import { requestPointCloudDataset } from '../../../services/workerClient';
import {
  createAccretionDiskMaterial,
  createPlanetShaderMaterial,
  createPlanetaryRingMaterial,
  createSoftParticleMaterial,
  createStarShaderMaterial,
} from '../../../shaders/scientificShaders';

interface MacroModelProps {
  entity: ScienceEntity;
  quality: 'low' | 'medium' | 'high' | 'ultra';
  exaggerateOrbitalPlanets: boolean;
}

export const MacroModelRenderer: React.FC<MacroModelProps> = ({
  entity,
  quality,
  exaggerateOrbitalPlanets,
}) => {
  const { archetype, visualParams } = entity;
  const segs = QUALITY_PROFILES[quality].sphereSegments;

  switch (archetype) {
    case 'planet-rocky':
    case 'planet-gas': {
      const pType = (visualParams.planetType ?? 'moon') as Exclude<
        NonNullable<typeof visualParams.planetType>,
        'earth'
      >;
      return (
        <PlanetModel
          planetType={pType}
          tiltDeg={visualParams.tiltDeg ?? 0}
          segments={segs}
        />
      );
    }
    case 'planet-ringed': {
      const isSaturn = entity.id === 'saturn';
      return (
        <RingedPlanetModel
          isSaturn={isSaturn}
          tiltDeg={visualParams.tiltDeg ?? 26.73}
          segments={segs}
        />
      );
    }
    case 'orbital-ring':
      return (
        <OrbitalSpanModel
          entity={entity}
          exaggerateMarkers={exaggerateOrbitalPlanets}
        />
      );
    case 'star-sphere':
      return (
        <StarSphereModel
          tempK={visualParams.starTempK ?? 5772}
          primaryColor={visualParams.primaryColor}
          hasCorona={visualParams.hasCorona ?? true}
          segments={segs}
        />
      );
    case 'neutron-star':
      return <NeutronStarPulsarModel segments={segs} />;
    case 'black-hole':
      return (
        <BlackHoleModel
          isQuasar={entity.id === 'ton-618' || entity.id === 'm87-star'}
          innerColor={visualParams.accentColor ?? '#fde047'}
          outerColor={visualParams.secondaryColor ?? '#ea580c'}
        />
      );
    case 'nebula-cloud':
      return (
        <NebulaModel
          isRingNebula={entity.id === 'ring-nebula'}
          c1={visualParams.primaryColor}
          c2={visualParams.secondaryColor ?? '#ec4899'}
          c3={visualParams.accentColor ?? '#38bdf8'}
        />
      );
    case 'star-cluster':
      if (entity.id === 'local-stellar-neighborhood') {
        return <LocalStellarNeighborhoodModel quality={quality} />;
      }
      return (
        <StarClusterCloudModel
          quality={quality}
          isOortCloud={entity.id === 'oort-cloud'}
        />
      );
    case 'spiral-galaxy':
      return (
        <SpiralGalaxyModel
          quality={quality}
          isMilkyWay={entity.id === 'milky-way'}
        />
      );
    case 'elliptical-galaxy':
      return <EllipticalGalaxyModel quality={quality} />;
    case 'galaxy-group':
      return <GalaxyGroupModel isCluster={entity.id === 'virgo-cluster'} />;
    case 'cosmic-web':
      return (
        <CosmicWebModel
          quality={quality}
          isFilamentStrip={entity.id === 'sloan-great-wall'}
        />
      );
    case 'observable-universe':
      return <ObservableUniverseHorizonModel quality={quality} />;
    default:
      return null;
  }
};

const PlanetModel: React.FC<{
  planetType: 'moon' | 'mercury' | 'venus' | 'mars' | 'jupiter' | 'saturn' | 'uranus' | 'neptune' | 'pluto';
  tiltDeg: number;
  segments: number;
}> = ({ planetType, tiltDeg, segments }) => {
  const material = useMemo(() => createPlanetShaderMaterial(planetType), [planetType]);
  return (
    <group rotation={[0, 0, (tiltDeg * Math.PI) / 180]}>
      <mesh material={material}>
        <sphereGeometry args={[0.5, segments, segments]} />
      </mesh>
    </group>
  );
};

const RingedPlanetModel: React.FC<{
  isSaturn: boolean;
  tiltDeg: number;
  segments: number;
}> = ({ isSaturn, tiltDeg, segments }) => {
  const bodyMat = useMemo(
    () => createPlanetShaderMaterial(isSaturn ? 'saturn' : 'uranus'),
    [isSaturn]
  );
  const ringMat = useMemo(() => createPlanetaryRingMaterial(isSaturn), [isSaturn]);

  return (
    <group rotation={[0.16, 0, (tiltDeg * Math.PI) / 180]}>
      {/* Planet Body: diameter = 1.0 (equatorial slightly oblate) */}
      <mesh material={bodyMat} scale={isSaturn ? [1.0, 0.902, 1.0] : [1.0, 0.977, 1.0]}>
        <sphereGeometry args={[0.5, segments, segments]} />
      </mesh>
      {/* True-Scale Ring Plane */}
      <mesh material={ringMat} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[2.35, 2.35, 1, 1]} />
      </mesh>
    </group>
  );
};

const OrbitalSpanModel: React.FC<{
  entity: ScienceEntity;
  exaggerateMarkers: boolean;
}> = ({ entity, exaggerateMarkers }) => {
  const isKuiper = entity.id === 'kuiper-belt';
  const isNeptune = entity.id === 'neptune-orbit';
  const isEarthAu = entity.id === 'earth-orbit-au';
  const isEarthMoon = entity.id === 'earth-moon-orbit';

  const beltGeo = useMemo(() => {
    if (!isKuiper) return null;
    const count = 1800;
    const pos = new Float32Array(count * 3);
    const cols = new Float32Array(count * 3);
    const sizes = new Float32Array(count);
    for (let i = 0; i < count; i++) {
      const r = 0.3 + Math.random() * 0.2; // 30 to 50 AU => radius 0.3 to 0.5 (diameter 1.0 = 100 AU)
      const a = Math.random() * Math.PI * 2;
      const y = (Math.random() - 0.5) * 0.065;
      pos[i * 3] = Math.cos(a) * r;
      pos[i * 3 + 1] = y;
      pos[i * 3 + 2] = Math.sin(a) * r;
      cols[i * 3] = 0.52;
      cols[i * 3 + 1] = 0.85;
      cols[i * 3 + 2] = 0.98;
      sizes[i] = 0.6 + Math.random() * 0.8;
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setAttribute('color', new THREE.BufferAttribute(cols, 3));
    g.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));
    return g;
  }, [isKuiper]);

  const beltMat = useMemo(() => createSoftParticleMaterial(10.0), []);

  return (
    <group rotation={[0.28, 0, 0]}>
      {/* Main Orbital Ring of exact diameter 1.0 */}
      <mesh rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.5, 0.0032, 12, 128]} />
        <meshBasicMaterial color={entity.visualParams.primaryColor} transparent opacity={0.78} />
      </mesh>

      {/* Nested inner Solar System reference orbits when viewing Neptune's Orbit */}
      {isNeptune &&
        [
          { r: (0.5 * 1.0) / 30.07, col: '#38bdf8' }, // Earth 1 AU
          { r: (0.5 * 5.2) / 30.07, col: '#eab308' }, // Jupiter 5.2 AU
          { r: (0.5 * 9.58) / 30.07, col: '#fde68a' }, // Saturn 9.58 AU
          { r: (0.5 * 19.2) / 30.07, col: '#67e8f9' }, // Uranus 19.2 AU
        ].map((o, idx) => (
          <mesh key={idx} rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[o.r, 0.0018, 8, 96]} />
            <meshBasicMaterial color={o.col} transparent opacity={0.5} />
          </mesh>
        ))}

      {isKuiper && beltGeo && <points geometry={beltGeo} material={beltMat} />}

      {/* True 1:1 Unexaggerated Earth (12,742 km) & Moon (3,475 km) inside 768,800 km Lunar Orbit! */}
      {isEarthMoon && !exaggerateMarkers && (
        <>
          <mesh position={[0, 0, 0]}>
            <sphereGeometry args={[0.00829, 20, 20]} />
            <meshBasicMaterial color="#38bdf8" />
          </mesh>
          <mesh position={[0.5, 0, 0]}>
            <sphereGeometry args={[0.00226, 14, 14]} />
            <meshBasicMaterial color="#e2e8f0" />
          </mesh>
        </>
      )}

      {/* Optional exaggerated position marker beads (ONLY shown if user enables exaggerated beacon toggle) */}
      {exaggerateMarkers && (
        <>
          <mesh position={[0, 0, 0]}>
            <sphereGeometry args={[0.022, 16, 16]} />
            <meshBasicMaterial color="#fde047" />
          </mesh>
          <mesh position={[0.5, 0, 0]}>
            <sphereGeometry args={[0.015, 16, 16]} />
            <meshBasicMaterial color={isEarthAu ? '#38bdf8' : '#60a5fa'} />
          </mesh>
        </>
      )}
    </group>
  );
};

const StarSphereModel: React.FC<{
  tempK: number;
  primaryColor: string;
  hasCorona: boolean;
  segments: number;
}> = ({ tempK, primaryColor, hasCorona, segments }) => {
  const starMat = useMemo(() => createStarShaderMaterial(tempK), [tempK]);

  return (
    <group>
      <mesh material={starMat}>
        <sphereGeometry args={[0.5, segments, segments]} />
      </mesh>
      {hasCorona && (
        <>
          {/* Inner Chromosphere / Corona Glow */}
          <mesh scale={1.08}>
            <sphereGeometry args={[0.5, 36, 36]} />
            <meshBasicMaterial
              color={primaryColor}
              transparent
              opacity={0.22}
              side={THREE.BackSide}
              blending={THREE.AdditiveBlending}
              depthWrite={false}
            />
          </mesh>
          {/* Outer Extended Solar Corona */}
          <mesh scale={1.24}>
            <sphereGeometry args={[0.5, 32, 32]} />
            <meshBasicMaterial
              color={primaryColor}
              transparent
              opacity={0.09}
              side={THREE.BackSide}
              blending={THREE.AdditiveBlending}
              depthWrite={false}
            />
          </mesh>
          {/* Magnetic Prominence Loops */}
          <mesh position={[0.48, 0.12, 0]} rotation={[0, 0, -0.3]}>
            <torusGeometry args={[0.065, 0.008, 8, 28, Math.PI]} />
            <meshBasicMaterial
              color="#fb923c"
              transparent
              opacity={0.65}
              blending={THREE.AdditiveBlending}
              depthWrite={false}
            />
          </mesh>
        </>
      )}
    </group>
  );
};

const NeutronStarPulsarModel: React.FC<{ segments: number }> = ({ segments }) => {
  const starMat = useMemo(() => createStarShaderMaterial(28000), []);
  return (
    <group rotation={[0, 0, 0.38]}>
      {/* Ultra-dense 25 km Neutron Sphere (diameter = 1.0) */}
      <mesh material={starMat}>
        <sphereGeometry args={[0.5, segments, segments]} />
      </mesh>
      {/* Relativistic Polar Lighthouse Beams */}
      {[1, -1].map((dir, idx) => (
        <mesh
          key={idx}
          position={[0, dir * 0.95, 0]}
          rotation={[dir > 0 ? 0 : Math.PI, 0, 0]}
        >
          <coneGeometry args={[0.16, 1.1, 24, 1, true]} />
          <meshBasicMaterial
            color="#38bdf8"
            transparent
            opacity={0.28}
            side={THREE.DoubleSide}
            blending={THREE.AdditiveBlending}
            depthWrite={false}
          />
        </mesh>
      ))}
      {/* Dipole Magnetosphere Field Loops */}
      {[0, Math.PI / 2, Math.PI, (3 * Math.PI) / 2].map((angle, idx) => (
        <mesh key={`m-${idx}`} position={[Math.cos(angle) * 0.35, 0, Math.sin(angle) * 0.35]} rotation={[0, -angle, 0]}>
          <torusGeometry args={[0.35, 0.005, 8, 40]} />
          <meshBasicMaterial
            color="#c084fc"
            transparent
            opacity={0.42}
            blending={THREE.AdditiveBlending}
            depthWrite={false}
          />
        </mesh>
      ))}
    </group>
  );
};

const BlackHoleModel: React.FC<{
  isQuasar: boolean;
  innerColor: string;
  outerColor: string;
}> = ({ isQuasar, innerColor, outerColor }) => {
  const diskMat = useMemo(
    () => createAccretionDiskMaterial(innerColor, outerColor),
    [innerColor, outerColor]
  );

  return (
    <group>
      {/* Event Horizon Shadow (diameter = 1.0 exact Schwarzschild diameter!) */}
      <mesh>
        <sphereGeometry args={[0.5, 48, 48]} />
        <meshBasicMaterial color="#000000" />
      </mesh>
      {/* Photon Sphere Rim */}
      <mesh scale={1.04}>
        <sphereGeometry args={[0.5, 40, 40]} />
        <meshBasicMaterial
          color={innerColor}
          transparent
          opacity={0.32}
          side={THREE.BackSide}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
        />
      </mesh>
      {/* Equatorial Relativistic Accretion Disk */}
      <mesh material={diskMat} rotation={[-Math.PI / 2.25, 0.12, 0]}>
        <planeGeometry args={[3.8, 3.8]} />
      </mesh>
      {/* Gravitationally Lensed Upper/Lower Halo Arch */}
      <mesh material={diskMat} rotation={[0.15, 0, 0]} scale={[0.84, 0.84, 0.84]}>
        <planeGeometry args={[3.4, 3.4]} />
      </mesh>
      {/* Relativistic Astrophysical Jets for Quasar TON 618 */}
      {isQuasar &&
        [1, -1].map((dir, idx) => (
          <mesh
            key={idx}
            position={[0, dir * 1.35, 0]}
            rotation={[dir > 0 ? 0 : Math.PI, 0, 0]}
          >
            <coneGeometry args={[0.14, 1.9, 20, 1, true]} />
            <meshBasicMaterial
              color="#60a5fa"
              transparent
              opacity={0.32}
              side={THREE.DoubleSide}
              blending={THREE.AdditiveBlending}
              depthWrite={false}
            />
          </mesh>
        ))}
    </group>
  );
};

const NebulaModel: React.FC<{
  isRingNebula: boolean;
  c1: string;
  c2: string;
  c3: string;
}> = ({ isRingNebula, c1, c2, c3 }) => {
  if (isRingNebula) {
    return (
      <group rotation={[0.5, 0.3, 0]}>
        {/* Outer Ionized Nitrogen/Hydrogen Crimson Shell (diameter = 1.0) */}
        <mesh>
          <torusGeometry args={[0.39, 0.11, 24, 64]} />
          <meshBasicMaterial
            color={c2}
            transparent
            opacity={0.38}
            blending={THREE.AdditiveBlending}
            depthWrite={false}
          />
        </mesh>
        {/* Inner Doubly Ionized Oxygen [O III] Teal Glow */}
        <mesh>
          <sphereGeometry args={[0.34, 32, 32]} />
          <meshBasicMaterial
            color={c1}
            transparent
            opacity={0.28}
            blending={THREE.AdditiveBlending}
            depthWrite={false}
          />
        </mesh>
        {/* Central Hot White Dwarf Remnant */}
        <mesh>
          <sphereGeometry args={[0.016, 12, 12]} />
          <meshBasicMaterial color="#ffffff" />
        </mesh>
      </group>
    );
  }

  // Diffuse Star-Forming Emission Nebula (Orion M42)
  const lobes: { pos: [number, number, number]; s: [number, number, number]; col: string; op: number }[] = [
    { pos: [0, 0, 0], s: [1.0, 0.78, 0.85], col: c1, op: 0.24 },
    { pos: [0.14, 0.08, 0.08], s: [0.68, 0.58, 0.62], col: c2, op: 0.28 },
    { pos: [-0.15, -0.06, 0.1], s: [0.62, 0.52, 0.58], col: c3, op: 0.24 },
  ];

  return (
    <group>
      {lobes.map((l, idx) => (
        <mesh key={idx} position={l.pos} scale={l.s}>
          <dodecahedronGeometry args={[0.5, 3]} />
          <meshBasicMaterial
            color={l.col}
            transparent
            opacity={l.op}
            blending={THREE.AdditiveBlending}
            depthWrite={false}
          />
        </mesh>
      ))}
      {/* Trapezium Young OB Star Cluster Core */}
      {[
        [0.02, 0.02, 0],
        [-0.03, 0.01, 0.02],
        [0.01, -0.03, -0.02],
        [-0.02, -0.02, -0.03],
      ].map((p, idx) => (
        <mesh key={`tr-${idx}`} position={p as [number, number, number]}>
          <sphereGeometry args={[0.014, 10, 10]} />
          <meshBasicMaterial color="#e0f2fe" />
        </mesh>
      ))}
    </group>
  );
};

const LocalStellarNeighborhoodModel: React.FC<{
  quality: 'low' | 'medium' | 'high' | 'ultra';
}> = () => (
  // Span = 1.0 (= 4.2465 ly from Sun at -0.5 to Proxima/Alpha Centauri at +0.5)
  <group>
    <mesh rotation={[0, 0, Math.PI / 2]}>
      <cylinderGeometry args={[0.002, 0.002, 1.0, 6]} />
      <meshBasicMaterial color="#38bdf8" transparent opacity={0.45} />
    </mesh>
    {/* Sun side */}
    <mesh position={[-0.5, 0, 0]}>
      <sphereGeometry args={[0.022, 16, 16]} />
      <meshBasicMaterial color="#fde047" />
    </mesh>
    {/* Proxima Centauri + Alpha Centauri A/B triple system */}
    <mesh position={[0.5, 0, 0]}>
      <sphereGeometry args={[0.016, 16, 16]} />
      <meshBasicMaterial color="#ef4444" />
    </mesh>
    <mesh position={[0.48, 0.045, 0.03]}>
      <sphereGeometry args={[0.024, 16, 16]} />
      <meshBasicMaterial color="#fef3c7" />
    </mesh>
  </group>
);

const StarClusterCloudModel: React.FC<{
  quality: 'low' | 'medium' | 'high' | 'ultra';
  isOortCloud: boolean;
}> = ({ quality, isOortCloud }) => {
  const [geo, setGeo] = useState<THREE.BufferGeometry | null>(null);
  const mat = useMemo(() => createSoftParticleMaterial(isOortCloud ? 9.0 : 13.5), [isOortCloud]);

  useEffect(() => {
    let active = true;
    const count = QUALITY_PROFILES[quality].clusterParticles;
    void requestPointCloudDataset({
      task: 'star-cluster',
      count,
      seed: isOortCloud ? 505 : 777,
    }).then((data) => {
      if (!active || data.positions.length === 0) return;
      const g = new THREE.BufferGeometry();
      if (isOortCloud) {
        // Hollow out inner core slightly for spherical Oort shell
        const pos = data.positions.slice();
        for (let i = 0; i < count; i++) {
          const x = pos[i * 3];
          const y = pos[i * 3 + 1];
          const z = pos[i * 3 + 2];
          const len = Math.max(1e-4, Math.hypot(x, y, z));
          const shellR = 0.22 + (len / 0.5) * 0.28;
          pos[i * 3] = (x / len) * shellR;
          pos[i * 3 + 1] = (y / len) * shellR;
          pos[i * 3 + 2] = (z / len) * shellR;
        }
        g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
      } else {
        g.setAttribute('position', new THREE.BufferAttribute(data.positions.slice(), 3));
      }
      g.setAttribute('color', new THREE.BufferAttribute(data.colors.slice(), 3));
      g.setAttribute('aSize', new THREE.BufferAttribute(data.sizes.slice(), 1));
      setGeo((prev) => {
        prev?.dispose();
        return g;
      });
    });
    return () => {
      active = false;
    };
  }, [quality, isOortCloud]);

  return <group>{geo && <points geometry={geo} material={mat} />}</group>;
};

const SpiralGalaxyModel: React.FC<{
  quality: 'low' | 'medium' | 'high' | 'ultra';
  isMilkyWay: boolean;
}> = ({ quality, isMilkyWay }) => {
  const [geo, setGeo] = useState<THREE.BufferGeometry | null>(null);
  const mat = useMemo(() => createSoftParticleMaterial(13.0), []);

  useEffect(() => {
    let active = true;
    const count = QUALITY_PROFILES[quality].galaxyParticles;
    void requestPointCloudDataset({
      task: 'spiral-galaxy',
      count,
      seed: isMilkyWay ? 2026 : 3131,
    }).then((data) => {
      if (!active || data.positions.length === 0) return;
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.BufferAttribute(data.positions.slice(), 3));
      g.setAttribute('color', new THREE.BufferAttribute(data.colors.slice(), 3));
      g.setAttribute('aSize', new THREE.BufferAttribute(data.sizes.slice(), 1));
      setGeo((prev) => {
        prev?.dispose();
        return g;
      });
    });
    return () => {
      active = false;
    };
  }, [quality, isMilkyWay]);

  return (
    <group rotation={isMilkyWay ? [0.42, 0, 0.12] : [0.95, 0.25, -0.35]}>
      {geo && <points geometry={geo} material={mat} />}
      {/* Central Galactic Bulge Core Glow */}
      <mesh scale={[1.3, 0.45, 0.85]}>
        <sphereGeometry args={[0.075, 24, 24]} />
        <meshBasicMaterial
          color="#fef3c7"
          transparent
          opacity={0.45}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
        />
      </mesh>
      {/* Solar System Location Reticle at ~26,670 ly from Galactic Center (r = 0.255 of 105,000 ly diameter) */}
      {isMilkyWay && (
        <group position={[0.21, 0.008, 0.145]}>
          <mesh rotation={[-Math.PI / 2, 0, 0]}>
            <ringGeometry args={[0.016, 0.022, 24]} />
            <meshBasicMaterial color="#38bdf8" side={THREE.DoubleSide} />
          </mesh>
        </group>
      )}
    </group>
  );
};

const EllipticalGalaxyModel: React.FC<{
  quality: 'low' | 'medium' | 'high' | 'ultra';
}> = ({ quality }) => {
  const [geo, setGeo] = useState<THREE.BufferGeometry | null>(null);
  const mat = useMemo(() => createSoftParticleMaterial(15.0), []);

  useEffect(() => {
    let active = true;
    const count = Math.floor(QUALITY_PROFILES[quality].clusterParticles * 0.9);
    void requestPointCloudDataset({
      task: 'star-cluster',
      count,
      seed: 1101,
    }).then((data) => {
      if (!active || data.positions.length === 0) return;
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.BufferAttribute(data.positions.slice(), 3));
      g.setAttribute('color', new THREE.BufferAttribute(data.colors.slice(), 3));
      g.setAttribute('aSize', new THREE.BufferAttribute(data.sizes.slice(), 1));
      setGeo((prev) => {
        prev?.dispose();
        return g;
      });
    });
    return () => {
      active = false;
    };
  }, [quality]);

  return (
    <group scale={[1.0, 0.62, 0.72]}>
      {geo && <points geometry={geo} material={mat} />}
      <mesh>
        <sphereGeometry args={[0.26, 28, 28]} />
        <meshBasicMaterial
          color="#fde68a"
          transparent
          opacity={0.32}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
        />
      </mesh>
    </group>
  );
};

const GalaxyGroupModel: React.FC<{ isCluster: boolean }> = ({ isCluster }) => {
  const members = useMemo(() => {
    const count = isCluster ? 48 : 16;
    const list: { pos: [number, number, number]; r: number; col: string; rot: [number, number, number] }[] = [];
    for (let i = 0; i < count; i++) {
      const seed1 = Math.sin(i * 19.31 + 1.2);
      const seed2 = Math.cos(i * 43.17 + 2.4);
      const seed3 = Math.sin(i * 71.93 + 0.7);
      const rad = i < 2 && !isCluster ? 0.16 : Math.abs(seed1) * 0.45;
      list.push({
        pos: [
          i === 0 && !isCluster ? -0.14 : seed1 * rad,
          seed2 * rad * 0.65,
          i === 1 && !isCluster ? 0.14 : seed3 * rad,
        ],
        r: i < 2 ? 0.048 : 0.012 + Math.abs(seed2) * 0.018,
        col: i % 3 === 0 ? '#fde68a' : '#93c5fd',
        rot: [seed1 * 2, seed2 * 2, seed3 * 2],
      });
    }
    return list;
  }, [isCluster]);

  return (
    <group>
      <mesh>
        <sphereGeometry args={[0.5, 32, 32]} />
        <meshBasicMaterial
          color="#6366f1"
          wireframe
          transparent
          opacity={0.12}
          depthWrite={false}
        />
      </mesh>
      {members.map((m, idx) => (
        <mesh key={idx} position={m.pos} rotation={m.rot} scale={[1.0, 0.25, 1.0]}>
          <sphereGeometry args={[m.r, 14, 14]} />
          <meshBasicMaterial
            color={m.col}
            transparent
            opacity={0.85}
            blending={THREE.AdditiveBlending}
            depthWrite={false}
          />
        </mesh>
      ))}
    </group>
  );
};

const CosmicWebModel: React.FC<{
  quality: 'low' | 'medium' | 'high' | 'ultra';
  isFilamentStrip: boolean;
}> = ({ quality, isFilamentStrip }) => {
  const [pointsGeo, setPointsGeo] = useState<THREE.BufferGeometry | null>(null);
  const [linesGeo, setLinesGeo] = useState<THREE.BufferGeometry | null>(null);
  const mat = useMemo(() => createSoftParticleMaterial(11.5), []);

  useEffect(() => {
    let active = true;
    const count = QUALITY_PROFILES[quality].cosmicWebParticles;
    void requestPointCloudDataset({
      task: 'cosmic-web',
      count,
      seed: isFilamentStrip ? 1370 : 9300,
    }).then((data) => {
      if (!active || data.positions.length === 0) return;
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.BufferAttribute(data.positions.slice(), 3));
      g.setAttribute('color', new THREE.BufferAttribute(data.colors.slice(), 3));
      g.setAttribute('aSize', new THREE.BufferAttribute(data.sizes.slice(), 1));
      setPointsGeo((prev) => {
        prev?.dispose();
        return g;
      });

      if (data.extraLines) {
        const lg = new THREE.BufferGeometry();
        lg.setAttribute('position', new THREE.BufferAttribute(data.extraLines.slice(), 3));
        setLinesGeo((prev) => {
          prev?.dispose();
          return lg;
        });
      }
    });
    return () => {
      active = false;
    };
  }, [quality, isFilamentStrip]);

  return (
    <group scale={isFilamentStrip ? [1.0, 0.36, 0.42] : [1, 1, 1]}>
      {linesGeo && (
        <lineSegments geometry={linesGeo}>
          <lineBasicMaterial
            color="#6366f1"
            transparent
            opacity={0.22}
            blending={THREE.AdditiveBlending}
            depthWrite={false}
          />
        </lineSegments>
      )}
      {pointsGeo && <points geometry={pointsGeo} material={mat} />}
    </group>
  );
};

const ObservableUniverseHorizonModel: React.FC<{
  quality: 'low' | 'medium' | 'high' | 'ultra';
}> = ({ quality }) => {
  // Soft causal Particle Horizon sphere (NO rigid opaque wall; cosmos continues seamlessly beyond!)
  return (
    <group>
      {/* Interior Large-Scale Cosmic Web Filling the Comoving Horizon */}
      <group scale={0.94}>
        <CosmicWebModel quality={quality} isFilamentStrip={false} />
      </group>
      {/* Soft Cosmic Microwave Background (CMB) Last-Scattering Horizon Veil */}
      <mesh>
        <sphereGeometry args={[0.5, 56, 56]} />
        <meshBasicMaterial
          color="#38bdf8"
          transparent
          opacity={0.11}
          side={THREE.BackSide}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
        />
      </mesh>
      {/* Subtle Coordinate Meridians Marking the 93-Gly Causal Light-Cone Horizon */}
      <mesh>
        <sphereGeometry args={[0.5, 24, 16]} />
        <meshBasicMaterial
          color="#818cf8"
          wireframe
          transparent
          opacity={0.14}
          depthWrite={false}
        />
      </mesh>
    </group>
  );
};
