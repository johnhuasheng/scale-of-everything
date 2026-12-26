import React, { useEffect, useMemo, useState } from 'react';
import * as THREE from 'three';
import { ScienceEntity } from '../../../types/science';
import { preloadGlbModel, QUALITY_PROFILES } from '../../../engine/resourceManager';
import { createEarthShaderMaterial } from '../../../shaders/scientificShaders';

interface MesoModelProps {
  entity: ScienceEntity;
  quality: 'low' | 'medium' | 'high' | 'ultra';
}

export const MesoModelRenderer: React.FC<MesoModelProps> = ({ entity, quality }) => {
  switch (entity.archetype) {
    case 'sand-grain':
      return (
        <mesh rotation={[0.4, 0.7, 0.2]}>
          <dodecahedronGeometry args={[0.48, 0]} />
          <meshStandardMaterial color="#fde68a" roughness={0.55} metalness={0.1} flatShading />
        </mesh>
      );
    case 'ant':
      return <AntModel />;
    case 'rice-grain':
      return (
        <mesh rotation={[0.2, 0.4, Math.PI / 2]} scale={[0.32, 1.0, 0.28]}>
          <capsuleGeometry args={[0.35, 0.3, 12, 20]} />
          <meshStandardMaterial color="#f8fafc" roughness={0.35} />
        </mesh>
      );
    case 'honey-bee':
      return <HoneyBeeModel />;
    case 'coin':
      return (
        <mesh rotation={[Math.PI / 2.6, 0.2, 0]}>
          <cylinderGeometry args={[0.5, 0.5, 0.074, 48]} />
          <meshStandardMaterial color="#cbd5e1" metalness={0.82} roughness={0.22} />
        </mesh>
      );
    case 'apple':
      return <AppleModel />;
    case 'smartphone':
      return <SmartphoneModel />;
    case 'basketball':
      return <BasketballModel />;
    case 'cat':
      return <QuadrupedAnimalModel primary="#f59e0b" isCat />;
    case 'dog':
      return <QuadrupedAnimalModel primary="#eab308" isCat={false} />;
    case 'adult-human':
      return <HumanGlbExhibit />;
    case 'bicycle':
      return <BicycleModel />;
    case 'car':
      return <SedanCarModel />;
    case 'giraffe':
      return <GiraffeModel />;
    case 'elephant':
      return <ElephantModel />;
    case 'bus':
      return <CityBusModel />;
    case 'trex':
      return <TRexModel />;
    case 'satellite-hubble':
      return <HubbleSatelliteModel />;
    case 'blue-whale':
      return <BlueWhaleModel />;
    case 'airliner':
      return <Boeing747Model />;
    case 'football-pitch':
      return <FootballPitchModel />;
    case 'space-station-iss':
      return <IssGlbExhibit />;
    case 'saturn-v':
      return <SaturnVRocketModel />;
    case 'aircraft-carrier':
      return <AircraftCarrierModel />;
    case 'skyscraper':
      return <BurjKhalifaModel />;
    case 'comet-67p':
      return <Comet67PModel />;
    case 'industrial-ring':
      return <CernLhcModel />;
    case 'mountain-everest':
      return <MountEverestModel />;
    case 'mariana-trench':
      return <MarianaTrenchModel />;
    case 'metropolis':
      return <MetropolisCityModel />;
    case 'atmosphere-layer':
      return <AtmosphereSliceModel />;
    case 'great-lake':
      return <LakeBaikalModel />;
    case 'asteroid':
      return (
        <mesh scale={[1.0, 0.92, 0.96]}>
          <icosahedronGeometry args={[0.5, 3]} />
          <meshStandardMaterial color="#94a3b8" roughness={0.85} />
        </mesh>
      );
    case 'mountain-range':
      return <HimalayasArcModel />;
    case 'island-greenland':
      return <GreenlandModel />;
    case 'continent':
      return <ContinentReliefModel />;
    case 'earth-globe':
      return <EarthGlobeModel quality={quality} />;
    case 'ocean-span':
      return <OceanHemisphereModel />;
    default:
      return null;
  }
};

function cloneGltfWithUniqueMaterials(scene: THREE.Group): THREE.Group {
  const cloned = scene.clone(true);
  cloned.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (mesh.isMesh && mesh.material) {
      if (Array.isArray(mesh.material)) {
        mesh.material = mesh.material.map((m) => {
          const cm = m.clone() as THREE.MeshStandardMaterial;
          cm.vertexColors = true;
          return cm;
        });
      } else {
        const cm = mesh.material.clone() as THREE.MeshStandardMaterial;
        cm.vertexColors = true;
        mesh.material = cm;
      }
    }
  });
  return cloned;
}

