import React, { useRef, useState } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { Html } from '@react-three/drei';
import {
  Language,
  MoleculeRenderStyle,
  ScienceEntity,
  SolarSystemViewMode,
} from '../../types/science';
import {
  computeEntityOpacity,
  computeEntityRawNormalizedPosition,
  scaleEngine,
} from '../../engine/scaleEngine';
import { ExhibitModelSwitch } from './models/ExhibitModelSwitch';

interface ExhibitNodeProps {
  entity: ScienceEntity;
  isSelected: boolean;
  language: Language;
  moleculeStyle: MoleculeRenderStyle;
  showBohrRing: boolean;
  solarSystemMode: SolarSystemViewMode;
  exaggerateOrbitalPlanets: boolean;
  quality: 'low' | 'medium' | 'high' | 'ultra';
  uiHidden: boolean;
  onSelect: (id: string) => void;
}

const _rawPos = new THREE.Vector3();

// Exhibits that sit upright on the reference ground in the everyday world shouldn't tumble
const STATIC_UPRIGHT_ARCHETYPES = new Set([
  'adult-human',
  'bicycle',
  'car',
  'giraffe',
  'elephant',
  'bus',
  'trex',
  'blue-whale',
  'airliner',
  'football-pitch',
  'saturn-v',
  'aircraft-carrier',
  'skyscraper',
  'mountain-everest',
  'mariana-trench',
  'metropolis',
  'atmosphere-layer',
  'mountain-range',
]);

export const ExhibitNode: React.FC<ExhibitNodeProps> = ({
  entity,
  isSelected,
  language,
  moleculeStyle,
  showBohrRing,
  solarSystemMode,
  exaggerateOrbitalPlanets,
  quality,
  uiHidden,
  onSelect,
}) => {
  const outerGroupRef = useRef<THREE.Group>(null);
  const spinGroupRef = useRef<THREE.Group>(null);
  const [labelVisible, setLabelVisible] = useState(false);

  const shouldIdleSpin = !STATIC_UPRIGHT_ARCHETYPES.has(entity.archetype);

  useFrame((state, dt) => {
    const group = outerGroupRef.current;
    if (!group) return;

    const s = scaleEngine.currentLogScale;
    const delta = entity.logScale - s;

    const isFocused = scaleEngine.focusedEntityId === entity.id;
    const opacity = computeEntityOpacity(delta, entity.isAxisSpine, isFocused);

    if (opacity <= 0.004) {
      group.visible = false;
      if (labelVisible) setLabelVisible(false);
      return;
    }

    group.visible = true;
    const normalizedScale = Math.pow(10, Math.max(-4, Math.min(3, delta)));

    // Compute normalized position minus global smooth focus pan
    computeEntityRawNormalizedPosition(entity, s, solarSystemMode, _rawPos);

    // Align upright everyday objects onto shared studio floor y = -0.5 * humanSize when near human scale
    let groundAlignY = 0;
    if (
      STATIC_UPRIGHT_ARCHETYPES.has(entity.archetype) &&
      entity.id !== 'football-pitch' &&
      entity.realm === 'everyday'
    ) {
      // Bottom of normalized [-0.5, 0.5] box rests on y = 0 plane, shifted by -0.5 of human reference
      const humanNormSize = Math.pow(10, Math.max(-4, Math.min(3, Math.log10(1.72) - s)));
      groundAlignY = normalizedScale * 0.5 - humanNormSize * 0.5;
    } else if (entity.id === 'football-pitch') {
      const humanNormSize = Math.pow(10, Math.max(-4, Math.min(3, Math.log10(1.72) - s)));
      groundAlignY = -humanNormSize * 0.5;
    }

    group.position.set(
      _rawPos.x - scaleEngine.currentFocusOffset.x,
      _rawPos.y + groundAlignY - scaleEngine.currentFocusOffset.y,
      _rawPos.z - scaleEngine.currentFocusOffset.z
    );
    group.scale.setScalar(normalizedScale);

    if (shouldIdleSpin && spinGroupRef.current) {
      spinGroupRef.current.rotation.y += dt * 0.16;
    }

    // Update material & shader opacities + time uniforms without React re-renders
    const elapsed = state.clock.elapsedTime;
    group.traverse((child) => {
      const mesh = child as THREE.Mesh | THREE.Points | THREE.LineSegments;
      if (!('material' in mesh) || !mesh.material) return;
      const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      for (const m of mats) {
        if ((m as THREE.ShaderMaterial).isShaderMaterial) {
          const sm = m as THREE.ShaderMaterial;
          if (sm.uniforms.uTime) sm.uniforms.uTime.value = elapsed;
          if (sm.uniforms.uOpacity) sm.uniforms.uOpacity.value = opacity;
          if (sm.uniforms.uScaleMultiplier) {
            sm.uniforms.uScaleMultiplier.value = Math.max(0.4, Math.min(2.2, normalizedScale));
          }
        } else {
          if (m.userData.baseOpacity === undefined) {
            m.userData.baseOpacity = m.opacity ?? 1;
            m.userData.wasTransparent = m.transparent ?? false;
          }
          const targetAlpha = (m.userData.baseOpacity as number) * opacity;
          m.transparent = true;
          m.opacity = targetAlpha;
          m.depthWrite = targetAlpha > 0.88 && !m.userData.wasTransparent;
        }
      }
    });

    // Show clean 3D floating tag only for hero-scale objects (avoiding sub-scale label crowding)
    const minTagDelta = isSelected ? -1.35 : -0.52;
    const maxTagDelta = isSelected ? 0.65 : 0.42;
    const showTag = !uiHidden && delta >= minTagDelta && delta <= maxTagDelta && opacity > 0.45;
    if (showTag !== labelVisible) {
      setLabelVisible(showTag);
    }
  });

  return (
    <group
      ref={outerGroupRef}
      onClick={(e) => {
        e.stopPropagation();
        onSelect(entity.id);
      }}
    >
      <group ref={spinGroupRef}>
        <ExhibitModelSwitch
          entity={entity}
          moleculeStyle={moleculeStyle}
          showBohrRing={showBohrRing}
          quality={quality}
          exaggerateOrbitalPlanets={exaggerateOrbitalPlanets}
        />
      </group>

      {labelVisible && (
        <Html
          position={[0, 0.58, 0]}
          center
          distanceFactor={3.2}
          zIndexRange={[10, 0]}
          style={{ pointerEvents: 'auto' }}
        >
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onSelect(entity.id);
            }}
            className={`px-2.5 py-1 rounded-full text-xs whitespace-nowrap transition-all border backdrop-blur-md flex items-center gap-1.5 shadow-lg ${
              isSelected
                ? 'bg-sky-500/25 border-sky-400/70 text-white font-medium scale-105'
                : 'bg-slate-950/70 border-slate-700/60 text-slate-200 hover:border-sky-400/60 hover:text-white'
            }`}
          >
            <span
              className="w-1.5 h-1.5 rounded-full shrink-0"
              style={{ backgroundColor: entity.visualParams.primaryColor }}
            />
            <span>{language === 'zh' ? entity.nameZh : entity.nameEn}</span>
            <span className="font-mono text-[10px] text-sky-300/90">
              {entity.scientificNotation}
            </span>
          </button>
        </Html>
      )}
    </group>
  );
};
