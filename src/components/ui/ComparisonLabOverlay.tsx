import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  Download,
  Grid,
  Layers,
  Plus,
  Scale,
  Search,
  SplitSquareHorizontal,
  Trash2,
} from 'lucide-react';
import { useScaleStore } from '../../store/useScaleStore';
import { ALL_ENTITIES, getEntityById, searchEntities } from '../../data/scienceDatabase';
import { COMPARISON_PRESETS } from '../../data/tours';
import {
  ComparisonStage3D,
  SingleSplitViewportCanvas,
} from '../three/ComparisonStage3D';
import { formatRatioFromLogDiff, formatReadableScale } from '../../utils/units';
import { exportComparisonPosterImage } from '../../services/screenshotService';
import { ComparisonLayoutMode } from '../../types/science';

export const ComparisonLabOverlay: React.FC = () => {
  const language = useScaleStore((s) => s.language);
  const compareEntityIds = useScaleStore((s) => s.compareEntityIds);
  const compareLayout = useScaleStore((s) => s.compareLayout);
  const moleculeStyle = useScaleStore((s) => s.moleculeStyle);
  const effectiveQuality = useScaleStore((s) => s.effectiveQuality);

  const setCompareEntityIds = useScaleStore((s) => s.setCompareEntityIds);
  const toggleCompareEntity = useScaleStore((s) => s.toggleCompareEntity);
  const setCompareLayout = useScaleStore((s) => s.setCompareLayout);
  const setActiveMode = useScaleStore((s) => s.setActiveMode);

  const [pickerQuery, setPickerQuery] = useState('');
  const [ratioPairA, setRatioPairA] = useState<string>('adult-human');
  const [ratioPairB, setRatioPairB] = useState<string>('blue-whale');

  const zh = language === 'zh';

  const selectedEntities = useMemo(
    () =>
      compareEntityIds
        .map((id) => getEntityById(id))
        .filter((e): e is NonNullable<typeof e> => Boolean(e))
        .sort((a, b) => a.logScale - b.logScale),
    [compareEntityIds]
  );

  const minLog = selectedEntities[0]?.logScale ?? 0;
  const maxLog = selectedEntities[selectedEntities.length - 1]?.logScale ?? 0;
  const logSpan = maxLog - minLog;
  const isExtremeSpan = logSpan > 2.4; // > 250x span

  const filteredAddList = useMemo(
    () => searchEntities(pickerQuery).slice(0, 24),
    [pickerQuery]
  );

  const entA = getEntityById(ratioPairA) ?? ALL_ENTITIES[0];
  const entB = getEntityById(ratioPairB) ?? ALL_ENTITIES[1];
  const arbitraryRatioText = formatRatioFromLogDiff(entB.logScale - entA.logScale, language);

  return (
    <div className="fixed inset-0 z-20 pt-20 pb-4 px-4 bg-[#040711]/95 flex flex-col lg:flex-row gap-4 overflow-hidden">
      {/* Left Control & Preset Column */}
      <div className="w-full lg:w-88 xl:w-96 museum-glass rounded-2xl flex flex-col overflow-hidden shrink-0">
        <div className="px-4 py-3 border-b border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Scale className="w-4 h-4 text-amber-400" />
            <h2 className="text-sm font-bold text-white">
              {zh ? '万物尺寸比较实验室' : 'Universal Size Comparison Lab'}
            </h2>
          </div>
          <button
            type="button"
            onClick={() => setActiveMode('explore')}
            className="px-2.5 py-1 rounded-lg bg-slate-800/80 hover:bg-slate-700 text-xs text-slate-200 flex items-center gap-1 transition"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            {zh ? '返回探索' : 'Back'}
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-3.5 space-y-4 text-xs">
          {/* Curated Presets */}
          <div className="space-y-1.5">
            <div className="text-[11px] font-semibold text-slate-300">
              {zh ? '经典跨尺度对比预设' : 'Curated Comparison Presets'}
            </div>
            <div className="flex flex-wrap gap-1.5">
              {COMPARISON_PRESETS.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => {
                    setCompareEntityIds(p.entityIds);
                    setCompareLayout(p.recommendedLayout);
                  }}
                  className="px-2.5 py-1 rounded-lg bg-slate-900/85 hover:bg-amber-500/20 border border-slate-800 hover:border-amber-400/50 text-[11px] text-slate-200 transition text-left"
                >
                  {zh ? p.labelZh : p.labelEn}
                </button>
              ))}
            </div>
          </div>

          {/* Active Selected Objects (2 to 4) */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-semibold text-slate-300">
                {zh
                  ? `当前对比对象 (${selectedEntities.length}/4)`
                  : `Selected Exhibits (${selectedEntities.length}/4)`}
              </span>
              <button
                type="button"
                onClick={() => exportComparisonPosterImage(selectedEntities, language)}
                className="text-[11px] text-sky-300 hover:text-sky-200 flex items-center gap-1"
              >
                <Download className="w-3.5 h-3.5" />
                {zh ? '导出对比图' : 'Export PNG'}
              </button>
            </div>

            <div className="space-y-1.5">
              {selectedEntities.map((ent, idx) => {
                const readable = formatReadableScale(ent.logScale, language, 'auto');
                const multFromSmallest = formatRatioFromLogDiff(
                  ent.logScale - minLog,
                  language
                );
                return (
                  <div
                    key={ent.id}
                    className="rounded-xl bg-slate-900/80 border border-slate-800 px-3 py-2 flex items-center justify-between gap-2"
                  >
                    <div className="min-w-0">
                      <div className="font-medium text-slate-100 truncate">
                        {zh ? ent.nameZh : ent.nameEn}
                      </div>
                      <div className="font-mono text-[11px] text-sky-300">
                        {readable.primary} · {ent.scientificNotation}
                      </div>
                      <div className="text-[10px] text-amber-300/90">
                        {idx === 0
                          ? zh
                            ? '当前组最小基准 (1.00 ×)'
                            : 'Smallest in group (1.00×)'
                          : `${zh ? '相对最小项：' : 'vs Smallest: '}${multFromSmallest}`}
                      </div>
                    </div>
                    {selectedEntities.length > 2 && (
                      <button
                        type="button"
                        onClick={() => toggleCompareEntity(ent.id)}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-rose-400 hover:bg-slate-800"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Search & Add Any Exhibit from Database */}
          <div className="space-y-1.5">
            <div className="text-[11px] font-semibold text-slate-300">
              {zh ? '从科学数据库添加对象' : 'Add Any Object from Database'}
            </div>
            <div className="flex items-center bg-slate-900/90 border border-slate-800 rounded-xl px-2.5 py-1.5">
              <Search className="w-3.5 h-3.5 text-slate-400 mr-2" />
              <input
                type="text"
                value={pickerQuery}
                onChange={(e) => setPickerQuery(e.target.value)}
                placeholder={zh ? '搜索全部展品加入对比...' : 'Search database to add...'}
                className="bg-transparent text-xs text-white placeholder-slate-500 focus:outline-none w-full"
              />
            </div>
            <div className="max-h-36 overflow-y-auto rounded-xl border border-slate-800/80 divide-y divide-slate-800/60">
              {filteredAddList.map((e) => {
                const active = compareEntityIds.includes(e.id);
                return (
                  <button
                    key={e.id}
                    type="button"
                    onClick={() => toggleCompareEntity(e.id)}
                    className={`w-full px-3 py-1.5 text-left flex items-center justify-between text-[11px] transition ${
                      active
                        ? 'bg-amber-500/15 text-amber-200'
                        : 'hover:bg-slate-800/60 text-slate-300'
                    }`}
                  >
                    <span className="truncate">{zh ? e.nameZh : e.nameEn}</span>
                    <span className="font-mono text-[10px] text-slate-400 flex items-center gap-1 shrink-0">
                      {e.scientificNotation}
                      <Plus className="w-3 h-3 text-sky-400" />
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Arbitrary Two-Object Exact Ratio Calculator (Section 11) */}
          <div className="rounded-xl bg-slate-900/70 border border-slate-800 p-3 space-y-2">
            <div className="text-[11px] font-semibold text-sky-300">
              {zh ? '任意两物体精确尺度比值计算器' : 'Two-Object Scale Ratio Calculator'}
            </div>
            <div className="grid grid-cols-2 gap-1.5">
              <select
                value={ratioPairA}
                onChange={(e) => setRatioPairA(e.target.value)}
                className="bg-slate-950 border border-slate-700 rounded-lg px-2 py-1 text-[11px] text-slate-200"
              >
                {ALL_ENTITIES.map((e) => (
                  <option key={e.id} value={e.id}>
                    {zh ? e.nameZh : e.nameEn}
                  </option>
                ))}
              </select>
              <select
                value={ratioPairB}
                onChange={(e) => setRatioPairB(e.target.value)}
                className="bg-slate-950 border border-slate-700 rounded-lg px-2 py-1 text-[11px] text-slate-200"
              >
                {ALL_ENTITIES.map((e) => (
                  <option key={e.id} value={e.id}>
                    {zh ? e.nameZh : e.nameEn}
                  </option>
                ))}
              </select>
            </div>
            <div className="text-[11px] text-amber-300 font-mono bg-slate-950/80 rounded-lg px-2.5 py-1.5">
              {zh
                ? `${entB.nameZh.split('（')[0]} 相对 ${entA.nameZh.split('（')[0]}：${arbitraryRatioText}`
                : `${entB.nameEn.split(' (')[0]} vs ${entA.nameEn.split(' (')[0]}: ${arbitraryRatioText}`}
            </div>
          </div>
        </div>
      </div>

      {/* Right 3D Comparison Stage */}
      <div className="flex-1 museum-glass rounded-2xl flex flex-col overflow-hidden relative">
        {/* Top Layout Mode Bar */}
        <div className="px-4 py-3 border-b border-slate-800/80 flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            {(
              [
                {
                  id: 'side-by-side',
                  zh: '并排真实比例 (1:1)',
                  en: 'Side-by-Side True 1:1',
                  icon: Grid,
                },
                {
                  id: 'concentric',
                  zh: '同心中心对齐 (1:1)',
                  en: 'Concentric 1:1',
                  icon: Layers,
                },
                {
                  id: 'split-viewport',
                  zh: '独立观察窗口 (跨数量级推荐)',
                  en: 'Independent Split Viewports',
                  icon: SplitSquareHorizontal,
                },
                {
                  id: 'logarithmic',
                  zh: '对数尺度示意轴',
                  en: 'Logarithmic Axis',
                  icon: Scale,
                },
              ] as const
            ).map((m) => {
              const Icon = m.icon;
              const active = compareLayout === m.id;
              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setCompareLayout(m.id as ComparisonLayoutMode)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-medium flex items-center gap-1.5 border transition ${
                    active
                      ? 'bg-sky-500/25 border-sky-400 text-white'
                      : 'bg-slate-900/70 border-slate-800 text-slate-300 hover:text-white'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  {zh ? m.zh : m.en}
                </button>
              );
            })}
          </div>

          <div className="font-mono text-xs text-amber-300">
            {zh
              ? `总跨度：${logSpan.toFixed(2)} 个数量级`
              : `Span: ${logSpan.toFixed(2)} Orders`}
          </div>
        </div>

        {/* Scientific Scale Integrity Banner */}
        {isExtremeSpan && (compareLayout === 'side-by-side' || compareLayout === 'concentric') && (
          <div className="mx-4 mt-3 px-3.5 py-2 rounded-xl bg-amber-500/15 border border-amber-400/40 flex items-center justify-between gap-3 text-xs text-amber-200">
            <div className="flex items-center gap-2">
              <AlertCircle className="w-4 h-4 text-amber-400 shrink-0" />
              <span>
                {zh
                  ? '严守真实比例提示：所选对象尺寸相差逾百倍，1:1 真实比例下较小物体小于 1 像素（未做无提示失真放大）。建议切换“独立观察窗口”同时看清细节并查看精确缩放倍率！'
                  : 'True-Scale Integrity: Size span exceeds 250×, so smaller items are <1 px at true 1:1 scale. Switch to Independent Split Viewports to inspect details with explicit magnification factors!'}
              </span>
            </div>
            <button
              type="button"
              onClick={() => setCompareLayout('split-viewport')}
              className="px-2.5 py-1 rounded-lg bg-amber-400/25 border border-amber-300/60 text-amber-100 whitespace-nowrap font-medium"
            >
              {zh ? '切换分屏窗口' : 'Split View'}
            </button>
          </div>
        )}

        {compareLayout === 'logarithmic' && (
          <div className="mx-4 mt-3 px-3.5 py-2 rounded-xl bg-purple-500/15 border border-purple-400/40 text-xs text-purple-200">
            {zh
              ? '对数尺度模式说明：为在同一画面对比跨越巨大数量级的对象，当前三维尺寸按 log₁₀(尺寸) 映射展示，并非线性 1:1 比例。'
              : 'Logarithmic Display Notice: Visual sizes are mapped to log₁₀(dimension) rather than linear 1:1 scale.'}
          </div>
        )}

        {/* Viewport Body */}
        <div className="flex-1 min-h-0 p-3">
          {compareLayout === 'split-viewport' ? (
            <div
              className={`w-full h-full grid gap-3 ${
                selectedEntities.length <= 2
                  ? 'grid-cols-1 md:grid-cols-2'
                  : 'grid-cols-1 md:grid-cols-2'
              }`}
            >
              {selectedEntities.map((ent) => {
                const readable = formatReadableScale(ent.logScale, language, 'auto');
                const zoomMagnification = formatRatioFromLogDiff(
                  maxLog - ent.logScale,
                  language
                );
                const isLargest = Math.abs(ent.logScale - maxLog) < 1e-5;
                return (
                  <div
                    key={ent.id}
                    className="relative rounded-2xl overflow-hidden border border-slate-800 bg-slate-950 flex flex-col"
                  >
                    <div className="absolute top-2.5 left-3 right-3 z-10 flex items-start justify-between pointer-events-none">
                      <div className="px-2.5 py-1 rounded-lg bg-slate-950/80 border border-slate-800 backdrop-blur-md">
                        <div className="text-xs font-bold text-white">
                          {zh ? ent.nameZh : ent.nameEn}
                        </div>
                        <div className="font-mono text-[11px] text-sky-300">
                          {readable.primary} ({ent.scientificNotation})
                        </div>
                      </div>
                      <span className="px-2 py-1 rounded-lg bg-amber-500/20 border border-amber-400/50 font-mono text-[10px] text-amber-200">
                        {isLargest
                          ? zh
                            ? '1.00× 主基准视窗'
                            : '1.00× Base Reference'
                          : zh
                          ? `独立放大视窗 (${zoomMagnification.replace('大 ', '放大 ')})`
                          : `Magnified Window (${zoomMagnification})`}
                      </span>
                    </div>
                    <div className="flex-1 min-h-0">
                      <SingleSplitViewportCanvas
                        entity={ent}
                        moleculeStyle={moleculeStyle}
                        quality={effectiveQuality}
                        language={language}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="w-full h-full rounded-2xl overflow-hidden border border-slate-800/80">
              <ComparisonStage3D
                entities={selectedEntities}
                layout={compareLayout}
                moleculeStyle={moleculeStyle}
                quality={effectiveQuality}
                language={language}
              />
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