const HumanGlbExhibit: React.FC = () => {
  const [model, setModel] = useState<THREE.Group | null>(null);

  useEffect(() => {
    let mounted = true;
    preloadGlbModel('/models/human_figure.glb')
      .then((gltf) => {
        if (mounted) {
          setModel(cloneGltfWithUniqueMaterials(gltf.scene));
        }
      })
      .catch(() => {
        // Fallback stays rendered if needed
      });
    return () => {
      mounted = false;
    };
  }, []);

  return (
    <group>
      {model ? (
        <primitive object={model} />
      ) : (
        <group>
          <mesh position={[0, 0.42, 0]}>
            <sphereGeometry args={[0.07, 16, 16]} />
            <meshStandardMaterial color="#e2e8f0" />
          </mesh>
          <mesh position={[0, 0.14, 0]}>
            <capsuleGeometry args={[0.1, 0.3, 8, 16]} />
            <meshStandardMaterial color="#38bdf8" />
          </mesh>
          <mesh position={[-0.055, -0.25, 0]}>
            <cylinderGeometry args={[0.04, 0.03, 0.48, 12]} />
            <meshStandardMaterial color="#cbd5e1" />
          </mesh>
          <mesh position={[0.055, -0.25, 0]}>
            <cylinderGeometry args={[0.04, 0.03, 0.48, 12]} />
            <meshStandardMaterial color="#cbd5e1" />
          </mesh>
        </group>
      )}
      {/* Subtle holographic 1.72m ground pedestal ring */}
      <mesh position={[0, -0.498, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[0.24, 0.27, 48]} />
        <meshBasicMaterial color="#38bdf8" side={THREE.DoubleSide} transparent opacity={0.55} />
      </mesh>
    </group>
  );
};

const IssGlbExhibit: React.FC = () => {
  const [model, setModel] = useState<THREE.Group | null>(null);

  useEffect(() => {
    let mounted = true;
    preloadGlbModel('/models/iss_station.glb')
      .then((gltf) => {
        if (mounted) {
          setModel(cloneGltfWithUniqueMaterials(gltf.scene));
        }
      })
      .catch(() => {});
    return () => {
      mounted = false;
    };
  }, []);

  if (model) {
    return <primitive object={model} />;
  }
  return (
    <group>
      <mesh>
        <boxGeometry args={[1.0, 0.03, 0.03]} />
        <meshStandardMaterial color="#e2e8f0" metalness={0.6} />
      </mesh>
      {[-0.4, -0.28, 0.28, 0.4].map((x, idx) => (
        <mesh key={idx} position={[x, 0, 0]}>
          <boxGeometry args={[0.07, 0.008, 0.56]} />
          <meshStandardMaterial color="#d97706" metalness={0.45} roughness={0.25} />
        </mesh>
      ))}
    </group>
  );
};

const AntModel: React.FC = () => (
  <group>
    {/* Head, Thorax, Gaster along Z totaling 1.0 */}
    <mesh position={[0, 0.04, 0.34]} scale={[0.9, 0.8, 1.0]}>
      <sphereGeometry args={[0.11, 14, 14]} />
      <meshStandardMaterial color="#78350f" roughness={0.4} />
    </mesh>
    <mesh position={[0, 0.04, 0.08]} scale={[0.7, 0.7, 1.35]}>
      <sphereGeometry args={[0.11, 14, 14]} />
      <meshStandardMaterial color="#78350f" roughness={0.4} />
    </mesh>
    <mesh position={[0, 0.06, -0.26]} scale={[0.95, 0.9, 1.35]}>
      <sphereGeometry args={[0.16, 16, 16]} />
      <meshStandardMaterial color="#451a03" roughness={0.35} />
    </mesh>
    {[-0.08, 0.06, 0.2].map((z, idx) => (
      <group key={idx} position={[0, 0.02, z]}>
        <mesh position={[-0.16, -0.06, 0]} rotation={[0, 0, 0.6]}>
          <cylinderGeometry args={[0.012, 0.008, 0.26, 6]} />
          <meshStandardMaterial color="#451a03" />
        </mesh>
        <mesh position={[0.16, -0.06, 0]} rotation={[0, 0, -0.6]}>
          <cylinderGeometry args={[0.012, 0.008, 0.26, 6]} />
          <meshStandardMaterial color="#451a03" />
        </mesh>
      </group>
    ))}
  </group>
);

const HoneyBeeModel: React.FC = () => (
  <group>
    <mesh position={[0, 0, 0.34]}>
      <sphereGeometry args={[0.12, 16, 16]} />
      <meshStandardMaterial color="#1e293b" />
    </mesh>
    <mesh position={[0, 0.02, 0.1]}>
      <sphereGeometry args={[0.16, 16, 16]} />
      <meshStandardMaterial color="#d97706" roughness={0.7} />
    </mesh>
    <mesh position={[0, 0, -0.22]} scale={[0.85, 0.85, 1.4]}>
      <sphereGeometry args={[0.18, 20, 20]} />
      <meshStandardMaterial color="#f59e0b" roughness={0.45} />
    </mesh>
    {/* Translucent Forewings */}
    <mesh position={[-0.24, 0.14, 0.04]} rotation={[0.15, 0.3, 0.2]} scale={[1.6, 0.05, 0.65]}>
      <sphereGeometry args={[0.2, 12, 12]} />
      <meshStandardMaterial color="#e0f2fe" transparent opacity={0.48} depthWrite={false} />
    </mesh>
    <mesh position={[0.24, 0.14, 0.04]} rotation={[0.15, -0.3, -0.2]} scale={[1.6, 0.05, 0.65]}>
      <sphereGeometry args={[0.2, 12, 12]} />
      <meshStandardMaterial color="#e0f2fe" transparent opacity={0.48} depthWrite={false} />
    </mesh>
  </group>
);

const AppleModel: React.FC = () => (
  <group>
    <mesh scale={[1.0, 0.92, 1.0]}>
      <sphereGeometry args={[0.5, 32, 32]} />
      <meshStandardMaterial color="#e11d48" roughness={0.28} metalness={0.05} />
    </mesh>
    <mesh position={[0, 0.48, 0]} rotation={[0, 0, -0.18]}>
      <cylinderGeometry args={[0.022, 0.016, 0.18, 8]} />
      <meshStandardMaterial color="#78350f" />
    </mesh>
    <mesh position={[0.1, 0.5, 0]} rotation={[0.2, 0, -0.5]} scale={[1.6, 0.15, 0.8]}>
      <sphereGeometry args={[0.08, 12, 12]} />
      <meshStandardMaterial color="#22c55e" />
    </mesh>
  </group>
);

const SmartphoneModel: React.FC = () => (
  <group rotation={[-0.25, 0.3, 0]}>
    <mesh>
      <boxGeometry args={[0.48, 1.0, 0.055]} />
      <meshStandardMaterial color="#1e293b" metalness={0.75} roughness={0.22} />
    </mesh>
    <mesh position={[0, 0, 0.03]}>
      <planeGeometry args={[0.44, 0.94]} />
      <meshStandardMaterial color="#0ea5e9" emissive="#0284c7" emissiveIntensity={0.55} roughness={0.1} />
    </mesh>
  </group>
);

const BasketballModel: React.FC = () => (
  <group>
    <mesh>
      <sphereGeometry args={[0.5, 36, 36]} />
      <meshStandardMaterial color="#ea580c" roughness={0.62} />
    </mesh>
    <mesh>
      <torusGeometry args={[0.501, 0.008, 8, 64]} />
      <meshBasicMaterial color="#1e293b" />
    </mesh>
    <mesh rotation={[0, Math.PI / 2, 0]}>
      <torusGeometry args={[0.501, 0.008, 8, 64]} />
      <meshBasicMaterial color="#1e293b" />
    </mesh>
    <mesh rotation={[Math.PI / 2, 0, 0]}>
      <torusGeometry args={[0.501, 0.008, 8, 64]} />
      <meshBasicMaterial color="#1e293b" />
    </mesh>
  </group>
);

const QuadrupedAnimalModel: React.FC<{ primary: string; isCat: boolean }> = ({ primary, isCat }) => {
  const legH = isCat ? 0.26 : 0.34;
  const bodyY = -0.5 + legH + 0.11;
  return (
    <group>
      <mesh position={[0, bodyY, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <capsuleGeometry args={[0.14, 0.52, 12, 20]} />
        <meshStandardMaterial color={primary} roughness={0.65} />
      </mesh>
      {/* Head */}
      <mesh position={[0, bodyY + 0.15, 0.36]}>
        <sphereGeometry args={[0.12, 16, 16]} />
        <meshStandardMaterial color={primary} roughness={0.65} />
      </mesh>
      {/* Ears */}
      {[-0.06, 0.06].map((x, idx) => (
        <mesh key={idx} position={[x, bodyY + 0.27, 0.36]}>
          <coneGeometry args={[0.035, 0.08, 8]} />
          <meshStandardMaterial color={primary} />
        </mesh>
      ))}
      {/* 4 Legs */}
      {[
        [-0.08, 0.22],
        [0.08, 0.22],
        [-0.08, -0.22],
        [0.08, -0.22],
      ].map(([x, z], idx) => (
        <mesh key={`l-${idx}`} position={[x, -0.5 + legH / 2, z]}>
          <cylinderGeometry args={[0.032, 0.024, legH, 10]} />
          <meshStandardMaterial color={primary} roughness={0.65} />
        </mesh>
      ))}
      {/* Tail */}
      <mesh position={[0, bodyY + 0.12, -0.38]} rotation={[-0.7, 0, 0]}>
        <cylinderGeometry args={[0.018, 0.025, 0.28, 8]} />
        <meshStandardMaterial color={primary} />
      </mesh>
    </group>
  );
};

const BicycleModel: React.FC = () => {
  // Normalized wheel-to-wheel length = 1.0 (= 1.72 m), wheels radius = 0.198 (~68 cm / 1.72 m)
  const wr = 0.198;
  const wy = -0.5 + wr;
  return (
    <group>
      {/* Rear & Front 700c Wheels */}
      {[-0.302, 0.302].map((x, idx) => (
        <mesh key={idx} position={[x, wy, 0]}>
          <torusGeometry args={[wr, 0.016, 12, 36]} />
          <meshStandardMaterial color="#334155" roughness={0.5} />
        </mesh>
      ))}
      {/* Diamond Frame Tubes */}
      <mesh position={[0, wy + 0.16, 0]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.01, 0.01, 0.42, 8]} />
        <meshStandardMaterial color="#0ea5e9" metalness={0.6} roughness={0.25} />
      </mesh>
      <mesh position={[-0.14, wy + 0.09, 0]} rotation={[0, 0, -0.45]}>
        <cylinderGeometry args={[0.01, 0.01, 0.36, 8]} />
        <meshStandardMaterial color="#0ea5e9" metalness={0.6} />
      </mesh>
      <mesh position={[0.16, wy + 0.08, 0]} rotation={[0, 0, 0.48]}>
        <cylinderGeometry args={[0.01, 0.01, 0.38, 8]} />
        <meshStandardMaterial color="#0ea5e9" metalness={0.6} />
      </mesh>
      {/* Seat & Handlebar */}
      <mesh position={[-0.16, wy + 0.32, 0]}>
        <boxGeometry args={[0.11, 0.025, 0.06]} />
        <meshStandardMaterial color="#0f172a" />
      </mesh>
      <mesh position={[0.24, wy + 0.33, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.009, 0.009, 0.24, 8]} />
        <meshStandardMaterial color="#cbd5e1" metalness={0.7} />
      </mesh>
    </group>
  );
};

const SedanCarModel: React.FC = () => (
  // Length = 1.0 (= 4.75 m), Width = 0.39 (= 1.85 m), Height = 0.305 (= 1.45 m)
  <group position={[0, -0.5 + 0.075, 0]}>
    {/* Lower Chassis */}
    <mesh position={[0, 0.07, 0]}>
      <boxGeometry args={[1.0, 0.13, 0.39]} />
      <meshStandardMaterial color="#2563eb" metalness={0.65} roughness={0.22} />
    </mesh>
    {/* Aerodynamic Cabin Greenhouse */}
    <mesh position={[-0.04, 0.18, 0]}>
      <boxGeometry args={[0.52, 0.11, 0.34]} />
      <meshStandardMaterial color="#38bdf8" metalness={0.85} roughness={0.12} transparent opacity={0.85} />
    </mesh>
    {/* 4 Wheels */}
    {[
      [-0.3, -0.2],
      [-0.3, 0.2],
      [0.3, -0.2],
      [0.3, 0.2],
    ].map(([x, z], idx) => (
      <mesh key={idx} position={[x, 0, z]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.072, 0.072, 0.05, 20]} />
        <meshStandardMaterial color="#0f172a" roughness={0.6} />
      </mesh>
    ))}
  </group>
);

const GiraffeModel: React.FC = () => (
  // Total standing height = 1.0 (= 5.2 m) in [-0.5, +0.5]
  <group>
    {/* Torso */}
    <mesh position={[0, -0.06, 0]} rotation={[0, 0, -0.2]} scale={[1.35, 0.85, 0.7]}>
      <sphereGeometry args={[0.14, 18, 18]} />
      <meshStandardMaterial color="#f59e0b" roughness={0.65} />
    </mesh>
    {/* Long Neck */}
    <mesh position={[0.14, 0.21, 0]} rotation={[0, 0, -0.22]}>
      <cylinderGeometry args={[0.032, 0.058, 0.48, 12]} />
      <meshStandardMaterial color="#f59e0b" roughness={0.65} />
    </mesh>
    {/* Head */}
    <mesh position={[0.22, 0.45, 0]} scale={[1.4, 0.8, 0.7]}>
      <sphereGeometry args={[0.048, 14, 14]} />
      <meshStandardMaterial color="#d97706" />
    </mesh>
    {/* 4 Tall Pillar Legs reaching y = -0.5 */}
    {[
      [-0.1, -0.05],
      [-0.1, 0.05],
      [0.1, -0.05],
      [0.1, 0.05],
    ].map(([x, z], idx) => (
      <mesh key={idx} position={[x, -0.29, z]}>
        <cylinderGeometry args={[0.02, 0.015, 0.42, 10]} />
        <meshStandardMaterial color="#d97706" />
      </mesh>
    ))}
  </group>
);

const ElephantModel: React.FC = () => (
  // Body length = 1.0 (= 6.5 m), shoulder height = 0.52 (= 3.38 m)
  <group>
    <mesh position={[-0.04, -0.14, 0]} scale={[1.45, 0.95, 0.85]}>
      <sphereGeometry args={[0.24, 24, 24]} />
      <meshStandardMaterial color="#64748b" roughness={0.75} />
    </mesh>
    {/* Head & Ears */}
    <mesh position={[0.31, -0.06, 0]}>
      <sphereGeometry args={[0.15, 20, 20]} />
      <meshStandardMaterial color="#64748b" roughness={0.75} />
    </mesh>
    {[-0.16, 0.16].map((z, idx) => (
      <mesh key={idx} position={[0.28, -0.04, z]} scale={[0.2, 1.1, 0.8]}>
        <sphereGeometry args={[0.14, 14, 14]} />
        <meshStandardMaterial color="#475569" />
      </mesh>
    ))}
    {/* Curved Trunk & Ivory Tusks */}
    <mesh position={[0.45, -0.24, 0]} rotation={[0, 0, 0.25]}>
      <cylinderGeometry args={[0.028, 0.048, 0.34, 12]} />
      <meshStandardMaterial color="#64748b" />
    </mesh>
    {[-0.06, 0.06].map((z, idx) => (
      <mesh key={`t-${idx}`} position={[0.45, -0.16, z]} rotation={[0, 0, -1.1]}>
        <coneGeometry args={[0.018, 0.2, 10]} />
        <meshStandardMaterial color="#fef3c7" roughness={0.25} />
      </mesh>
    ))}
    {/* 4 Columnar Legs */}
    {[
      [-0.2, -0.1],
      [-0.2, 0.1],
      [0.16, -0.1],
      [0.16, 0.1],
    ].map(([x, z], idx) => (
      <mesh key={`el-${idx}`} position={[x, -0.36, z]}>
        <cylinderGeometry args={[0.052, 0.048, 0.28, 12]} />
        <meshStandardMaterial color="#475569" />
      </mesh>
    ))}
  </group>
);

const CityBusModel: React.FC = () => (
  // Length = 1.0 (= 12.0 m), Width = 0.21 (= 2.55 m), Height = 0.26 (= 3.15 m)
  <group position={[0, -0.5 + 0.15, 0]}>
    <mesh position={[0, 0.02, 0]}>
      <boxGeometry args={[1.0, 0.24, 0.215]} />
      <meshStandardMaterial color="#10b981" roughness={0.3} metalness={0.35} />
    </mesh>
    {/* Panoramic Window Band */}
    <mesh position={[0.01, 0.05, 0]}>
      <boxGeometry args={[0.96, 0.095, 0.22]} />
      <meshStandardMaterial color="#0f172a" metalness={0.85} roughness={0.12} />
    </mesh>
    {[
      [-0.32, -0.11],
      [-0.32, 0.11],
      [0.32, -0.11],
      [0.32, 0.11],
    ].map(([x, z], idx) => (
      <mesh key={idx} position={[x, -0.1, z]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.045, 0.045, 0.03, 16]} />
        <meshStandardMaterial color="#1e293b" />
      </mesh>
    ))}
  </group>
);

