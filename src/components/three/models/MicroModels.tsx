import React, { useEffect, useMemo, useState } from 'react';
import * as THREE from 'three';
import { MoleculeRenderStyle, ScienceEntity } from '../../../types/science';
import { requestPointCloudDataset } from '../../../services/workerClient';
import { QUALITY_PROFILES } from '../../../engine/resourceManager';
import { createSoftParticleMaterial } from '../../../shaders/scientificShaders';

interface MicroModelProps {
  entity: ScienceEntity;
  moleculeStyle: MoleculeRenderStyle;
  showBohrRing: boolean;
  quality: 'low' | 'medium' | 'high' | 'ultra';
}

const ELEMENT_COLORS: Record<string, string> = {
  H: '#f8fafc',
  C: '#38bdf8',
  N: '#818cf8',
  O: '#ef4444',
  P: '#f59e0b',
  S: '#facc15',
};

const ELEMENT_VDW_RADII: Record<string, number> = {
  H: 0.14,
  C: 0.21,
  N: 0.195,
  O: 0.19,
  P: 0.22,
  S: 0.22,
};

export const MicroModelRenderer: React.FC<MicroModelProps> = ({
  entity,
  moleculeStyle,
  showBohrRing,
  quality,
}) => {
  const { archetype, visualParams } = entity;

  switch (archetype) {
    case 'planck-foam':
      return <PlanckFoamModel primary={visualParams.primaryColor} secondary={visualParams.secondaryColor ?? '#38bdf8'} />;
    case 'string-loop':
      return <StringLoopModel color={visualParams.primaryColor} accent={visualParams.secondaryColor ?? '#22d3ee'} />;
    case 'quantum-wavepacket':
      return (
        <QuantumWavepacketModel
          c1={visualParams.primaryColor}
          c2={visualParams.secondaryColor ?? '#6366f1'}
          c3={visualParams.accentColor ?? '#2dd4bf'}
        />
      );
    case 'nucleon-qcd':
      return <NucleonQcdModel isProton={entity.id === 'proton'} />;
    case 'atomic-nucleus':
      return <AtomicNucleusModel count={visualParams.nucleonCount ?? 12} />;
    case 'atom-cloud':
      return (
        <AtomProbabilityCloudModel
          orbitalType={visualParams.orbitalType ?? '1s'}
          color={visualParams.primaryColor}
          showBohrRing={showBohrRing}
          quality={quality}
        />
      );
    case 'molecule':
      if (entity.id === 'fullerene-c60') {
        return <FullereneC60Model moleculeStyle={moleculeStyle} />;
      }
      return <MoleculeModel entity={entity} moleculeStyle={moleculeStyle} />;
    case 'dna-helix':
      return <DnaDoubleHelixModel moleculeStyle={moleculeStyle} />;
    case 'graphene':
      return <GrapheneLatticeModel moleculeStyle={moleculeStyle} />;
    case 'protein-globule':
      return <ProteinTetramerModel />;
    case 'ribosome':
      return <RibosomeModel />;
    case 'virus-corona':
      return <CoronavirusModel />;
    case 'bacteriophage':
      return <BacteriophageModel />;
    case 'mitochondrion':
      return <MitochondrionModel />;
    case 'bacterium':
      return <BacteriumModel />;
    case 'cell-nucleus':
      return <CellNucleusModel />;
    case 'yeast':
      return <YeastCellModel />;
    case 'red-blood-cell':
      return <RedBloodCellModel />;
    case 'white-blood-cell':
      return <WhiteBloodCellModel />;
    case 'animal-cell':
      return <AnimalCellModel />;
    case 'plant-cell':
      return <PlantCellModel />;
    case 'pollen':
      return <PollenGrainModel />;
    case 'hair-strand':
      return <HumanHairModel />;
    case 'neuron':
      return <NeuronCellModel />;
    case 'skin-patch':
      return <SkinPatchModel />;
    case 'paramecium':
      return <ParameciumModel />;
    case 'tardigrade':
      return <TardigradeModel />;
    default:
      return null;
  }
};

const PlanckFoamModel: React.FC<{ primary: string; secondary: string }> = ({ primary, secondary }) => {
  const rings = useMemo(() => [0.48, 0.36, 0.25, 0.16], []);
  return (
    <group>
      {/* Quantum spacetime metric lattice wireframe — NOT a solid sphere */}
      <mesh rotation={[0.4, 0.6, 0.2]}>
        <icosahedronGeometry args={[0.46, 2]} />
        <meshBasicMaterial color={primary} wireframe transparent opacity={0.42} />
      </mesh>
      <mesh rotation={[-0.5, 0.3, 0.8]}>
        <octahedronGeometry args={[0.31, 2]} />
        <meshBasicMaterial color={secondary} wireframe transparent opacity={0.55} />
      </mesh>
      {rings.map((r, idx) => (
        <mesh key={idx} rotation={[idx * 0.7, idx * 0.9, idx * 0.4]}>
          <torusGeometry args={[r, 0.004, 8, 64]} />
          <meshBasicMaterial color={idx % 2 === 0 ? primary : secondary} transparent opacity={0.5} />
        </mesh>
      ))}
    </group>
  );
};

const StringLoopModel: React.FC<{ color: string; accent: string }> = ({ color, accent }) => {
  const geometry = useMemo(() => {
    const pts: THREE.Vector3[] = [];
    const N = 160;
    for (let i = 0; i <= N; i++) {
      const t = (i / N) * Math.PI * 2;
      const r = 0.34 + 0.08 * Math.sin(5 * t) + 0.04 * Math.cos(9 * t);
      const y = 0.11 * Math.sin(3 * t) + 0.05 * Math.cos(7 * t);
      pts.push(new THREE.Vector3(Math.cos(t) * r, y, Math.sin(t) * r));
    }
    const curve = new THREE.CatmullRomCurve3(pts, true);
    return new THREE.TubeGeometry(curve, 160, 0.014, 10, true);
  }, []);

  return (
    <group>
      <mesh geometry={geometry}>
        <meshStandardMaterial color={color} emissive={color} emissiveIntensity={0.85} roughness={0.2} />
      </mesh>
      <mesh geometry={geometry} scale={1.06} rotation={[0.25, 0.4, 0]}>
        <meshBasicMaterial color={accent} wireframe transparent opacity={0.28} />
      </mesh>
    </group>
  );
};

