import React, { useRef } from 'react';
import * as THREE from 'three';
import { Canvas, useFrame } from '@react-three/fiber';
import { Html, OrbitControls } from '@react-three/drei';
import {
  ComparisonLayoutMode,
  Language,
  MoleculeRenderStyle,
  ScienceEntity,
} from '../../types/science';
import { ExhibitModelSwitch } from './models/ExhibitModelSwitch';
import { formatReadableScale } from '../../utils/units';

interface SingleRotatingExhibitProps {
  entity: ScienceEntity;
  position: [number, number, number];
  scale: number;
  translucentOuter?: boolean;
  moleculeStyle: MoleculeRenderStyle;
  quality: 'low' | 'medium' | 'high' | 'ultra';
  label?: string;
  subLabel?: string;
  isSubPixelTrueScale?: boolean;
  lang: Language;
}

const SingleComparisonItem: React.FC<SingleRotatingExhibitProps> = ({
  entity,
  position,
  scale,
  translucentOuter = false,
  moleculeStyle,
  quality,
  label,
  subLabel,
  isSubPixelTrueScale = false,
  lang,
}) => {
  const spinRef = useRef<THREE.Group>(null);

  useFrame((state, dt) => {
    if (!spinRef.current) return;
    spinRef.current.rotation.y += dt * 0.25;
    const elapsed = state.clock.elapsedTime;
    spinRef.current.traverse((child) => {
      const m = child as THREE.Mesh;
      if (!m.material) return;
      const mats = Array.isArray(m.material) ? m.material : [m.material];
      for (const mat of mats) {
        if ((mat as THREE.ShaderMaterial).isShaderMaterial) {
          const sm = mat as THREE.ShaderMaterial;
          if (sm.uniforms.uTime) sm.uniforms.uTime.value = elapsed;
          if (sm.uniforms.uOpacity) sm.uniforms.uOpacity.value = translucentOuter ? 0.36 : 1.0;
        } else if (translucentOuter) {
          mat.transparent = true;
          mat.opacity = 0.32;
          mat.depthWrite = false;
        }
      }
    });
  });

  return (
    <group position={position}>
      {!isSubPixelTrueScale && (
        <group ref={spinRef} scale={scale}>
          <ExhibitModelSwitch
            entity={entity}
            moleculeStyle={moleculeStyle}
            showBohrRing={true}
            quality={quality}
            exaggerateOrbitalPlanets={false}
          />
        </group>
      )}

      {/* When true 1:1 scale makes an object < 1 pixel, NEVER fake its size; show exact true-position reticle! */}
      {isSubPixelTrueScale && (
        <Html center>
          <div className="flex flex-col items-center pointer-events-none">
            <div className="w-4 h-4 rounded-full border border-amber-400/90 flex items-center justify-center animate-pulse">
              <div className="w-1 h-1 rounded-full bg-amber-300" />
            </div>
            <span className="mt-1 px-2 py-0.5 rounded bg-amber-500/20 border border-amber-400/50 text-[10px] text-amber-200 whitespace-nowrap">
              {lang === 'zh' ? '真实比例 < 1 像素（未失真放大）' : 'True 1:1 < 1 px (Unexaggerated)'}
            </span>
          </div>
        </Html>
      )}

      {label && (
        <Html position={[0, -Math.max(scale * 0.58, 0.42), 0]} center>
          <div className="px-2.5 py-1 rounded-lg bg-slate-950/85 border border-slate-700/70 text-center whitespace-nowrap pointer-events-none shadow-lg">
            <div className="text-xs font-semibold text-slate-100">{label}</div>
            {subLabel && <div className="text-[10px] font-mono text-sky-300">{subLabel}</div>}
          </div>
        </Html>
      )}
    </group>
  );
};

interface ComparisonStage3DProps {
  entities: ScienceEntity[];
  layout: Exclude<ComparisonLayoutMode, 'split-viewport'>;
  moleculeStyle: MoleculeRenderStyle;
  quality: 'low' | 'medium' | 'high' | 'ultra';
  language: Language;
}