const TRexModel: React.FC = () => (
  // Snout-to-tail length = 1.0 (= 12.3 m), hip height ~ 0.31 (= 3.8 m)
  <group position={[0, -0.5, 0]}>
    {/* Horizontal Counterbalanced Torso */}
    <mesh position={[0.06, 0.28, 0]} rotation={[0, 0, 0.12]} scale={[1.5, 0.85, 0.7]}>
      <sphereGeometry args={[0.13, 20, 20]} />
      <meshStandardMaterial color="#65a30d" roughness={0.68} />
    </mesh>
    {/* Massive Skull & Jaws */}
    <mesh position={[0.38, 0.36, 0]}>
      <boxGeometry args={[0.16, 0.095, 0.08]} />
      <meshStandardMaterial color="#4d7c0f" roughness={0.6} />
    </mesh>
    <mesh position={[0.26, 0.33, 0]} rotation={[0, 0, -0.45]}>
      <cylinderGeometry args={[0.045, 0.065, 0.14, 12]} />
      <meshStandardMaterial color="#65a30d" />
    </mesh>
    {/* Long Stiff Counterbalance Tail */}
    <mesh position={[-0.28, 0.27, 0]} rotation={[0, 0, Math.PI / 2 - 0.06]}>
      <coneGeometry args={[0.065, 0.46, 14]} />
      <meshStandardMaterial color="#4d7c0f" roughness={0.68} />
    </mesh>
    {/* Powerful Bipedal Hind Legs */}
    {[-0.06, 0.06].map((z, idx) => (
      <mesh key={idx} position={[0.02, 0.14, z]} rotation={[0, 0, -0.1]}>
        <cylinderGeometry args={[0.045, 0.024, 0.28, 12]} />
        <meshStandardMaterial color="#3f6212" />
      </mesh>
    ))}
  </group>
);

