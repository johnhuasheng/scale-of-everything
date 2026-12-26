export type Language = 'zh' | 'en';

export type QualityLevel = 'auto' | 'low' | 'medium' | 'high' | 'ultra';

export type RealmId =
  | 'quantum'
  | 'nuclear-atomic'
  | 'molecular'
  | 'cellular'
  | 'everyday'
  | 'earth'
  | 'solar-system'
  | 'stellar'
  | 'galactic-cosmic';

export type ScientificNatureType =
  | 'measured'
  | 'typical-range'
  | 'experimental-upper-limit'
  | 'theoretical-scale'
  | 'schematic-simulation';

export type MoleculeRenderStyle = 'ball-stick' | 'space-filling';

export type SolarSystemViewMode = 'size-comparison' | 'orbital-scale';

export type ActiveAppMode = 'explore' | 'compare' | 'tour';

export type ComparisonLayoutMode =
  | 'side-by-side'
  | 'concentric'
  | 'logarithmic'
  | 'split-viewport';

export type AspectGuideMode = 'none' | '16:9' | '9:16';

export type VisualArchetype =
  | 'planck-foam'
  | 'string-loop'
  | 'quantum-wavepacket'
  | 'nucleon-qcd'
  | 'atomic-nucleus'
  | 'atom-cloud'
  | 'molecule'
  | 'dna-helix'
  | 'graphene'
  | 'protein-globule'
  | 'ribosome'
  | 'virus-corona'
  | 'bacteriophage'
  | 'mitochondrion'
  | 'bacterium'
  | 'cell-nucleus'
  | 'yeast'
  | 'red-blood-cell'
  | 'white-blood-cell'
  | 'animal-cell'
  | 'plant-cell'
  | 'pollen'
  | 'skin-patch'
  | 'hair-strand'
  | 'neuron'
  | 'paramecium'
  | 'tardigrade'
  | 'sand-grain'
  | 'rice-grain'
  | 'ant'
  | 'honey-bee'
  | 'coin'
  | 'apple'
  | 'smartphone'
  | 'basketball'
  | 'cat'
  | 'dog'
  | 'adult-human'
  | 'bicycle'
  | 'car'
  | 'giraffe'
  | 'elephant'
  | 'bus'
  | 'trex'
  | 'blue-whale'
  | 'airliner'
  | 'football-pitch'
  | 'saturn-v'
  | 'aircraft-carrier'
  | 'skyscraper'
  | 'industrial-ring'
  | 'mountain-everest'
  | 'mariana-trench'
  | 'metropolis'
  | 'atmosphere-layer'
  | 'great-lake'
  | 'mountain-range'
  | 'island-greenland'
  | 'continent'
  | 'earth-globe'
  | 'ocean-span'
  | 'satellite-hubble'
  | 'space-station-iss'
  | 'comet-67p'
  | 'asteroid'
  | 'planet-rocky'
  | 'planet-gas'
  | 'planet-ringed'
  | 'orbital-ring'
  | 'star-sphere'
  | 'neutron-star'
  | 'black-hole'
  | 'nebula-cloud'
  | 'star-cluster'
  | 'spiral-galaxy'
  | 'elliptical-galaxy'
  | 'galaxy-group'
  | 'cosmic-web'
  | 'observable-universe';

export interface AtomSpec {
  element: 'H' | 'C' | 'N' | 'O' | 'P' | 'S';
  position: [number, number, number]; // normalized unit coords
}

export interface BondSpec {
  from: number;
  to: number;
  order?: 1 | 2 | 3;
}

export interface EntityVisualParams {
  primaryColor: string;
  secondaryColor?: string;
  accentColor?: string;
  emissiveIntensity?: number;
  orbitalType?: '1s' | '2p' | '3d' | '5f';
  atomicNumber?: number;
  nucleonCount?: number;
  atoms?: AtomSpec[];
  bonds?: BondSpec[];
  planetType?:
    | 'moon'
    | 'mercury'
    | 'venus'
    | 'earth'
    | 'mars'
    | 'jupiter'
    | 'saturn'
    | 'uranus'
    | 'neptune'
    | 'pluto';
  tiltDeg?: number;
  starTempK?: number;
  hasCorona?: boolean;
  ringInnerRatio?: number;
  ringOuterRatio?: number;
  aspectRatioXYZ?: [number, number, number]; // relative shape proportions (width, height, length) normalized to max = 1
}

export interface CompanionPlacement {
  /** Radial offset in multiples of entity's own characteristic sizeMeters */
  radiusFactor: number;
  /** Azimuthal angle in degrees around the origin */
  angleDeg: number;
  /** Vertical offset in multiples of entity's own sizeMeters */
  elevationFactor?: number;
}

export interface ScienceEntity {
  id: string;
  nameZh: string;
  nameEn: string;
  realm: RealmId;
  categoryZh: string;
  categoryEn: string;
  /** Characteristic reference dimension in meters */
  sizeMeters: number;
  /** Exact base-10 logarithm of sizeMeters */
  logScale: number;
  /** Formatted Unicode scientific notation, e.g. "1.616 × 10⁻³⁵ m" */
  scientificNotation: string;
  sizeRangeZh: string;
  sizeRangeEn: string;
  dimensionDefinitionZh: string;
  dimensionDefinitionEn: string;
  uncertaintyZh: string;
  uncertaintyEn: string;
  natureType: ScientificNatureType;
  isTheoreticalOrSchematic: boolean;
  modelWarningZh?: string;
  modelWarningEn?: string;
  summaryZh: string;
  summaryEn: string;
  backgroundZh: string;
  backgroundEn: string;
  source: string;
  updatedAt: string;
  /** Sits directly on the central Powers-of-Ten axis (0,0,0) */
  isAxisSpine: boolean;
  companionSlot?: CompanionPlacement;
  /** Optional orbital distance in meters for Solar System True Distance Mode */
  orbitalRadiusMeters?: number;
  archetype: VisualArchetype;
  visualParams: EntityVisualParams;
}

export interface RealmDefinition {
  id: RealmId;
  nameZh: string;
  nameEn: string;
  subtitleZh: string;
  subtitleEn: string;
  minLog: number;
  maxLog: number;
  accentHex: string;
  bgTopHex: string;
  bgBottomHex: string;
}

export interface TourStop {
  entityId: string;
  targetLogScale?: number;
  dwellSeconds: number;
  transitionSeconds: number;
  narrationZh: string;
  narrationEn: string;
  cameraAzimuthDeg?: number;
  cameraElevationDeg?: number;
}

export interface DocumentaryTour {
  id: string;
  titleZh: string;
  titleEn: string;
  subtitleZh: string;
  subtitleEn: string;
  durationEstimate: string;
  accentColor: string;
  stops: TourStop[];
  isCustom?: boolean;
}
