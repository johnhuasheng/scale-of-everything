import React, { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame, useThree } from '@react-three/fiber';
import { REALMS } from '../../data/realms';
import { scaleEngine, smoothstep } from '../../engine/scaleEngine';
import { QUALITY_PROFILES } from '../../engine/resourceManager';
import { createSoftParticleMaterial } from '../../shaders/scientificShaders';

interface AtmosphereBackdropProps {
  quality: 'low' | 'medium' | 'high' | 'ultra';
}

export const AtmosphereBackdrop: React.FC<AtmosphereBackdropProps> = ({ quality }) => {
  const { scene } = useThree();
  const bgColorRef = useRef(new THREE.Color('#070b14'));
  const targetColorRef = useRef(new THREE.Color('#070b14'));

  const ringRefs = [
    useRef<THREE.Mesh>(null),
    useRef<THREE.Mesh>(null),
    useRef<THREE.Mesh>(null),
  ];

  const starMat = useMemo(() => createSoftParticleMaterial(9.5), []);
  const cellBokehMat = useMemo(() => createSoftParticleMaterial(14.0), []);

  const starGeo = useMemo(() => {
    const count = QUALITY_PROFILES[quality].bgStarCount;
    const pos = new Float32Array(count * 3);
    const col = new Float32Array(count * 3);
    const sizes = new Float32Array(count);

    for (let i = 0; i < count; i++) {
      const u = Math.random();
      const cosT = Math.random() * 2 - 1;
      const sinT = Math.sqrt(Math.max(0, 1 - cosT * cosT));
      const phi = Math.random() * Math.PI * 2;
      const r = 42 + u * 45;
      pos[i * 3] = r * sinT * Math.cos(phi);
      pos[i * 3 + 1] = r * cosT;
      pos[i * 3 + 2] = r * sinT * Math.sin(phi);

      const tint = Math.random();
      if (tint < 0.2) {
        col[i * 3] = 0.65;
        col[i * 3 + 1] = 0.82;
        col[i * 3 + 2] = 1.0;
      } else if (tint < 0.4) {
        col[i * 3] = 1.0;
        col[i * 3 + 1] = 0.88;
        col[i * 3 + 2] = 0.68;
      } else {
        col[i * 3] = 0.92;
        col[i * 3 + 1] = 0.95;
        col[i * 3 + 2] = 1.0;
      }
      sizes[i] = 0.55 + Math.random() * 1.1;
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    g.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));
    return g;
  }, [quality]);

  const bokehGeo = useMemo(() => {
    const count = 450;
    const pos = new Float32Array(count * 3);
    const col = new Float32Array(count * 3);
    const sizes = new Float32Array(count);
    for (let i = 0; i < count; i++) {
      pos[i * 3] = (Math.random() - 0.5) * 14;
      pos[i * 3 + 1] = (Math.random() - 0.5) * 14;
      pos[i * 3 + 2] = (Math.random() - 0.5) * 14;
      col[i * 3] = 0.18;
      col[i * 3 + 1] = 0.82;
      col[i * 3 + 2] = 0.68;
      sizes[i] = 0.6 + Math.random() * 1.2;
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    g.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));
    return g;
  }, []);

  const starPointsRef = useRef<THREE.Points>(null);
  const bokehPointsRef = useRef<THREE.Points>(null);

  useFrame((_, dt) => {
    const s = scaleEngine.currentLogScale;

    // 1. Smoothly blend realm background atmosphere color
    let activeRealm = REALMS[4];
    for (const r of REALMS) {
      if (s >= r.minLog && s < r.maxLog) {
        activeRealm = r;
        break;
      }
    }
    targetColorRef.current.set(activeRealm.bgBottomHex);
    bgColorRef.current.lerp(targetColorRef.current, Math.min(1, dt * 3.5));
    scene.background = bgColorRef.current;

    // 2. Infinite Multiscale Power-of-Ten Caliper Rings (10^k meters)
    const frac = s - Math.floor(s); // [0, 1)
    const offsets = [-1, 0, 1];
    offsets.forEach((kOff, idx) => {
      const mesh = ringRefs[idx].current;
      if (!mesh) return;
      const relExp = kOff - frac; // ranges from [-2, 1]
      const radius = 0.5 * Math.pow(10, relExp);
      mesh.scale.setScalar(radius);
      // Center ground ring at y = -0.5 in everyday human world, or equatorial plane y = 0 elsewhere
      const humanGroundBlend =
        smoothstep(-2.5, -0.8, s) * (1 - smoothstep(1.8, 3.2, s));
      mesh.position.set(
        -scaleEngine.currentFocusOffset.x,
        -0.5 * humanGroundBlend - scaleEngine.currentFocusOffset.y,
        -scaleEngine.currentFocusOffset.z
      );
      const alpha =
        smoothstep(-1.85, -0.9, relExp) *
        (1 - smoothstep(0.35, 0.98, relExp)) *
        0.22;
      const mat = mesh.material as THREE.MeshBasicMaterial;
      mat.opacity = alpha;
      mat.color.set(activeRealm.accentHex);
      mesh.visible = alpha > 0.005;
    });

    // 3. Space Starfield visibility: shines inside Solar System & Milky Way (7 <= S <= 20.5),
    // fades out inside Earth's atmosphere AND fades out in intergalactic space outside the Milky Way!
    const starAlpha =
      smoothstep(6.4, 7.6, s) * (1 - smoothstep(20.2, 21.6, s)) * 0.85;
    starMat.uniforms.uOpacity.value = starAlpha;
    if (starPointsRef.current) {
      starPointsRef.current.visible = starAlpha > 0.005;
    }

    // 4. Cellular / Molecular aqueous Tyndall micro-particles (-9.5 <= S <= -3.0)
    const bokehAlpha =
      smoothstep(-10.0, -8.2, s) * (1 - smoothstep(-3.6, -2.5, s)) * 0.25;
    cellBokehMat.uniforms.uOpacity.value = bokehAlpha;
    if (bokehPointsRef.current) {
      bokehPointsRef.current.visible = bokehAlpha > 0.005;
      bokehPointsRef.current.rotation.y += dt * 0.03;
    }
  });

  return (
    <group>
      {/* 3 Nested Power-of-10 Metric Reference Rings */}
      {ringRefs.map((ref, idx) => (
        <mesh key={idx} ref={ref} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[0.992, 1.0, 96]} />
          <meshBasicMaterial
            color="#38bdf8"
            side={THREE.DoubleSide}
            transparent
            opacity={0.18}
            depthWrite={false}
          />
        </mesh>
      ))}

      <points ref={starPointsRef} geometry={starGeo} material={starMat} />
      <points ref={bokehPointsRef} geometry={bokehGeo} material={cellBokehMat} />
    </group>
  );
};