const HubbleSatelliteModel: React.FC = () => (
  <group rotation={[0.25, 0.5, 0.15]}>
    <mesh rotation={[0, 0, Math.PI / 2]}>
      <cylinderGeometry args={[0.16, 0.18, 1.0, 24]} />
      <meshStandardMaterial color="#cbd5e1" metalness={0.82} roughness={0.22} />
    </mesh>
    {/* Aperture Door */}
    <mesh position={[0.52, 0.14, 0]} rotation={[0, 0, -0.5]}>
      <boxGeometry args={[0.18, 0.02, 0.28]} />
      <meshStandardMaterial color="#e2e8f0" metalness={0.7} />
    </mesh>
    {/* Twin Solar Wings */}
    {[-0.42, 0.42].map((z, idx) => (
      <mesh key={idx} position={[0, 0, z]}>
        <boxGeometry args={[0.22, 0.01, 0.48]} />
        <meshStandardMaterial color="#d97706" metalness={0.55} roughness={0.25} />
      </mesh>
    ))}
  </group>
);

const BlueWhaleModel: React.FC = () => (
  // Total rostrum-to-fluke length = 1.0 (= 25.0 m)
  <group>
    <mesh scale={[1.0, 0.19, 0.2]}>
      <sphereGeometry args={[0.5, 36, 28]} />
      <meshStandardMaterial color="#1d4ed8" roughness={0.35} metalness={0.12} />
    </mesh>
    {/* Broad Horizontal Tail Flukes */}
    <mesh position={[-0.48, 0, 0]} scale={[0.16, 0.02, 0.34]}>
      <sphereGeometry args={[0.5, 16, 16]} />
      <meshStandardMaterial color="#1e40af" roughness={0.4} />
    </mesh>
    {/* Pectoral Flippers */}
    {[-0.14, 0.14].map((z, idx) => (
      <mesh key={idx} position={[0.12, -0.04, z]} rotation={[0.3 * Math.sign(z), 0.3 * Math.sign(z), 0]} scale={[0.18, 0.015, 0.22]}>
        <sphereGeometry args={[0.4, 12, 12]} />
        <meshStandardMaterial color="#3b82f6" />
      </mesh>
    ))}
  </group>
);