const QuantumWavepacketModel: React.FC<{ c1: string; c2: string; c3: string }> = ({ c1, c2, c3 }) => {
  // Concentric interference wave-shells + phase planes — explicitly non-solid wave excitation
  const shells = [
    { r: 0.12, op: 0.55, col: c1 },
    { r: 0.23, op: 0.34, col: c2 },
    { r: 0.35, op: 0.2, col: c3 },
    { r: 0.47, op: 0.11, col: c1 },
  ];
  return (
    <group>
      {shells.map((s, idx) => (
        <mesh key={idx} rotation={[idx * 0.6, idx * 0.5, 0]}>
          <sphereGeometry args={[s.r, 28, 28]} />
          <meshBasicMaterial
            color={s.col}
            wireframe={idx % 2 === 1}
            transparent
            opacity={s.op}
            depthWrite={false}
            blending={THREE.AdditiveBlending}
          />
        </mesh>
      ))}
      {/* Measurement upper-bound caliper ring */}
      <mesh rotation={[Math.PI / 2, 0, 0]}>
        <ringGeometry args={[0.485, 0.5, 64]} />
        <meshBasicMaterial color="#e2e8f0" side={THREE.DoubleSide} transparent opacity={0.65} />
      </mesh>
    </group>
  );
};

const NucleonQcdModel: React.FC<{ isProton: boolean }> = ({ isProton }) => {
  // 3 valence quark wave-packets (RGB color charge) + gluon flux tubes inside fuzzy femtometer cloud
  const quarkPositions: [number, number, number][] = [
    [0, 0.19, 0],
    [-0.17, -0.11, 0.08],
    [0.17, -0.11, -0.08],
  ];
  const rgbColors = ['#ef4444', '#22c55e', '#3b82f6'];

  const tubeGeo = useMemo(() => {
    const c1 = new THREE.LineCurve3(new THREE.Vector3(...quarkPositions[0]), new THREE.Vector3(0, 0, 0));
    return c1;
  }, []);
  void tubeGeo;

  return (
    <group>
      {/* Fuzzy QCD confinement boundary */}
      <mesh>
        <sphereGeometry args={[0.49, 36, 36]} />
        <meshStandardMaterial
          color={isProton ? '#38bdf8' : '#94a3b8'}
          emissive={isProton ? '#0284c7' : '#475569'}
          emissiveIntensity={0.35}
          transparent
          opacity={0.22}
          roughness={0.3}
          depthWrite={false}
        />
      </mesh>
      {quarkPositions.map((pos, idx) => (
        <group key={idx} position={pos}>
          <mesh>
            <sphereGeometry args={[0.095, 20, 20]} />
            <meshBasicMaterial
              color={rgbColors[idx]}
              transparent
              opacity={0.78}
              blending={THREE.AdditiveBlending}
              depthWrite={false}
            />
          </mesh>
          <mesh>
            <sphereGeometry args={[0.15, 16, 16]} />
            <meshBasicMaterial
              color={rgbColors[idx]}
              wireframe
              transparent
              opacity={0.35}
              depthWrite={false}
            />
          </mesh>
        </group>
      ))}
      {/* Gluon Y-junction flux tubes */}
      {quarkPositions.map((pos, idx) => {
        const dir = new THREE.Vector3(...pos);
        const len = dir.length();
        const mid = dir.clone().multiplyScalar(0.5);
        const quat = new THREE.Quaternion().setFromUnitVectors(
          new THREE.Vector3(0, 1, 0),
          dir.clone().normalize()
        );
        return (
          <mesh key={`g-${idx}`} position={mid} quaternion={quat}>
            <cylinderGeometry args={[0.022, 0.022, len, 10]} />
            <meshBasicMaterial color="#fde047" transparent opacity={0.68} />
          </mesh>
        );
      })}
    </group>
  );
};

const AtomicNucleusModel: React.FC<{ count: number }> = ({ count }) => {
  const nucleons = useMemo(() => {
    const items: { pos: [number, number, number]; isProton: boolean; r: number }[] = [];
    const goldenAngle = Math.PI * (3 - Math.sqrt(5));
    const nucR = count > 24 ? 0.095 : 0.145;
    for (let i = 0; i < count; i++) {
      const shellFrac = Math.cbrt((i + 0.5) / count);
      const radius = shellFrac * (0.48 - nucR);
      const y = 1 - (i / Math.max(1, count - 1)) * 2;
      const rXZ = Math.sqrt(Math.max(0, 1 - y * y));
      const theta = goldenAngle * i;
      items.push({
        pos: [Math.cos(theta) * rXZ * radius, y * radius, Math.sin(theta) * rXZ * radius],
        isProton: i % 2 === 0,
        r: nucR,
      });
    }
    return items;
  }, [count]);

  return (
    <group>
      {nucleons.map((n, idx) => (
        <mesh key={idx} position={n.pos}>
          <sphereGeometry args={[n.r, 16, 16]} />
          <meshStandardMaterial
            color={n.isProton ? '#ef4444' : '#38bdf8'}
            emissive={n.isProton ? '#991b1b' : '#0369a1'}
            emissiveIntensity={0.35}
            roughness={0.32}
            metalness={0.15}
          />
        </mesh>
      ))}
    </group>
  );
};

