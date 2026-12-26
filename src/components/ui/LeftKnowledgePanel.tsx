import React from 'react';
import {
  AlertTriangle,
  Atom,
  ChevronLeft,
  ChevronRight,
  Database,
  Info,
  Orbit,
  PlusCircle,
  Ruler,
} from 'lucide-react';
import { useScaleStore } from '../../store/useScaleStore';
import { getEntityById } from '../../data/scienceDatabase';
import { formatReadableScale } from '../../utils/units';
import { ScientificNatureType } from '../../types/science';

const NATURE_BADGES: Record<
  ScientificNatureType,
  { zh: string; en: string; cls: string }
> = {
  measured: {
    zh: '精密实测尺度',
    en: 'Precision Measured',
    cls: 'bg-emerald-500/20 text-emerald-300 border-emerald-400/40',
  },
  'typical-range': {
    zh: '自然统计范围',
    en: 'Typical Natural Range',
    cls: 'bg-sky-500/20 text-sky-300 border-sky-400/40',
  },
  'experimental-upper-limit': {
    zh: '物理实验上限',
    en: 'Experimental Upper Bound',
    cls: 'bg-amber-500/20 text-amber-300 border-amber-400/40',
  },
  'theoretical-scale': {
    zh: '理论物理尺度',
    en: 'Theoretical Scale',
    cls: 'bg-purple-500/20 text-purple-300 border-purple-400/40',
  },
  'schematic-simulation': {
    zh: '科学重构示意',
    en: 'Scientific Schematic',
    cls: 'bg-rose-500/20 text-rose-300 border-rose-400/40',
  },
};