const Boeing747Model: React.FC = () => (
  // Fuselage length = 1.0 (= 76.3 m), wingspan = 0.896 (= 68.4 m)
  <group>
    <mesh rotation={[0, 0, Math.PI / 2]}>
      <capsuleGeometry args={[0.045, 0.9, 16, 28]} />
      <meshStandardMaterial color="#f8fafc" roughness={0.2} metalness={0.3} />
    </mesh>
    {/* Characteristic Forward Upper Deck Hump */}
    <mesh position={[0.26, 0.032, 0]} rotation={[0, 0, Math.PI / 2]}>
      <capsuleGeometry args={[0.032, 0.24, 12, 16]} />
      <meshStandardMaterial color="#0284c7" roughness={0.25} />
    </mesh>
    {/* Swept Main Wings (span ~0.90) */}
    <mesh position={[0.05, -0.01, -0.23]} rotation={[0, 0.52, 0]}>
      <boxGeometry args={[0.13, 0.012, 0.48]} />
      <meshStandardMaterial color="#e2e8f0" metalness={0.45} roughness={0.25} />
    </mesh>
    <mesh position={[0.05, -0.01, 0.23]} rotation={[0, -0.52, 0]}>
      <boxGeometry args={[0.13, 0.012, 0.48]} />
      <meshStandardMaterial color="#e2e8f0" metalness={0.45} roughness={0.25} />
    </mesh>
    {/* Vertical Tail Fin */}
    <mesh position={[-0.42, 0.1, 0]} rotation={[0, 0, -0.38]}>
      <boxGeometry args={[0.12, 0.18, 0.012]} />
      <meshStandardMaterial color="#0284c7" roughness={0.25} />
    </mesh>
  </group>
);