const AtomProbabilityCloudModel: React.FC<{
  orbitalType: '1s' | '2p' | '3d' | '5f';
  color: string;
  showBohrRing: boolean;
  quality: 'low' | 'medium' | 'high' | 'ultra';
}> = ({ orbitalType, color, showBohrRing, quality }) => {
  const [cloudGeo, setCloudGeo] = useState<THREE.BufferGeometry | null>(null);
  const material = useMemo(() => createSoftParticleMaterial(13.0), []);

  useEffect(() => {
    let active = true;
    const count = QUALITY_PROFILES[quality].orbitalParticles;
    void requestPointCloudDataset({
      task: 'orbital',
      count,
      orbitalType,
      seed: 101 + orbitalType.charCodeAt(0),
    }).then((data) => {
      if (!active || data.positions.length === 0) return;
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(data.positions.slice(), 3));
      geo.setAttribute('color', new THREE.BufferAttribute(data.colors.slice(), 3));
      geo.setAttribute('aSize', new THREE.BufferAttribute(data.sizes.slice(), 1));
      setCloudGeo((prev) => {
        prev?.dispose();
        return geo;
      });
    });
    return () => {
      active = false;
    };
  }, [orbitalType, quality]);

  return (
    <group>
      {cloudGeo && <points geometry={cloudGeo} material={material} />}
      {/* Tiny bright point marker indicating nucleus location (annotated as exaggerated pin for visibility; true nucleus is 1/50,000th diameter) */}
      <mesh>
        <sphereGeometry args={[0.012, 12, 12]} />
        <meshBasicMaterial color="#fef08a" />
      </mesh>
      {showBohrRing && (
        <mesh rotation={[Math.PI / 2.3, 0.25, 0]}>
          <ringGeometry args={[0.492, 0.5, 96]} />
          <meshBasicMaterial color={color} side={THREE.DoubleSide} transparent opacity={0.38} />
        </mesh>
      )}
    </group>
  );
};

const MoleculeModel: React.FC<{
  entity: ScienceEntity;
  moleculeStyle: MoleculeRenderStyle;
}> = ({ entity, moleculeStyle }) => {
  const atoms = entity.visualParams.atoms ?? [];
  const bonds = entity.visualParams.bonds ?? [];
  const isSpaceFilling = moleculeStyle === 'space-filling';

  return (
    <group>
      {atoms.map((a, idx) => {
        const baseR = ELEMENT_VDW_RADII[a.element] ?? 0.18;
        const radius = isSpaceFilling ? baseR * 1.32 : baseR * 0.55;
        const col = ELEMENT_COLORS[a.element] ?? '#38bdf8';
        return (
          <mesh key={idx} position={a.position}>
            <sphereGeometry args={[radius, 24, 24]} />
            <meshStandardMaterial
              color={col}
              roughness={0.25}
              metalness={0.12}
              emissive={col}
              emissiveIntensity={0.12}
            />
          </mesh>
        );
      })}
      {!isSpaceFilling &&
        bonds.map((b, idx) => {
          const p1 = new THREE.Vector3(...atoms[b.from].position);
          const p2 = new THREE.Vector3(...atoms[b.to].position);
          const dir = p2.clone().sub(p1);
          const len = dir.length();
          const mid = p1.clone().addScaledVector(dir, 0.5);
          const quat = new THREE.Quaternion().setFromUnitVectors(
            new THREE.Vector3(0, 1, 0),
            dir.clone().normalize()
          );
          const isDouble = (b.order ?? 1) >= 2;
          return (
            <group key={`b-${idx}`} position={mid} quaternion={quat}>
              {isDouble ? (
                <>
                  <mesh position={[-0.025, 0, 0]}>
                    <cylinderGeometry args={[0.016, 0.016, len, 10]} />
                    <meshStandardMaterial color="#cbd5e1" roughness={0.35} />
                  </mesh>
                  <mesh position={[0.025, 0, 0]}>
                    <cylinderGeometry args={[0.016, 0.016, len, 10]} />
                    <meshStandardMaterial color="#cbd5e1" roughness={0.35} />
                  </mesh>
                </>
              ) : (
                <mesh>
                  <cylinderGeometry args={[0.022, 0.022, len, 10]} />
                  <meshStandardMaterial color="#cbd5e1" roughness={0.35} />
                </mesh>
              )}
            </group>
          );
        })}
    </group>
  );
};

const FullereneC60Model: React.FC<{ moleculeStyle: MoleculeRenderStyle }> = ({ moleculeStyle }) => {
  // Exact 60 vertices of a truncated icosahedron using cyclic permutations!
  const { vertices, edges } = useMemo(() => {
    const phi = (1 + Math.sqrt(5)) / 2;
    const raw: [number, number, number][] = [];

    const addEvenPerms = (a: number, b: number, c: number) => {
      const perms: [number, number, number][] = [
        [a, b, c],
        [b, c, a],
        [c, a, b],
      ];
      for (const [x, y, z] of perms) {
        const sxList = x === 0 ? [1] : [-1, 1];
        const syList = y === 0 ? [1] : [-1, 1];
        const szList = z === 0 ? [1] : [-1, 1];
        for (const sx of sxList) {
          for (const sy of syList) {
            for (const sz of szList) {
              raw.push([sx * x, sy * y, sz * z]);
            }
          }
        }
      }
    };

    addEvenPerms(0, 1, 3 * phi);
    addEvenPerms(1, 2 + phi, 2 * phi);
    addEvenPerms(phi, 2, 2 * phi + 1);

    // Normalize cage radius to 0.42 (so with vdW carbon shell outer diameter = 1.0)
    const maxR = Math.sqrt(1 + 9 * phi * phi);
    const scale = 0.42 / maxR;
    const verts = raw.map(([x, y, z]) => new THREE.Vector3(x * scale, y * scale, z * scale));

    const bondLen = 2 * scale;
    const edg: [THREE.Vector3, THREE.Vector3][] = [];
    for (let i = 0; i < verts.length; i++) {
      for (let j = i + 1; j < verts.length; j++) {
        if (Math.abs(verts[i].distanceTo(verts[j]) - bondLen) < bondLen * 0.15) {
          edg.push([verts[i], verts[j]]);
        }
      }
    }
    return { vertices: verts, edges: edg };
  }, []);

  const isSpace = moleculeStyle === 'space-filling';

  return (
    <group>
      {vertices.map((v, i) => (
        <mesh key={i} position={v}>
          <sphereGeometry args={[isSpace ? 0.115 : 0.042, 14, 14]} />
          <meshStandardMaterial color="#38bdf8" roughness={0.28} metalness={0.25} />
        </mesh>
      ))}
      {!isSpace &&
        edges.map(([a, b], i) => {
          const dir = b.clone().sub(a);
          const len = dir.length();
          const mid = a.clone().addScaledVector(dir, 0.5);
          const q = new THREE.Quaternion().setFromUnitVectors(
            new THREE.Vector3(0, 1, 0),
            dir.clone().normalize()
          );
          return (
            <mesh key={`e-${i}`} position={mid} quaternion={q}>
              <cylinderGeometry args={[0.011, 0.011, len, 6]} />
              <meshStandardMaterial color="#94a3b8" roughness={0.4} />
            </mesh>
          );
        })}
    </group>
  );
};