export const LeftKnowledgePanel: React.FC = () => {
  const selectedEntityId = useScaleStore((s) => s.selectedEntityId);
  const language = useScaleStore((s) => s.language);
  const leftPanelOpen = useScaleStore((s) => s.leftPanelOpen);
  const moleculeStyle = useScaleStore((s) => s.moleculeStyle);
  const showBohrReferenceRing = useScaleStore((s) => s.showBohrReferenceRing);
  const solarSystemMode = useScaleStore((s) => s.solarSystemMode);
  const exaggerateOrbitalPlanets = useScaleStore((s) => s.exaggerateOrbitalPlanets);
  const compareEntityIds = useScaleStore((s) => s.compareEntityIds);

  const setLeftPanelOpen = useScaleStore((s) => s.setLeftPanelOpen);
  const setMoleculeStyle = useScaleStore((s) => s.setMoleculeStyle);
  const setShowBohrReferenceRing = useScaleStore((s) => s.setShowBohrReferenceRing);
  const setSolarSystemMode = useScaleStore((s) => s.setSolarSystemMode);
  const setExaggerateOrbitalPlanets = useScaleStore((s) => s.setExaggerateOrbitalPlanets);
  const toggleCompareEntity = useScaleStore((s) => s.toggleCompareEntity);
  const setActiveMode = useScaleStore((s) => s.setActiveMode);

  const entity = getEntityById(selectedEntityId);
  const zh = language === 'zh';

  if (!entity) return null;

  if (!leftPanelOpen) {
    return (
      <button
        type="button"
        onClick={() => setLeftPanelOpen(true)}
        className="fixed left-3 top-20 z-20 museum-glass rounded-xl px-3 py-2.5 text-xs text-slate-200 hover:text-white flex items-center gap-2 transition"
      >
        <Info className="w-4 h-4 text-sky-400" />
        <span>{zh ? entity.nameZh : entity.nameEn}</span>
        <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
      </button>
    );
  }

  const badge = NATURE_BADGES[entity.natureType];
  const readable = formatReadableScale(entity.logScale, language, 'auto');
  const inCompare = compareEntityIds.includes(entity.id);

  const isMolecularExhibit =
    entity.archetype === 'molecule' ||
    entity.archetype === 'dna-helix' ||
    entity.archetype === 'graphene';

  return (
    <aside className="fixed left-3 top-20 bottom-28 w-80 md:w-[348px] z-20 museum-glass rounded-2xl flex flex-col overflow-hidden">
      {/* Header */}
      <div className="px-4 pt-4 pb-3 border-b border-slate-800/80 flex items-start justify-between gap-2">
        <div>
          <div className="flex flex-wrap items-center gap-1.5 mb-1.5">
            <span className={`text-[10px] px-2 py-0.5 rounded-full border font-medium ${badge.cls}`}>
              {zh ? badge.zh : badge.en}
            </span>
            <span className="text-[11px] text-slate-400">
              {zh ? entity.categoryZh : entity.categoryEn}
            </span>
          </div>
          <h2 className="text-lg font-bold text-white leading-snug">
            {zh ? entity.nameZh : entity.nameEn}
          </h2>
          <p className="text-xs text-slate-400">
            {zh ? entity.nameEn : entity.nameZh}
          </p>
        </div>

        <button
          type="button"
          onClick={() => setLeftPanelOpen(false)}
          title={zh ? '折叠科普面板' : 'Collapse Panel'}
          className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800/70 transition shrink-0"
        >
          <ChevronLeft className="w-4 h-4" />
        </button>
      </div>

      {/* Scrollable Scientific Content */}
      <div className="flex-1 overflow-y-auto px-4 py-3 space-y-3.5 text-xs">
        {/* Precision Dimension Box */}
        <div className="rounded-xl bg-slate-900/75 border border-slate-800 p-3 space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-slate-400 flex items-center gap-1">
              <Ruler className="w-3.5 h-3.5 text-sky-400" />
              {zh ? '典型特征尺寸' : 'Characteristic Size'}
            </span>
            <span className="font-mono text-sm font-bold text-sky-300">
              {readable.primary}
            </span>
          </div>

          <div className="flex items-center justify-between text-[11px]">
            <span className="text-slate-400">{zh ? '科学计数法' : 'Scientific Notation'}</span>
            <span className="font-mono text-slate-200">{entity.scientificNotation}</span>
          </div>

          <div className="pt-1.5 border-t border-slate-800/80 space-y-1 text-[11px]">
            <div>
              <span className="text-slate-400">{zh ? '尺寸定义：' : 'Definition: '}</span>
              <span className="text-slate-200">
                {zh ? entity.dimensionDefinitionZh : entity.dimensionDefinitionEn}
              </span>
            </div>
            <div>
              <span className="text-slate-400">{zh ? '典型范围：' : 'Range: '}</span>
              <span className="text-slate-300">
                {zh ? entity.sizeRangeZh : entity.sizeRangeEn}
              </span>
            </div>
            <div>
              <span className="text-slate-400">{zh ? '不确定性：' : 'Uncertainty: '}</span>
              <span className="text-slate-300">
                {zh ? entity.uncertaintyZh : entity.uncertaintyEn}
              </span>
            </div>
          </div>
        </div>

        {/* Contextual Scientific Visualization Controls */}
        {entity.archetype === 'atom-cloud' && (
          <div className="rounded-xl bg-sky-950/35 border border-sky-500/30 p-3 space-y-2">
            <div className="flex items-center justify-between">
              <span className="font-medium text-sky-200 flex items-center gap-1.5">
                <Atom className="w-3.5 h-3.5" />
                {zh ? '量子电子云可视化控制' : 'Quantum Orbital Controls'}
              </span>
              <button
                type="button"
                onClick={() => setShowBohrReferenceRing(!showBohrReferenceRing)}
                className={`px-2 py-0.5 rounded text-[11px] border transition ${
                  showBohrReferenceRing
                    ? 'bg-sky-500/25 border-sky-400 text-sky-200'
                    : 'bg-slate-900 border-slate-700 text-slate-400'
                }`}
              >
                {showBohrReferenceRing
                  ? zh
                    ? '显示 2a₀ 标尺环'
                    : '2a₀ Ring ON'
                  : zh
                  ? '隐藏标尺环'
                  : '2a₀ Ring OFF'}
              </button>
            </div>
            <p className="text-[11px] text-sky-200/80 leading-relaxed">
              {zh
                ? '电子以薛定谔方程 |ψ|² 概率密度分布于三维空间；圆环仅为标记最概然直径的教学参考线，非真实行星式轨道。'
                : 'Electrons occupy 3D |ψ|² probability clouds; the reference ring is a pedagogical caliper, NOT a classical orbit.'}
            </p>
          </div>
        )}

        {isMolecularExhibit && (
          <div className="rounded-xl bg-teal-950/35 border border-teal-500/30 p-3 space-y-2">
            <div className="text-teal-200 font-medium">
              {zh ? '分子三维模型切换' : '3D Molecular Representation'}
            </div>
            <div className="grid grid-cols-2 gap-1.5">
              <button
                type="button"
                onClick={() => setMoleculeStyle('ball-stick')}
                className={`py-1.5 rounded-lg text-[11px] font-medium border transition ${
                  moleculeStyle === 'ball-stick'
                    ? 'bg-teal-500/30 border-teal-400 text-white'
                    : 'bg-slate-900/60 border-slate-700 text-slate-300'
                }`}
              >
                {zh ? '球棍模型 (Ball-Stick)' : 'Ball & Stick'}
              </button>
              <button
                type="button"
                onClick={() => setMoleculeStyle('space-filling')}
                className={`py-1.5 rounded-lg text-[11px] font-medium border transition ${
                  moleculeStyle === 'space-filling'
                    ? 'bg-teal-500/30 border-teal-400 text-white'
                    : 'bg-slate-900/60 border-slate-700 text-slate-300'
                }`}
              >
                {zh ? '空间填充 (CPK)' : 'Space-Filling'}
              </button>
            </div>
          </div>
        )}

        {(entity.realm === 'solar-system' || entity.id === 'earth') && (
          <div className="rounded-xl bg-amber-950/30 border border-amber-500/30 p-3 space-y-2">
            <div className="text-amber-200 font-medium flex items-center gap-1.5">
              <Orbit className="w-3.5 h-3.5" />
              {zh ? '太阳系比例模式切换' : 'Solar System Scale Mode'}
            </div>
            <div className="grid grid-cols-2 gap-1.5">
              <button
                type="button"
                onClick={() => setSolarSystemMode('size-comparison')}
                className={`py-1.5 rounded-lg text-[11px] font-medium border transition ${
                  solarSystemMode === 'size-comparison'
                    ? 'bg-amber-500/30 border-amber-400 text-white'
                    : 'bg-slate-900/60 border-slate-700 text-slate-300'
                }`}
              >
                {zh ? '天体直径比较' : 'True Body Diameters'}
              </button>
              <button
                type="button"
                onClick={() => setSolarSystemMode('orbital-scale')}
                className={`py-1.5 rounded-lg text-[11px] font-medium border transition ${
                  solarSystemMode === 'orbital-scale'
                    ? 'bg-amber-500/30 border-amber-400 text-white'
                    : 'bg-slate-900/60 border-slate-700 text-slate-300'
                }`}
              >
                {zh ? '真实轨道距离' : 'True Orbital Distances'}
              </button>
            </div>
            {entity.archetype === 'orbital-ring' && (
              <label className="flex items-center justify-between pt-1 text-[11px] text-amber-200/90 cursor-pointer">
                <span>
                  {zh ? '显示夸大位置信标（比例已调整提示）' : 'Show Exaggerated Position Beacons'}
                </span>
                <input
                  type="checkbox"
                  checked={exaggerateOrbitalPlanets}
                  onChange={(e) => setExaggerateOrbitalPlanets(e.target.checked)}
                  className="accent-amber-400"
                />
              </label>
            )}
            {exaggerateOrbitalPlanets && entity.archetype === 'orbital-ring' && (
              <div className="text-[10px] text-amber-300 bg-amber-500/15 px-2 py-1 rounded">
                {zh
                  ? '提示：轨道上的光点信标已放大以便肉眼定位，天体真实直径比轨道小千倍至十万倍以上。'
                  : 'Note: Orbital beacon dots are magnified for visibility; true planet diameters are sub-pixel at orbital scale.'}
              </div>
            )}
          </div>
        )}

        {/* Explicit Scientific Caveat / Model Warning */}
        {(entity.modelWarningZh || entity.modelWarningEn) && (
          <div className="rounded-xl bg-amber-500/10 border border-amber-400/35 p-3 flex gap-2 text-[11px] text-amber-200/95 leading-relaxed">
            <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
            <div>{zh ? entity.modelWarningZh : entity.modelWarningEn}</div>
          </div>
        )}

        {/* Scientific Explanation */}
        <div className="space-y-1.5">
          <h3 className="text-xs font-semibold text-slate-200">
            {zh ? '科学解读' : 'Scientific Insight'}
          </h3>
          <p className="text-slate-300 leading-relaxed">
            {zh ? entity.summaryZh : entity.summaryEn}
          </p>
        </div>

        {/* Discovery & Research Context */}
        <div className="space-y-1.5">
          <h3 className="text-xs font-semibold text-slate-200">
            {zh ? '研究与发现背景' : 'Discovery & Research Background'}
          </h3>
          <p className="text-slate-400 leading-relaxed">
            {zh ? entity.backgroundZh : entity.backgroundEn}
          </p>
        </div>

        {/* Traceable Authoritative Data Source */}
        <div className="rounded-xl bg-slate-900/55 border border-slate-800/80 p-2.5 text-[11px] space-y-1">
          <div className="flex items-center gap-1.5 text-slate-300 font-medium">
            <Database className="w-3.5 h-3.5 text-sky-400" />
            <span>{zh ? '权威数据来源' : 'Authoritative Source'}</span>
          </div>
          <div className="text-slate-400 break-words">{entity.source}</div>
          <div className="text-[10px] text-slate-500">
            {zh ? `核验更新：${entity.updatedAt}` : `Verified: ${entity.updatedAt}`}
          </div>
        </div>
      </div>

      {/* Footer Action: Add to Comparison Lab */}
      <div className="p-3 border-t border-slate-800/80 flex items-center gap-2">
        <button
          type="button"
          onClick={() => toggleCompareEntity(entity.id)}
          className={`flex-1 py-2 px-3 rounded-xl text-xs font-medium flex items-center justify-center gap-1.5 border transition ${
            inCompare
              ? 'bg-amber-500/20 border-amber-400/50 text-amber-200'
              : 'bg-slate-800/80 border-slate-700 text-slate-200 hover:bg-slate-700/80'
          }`}
        >
          <PlusCircle className="w-3.5 h-3.5" />
          {inCompare
            ? zh
              ? '已在比较实验室中'
              : 'In Compare Lab'
            : zh
            ? '加入比较实验室'
            : 'Add to Compare'}
        </button>
        <button
          type="button"
          onClick={() => {
            if (!inCompare) toggleCompareEntity(entity.id);
            setActiveMode('compare');
          }}
          className="py-2 px-3 rounded-xl text-xs font-medium bg-sky-500/20 border border-sky-400/40 text-sky-200 hover:bg-sky-500/30 transition"
        >
          {zh ? '立即对比' : 'Compare'}
        </button>
      </div>
    </aside>
  );
};