export const ComparisonStage3D: React.FC<ComparisonStage3DProps> = ({
  entities,
  layout,
  moleculeStyle,
  quality,
  language,
}) => {
  const sorted = [...entities].sort((a, b) => a.logScale - b.logScale);
  const maxLog = sorted[sorted.length - 1]?.logScale ?? 0;
  const minLog = sorted[0]?.logScale ?? 0;

  return (
    <Canvas
      camera={{ position: [0, 0.55, 3.3], fov: 45, near: 0.005, far: 120 }}
      gl={{ antialias: true, powerPreference: 'high-performance' }}
    >
      <color attach="background" args={['#050914']} />
      <ambientLight intensity={0.75} />
      <directionalLight position={[5, 8, 6]} intensity={1.35} />
      <directionalLight position={[-4, -3, -4]} intensity={0.4} color="#38bdf8" />

      {/* Reference Studio Floor Grid */}
      <gridHelper args={[10, 20, '#1e293b', '#0f172a']} position={[0, -0.75, 0]} />

      {sorted.map((ent, idx) => {
        const readable = formatReadableScale(ent.logScale, language, 'auto');
        const name = language === 'zh' ? ent.nameZh : ent.nameEn;

        if (layout === 'concentric') {
          const trueScale = Math.pow(10, ent.logScale - maxLog) * 1.35;
          const isSubPx = trueScale < 0.003;
          const isOuter = idx > 0;
          return (
            <SingleComparisonItem
              key={ent.id}
              entity={ent}
              position={[0, 0, 0]}
              scale={Math.max(0.003, trueScale)}
              translucentOuter={isOuter && sorted.length > 1}
              moleculeStyle={moleculeStyle}
              quality={quality}
              isSubPixelTrueScale={isSubPx}
              lang={language}
              label={idx === sorted.length - 1 ? `${name} (${readable.primary})` : undefined}
            />
          );
        }

        if (layout === 'logarithmic') {
          const spacing = 1.35;
          const x = (idx - (sorted.length - 1) / 2) * spacing;
          const normRank =
            maxLog === minLog ? 0.65 : (ent.logScale - minLog) / (maxLog - minLog);
          const logVisualScale = 0.28 + normRank * 0.72;
          return (
            <SingleComparisonItem
              key={ent.id}
              entity={ent}
              position={[x, 0, 0]}
              scale={logVisualScale}
              moleculeStyle={moleculeStyle}
              quality={quality}
              lang={language}
              label={name}
              subLabel={`10^${ent.logScale.toFixed(1)} m (${readable.primary})`}
            />
          );
        }

        // Default: 'side-by-side' 100% TRUE PHYSICAL PROPORTION
        const trueScale = Math.pow(10, ent.logScale - maxLog) * 1.25;
        const isSubPx = trueScale < 0.0035;
        const spacing = 1.38;
        const x = (idx - (sorted.length - 1) / 2) * spacing;

        return (
          <SingleComparisonItem
            key={ent.id}
            entity={ent}
            position={[x, 0, 0]}
            scale={Math.max(0.0035, trueScale)}
            moleculeStyle={moleculeStyle}
            quality={quality}
            isSubPixelTrueScale={isSubPx}
            lang={language}
            label={name}
            subLabel={readable.primary}
          />
        );
      })}

      <OrbitControls enablePan enableZoom enableRotate minDistance={0.6} maxDistance={14} />
    </Canvas>
  );
};

export const SingleSplitViewportCanvas: React.FC<{
  entity: ScienceEntity;
  moleculeStyle: MoleculeRenderStyle;
  quality: 'low' | 'medium' | 'high' | 'ultra';
  language: Language;
}> = ({ entity, moleculeStyle, quality, language }) => (
  <Canvas
    camera={{ position: [0, 0.35, 1.95], fov: 44, near: 0.01, far: 50 }}
    gl={{ antialias: true }}
  >
    <color attach="background" args={['#060b18']} />
    <ambientLight intensity={0.8} />
    <directionalLight position={[4, 6, 5]} intensity={1.35} />
    <SingleComparisonItem
      entity={entity}
      position={[0, 0, 0]}
      scale={1.0}
      moleculeStyle={moleculeStyle}
      quality={quality}
      lang={language}
    />
    <OrbitControls enablePan={false} minDistance={0.9} maxDistance={4.5} />
  </Canvas>
);