const DnaDoubleHelixModel: React.FC<{ moleculeStyle: MoleculeRenderStyle }> = ({ moleculeStyle }) => {
  // B-DNA diameter = 1.0 normalized unit (= 2.0 nm), rendering 2.5 helical turns vertically with continuous sugar-phosphate ribbons!
  const { pairs, strand1Geo, strand2Geo } = useMemo(() => {
    const items = [];
    const pts1: THREE.Vector3[] = [];
    const pts2: THREE.Vector3[] = [];
    const N = 28;
    const radius = 0.46; // outer diameter ~ 1.0 (= 2.0 nm!)
    for (let i = 0; i < N; i++) {
      const y = (i / (N - 1) - 0.5) * 3.3;
      const angle = i * ((Math.PI * 2) / 10.5); // authentic 10.5 bp per turn!
      const p1 = new THREE.Vector3(Math.cos(angle) * radius, y, Math.sin(angle) * radius);
      // B-DNA major/minor groove asymmetry (~2.35 rad offset rather than exact PI)
      const angle2 = angle + 2.35;
      const p2 = new THREE.Vector3(Math.cos(angle2) * radius, y, Math.sin(angle2) * radius);
      pts1.push(p1);
      pts2.push(p2);
      items.push({ p1, p2, isAT: i % 2 === 0 });
    }
    const s1 = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts1), 140, 0.036, 10, false);
    const s2 = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts2), 140, 0.036, 10, false);
    return { pairs: items, strand1Geo: s1, strand2Geo: s2 };
  }, []);

  const isSpace = moleculeStyle === 'space-filling';

  return (
    <group>
      {/* Continuous Antiparallel Sugar-Phosphate Helical Backbones */}
      {!isSpace && (
        <>
          <mesh geometry={strand1Geo}>
            <meshStandardMaterial color="#38bdf8" emissive="#0284c7" emissiveIntensity={0.25} roughness={0.25} />
          </mesh>
          <mesh geometry={strand2Geo}>
            <meshStandardMaterial color="#f472b6" emissive="#db2777" emissiveIntensity={0.25} roughness={0.25} />
          </mesh>
        </>
      )}
      {pairs.map((bp, i) => {
        const dir = bp.p2.clone().sub(bp.p1);
        const len = dir.length();
        const mid1 = bp.p1.clone().addScaledVector(dir, 0.25);
        const mid2 = bp.p1.clone().addScaledVector(dir, 0.75);
        const quat = new THREE.Quaternion().setFromUnitVectors(
          new THREE.Vector3(0, 1, 0),
          dir.clone().normalize()
        );
        return (
          <group key={i}>
            <mesh position={bp.p1}>
              <sphereGeometry args={[isSpace ? 0.115 : 0.058, 14, 14]} />
              <meshStandardMaterial color="#38bdf8" roughness={0.28} />
            </mesh>
            <mesh position={bp.p2}>
              <sphereGeometry args={[isSpace ? 0.115 : 0.058, 14, 14]} />
              <meshStandardMaterial color="#f472b6" roughness={0.28} />
            </mesh>
            <mesh position={mid1} quaternion={quat}>
              <cylinderGeometry args={[isSpace ? 0.065 : 0.024, isSpace ? 0.065 : 0.024, len * 0.48, 8]} />
              <meshStandardMaterial color={bp.isAT ? '#fbbf24' : '#34d399'} roughness={0.35} />
            </mesh>
            <mesh position={mid2} quaternion={quat}>
              <cylinderGeometry args={[isSpace ? 0.065 : 0.024, isSpace ? 0.065 : 0.024, len * 0.48, 8]} />
              <meshStandardMaterial color={bp.isAT ? '#f87171' : '#60a5fa'} roughness={0.35} />
            </mesh>
          </group>
        );
      })}
    </group>
  );
};

