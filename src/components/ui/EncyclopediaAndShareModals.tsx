import React, { useEffect, useMemo, useState } from 'react';
import {
  BookOpen,
  Camera,
  Check,
  Copy,
  Download,
  Eye,
  Mouse,
  Search,
  Share2,
  Square,
  Video,
  X,
} from 'lucide-react';
import { useScaleStore } from '../../store/useScaleStore';
import { ALL_ENTITIES, getEntityById, searchEntities } from '../../data/scienceDatabase';
import { REALMS } from '../../data/realms';
import { AspectGuideMode, RealmId } from '../../types/science';
import {
  buildShareableSceneUrl,
  captureMuseumFrame,
  liveVideoRecorder,
  triggerDataUrlDownload,
} from '../../services/screenshotService';

export const EncyclopediaModal: React.FC = () => {
  const encyclopediaOpen = useScaleStore((s) => s.encyclopediaOpen);
  const language = useScaleStore((s) => s.language);
  const setEncyclopediaOpen = useScaleStore((s) => s.setEncyclopediaOpen);
  const focusOnEntity = useScaleStore((s) => s.focusOnEntity);
  const setActiveMode = useScaleStore((s) => s.setActiveMode);

  const [query, setQuery] = useState('');
  const [realmFilter, setRealmFilter] = useState<RealmId | 'all'>('all');

  const results = useMemo(
    () => searchEntities(query, realmFilter),
    [query, realmFilter]
  );

  if (!encyclopediaOpen) return null;
  const zh = language === 'zh';

  const handleDownloadJson = () => {
    const jsonBlob = new Blob([JSON.stringify(ALL_ENTITIES, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(jsonBlob);
    triggerDataUrlDownload(url, 'scale-of-everything-science-database.json');
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-md flex items-center justify-center p-4">
      <div className="museum-glass rounded-3xl max-w-5xl w-full max-h-[88vh] flex flex-col overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-800 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <BookOpen className="w-5 h-5 text-sky-400" />
            <div>
              <h2 className="text-base font-bold text-white">
                {zh
                  ? `科学知识库总览（共 ${ALL_ENTITIES.length} 项权威可追溯展品）`
                  : `Scientific Knowledge Base (${ALL_ENTITIES.length} Traceable Exhibits)`}
              </h2>
              <p className="text-xs text-slate-400">
                {zh
                  ? '数据参考 CODATA 2022、NIST、NASA、ESA Gaia、IAU、Planck 2018 及同行评审文献'
                  : 'Referenced against CODATA 2022, NIST, NASA, ESA Gaia, IAU & Planck 2018'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleDownloadJson}
              className="px-3 py-1.5 rounded-xl bg-sky-500/20 border border-sky-400/40 text-xs text-sky-200 hover:bg-sky-500/30 flex items-center gap-1.5 transition"
            >
              <Download className="w-3.5 h-3.5" />
              {zh ? '导出 JSON 数据库' : 'Export JSON DB'}
            </button>
            <button
              type="button"
              onClick={() => setEncyclopediaOpen(false)}
              className="p-2 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Filter Bar */}
        <div className="px-6 py-3 border-b border-slate-800/80 flex flex-wrap items-center gap-2.5">
          <div className="flex items-center bg-slate-900/90 border border-slate-700/70 rounded-xl px-3 py-1.5 w-64">
            <Search className="w-3.5 h-3.5 text-slate-400 mr-2" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={zh ? '检索名称、分类、数据来源...' : 'Filter exhibits...'}
              className="bg-transparent text-xs text-white focus:outline-none w-full"
            />
          </div>

          <div className="flex flex-wrap gap-1">
            <button
              type="button"
              onClick={() => setRealmFilter('all')}
              className={`px-2.5 py-1 rounded-lg text-[11px] transition ${
                realmFilter === 'all'
                  ? 'bg-sky-500/25 text-sky-200 border border-sky-400/50'
                  : 'bg-slate-900/70 text-slate-400 hover:text-white'
              }`}
            >
              {zh ? '全部尺度' : 'All Realms'}
            </button>
            {REALMS.map((r) => (
              <button
                key={r.id}
                type="button"
                onClick={() => setRealmFilter(r.id)}
                className={`px-2.5 py-1 rounded-lg text-[11px] transition ${
                  realmFilter === r.id
                    ? 'bg-sky-500/25 text-sky-200 border border-sky-400/50'
                    : 'bg-slate-900/70 text-slate-400 hover:text-white'
                }`}
              >
                {zh ? r.nameZh : r.nameEn}
              </button>
            ))}
          </div>
        </div>

        {/* Exhibits Table */}
        <div className="flex-1 overflow-y-auto p-4 grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
          {results.map((ent) => (
            <div
              key={ent.id}
              className="rounded-2xl bg-slate-900/75 border border-slate-800/90 p-3.5 flex flex-col justify-between gap-2.5 hover:border-slate-600 transition"
            >
              <div className="space-y-1.5">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="font-bold text-sm text-white">
                      {zh ? ent.nameZh : ent.nameEn}
                    </div>
                    <div className="text-[11px] text-slate-400">
                      {zh ? ent.categoryZh : ent.categoryEn}
                    </div>
                  </div>
                  <span className="font-mono text-xs text-sky-300 bg-sky-500/15 border border-sky-400/30 px-2 py-0.5 rounded-lg shrink-0">
                    {ent.scientificNotation}
                  </span>
                </div>
                <p className="text-slate-300 text-[11px] leading-relaxed line-clamp-2">
                  {zh ? ent.summaryZh : ent.summaryEn}
                </p>
                <div className="text-[10px] text-slate-400">
                  {zh ? '测量定义：' : 'Def: '}
                  {zh ? ent.dimensionDefinitionZh : ent.dimensionDefinitionEn} ·{' '}
                  <span className="text-slate-500">{ent.source}</span>
                </div>
              </div>

              <div className="flex items-center justify-end">
                <button
                  type="button"
                  onClick={() => {
                    setEncyclopediaOpen(false);
                    setActiveMode('explore');
                    focusOnEntity(ent.id);
                  }}
                  className="px-3 py-1 rounded-lg bg-sky-500/20 hover:bg-sky-500/35 border border-sky-400/40 text-sky-200 text-[11px] font-medium transition"
                >
                  {zh ? '飞往该三维尺度 →' : 'Fly to 3D Scale →'}
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export const CaptureAndShareModal: React.FC = () => {
  const shareModalOpen = useScaleStore((s) => s.shareModalOpen);
  const language = useScaleStore((s) => s.language);
  const logScale = useScaleStore((s) => s.logScale);
  const selectedEntityId = useScaleStore((s) => s.selectedEntityId);
  const activeMode = useScaleStore((s) => s.activeMode);
  const aspectGuide = useScaleStore((s) => s.aspectGuide);

  const setShareModalOpen = useScaleStore((s) => s.setShareModalOpen);
  const setAspectGuide = useScaleStore((s) => s.setAspectGuide);
  const setUiHidden = useScaleStore((s) => s.setUiHidden);

  const [includeStamp, setIncludeStamp] = useState(true);
  const [exporting, setExporting] = useState(false);
  const [copied, setCopied] = useState(false);

  if (!shareModalOpen) return null;
  const zh = language === 'zh';
  const entity = getEntityById(selectedEntityId);
  const entityTitle = entity ? (zh ? entity.nameZh : entity.nameEn) : 'Scale of Everything';

  const shareUrl = buildShareableSceneUrl({
    logScale,
    entityId: selectedEntityId,
    mode: activeMode,
    lang: language,
  });

  const handleCapture = async (resolution: 'hd' | '4k', chosenAspect: AspectGuideMode) => {
    setExporting(true);
    // Allow React to settle before offscreen WebGL render
    await new Promise((r) => setTimeout(r, 50));
    const dataUrl = await captureMuseumFrame({
      resolution,
      aspect: chosenAspect,
      includeWatermarkStamp: includeStamp,
      logScale,
      entityName: entityTitle,
      language,
    });
    setExporting(false);
    if (dataUrl) {
      triggerDataUrlDownload(
        dataUrl,
        `scale-of-everything-${selectedEntityId}-${resolution}.png`
      );
    }
  };

  const handleCopyUrl = async () => {
    await navigator.clipboard.writeText(shareUrl).catch(() => {});
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/78 backdrop-blur-md flex items-center justify-center p-4">
      <div className="museum-glass rounded-3xl max-w-lg w-full p-6 space-y-5 text-xs">
        <div className="flex items-center justify-between border-b border-slate-800 pb-3">
          <div className="flex items-center gap-2">
            <Camera className="w-5 h-5 text-amber-300" />
            <h2 className="text-base font-bold text-white">
              {zh ? '4K 超清截图与场景参数分享' : '4K Screenshot & Scene Sharing'}
            </h2>
          </div>
          <button
            type="button"
            onClick={() => setShareModalOpen(false)}
            className="p-1.5 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Framing Composition Guides */}
        <div className="space-y-2">
          <div className="font-semibold text-slate-200">
            {zh ? '画面构图比例（支持横屏纪录片与竖屏科普构图）' : 'Aspect Composition Guide'}
          </div>
          <div className="grid grid-cols-3 gap-2">
            {(
              [
                { id: 'none', labelZh: '当前全屏比例', labelEn: 'Viewport Native' },
                { id: '16:9', labelZh: '16:9 电影横屏', labelEn: '16:9 Landscape' },
                { id: '9:16', labelZh: '9:16 科普竖屏', labelEn: '9:16 Portrait' },
              ] as const
            ).map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setAspectGuide(item.id)}
                className={`py-2 rounded-xl border font-medium transition ${
                  aspectGuide === item.id
                    ? 'bg-sky-500/25 border-sky-400 text-white'
                    : 'bg-slate-900/75 border-slate-800 text-slate-300 hover:text-white'
                }`}
              >
                {zh ? item.labelZh : item.labelEn}
              </button>
            ))}
          </div>
        </div>

        {/* Watermark Stamp Option */}
        <label className="flex items-center justify-between px-3 py-2.5 rounded-xl bg-slate-900/70 border border-slate-800 cursor-pointer">
          <span className="text-slate-200">
            {zh ? '在导出画面底部附加科学尺度铭牌水印' : 'Include Scientific Scale Caption Stamp'}
          </span>
          <input
            type="checkbox"
            checked={includeStamp}
            onChange={(e) => setIncludeStamp(e.target.checked)}
            className="accent-sky-400"
          />
        </label>

        {/* HD & True 4K Export Buttons */}
        <div className="grid grid-cols-2 gap-2.5">
          <button
            type="button"
            disabled={exporting}
            onClick={() => void handleCapture('hd', aspectGuide === 'none' ? '16:9' : aspectGuide)}
            className="py-2.5 px-3 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-white font-semibold flex items-center justify-center gap-1.5 transition"
          >
            <Download className="w-4 h-4 text-sky-400" />
            {zh ? '导出 1080p 高清截图' : 'Export 1080p HD PNG'}
          </button>

          <button
            type="button"
            disabled={exporting}
            onClick={() => void handleCapture('4k', aspectGuide === 'none' ? '16:9' : aspectGuide)}
            className="py-2.5 px-3 rounded-xl bg-gradient-to-r from-sky-500 to-indigo-600 hover:from-sky-400 hover:to-indigo-500 text-white font-semibold flex items-center justify-center gap-1.5 shadow-lg transition"
          >
            <Camera className="w-4 h-4" />
            {exporting
              ? zh
                ? '正在渲染 4K...'
                : 'Rendering 4K...'
              : zh
              ? '导出 4K 超清原图'
              : 'Export True 4K PNG'}
          </button>
        </div>

        <button
          type="button"
          onClick={() => {
            setShareModalOpen(false);
            setUiHidden(true);
          }}
          className="w-full py-2 rounded-xl bg-slate-900/80 border border-slate-800 text-slate-300 hover:text-white transition"
        >
          {zh ? '进入无UI纯净摄影观察模式（按 H 或 ESC 恢复界面）' : 'Enter Pure UI-Free Photography Mode (Press H/ESC to restore)'}
        </button>

        {/* Genuine Live 60fps WebGL Video Recording (Only rendered when supported by browser) */}
        {liveVideoRecorder.isSupported && (
          <button
            type="button"
            onClick={() => {
              if (liveVideoRecorder.isRecording) {
                liveVideoRecorder.stopCaptureAndSave();
              } else {
                const started = liveVideoRecorder.startCapture(60, 18);
                if (started) {
                  setShareModalOpen(false);
                }
              }
            }}
            className="w-full py-2.5 px-3 rounded-xl bg-rose-500/20 hover:bg-rose-500/30 border border-rose-400/50 text-rose-200 font-semibold flex items-center justify-center gap-2 transition"
          >
            <Video className="w-4 h-4 text-rose-400" />
            {liveVideoRecorder.isRecording
              ? zh
                ? '停止录制并保存 WebM 视频'
                : 'Stop Recording & Download WebM'
              : zh
              ? '开始录制 60fps 跨尺度科普视频 (WebM)'
              : 'Start 60fps Canvas Video Recording (WebM)'}
          </button>
        )}

        {/* Shareable Scene Link */}
        <div className="space-y-1.5 pt-2 border-t border-slate-800">
          <div className="font-semibold text-slate-200 flex items-center gap-1.5">
            <Share2 className="w-3.5 h-3.5 text-sky-400" />
            {zh ? '当前场景坐标直达链接' : 'Shareable Scene Coordinate URL'}
          </div>
          <div className="flex gap-2">
            <input
              type="text"
              readOnly
              value={shareUrl}
              className="flex-1 bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 font-mono text-[11px] text-slate-300"
            />
            <button
              type="button"
              onClick={() => void handleCopyUrl()}
              className="px-3 py-2 rounded-xl bg-sky-500/20 border border-sky-400/50 text-sky-200 font-medium flex items-center gap-1 shrink-0"
            >
              {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
              {copied ? (zh ? '已复制' : 'Copied') : zh ? '复制' : 'Copy'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export const PurePhotographyRestorePill: React.FC = () => {
  const uiHidden = useScaleStore((s) => s.uiHidden);
  const aspectGuide = useScaleStore((s) => s.aspectGuide);
  const language = useScaleStore((s) => s.language);
  const setUiHidden = useScaleStore((s) => s.setUiHidden);

  const [isRecording, setIsRecording] = useState(() => liveVideoRecorder.isRecording);
  const [recSeconds, setRecSeconds] = useState(0);

  useEffect(() => {
    return liveVideoRecorder.subscribe((rec) => {
      setIsRecording(rec);
      if (rec) setRecSeconds(0);
    });
  }, []);

  useEffect(() => {
    if (!isRecording) return;
    const t = setInterval(() => setRecSeconds((s) => s + 1), 1000);
    return () => clearInterval(t);
  }, [isRecording]);

  const zh = language === 'zh';
  const mm = String(Math.floor(recSeconds / 60)).padStart(2, '0');
  const ss = String(recSeconds % 60).padStart(2, '0');

  return (
    <>
      {/* Optional 16:9 or 9:16 Safe Composition Frame Overlay */}
      {aspectGuide !== 'none' && (
        <div className="fixed inset-0 z-10 pointer-events-none flex items-center justify-center">
          <div
            className={`border border-amber-300/45 shadow-[0_0_0_9999px_rgba(2,6,14,0.52)] ${
              aspectGuide === '9:16'
                ? 'h-[88vh] aspect-[9/16]'
                : 'w-[86vw] max-h-[82vh] aspect-video'
            }`}
          />
        </div>
      )}

      {isRecording && (
        <button
          type="button"
          onClick={() => liveVideoRecorder.stopCaptureAndSave()}
          className="fixed top-20 right-4 z-50 px-3.5 py-1.5 rounded-full bg-rose-600/90 hover:bg-rose-500 border border-rose-300/70 text-xs font-semibold text-white flex items-center gap-2 shadow-xl animate-pulse"
        >
          <Square className="w-3 h-3 fill-current" />
          <span>
            {zh ? `REC ${mm}:${ss} · 点击结束并保存视频` : `REC ${mm}:${ss} · Stop & Save`}
          </span>
        </button>
      )}

      {uiHidden && (
        <button
          type="button"
          onClick={() => setUiHidden(false)}
          className="fixed top-4 right-4 z-50 px-3 py-1.5 rounded-full bg-slate-950/60 hover:bg-slate-900/90 border border-slate-700/60 text-xs text-slate-300 hover:text-white flex items-center gap-1.5 backdrop-blur-md opacity-45 hover:opacity-100 transition"
        >
          <Eye className="w-3.5 h-3.5 text-sky-400" />
          {zh ? '显示界面 (H / ESC)' : 'Show UI (H / ESC)'}
        </button>
      )}
    </>
  );
};

export const OnboardingHintPill: React.FC = () => {
  const onboardingDismissed = useScaleStore((s) => s.onboardingDismissed);
  const language = useScaleStore((s) => s.language);
  const dismissOnboarding = useScaleStore((s) => s.dismissOnboarding);

  if (onboardingDismissed) return null;
  const zh = language === 'zh';

  return (
    <div className="fixed top-20 left-1/2 -translate-x-1/2 z-20 museum-pill rounded-full px-4 py-2 flex items-center gap-3 text-xs text-slate-200 shadow-xl animate-fade-in">
      <Mouse className="w-4 h-4 text-sky-400 shrink-0" />
      <span>
        {zh
          ? '向前滚动深入量子世界 (10⁻³⁵m) · 向后滚动飞向可观测宇宙 (10²⁷m) · 拖拽旋转视角 · 点击物体锁定焦点'
          : 'Scroll Up for Quantum (10⁻³⁵m) · Scroll Down for Cosmos (10²⁷m) · Drag to Orbit · Click Exhibits'}
      </span>
      <button
        type="button"
        onClick={dismissOnboarding}
        className="text-slate-400 hover:text-white ml-1"
      >
        <X className="w-3.5 h-3.5" />
      </button>
    </div>
  );
};
