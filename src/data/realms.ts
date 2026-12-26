import { RealmDefinition, RealmId } from '../types/science';

export const REALMS: RealmDefinition[] = [
  {
    id: 'quantum',
    nameZh: '理论物理与亚原子',
    nameEn: 'Quantum & Subatomic',
    subtitleZh: '10⁻³⁵ m – 10⁻¹⁶ m · 量子涨落、基本粒子实验上限与波包场',
    subtitleEn: '10⁻³⁵ m – 10⁻¹⁶ m · Quantum Foam, Experimental Bounds & Fields',
    minLog: -35.5,
    maxLog: -16.0,
    accentHex: '#a855f7',
    bgTopHex: '#060312',
    bgBottomHex: '#0d0624',
  },
  {
    id: 'nuclear-atomic',
    nameZh: '原子核与原子',
    nameEn: 'Nuclei & Atoms',
    subtitleZh: '10⁻¹⁶ m – 10⁻¹⁰ m · 强相互作用核子与电子概率云',
    subtitleEn: '10⁻¹⁶ m – 10⁻¹⁰ m · Nucleons & Electron Probability Clouds',
    minLog: -16.0,
    maxLog: -9.6,
    accentHex: '#38bdf8',
    bgTopHex: '#030917',
    bgBottomHex: '#07182e',
  },
  {
    id: 'molecular',
    nameZh: '分子世界',
    nameEn: 'Molecular World',
    subtitleZh: '10⁻¹⁰ m – 10⁻⁸ m · 共价键、生命大分子与碳纳米晶格',
    subtitleEn: '10⁻¹⁰ m – 10⁻⁸ m · Chemical Bonds, DNA & Nanostructures',
    minLog: -9.6,
    maxLog: -7.8,
    accentHex: '#2dd4bf',
    bgTopHex: '#031116',
    bgBottomHex: '#062329',
  },
  {
    id: 'cellular',
    nameZh: '细胞与微生物',
    nameEn: 'Cells & Microbes',
    subtitleZh: '10⁻⁸ m – 10⁻³ m · 病毒、细胞器、真核细胞与微型生物',
    subtitleEn: '10⁻⁸ m – 10⁻³ m · Viruses, Organelles, Cells & Micro-life',
    minLog: -7.8,
    maxLog: -3.2,
    accentHex: '#34d399',
    bgTopHex: '#03120e',
    bgBottomHex: '#07261f',
  },
  {
    id: 'everyday',
    nameZh: '人类与日常世界',
    nameEn: 'Human & Everyday',
    subtitleZh: '10⁻³ m – 10³ m · 昆虫、器物、人类、巨兽与超级工程',
    subtitleEn: '10⁻³ m – 10³ m · Insects, Humans, Megafauna & Architecture',
    minLog: -3.2,
    maxLog: 3.3,
    accentHex: '#fbbf24',
    bgTopHex: '#070b14',
    bgBottomHex: '#10192b',
  },
  {
    id: 'earth',
    nameZh: '地球宏观世界',
    nameEn: 'Planetary Earth',
    subtitleZh: '10³ m – 10⁷ m · 城市、山脉、深渊、大洲与蓝色行星',
    subtitleEn: '10³ m – 10⁷ m · Cities, Mountains, Trenches & Earth',
    minLog: 3.3,
    maxLog: 7.3,
    accentHex: '#60a5fa',
    bgTopHex: '#040c1d',
    bgBottomHex: '#0a2144',
  },
  {
    id: 'solar-system',
    nameZh: '太阳系展馆',
    nameEn: 'Solar System',
    subtitleZh: '10⁶ m – 10¹⁶ m · 行星、卫星、太阳、柯伊伯带与奥尔特云',
    subtitleEn: '10⁶ m – 10¹⁶ m · Planets, Sun, Kuiper Belt & Oort Cloud',
    minLog: 7.3,
    maxLog: 15.8,
    accentHex: '#f59e0b',
    bgTopHex: '#03050c',
    bgBottomHex: '#0b0e1a',
  },
  {
    id: 'stellar',
    nameZh: '恒星与极端天体',
    nameEn: 'Stars & Extreme Objects',
    subtitleZh: '10⁴ m – 10¹⁸ m · 致密星、黑洞视界、超巨星与恒星摇篮',
    subtitleEn: '10⁴ m – 10¹⁸ m · Neutron Stars, Black Holes, Hypergiants & Nebulae',
    minLog: 15.8,
    maxLog: 18.0,
    accentHex: '#fb7185',
    bgTopHex: '#05030c',
    bgBottomHex: '#130719',
  },
  {
    id: 'galactic-cosmic',
    nameZh: '星系与宇宙尺度',
    nameEn: 'Galaxies & Cosmos',
    subtitleZh: '10¹⁶ m – 10²⁷ m · 银河系、超星系团、宇宙纤维网与粒子视界',
    subtitleEn: '10¹⁶ m – 10²⁷ m · Milky Way, Superclusters, Cosmic Web & Horizon',
    minLog: 18.0,
    maxLog: 27.2,
    accentHex: '#818cf8',
    bgTopHex: '#020308',
    bgBottomHex: '#060816',
  },
];

export function getRealmForLogScale(logScale: number): RealmDefinition {
  for (const r of REALMS) {
    if (logScale >= r.minLog && logScale < r.maxLog) {
      return r;
    }
  }
  return logScale < REALMS[0].minLog ? REALMS[0] : REALMS[REALMS.length - 1];
}

export function getRealmById(id: RealmId): RealmDefinition {
  return REALMS.find((r) => r.id === id) ?? REALMS[4];
}