const FootballPitchModel: React.FC = () => (
  // FIFA 105 m × 68 m => 1.0 × 0.648 flat stadium pitch right on the ground!
  <group position={[0, -0.008, 0]}>
    <mesh rotation={[-Math.PI / 2, 0, 0]}>
      <planeGeometry args={[1.0, 0.648]} />
      <meshStandardMaterial color="#15803d" roughness={0.85} side={THREE.DoubleSide} />
    </mesh>
    {/* Outer Touchline & Goal-line Perimeter */}
    <lineSegments position={[0, 0.002, 0]}>
      <edgesGeometry args={[new THREE.BoxGeometry(0.98, 0.001, 0.63)]} />
      <lineBasicMaterial color="#f8fafc" />
    </lineSegments>
    {/* Center Circle (9.15 m radius => 0.087 normalized) */}
    <mesh position={[0, 0.002, 0]} rotation={[-Math.PI / 2, 0, 0]}>
      <ringGeometry args={[0.084, 0.089, 48]} />
      <meshBasicMaterial color="#f8fafc" side={THREE.DoubleSide} />
    </mesh>
    {/* Halfway Line */}
    <mesh position={[0, 0.002, 0]} rotation={[-Math.PI / 2, 0, 0]}>
      <planeGeometry args={[0.005, 0.63]} />
      <meshBasicMaterial color="#f8fafc" side={THREE.DoubleSide} />
    </mesh>
  </group>
);

const SaturnVRocketModel: React.FC = () => (
  // Total height = 1.0 (= 110.6 m), S-IC stage diameter = 0.091 (= 10.1 m)
  <group>
    {/* Stage 1 & 2 */}
    <mesh position={[0, -0.18, 0]}>
      <cylinderGeometry args={[0.046, 0.046, 0.62, 24]} />
      <meshStandardMaterial color="#f8fafc" roughness={0.3} metalness={0.25} />
    </mesh>
    {/* Black Roll-Pattern Interstage Band */}
    <mesh position={[0, -0.06, 0]}>
      <cylinderGeometry args={[0.047, 0.047, 0.09, 24]} />
      <meshStandardMaterial color="#0f172a" roughness={0.4} />
    </mesh>
    {/* Stage 3 S-IVB + Apollo CSM */}
    <mesh position={[0, 0.24, 0]}>
      <cylinderGeometry args={[0.028, 0.045, 0.24, 24]} />
      <meshStandardMaterial color="#f8fafc" roughness={0.3} />
    </mesh>
    {/* Launch Escape Tower */}
    <mesh position={[0, 0.43, 0]}>
      <coneGeometry args={[0.018, 0.14, 16]} />
      <meshStandardMaterial color="#ef4444" roughness={0.35} />
    </mesh>
  </group>
);

const AircraftCarrierModel: React.FC = () => (
  // Deck length = 1.0 (= 337 m), beam = 0.23 (= 78 m)
  <group position={[0, -0.03, 0]}>
    <mesh>
      <boxGeometry args={[1.0, 0.075, 0.16]} />
      <meshStandardMaterial color="#334155" roughness={0.55} metalness={0.35} />
    </mesh>
    {/* Flight Deck Overhang */}
    <mesh position={[0, 0.042, 0]}>
      <boxGeometry args={[1.0, 0.012, 0.23]} />
      <meshStandardMaterial color="#475569" roughness={0.65} />
    </mesh>
    {/* Starboard Superstructure Island */}
    <mesh position={[-0.18, 0.09, 0.085]}>
      <boxGeometry args={[0.12, 0.085, 0.038]} />
      <meshStandardMaterial color="#64748b" metalness={0.4} />
    </mesh>
  </group>
);

