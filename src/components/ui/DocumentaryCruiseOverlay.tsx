import React, { useState } from 'react';
import {
  Film,
  Mic,
  MicOff,
  Music,
  Pause,
  Play,
  Plus,
  SkipBack,
  SkipForward,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import { useScaleStore } from '../../store/useScaleStore';
import { DOCUMENTARY_TOURS } from '../../data/tours';
import { ALL_ENTITIES, getEntityById } from '../../data/scienceDatabase';
import { formatReadableScale } from '../../utils/units';
import { DocumentaryTour } from '../../types/science';
import { persistCustomTours } from '../../services/cacheDb';
import { ambientAudioEngine } from '../../audio/ambientSynth';

export const DocumentaryCruiseOverlay: React.FC = () => {
  const language = useScaleStore((s) => s.language);
  const logScale = useScaleStore((s) => s.logScale);
  const activeTour = useScaleStore((s) => s.activeTour);
  const tourStopIndex = useScaleStore((s) => s.tourStopIndex);
  const tourPlaying = useScaleStore((s) => s.tourPlaying);
  const tourStopElapsed = useScaleStore((s) => s.tourStopElapsed);
  const customTours = useScaleStore((s) => s.customTours);
  const ambientAudioEnabled = useScaleStore((s) => s.ambientAudioEnabled);
  const voiceNarrationEnabled = useScaleStore((s) => s.voiceNarrationEnabled);

  const startTour = useScaleStore((s) => s.startTour);
  const pauseResumeTour = useScaleStore((s) => s.pauseResumeTour);
  const nextTourStop = useScaleStore((s) => s.nextTourStop);
  const prevTourStop = useScaleStore((s) => s.prevTourStop);
  const jumpToTourStop = useScaleStore((s) => s.jumpToTourStop);
  const exitTour = useScaleStore((s) => s.exitTour);
  const saveCustomTour = useScaleStore((s) => s.saveCustomTour);
  const setAmbientAudioEnabled = useScaleStore((s) => s.setAmbientAudioEnabled);
  const setVoiceNarrationEnabled = useScaleStore((s) => s.setVoiceNarrationEnabled);

  const [builderOpen, setBuilderOpen] = useState(false);
  const [customTitle, setCustomTitle] = useState('');
  const [customStopIds, setCustomStopIds] = useState<string[]>([
    'adult-human',
    'dna-helix',
    'earth',
    'milky-way',
  ]);
  const [pickId, setPickId] = useState('sun');

  const zh = language === 'zh';
  const allTours = [...DOCUMENTARY_TOURS, ...customTours];

  const handleSaveAndRunCustom = () => {
    if (customStopIds.length < 2) return;
    const title = customTitle.trim() || (zh ? '自定义科学巡航路线' : 'Custom Scale Cruise');
    const newTour: DocumentaryTour = {
      id: `custom-${Date.now()}`,
      titleZh: title,
      titleEn: title,
      subtitleZh: `共 ${customStopIds.length} 个自定义科学站点`,
      subtitleEn: `${customStopIds.length} custom scientific stops`,
      durationEstimate: `${Math.round(customStopIds.length * 9)}s`,
      accentColor: '#38bdf8',
      isCustom: true,
      stops: customStopIds.map((id) => {
        const ent = getEntityById(id);
        return {
          entityId: id,
          dwellSeconds: 5.5,
          transitionSeconds: 4.5,
          narrationZh: ent ? `${ent.nameZh}（${ent.scientificNotation}）：${ent.summaryZh.slice(0, 72)}...` : '',
          narrationEn: ent ? `${ent.nameEn} (${ent.scientificNotation}): ${ent.summaryEn.slice(0, 110)}...` : '',
        };
      }),
    };
    saveCustomTour(newTour);
    void persistCustomTours([...customTours, newTour]);
    setBuilderOpen(false);
    startTour(newTour);
  };

  // 1. If no tour is running yet, display Cinema Tour Selection Theatre
  if (!activeTour) {
    return (
      <div className="fixed inset-0 z-30 bg-slate-950/82 backdrop-blur-md flex items-center justify-center p-4">
        <div className="museum-glass rounded-3xl max-w-4xl w-full max-h-[86vh] flex flex-col overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-800 flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <Film className="w-5 h-5 text-purple-400" />
              <div>
                <h2 className="text-base font-bold text-white">
                  {zh ? '沉浸式科学纪录片自动巡航' : 'Cinematic Documentary Auto-Cruise'}
                </h2>
                <p className="text-xs text-slate-400">
                  {zh
                    ? '自动运镜、跨尺度平滑推进、双语纪录片字幕、原创环境配乐与可选语音讲解'
                    : 'Automated camera choreography, smooth scale transitions, subtitles & optional narration'}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setBuilderOpen(!builderOpen)}
                className="px-3 py-1.5 rounded-xl bg-sky-500/20 border border-sky-400/40 text-xs text-sky-200 hover:bg-sky-500/30 transition"
              >
                {builderOpen
                  ? zh
                    ? '返回主题列表'
                    : 'Back to Themes'
                  : zh
                  ? '+ 自定义巡航路线'
                  : '+ Custom Route'}
              </button>
              <button
                type="button"
                onClick={exitTour}
                className="p-2 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {builderOpen ? (
            <div className="p-6 overflow-y-auto space-y-4 text-xs">
              <div>
                <label className="block text-slate-300 font-medium mb-1">
                  {zh ? '巡航路线名称' : 'Custom Cruise Title'}
                </label>
                <input
                  type="text"
                  value={customTitle}
                  onChange={(e) => setCustomTitle(e.target.value)}
                  placeholder={zh ? '例如：我的星际与微观探索之旅' : 'e.g. My Cosmic & Quantum Tour'}
                  className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-slate-100"
                />
              </div>

              <div className="flex gap-2">
                <select
                  value={pickId}
                  onChange={(e) => setPickId(e.target.value)}
                  className="flex-1 bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-slate-200"
                >
                  {ALL_ENTITIES.map((e) => (
                    <option key={e.id} value={e.id}>
                      {zh ? e.nameZh : e.nameEn} ({e.scientificNotation})
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={() => setCustomStopIds([...customStopIds, pickId])}
                  className="px-4 py-2 rounded-xl bg-sky-500/25 border border-sky-400/50 text-sky-200 font-medium flex items-center gap-1"
                >
                  <Plus className="w-4 h-4" />
                  {zh ? '添加站点' : 'Add Stop'}
                </button>
              </div>

              <div className="space-y-1.5">
                <div className="text-slate-400">
                  {zh ? '站点顺序（点击右侧图标可移除）：' : 'Stop Sequence:'}
                </div>
                {customStopIds.map((id, idx) => {
                  const ent = getEntityById(id);
                  if (!ent) return null;
                  return (
                    <div
                      key={`${id}-${idx}`}
                      className="px-3 py-2 rounded-xl bg-slate-900/80 border border-slate-800 flex items-center justify-between"
                    >
                      <span className="text-slate-200">
                        {idx + 1}. {zh ? ent.nameZh : ent.nameEn}{' '}
                        <span className="font-mono text-sky-300 ml-2">{ent.scientificNotation}</span>
                      </span>
                      {customStopIds.length > 2 && (
                        <button
                          type="button"
                          onClick={() =>
                            setCustomStopIds(customStopIds.filter((_, i) => i !== idx))
                          }
                          className="text-slate-400 hover:text-rose-400"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>

              <button
                type="button"
                onClick={handleSaveAndRunCustom}
                className="w-full py-2.5 rounded-xl bg-gradient-to-r from-sky-500 to-indigo-600 text-white font-semibold shadow-lg"
              >
                {zh ? '保存并立即开启巡航' : 'Save & Launch Custom Cruise'}
              </button>
            </div>
          ) : (
            <div className="p-6 overflow-y-auto grid grid-cols-1 md:grid-cols-2 gap-3.5">
              {allTours.map((tour) => (
                <button
                  key={tour.id}
                  type="button"
                  onClick={() => {
                    if (!ambientAudioEnabled) {
                      setAmbientAudioEnabled(true);
                      ambientAudioEngine.start();
                    }
                    startTour(tour);
                  }}
                  className="text-left rounded-2xl p-4 bg-slate-900/75 hover:bg-slate-800/85 border border-slate-800 hover:border-sky-400/50 transition group flex flex-col justify-between gap-3"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-1.5">
                      <span
                        className="text-sm font-bold text-white group-hover:text-sky-300 transition"
                      >
                        {zh ? tour.titleZh : tour.titleEn}
                      </span>
                      <span className="font-mono text-[11px] px-2 py-0.5 rounded-full bg-slate-950 text-slate-300 border border-slate-800 shrink-0">
                        {tour.stops.length} {zh ? '站' : 'stops'} · {tour.durationEstimate}
                      </span>
                    </div>
                    <p className="text-xs text-slate-400 leading-relaxed">
                      {zh ? tour.subtitleZh : tour.subtitleEn}
                    </p>
                  </div>
                  <div className="flex items-center gap-1.5 text-[11px] text-sky-400 font-medium">
                    <Play className="w-3.5 h-3.5 fill-current" />
                    <span>{zh ? '开启电影级巡航' : 'Start Documentary Cruise'}</span>
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    );
  }

  // 2. Active Documentary Playback HUD (Minimalist Cinema Mode: hides clutter, keeps scale + subtitles + transport)
  const currentStop = activeTour.stops[tourStopIndex];
  const stopEntity = currentStop ? getEntityById(currentStop.entityId) : undefined;
  const readable = formatReadableScale(logScale, language, 'auto');
  const stopTotalSec = currentStop
    ? currentStop.transitionSeconds + currentStop.dwellSeconds
    : 10;
  const stopPct = Math.min(100, (tourStopElapsed / stopTotalSec) * 100);

  return (
    <>
      {/* Subtle Top Cinema Letterbox Bar with Live Scale & Title */}
      <div className="fixed top-0 left-0 right-0 z-30 bg-gradient-to-b from-black/85 via-black/50 to-transparent pt-4 pb-8 px-6 flex items-center justify-between pointer-events-none">
        <div className="flex items-center gap-3 pointer-events-auto">
          <span className="px-2.5 py-1 rounded-full bg-purple-500/25 border border-purple-400/50 text-purple-200 text-xs font-medium flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5" />
            {zh ? activeTour.titleZh : activeTour.titleEn}
          </span>
          <span className="font-mono text-xs text-slate-300">
            {tourStopIndex + 1} / {activeTour.stops.length}
          </span>
        </div>

        <div className="museum-pill rounded-xl px-4 py-1.5 text-right pointer-events-auto">
          <div className="font-mono text-sm font-bold text-sky-300">
            {readable.primary}{' '}
            <span className="text-xs text-slate-400">({readable.scientific})</span>
          </div>
        </div>
      </div>

      {/* Bottom Documentary Subtitle & Transport Controls */}
      <div className="fixed bottom-0 left-0 right-0 z-30 bg-gradient-to-t from-black/92 via-black/70 to-transparent pt-12 pb-5 px-6 flex flex-col items-center gap-4 pointer-events-none">
        {/* Documentary Subtitle */}
        {currentStop && (
          <div className="max-w-3xl text-center space-y-1.5">
            {stopEntity && (
              <div className="text-xs font-semibold uppercase tracking-widest text-amber-300">
                {zh ? stopEntity.nameZh : stopEntity.nameEn} · {stopEntity.scientificNotation}
              </div>
            )}
            <p className="text-base md:text-lg font-medium text-slate-100 leading-relaxed drop-shadow-[0_2px_10px_rgba(0,0,0,0.95)]">
              “{zh ? currentStop.narrationZh : currentStop.narrationEn}”
            </p>
          </div>
        )}

        {/* Stop Scrubber Dots */}
        <div className="flex items-center gap-1.5 pointer-events-auto">
          {activeTour.stops.map((st, idx) => {
            const ent = getEntityById(st.entityId);
            const active = idx === tourStopIndex;
            return (
              <button
                key={`${st.entityId}-${idx}`}
                type="button"
                onClick={() => jumpToTourStop(idx)}
                title={ent ? (zh ? ent.nameZh : ent.nameEn) : ''}
                className={`h-2 rounded-full transition-all overflow-hidden ${
                  active ? 'w-12 bg-slate-700' : idx < tourStopIndex ? 'w-3 bg-sky-400/75' : 'w-3 bg-slate-700/70 hover:bg-slate-500'
                }`}
              >
                {active && (
                  <div
                    className="h-full bg-sky-400 transition-all duration-200"
                    style={{ width: `${stopPct}%` }}
                  />
                )}
              </button>
            );
          })}
        </div>

        {/* Transport Bar */}
        <div className="museum-glass rounded-2xl px-4 py-2 flex items-center gap-3 pointer-events-auto">
          <button
            type="button"
            onClick={prevTourStop}
            disabled={tourStopIndex === 0}
            className="p-1.5 rounded-lg text-slate-300 hover:text-white disabled:opacity-35"
            title={zh ? '上一站' : 'Previous Stop'}
          >
            <SkipBack className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={pauseResumeTour}
            className="px-4 py-1.5 rounded-xl bg-sky-500/30 border border-sky-400/60 text-white text-xs font-semibold flex items-center gap-1.5 hover:bg-sky-500/40 transition"
          >
            {tourPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
            {tourPlaying ? (zh ? '暂停巡航' : 'Pause') : zh ? '继续巡航' : 'Resume'}
          </button>

          <button
            type="button"
            onClick={nextTourStop}
            disabled={tourStopIndex >= activeTour.stops.length - 1}
            className="p-1.5 rounded-lg text-slate-300 hover:text-white disabled:opacity-35"
            title={zh ? '下一站' : 'Next Stop'}
          >
            <SkipForward className="w-4 h-4" />
          </button>

          <div className="h-4 w-px bg-slate-700" />

          {/* Ambient Music Toggle */}
          <button
            type="button"
            onClick={() => {
              const next = !ambientAudioEnabled;
              setAmbientAudioEnabled(next);
              if (next) ambientAudioEngine.start();
              else ambientAudioEngine.stop();
            }}
            className={`px-2.5 py-1 rounded-lg text-xs flex items-center gap-1 transition ${
              ambientAudioEnabled ? 'bg-sky-500/20 text-sky-300' : 'text-slate-400 hover:text-white'
            }`}
          >
            <Music className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">{zh ? '配乐' : 'Music'}</span>
          </button>

          {/* Optional Speech Narration Toggle */}
          <button
            type="button"
            onClick={() => {
              const next = !voiceNarrationEnabled;
              setVoiceNarrationEnabled(next);
              if (!next && 'speechSynthesis' in window) {
                window.speechSynthesis.cancel();
              }
            }}
            className={`px-2.5 py-1 rounded-lg text-xs flex items-center gap-1 transition ${
              voiceNarrationEnabled
                ? 'bg-emerald-500/20 text-emerald-300'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            {voiceNarrationEnabled ? (
              <Mic className="w-3.5 h-3.5" />
            ) : (
              <MicOff className="w-3.5 h-3.5" />
            )}
            <span className="hidden sm:inline">{zh ? '语音讲解' : 'Voiceover'}</span>
          </button>

          <div className="h-4 w-px bg-slate-700" />

          <button
            type="button"
            onClick={exitTour}
            className="px-3 py-1 rounded-lg bg-rose-500/20 border border-rose-400/40 text-rose-200 text-xs hover:bg-rose-500/30 transition"
          >
            {zh ? '退出巡航' : 'Exit'}
          </button>
        </div>
      </div>
    </>
  );
};