const GrapheneLatticeModel: React.FC<{ moleculeStyle: MoleculeRenderStyle }> = ({ moleculeStyle }) => {
  const { atoms, bonds } = useMemo(() => {
    const a = 0.065; // honeycomb bond length scaled inside 1.0 span
    const pts: THREE.Vector3[] = [];
    for (let row = -5; row <= 5; row++) {
      for (let col = -5; col <= 5; col++) {
        const xBase = col * Math.sqrt(3) * a + (row % 2 !== 0 ? (Math.sqrt(3) / 2) * a : 0);
        const zBase = row * 1.5 * a;
        for (const sub of [0, a]) {
          const x = xBase;
          const z = zBase + sub - a * 0.5;
          if (Math.hypot(x, z) <= 0.49) {
            const rippleY = 0.015 * Math.sin(x * 14) * Math.cos(z * 14);
            pts.push(new THREE.Vector3(x, rippleY, z));
          }
        }
      }
    }
    const bList: [THREE.Vector3, THREE.Vector3][] = [];
    for (let i = 0; i < pts.length; i++) {
      for (let j = i + 1; j < pts.length; j++) {
        const d = pts[i].distanceTo(pts[j]);
        if (d > a * 0.6 && d < a * 1.25) {
          bList.push([pts[i], pts[j]]);
        }
      }
    }
    return { atoms: pts, bonds: bList };
  }, []);

  const isSpace = moleculeStyle === 'space-filling';

  return (
    <group rotation={[0.38, 0.25, 0]}>
      {atoms.map((p, i) => (
        <mesh key={i} position={p}>
          <sphereGeometry args={[isSpace ? 0.038 : 0.018, 10, 10]} />
          <meshStandardMaterial color="#22d3ee" emissive="#0891b2" emissiveIntensity={0.25} roughness={0.25} />
        </mesh>
      ))}
      {!isSpace &&
        bonds.map(([p1, p2], i) => {
          const dir = p2.clone().sub(p1);
          const len = dir.length();
          const mid = p1.clone().addScaledVector(dir, 0.5);
          const q = new THREE.Quaternion().setFromUnitVectors(
            new THREE.Vector3(0, 1, 0),
            dir.clone().normalize()
          );
          return (
            <mesh key={`gb-${i}`} position={mid} quaternion={q}>
              <cylinderGeometry args={[0.006, 0.006, len, 6]} />
              <meshBasicMaterial color="#67e8f9" transparent opacity={0.75} />
            </mesh>
          );
        })}
    </group>
  );
};

const ProteinTetramerModel: React.FC = () => {
  // Four folded globular α/β subunits + 4 glowing iron-heme groups
  const subunits: { center: [number, number, number]; col: string }[] = [
    [-0.17, 0.15, 0.12],
    [0.17, 0.15, -0.12],
    [-0.17, -0.15, -0.12],
    [0.17, -0.15, 0.12],
  ].map((c, idx) => ({
    center: c as [number, number, number],
    col: idx < 2 ? '#f43f5e' : '#fb7185',
  }));

  const ribbonGeo = useMemo(() => {
    const pts: THREE.Vector3[] = [];
    for (let i = 0; i <= 70; i++) {
      const t = (i / 70) * Math.PI * 6;
      const env = Math.sin((i / 70) * Math.PI);
      pts.push(
        new THREE.Vector3(
          Math.cos(t) * 0.14 * (0.5 + 0.5 * env),
          ((i / 70) - 0.5) * 0.28,
          Math.sin(t) * 0.14 * (0.5 + 0.5 * env)
        )
      );
    }
    return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 90, 0.032, 10, false);
  }, []);

  return (
    <group>
      {subunits.map((s, idx) => (
        <group key={idx} position={s.center} rotation={[idx * 0.8, idx * 1.1, idx * 0.5]}>
          <mesh geometry={ribbonGeo}>
            <meshStandardMaterial color={s.col} roughness={0.35} metalness={0.1} />
          </mesh>
          {/* Heme iron group */}
          <mesh>
            <torusGeometry args={[0.055, 0.012, 8, 20]} />
            <meshStandardMaterial color="#facc15" emissive="#eab308" emissiveIntensity={0.6} />
          </mesh>
        </group>
      ))}
    </group>
  );
};

const RibosomeModel: React.FC = () => (
  <group>
    {/* Large 60S Subunit */}
    <mesh position={[0, 0.08, 0]} scale={[1.0, 0.78, 0.88]}>
      <dodecahedronGeometry args={[0.38, 2]} />
      <meshStandardMaterial color="#818cf8" roughness={0.48} />
    </mesh>
    {/* Small 40S Subunit */}
    <mesh position={[0.04, -0.22, 0.06]} scale={[0.88, 0.52, 0.72]}>
      <dodecahedronGeometry args={[0.32, 2]} />
      <meshStandardMaterial color="#38bdf8" roughness={0.45} />
    </mesh>
    {/* mRNA strand threading between subunits */}
    <mesh position={[0, -0.08, 0.12]} rotation={[0, 0, Math.PI / 2]}>
      <cylinderGeometry args={[0.015, 0.015, 0.95, 10]} />
      <meshStandardMaterial color="#fbbf24" emissive="#d97706" emissiveIntensity={0.4} />
    </mesh>
  </group>
);

const CoronavirusModel: React.FC = () => {
  const spikes = useMemo(() => {
    const arr: { pos: THREE.Vector3; quat: THREE.Quaternion }[] = [];
    const N = 36;
    const golden = Math.PI * (3 - Math.sqrt(5));
    for (let i = 0; i < N; i++) {
      const y = 1 - (i / (N - 1)) * 2;
      const r = Math.sqrt(Math.max(0, 1 - y * y));
      const theta = golden * i;
      const dir = new THREE.Vector3(Math.cos(theta) * r, y, Math.sin(theta) * r).normalize();
      const quat = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);
      arr.push({ pos: dir.clone().multiplyScalar(0.39), quat });
    }
    return arr;
  }, []);

  return (
    <group>
      <mesh>
        <sphereGeometry args={[0.36, 36, 36]} />
        <meshStandardMaterial color="#9f1239" roughness={0.55} />
      </mesh>
      {spikes.map((s, idx) => (
        <group key={idx} position={s.pos} quaternion={s.quat}>
          <mesh position={[0, 0.04, 0]}>
            <cylinderGeometry args={[0.012, 0.018, 0.08, 8]} />
            <meshStandardMaterial color="#fb7185" />
          </mesh>
          <mesh position={[0, 0.09, 0]}>
            <sphereGeometry args={[0.036, 10, 10]} />
            <meshStandardMaterial color="#fda4af" emissive="#e11d48" emissiveIntensity={0.25} />
          </mesh>
        </group>
      ))}
    </group>
  );
};