const BurjKhalifaModel: React.FC = () => {
  const tiers = [
    { h: 0.22, r: 0.085, y: -0.39 },
    { h: 0.22, r: 0.062, y: -0.17 },
    { h: 0.2, r: 0.042, y: 0.04 },
    { h: 0.18, r: 0.025, y: 0.23 },
    { h: 0.18, r: 0.008, y: 0.41 },
  ];
  return (
    <group>
      {tiers.map((t, idx) => (
        <mesh key={idx} position={[0, t.y, 0]}>
          <cylinderGeometry args={[t.r * 0.78, t.r, t.h, 6]} />
          <meshStandardMaterial color="#94a3b8" metalness={0.82} roughness={0.18} />
        </mesh>
      ))}
    </group>
  );
};

const Comet67PModel: React.FC = () => (
  <group rotation={[0.3, 0.5, 0.2]}>
    {/* Bilobed "Rubber Duck" Contact Binary */}
    <mesh position={[-0.14, -0.05, 0]} scale={[1.25, 0.85, 0.95]}>
      <dodecahedronGeometry args={[0.28, 2]} />
      <meshStandardMaterial color="#475569" roughness={0.92} />
    </mesh>
    <mesh position={[0.22, 0.08, 0.04]} scale={[1.0, 0.9, 0.85]}>
      <dodecahedronGeometry args={[0.2, 2]} />
      <meshStandardMaterial color="#64748b" roughness={0.9} />
    </mesh>
    {/* Subtle Solar-Heated Dust/Gas Jet */}
    <mesh position={[0.35, 0.28, 0]} rotation={[0, 0, -0.8]}>
      <coneGeometry args={[0.14, 0.48, 16, 1, true]} />
      <meshBasicMaterial color="#7dd3fc" transparent opacity={0.22} side={THREE.DoubleSide} depthWrite={false} />
    </mesh>
  </group>
);

const CernLhcModel: React.FC = () => (
  <group rotation={[Math.PI / 2, 0, 0]}>
    <mesh>
      <torusGeometry args={[0.49, 0.012, 12, 96]} />
      <meshStandardMaterial color="#38bdf8" emissive="#0284c7" emissiveIntensity={0.65} />
    </mesh>
    {/* 4 Detector Caverns (ATLAS, CMS, ALICE, LHCb) */}
    {[0, Math.PI / 2, Math.PI, (3 * Math.PI) / 2].map((a, idx) => (
      <mesh key={idx} position={[Math.cos(a) * 0.49, Math.sin(a) * 0.49, 0]}>
        <sphereGeometry args={[0.032, 14, 14]} />
        <meshStandardMaterial color="#fbbf24" emissive="#f59e0b" emissiveIntensity={0.8} />
      </mesh>
    ))}
  </group>
);

const MountEverestModel: React.FC = () => (
  // Vertical summit height = 1.0 (= 8,848.86 m), pyramidal Himalayan massif
  <group>
    <mesh position={[0, -0.08, 0]}>
      <coneGeometry args={[0.85, 0.84, 7]} />
      <meshStandardMaterial color="#475569" roughness={0.85} flatShading />
    </mesh>
    {/* Glaciated Snow Summit Crown reaching +0.5 */}
    <mesh position={[0, 0.22, 0]}>
      <coneGeometry args={[0.42, 0.56, 7]} />
      <meshStandardMaterial color="#f8fafc" roughness={0.45} flatShading />
    </mesh>
  </group>
);

const MarianaTrenchModel: React.FC = () => (
  // Vertical water column depth = 1.0 (= 10,928 m) from sea surface (+0.5) to Challenger Deep (-0.5)
  <group>
    <mesh position={[0, 0.49, 0]} rotation={[-Math.PI / 2, 0, 0]}>
      <planeGeometry args={[1.1, 0.7]} />
      <meshStandardMaterial color="#38bdf8" transparent opacity={0.45} side={THREE.DoubleSide} />
    </mesh>
    {/* Translucent Abyssal Water Column */}
    <mesh>
      <boxGeometry args={[1.05, 0.98, 0.65]} />
      <meshStandardMaterial color="#0369a1" transparent opacity={0.28} depthWrite={false} />
    </mesh>
    {/* V-Shaped Subduction Trench Floor */}
    <mesh position={[-0.28, -0.32, 0]} rotation={[0, 0, -0.52]}>
      <boxGeometry args={[0.56, 0.05, 0.65]} />
      <meshStandardMaterial color="#1e293b" roughness={0.9} />
    </mesh>
    <mesh position={[0.28, -0.32, 0]} rotation={[0, 0, 0.52]}>
      <boxGeometry args={[0.56, 0.05, 0.65]} />
      <meshStandardMaterial color="#1e293b" roughness={0.9} />
    </mesh>
  </group>
);

const MetropolisCityModel: React.FC = () => {
  const blocks = useMemo(() => {
    const arr: { x: number; z: number; h: number; glow: boolean }[] = [];
    for (let gx = -6; gx <= 6; gx++) {
      for (let gz = -6; gz <= 6; gz++) {
        const dist = Math.hypot(gx, gz) / 6.5;
        if (dist > 1.0) continue;
        const seed = Math.abs(Math.sin(gx * 12.9898 + gz * 78.233));
        const h = (1 - dist * 0.82) * (0.015 + seed * 0.045);
        arr.push({
          x: (gx / 13) * 0.92,
          z: (gz / 13) * 0.92,
          h,
          glow: seed > 0.55,
        });
      }
    }
    return arr;
  }, []);

  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[0.5, 48]} />
        <meshStandardMaterial color="#0f172a" roughness={0.85} />
      </mesh>
      {blocks.map((b, idx) => (
        <mesh key={idx} position={[b.x, b.h / 2, b.z]}>
          <boxGeometry args={[0.042, b.h, 0.042]} />
          <meshStandardMaterial
            color={b.glow ? '#38bdf8' : '#334155'}
            emissive={b.glow ? '#fbbf24' : '#0ea5e9'}
            emissiveIntensity={b.glow ? 0.5 : 0.15}
          />
        </mesh>
      ))}
    </group>
  );
};

const AtmosphereSliceModel: React.FC = () => (
  <group>
    {/* Troposphere -> Stratosphere -> Mesosphere -> 100km Kármán Line Arc */}
    {[
      { y: -0.38, h: 0.18, col: '#bae6fd', op: 0.55 },
      { y: -0.12, h: 0.34, col: '#38bdf8', op: 0.35 },
      { y: 0.24, h: 0.38, col: '#1d4ed8', op: 0.18 },
    ].map((layer, idx) => (
      <mesh key={idx} position={[0, layer.y, 0]}>
        <cylinderGeometry args={[0.55, 0.58, layer.h, 32]} />
        <meshStandardMaterial color={layer.col} transparent opacity={layer.op} depthWrite={false} />
      </mesh>
    ))}
    <mesh position={[0, 0.5, 0]} rotation={[Math.PI / 2, 0, 0]}>
      <torusGeometry args={[0.55, 0.008, 8, 64]} />
      <meshBasicMaterial color="#fde047" />
    </mesh>
  </group>
);

const LakeBaikalModel: React.FC = () => (
  <group rotation={[-Math.PI / 2, 0, 0.4]}>
    <mesh scale={[0.18, 1.0, 1.0]}>
      <circleGeometry args={[0.5, 36]} />
      <meshStandardMaterial color="#0ea5e9" roughness={0.18} metalness={0.35} side={THREE.DoubleSide} />
    </mesh>
  </group>
);

const HimalayasArcModel: React.FC = () => {
  const peaks = useMemo(() => {
    const list = [];
    for (let i = 0; i < 18; i++) {
      const t = (i / 17 - 0.5) * 1.15;
      const x = Math.sin(t) * 0.48;
      const z = (Math.cos(t) - 0.85) * 0.35;
      const h = 0.05 + 0.04 * Math.cos(t * 2);
      list.push({ x, z, h });
    }
    return list;
  }, []);

  return (
    <group>
      {peaks.map((p, idx) => (
        <mesh key={idx} position={[p.x, p.h / 2, p.z]}>
          <coneGeometry args={[0.065, p.h, 6]} />
          <meshStandardMaterial color="#f1f5f9" roughness={0.55} flatShading />
        </mesh>
      ))}
    </group>
  );
};

const GreenlandModel: React.FC = () => (
  <mesh rotation={[-Math.PI / 2, 0, 0.15]} scale={[0.44, 1.0, 0.12]}>
    <dodecahedronGeometry args={[0.5, 2]} />
    <meshStandardMaterial color="#e0f2fe" roughness={0.4} />
  </mesh>
);

const ContinentReliefModel: React.FC = () => (
  <mesh rotation={[-Math.PI / 2, 0, 0]} scale={[1.0, 0.82, 0.08]}>
    <icosahedronGeometry args={[0.5, 3]} />
    <meshStandardMaterial color="#16a34a" roughness={0.75} />
  </mesh>
);

const EarthGlobeModel: React.FC<{ quality: 'low' | 'medium' | 'high' | 'ultra' }> = ({ quality }) => {
  const material = useMemo(() => createEarthShaderMaterial(), []);
  const segs = QUALITY_PROFILES[quality].sphereSegments;

  return (
    <group rotation={[0, 0, (23.44 * Math.PI) / 180]}>
      <mesh material={material}>
        <sphereGeometry args={[0.5, segs, segs]} />
      </mesh>
      {/* Outer Rayleigh Atmosphere Limb Halo */}
      <mesh scale={1.032}>
        <sphereGeometry args={[0.5, 40, 40]} />
        <meshBasicMaterial
          color="#38bdf8"
          transparent
          opacity={0.14}
          side={THREE.BackSide}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
        />
      </mesh>
    </group>
  );
};

const OceanHemisphereModel: React.FC = () => (
  <mesh rotation={[0.3, 0, 0]}>
    <sphereGeometry args={[0.5, 36, 36, 0, Math.PI * 1.15, 0.25, Math.PI * 0.72]} />
    <meshStandardMaterial
      color="#0284c7"
      roughness={0.22}
      metalness={0.25}
      transparent
      opacity={0.62}
      side={THREE.DoubleSide}
    />
  </mesh>
);