const BacteriophageModel: React.FC = () => (
  <group>
    {/* Prolate Icosahedral Capsid Head */}
    <mesh position={[0, 0.28, 0]} scale={[0.85, 1.15, 0.85]}>
      <icosahedronGeometry args={[0.19, 0]} />
      <meshStandardMaterial color="#38bdf8" roughness={0.25} metalness={0.35} flatShading />
    </mesh>
    {/* Contractile Tail Sheath */}
    <mesh position={[0, -0.02, 0]}>
      <cylinderGeometry args={[0.045, 0.045, 0.36, 16]} />
      <meshStandardMaterial color="#818cf8" roughness={0.35} metalness={0.3} />
    </mesh>
    {/* Baseplate */}
    <mesh position={[0, -0.21, 0]}>
      <cylinderGeometry args={[0.085, 0.095, 0.035, 6]} />
      <meshStandardMaterial color="#cbd5e1" metalness={0.4} />
    </mesh>
    {/* 6 Articulated Tail Fibers */}
    {[0, 1, 2, 3, 4, 5].map((k) => {
      const a = (k / 6) * Math.PI * 2;
      return (
        <group key={k} rotation={[0, a, 0]} position={[0, -0.21, 0]}>
          <mesh position={[0.11, -0.06, 0]} rotation={[0, 0, -0.95]}>
            <cylinderGeometry args={[0.008, 0.008, 0.24, 6]} />
            <meshStandardMaterial color="#e2e8f0" />
          </mesh>
          <mesh position={[0.22, -0.2, 0]} rotation={[0, 0, -0.35]}>
            <cylinderGeometry args={[0.006, 0.006, 0.22, 6]} />
            <meshStandardMaterial color="#e2e8f0" />
          </mesh>
        </group>
      );
    })}
  </group>
);

const MitochondrionModel: React.FC = () => (
  <group rotation={[0.2, 0.4, 0.25]}>
    {/* Translucent Outer Membrane */}
    <mesh scale={[1.0, 0.48, 0.48]}>
      <sphereGeometry args={[0.5, 36, 28]} />
      <meshStandardMaterial
        color="#f59e0b"
        transparent
        opacity={0.38}
        roughness={0.25}
        depthWrite={false}
      />
    </mesh>
    {/* Folded Inner Cristae baffles */}
    {[-0.28, -0.14, 0, 0.14, 0.28].map((x, idx) => (
      <mesh key={idx} position={[x, 0, 0]} scale={[0.08, 0.36, 0.36]}>
        <torusGeometry args={[0.45, 0.18, 10, 24]} />
        <meshStandardMaterial color="#fef08a" emissive="#d97706" emissiveIntensity={0.25} roughness={0.4} />
      </mesh>
    ))}
  </group>
);

const BacteriumModel: React.FC = () => (
  <group rotation={[0.15, 0.4, 0.1]}>
    {/* Rod-shaped Capsule */}
    <mesh rotation={[0, 0, Math.PI / 2]}>
      <capsuleGeometry args={[0.19, 0.56, 16, 28]} />
      <meshStandardMaterial color="#10b981" transparent opacity={0.78} roughness={0.32} />
    </mesh>
    {/* Internal Nucleoid DNA tangle */}
    <mesh scale={[1.6, 0.65, 0.65]}>
      <torusKnotGeometry args={[0.12, 0.025, 64, 8, 3, 5]} />
      <meshStandardMaterial color="#fde047" emissive="#ca8a04" emissiveIntensity={0.3} />
    </mesh>
    {/* Trailing Flagella */}
    {[-0.08, 0, 0.08].map((zOff, idx) => (
      <mesh key={idx} position={[-0.62, zOff * 0.5, zOff]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.006, 0.004, 0.48, 6]} />
        <meshBasicMaterial color="#a7f3d0" transparent opacity={0.7} />
      </mesh>
    ))}
  </group>
);

const CellNucleusModel: React.FC = () => (
  <group>
    {/* Nuclear Envelope */}
    <mesh>
      <sphereGeometry args={[0.49, 40, 40]} />
      <meshStandardMaterial
        color="#818cf8"
        transparent
        opacity={0.42}
        roughness={0.3}
        depthWrite={false}
      />
    </mesh>
    {/* Dense Central Nucleolus */}
    <mesh position={[0.06, 0.04, 0]}>
      <sphereGeometry args={[0.17, 28, 28]} />
      <meshStandardMaterial color="#c084fc" emissive="#9333ea" emissiveIntensity={0.45} roughness={0.4} />
    </mesh>
    {/* Chromatin Territory Threads */}
    <mesh>
      <torusKnotGeometry args={[0.26, 0.018, 96, 8, 4, 7]} />
      <meshStandardMaterial color="#38bdf8" roughness={0.4} />
    </mesh>
  </group>
);

const YeastCellModel: React.FC = () => (
  <group>
    <mesh position={[-0.08, -0.04, 0]} scale={[0.92, 0.82, 0.82]}>
      <sphereGeometry args={[0.42, 32, 32]} />
      <meshStandardMaterial color="#fbbf24" transparent opacity={0.78} roughness={0.35} />
    </mesh>
    {/* Asymmetric Daughter Bud */}
    <mesh position={[0.31, 0.21, 0.05]}>
      <sphereGeometry args={[0.19, 24, 24]} />
      <meshStandardMaterial color="#fde68a" transparent opacity={0.82} roughness={0.35} />
    </mesh>
  </group>
);

const RedBloodCellModel: React.FC = () => {
  // Exact parametric Evans-Fung biconcave disc profile!
  const geometry = useMemo(() => {
    const geo = new THREE.SphereGeometry(0.5, 48, 36);
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const y = pos.getY(i);
      const z = pos.getZ(i);
      const rNorm = Math.min(1, Math.hypot(x, z) / 0.5);
      // Biconcave thickness formula: thin center (~0.12), thick rim (~0.34)
      const profile = Math.sqrt(Math.max(0.001, 1 - rNorm * rNorm)) * (0.14 + 0.58 * rNorm * rNorm - 0.34 * Math.pow(rNorm, 4));
      pos.setY(i, Math.sign(y) * profile);
    }
    geo.computeVertexNormals();
    return geo;
  }, []);

  return (
    <mesh geometry={geometry} rotation={[0.45, 0.2, 0.15]}>
      <meshStandardMaterial
        color="#dc2626"
        emissive="#7f1d1d"
        emissiveIntensity={0.22}
        roughness={0.36}
        metalness={0.05}
      />
    </mesh>
  );
};

const WhiteBloodCellModel: React.FC = () => (
  <group>
    <mesh>
      <icosahedronGeometry args={[0.48, 3]} />
      <meshStandardMaterial
        color="#e2e8f0"
        transparent
        opacity={0.48}
        roughness={0.55}
        depthWrite={false}
      />
    </mesh>
    {/* Multi-lobed Polymorphonuclear Nucleus */}
    {[
      [-0.14, 0.08, 0],
      [0.15, 0.06, 0.05],
      [0.0, -0.14, -0.05],
    ].map((pos, idx) => (
      <mesh key={idx} position={pos as [number, number, number]}>
        <sphereGeometry args={[0.13, 20, 20]} />
        <meshStandardMaterial color="#6366f1" roughness={0.4} />
      </mesh>
    ))}
  </group>
);

const AnimalCellModel: React.FC = () => (
  <group>
    {/* Semi-transparent Phospholipid Plasma Membrane */}
    <mesh scale={[1.0, 0.88, 0.96]}>
      <sphereGeometry args={[0.5, 44, 44]} />
      <meshStandardMaterial
        color="#2dd4bf"
        transparent
        opacity={0.28}
        roughness={0.2}
        depthWrite={false}
      />
    </mesh>
    {/* Internal Cell Nucleus (true ~30% proportion = 6 μm inside 20 μm cell!) */}
    <mesh position={[0, 0, 0]}>
      <sphereGeometry args={[0.15, 28, 28]} />
      <meshStandardMaterial color="#818cf8" transparent opacity={0.75} roughness={0.35} />
    </mesh>
    {/* Scattered Mitochondria */}
    {[
      [0.24, 0.08, 0.12],
      [-0.22, -0.1, 0.15],
      [0.14, -0.18, -0.18],
      [-0.18, 0.16, -0.14],
    ].map((pos, idx) => (
      <mesh key={idx} position={pos as [number, number, number]} rotation={[idx, idx * 0.7, 0]} scale={[1.6, 0.75, 0.75]}>
        <sphereGeometry args={[0.042, 14, 14]} />
        <meshStandardMaterial color="#f59e0b" />
      </mesh>
    ))}
  </group>
);

const PlantCellModel: React.FC = () => (
  <group rotation={[0.25, 0.5, 0]}>
    {/* Rigid Polygonal Cellulose Cell Wall */}
    <mesh>
      <boxGeometry args={[0.92, 0.68, 0.68]} />
      <meshStandardMaterial
        color="#22c55e"
        transparent
        opacity={0.32}
        roughness={0.35}
        depthWrite={false}
      />
    </mesh>
    <lineSegments>
      <edgesGeometry args={[new THREE.BoxGeometry(0.92, 0.68, 0.68)]} />
      <lineBasicMaterial color="#86efac" transparent opacity={0.65} />
    </lineSegments>
    {/* Large Central Turgor Vacuole */}
    <mesh position={[-0.06, 0, 0]} scale={[1.25, 0.85, 0.85]}>
      <sphereGeometry args={[0.26, 24, 24]} />
      <meshStandardMaterial color="#38bdf8" transparent opacity={0.35} depthWrite={false} />
    </mesh>
    {/* Peripheral Chloroplasts */}
    {[
      [0.32, 0.18, 0.18],
      [0.3, -0.16, -0.14],
      [-0.34, 0.2, -0.16],
      [-0.32, -0.2, 0.18],
      [0.05, 0.24, 0.22],
    ].map((p, idx) => (
      <mesh key={idx} position={p as [number, number, number]} scale={[1.5, 0.7, 1.0]}>
        <sphereGeometry args={[0.05, 14, 14]} />
        <meshStandardMaterial color="#16a34a" emissive="#15803d" emissiveIntensity={0.3} />
      </mesh>
    ))}
  </group>
);

const PollenGrainModel: React.FC = () => {
  const spikes = useMemo(() => {
    const arr: { pos: THREE.Vector3; quat: THREE.Quaternion }[] = [];
    const N = 42;
    const golden = Math.PI * (3 - Math.sqrt(5));
    for (let i = 0; i < N; i++) {
      const y = 1 - (i / (N - 1)) * 2;
      const r = Math.sqrt(Math.max(0, 1 - y * y));
      const theta = golden * i;
      const dir = new THREE.Vector3(Math.cos(theta) * r, y, Math.sin(theta) * r).normalize();
      const quat = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);
      arr.push({ pos: dir.clone().multiplyScalar(0.41), quat });
    }
    return arr;
  }, []);

  return (
    <group>
      <mesh>
        <sphereGeometry args={[0.41, 32, 32]} />
        <meshStandardMaterial color="#eab308" roughness={0.55} />
      </mesh>
      {spikes.map((s, i) => (
        <mesh key={i} position={s.pos} quaternion={s.quat}>
          <coneGeometry args={[0.038, 0.14, 8]} />
          <meshStandardMaterial color="#facc15" roughness={0.45} />
        </mesh>
      ))}
    </group>
  );
};

const HumanHairModel: React.FC = () => (
  <group rotation={[0.35, 0.3, Math.PI / 5]}>
    {/* Cylindrical Hair Shaft with diameter = 1.0 (= 75 μm) */}
    <mesh>
      <cylinderGeometry args={[0.5, 0.5, 2.2, 32]} />
      <meshStandardMaterial color="#92400e" roughness={0.42} metalness={0.18} />
    </mesh>
    {/* Inner Medulla Core visible at cross-section cut */}
    <mesh>
      <cylinderGeometry args={[0.16, 0.16, 2.22, 20]} />
      <meshStandardMaterial color="#fde68a" roughness={0.5} />
    </mesh>
    {/* Overlapping Cuticle Scale Rings */}
    {[-0.8, -0.4, 0, 0.4, 0.8].map((y, idx) => (
      <mesh key={idx} position={[0, y, 0]}>
        <cylinderGeometry args={[0.512, 0.495, 0.28, 32, 1, true]} />
        <meshStandardMaterial color="#b45309" side={THREE.DoubleSide} roughness={0.35} />
      </mesh>
    ))}
  </group>
);

const NeuronCellModel: React.FC = () => {
  const branches = useMemo(() => {
    const dirs = [
      [0, 1, 0],
      [0.7, 0.6, 0.3],
      [-0.7, 0.5, -0.3],
      [0.4, -0.7, 0.5],
      [-0.5, -0.6, 0.4],
      [0.2, 0.3, -0.85],
      [0, -1, 0], // Axon initial shaft
    ];
    return dirs.map((d, idx) => {
      const vec = new THREE.Vector3(...d).normalize();
      const len = idx === 6 ? 0.65 : 0.45;
      const mid = vec.clone().multiplyScalar(len * 0.5);
      const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), vec);
      return { mid, q, len, isAxon: idx === 6 };
    });
  }, []);

  return (
    <group>
      {/* Pyramidal Soma */}
      <mesh>
        <coneGeometry args={[0.16, 0.28, 16]} />
        <meshStandardMaterial color="#38bdf8" emissive="#0284c7" emissiveIntensity={0.45} roughness={0.3} />
      </mesh>
      {branches.map((b, i) => (
        <mesh key={i} position={b.mid} quaternion={b.q}>
          <cylinderGeometry args={[0.008, 0.025, b.len, 8]} />
          <meshStandardMaterial
            color={b.isAxon ? '#fde047' : '#a855f7'}
            emissive={b.isAxon ? '#eab308' : '#7e22ce'}
            emissiveIntensity={0.35}
          />
        </mesh>
      ))}
    </group>
  );
};

const SkinPatchModel: React.FC = () => (
  <group rotation={[-0.35, 0, 0]}>
    <mesh>
      <cylinderGeometry args={[0.5, 0.5, 0.08, 6]} />
      <meshStandardMaterial color="#fdba74" roughness={0.65} transparent opacity={0.55} />
    </mesh>
    <lineSegments position={[0, 0.042, 0]}>
      <edgesGeometry args={[new THREE.CylinderGeometry(0.5, 0.5, 0.01, 6)]} />
      <lineBasicMaterial color="#fed7aa" />
    </lineSegments>
  </group>
);

const ParameciumModel: React.FC = () => (
  <group rotation={[0.2, 0.5, Math.PI / 2.3]}>
    <mesh scale={[0.36, 1.0, 0.32]}>
      <sphereGeometry args={[0.5, 32, 32]} />
      <meshStandardMaterial
        color="#38bdf8"
        transparent
        opacity={0.52}
        roughness={0.25}
        depthWrite={false}
      />
    </mesh>
    {/* Macronucleus */}
    <mesh position={[0, 0.03, 0]} scale={[0.75, 1.35, 0.75]}>
      <sphereGeometry args={[0.1, 20, 20]} />
      <meshStandardMaterial color="#34d399" />
    </mesh>
    {/* Star-like Contractile Vacuoles */}
    {[-0.26, 0.26].map((y, idx) => (
      <mesh key={idx} position={[0.03, y, 0]}>
        <octahedronGeometry args={[0.055, 0]} />
        <meshBasicMaterial color="#e0f2fe" />
      </mesh>
    ))}
  </group>
);

const TardigradeModel: React.FC = () => (
  <group rotation={[0.15, -0.5, 0]}>
    {/* 4 Plump Body Segments + Snout */}
    {[-0.28, -0.1, 0.08, 0.25].map((z, idx) => {
      const r = idx === 3 ? 0.16 : 0.21 - Math.abs(idx - 1) * 0.015;
      return (
        <group key={idx} position={[0, 0, z]}>
          <mesh scale={[1.05, 0.88, 0.9]}>
            <sphereGeometry args={[r, 24, 24]} />
            <meshStandardMaterial color="#fbbf24" roughness={0.45} />
          </mesh>
          {/* Pair of stubby legs */}
          <mesh position={[-r * 0.78, -r * 0.75, 0]} rotation={[0, 0, -0.4]}>
            <capsuleGeometry args={[0.042, 0.08, 8, 12]} />
            <meshStandardMaterial color="#f59e0b" />
          </mesh>
          <mesh position={[r * 0.78, -r * 0.75, 0]} rotation={[0, 0, 0.4]}>
            <capsuleGeometry args={[0.042, 0.08, 8, 12]} />
            <meshStandardMaterial color="#f59e0b" />
          </mesh>
        </group>
      );
    })}
    {/* Tubular Mouth Snout */}
    <mesh position={[0, -0.02, 0.41]} rotation={[Math.PI / 2, 0, 0]}>
      <cylinderGeometry args={[0.055, 0.09, 0.1, 16]} />
      <meshStandardMaterial color="#d97706" />
    </mesh>
  </group>
);
