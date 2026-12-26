import React, { useEffect, useMemo, useState } from 'react';
import {
  Activity,
  BookOpen,
  Camera,
  Compass,
  EyeOff,
  Film,
  Globe,
  Maximize2,
  Scale,
  Search,
  Sparkles,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { useScaleStore } from '../../store/useScaleStore';
import { getRealmForLogScale } from '../../data/realms';
import { searchEntities } from '../../data/scienceDatabase';
import { parseScaleInput } from '../../utils/units';
import { QualityLevel } from '../../types/science';
import { ambientAudioEngine } from '../../audio/ambientSynth';
import { scaleEngine } from '../../engine/scaleEngine';

export const TopHeaderBar: React.FC = () => {
  const logScale = useScaleStore((s) => s.logScale);
  const language = useScaleStore((s) => s.language);
  const quality = useScaleStore((s) => s.quality);
  const activeMode = useScaleStore((s) => s.activeMode);
  const ambientAudioEnabled = useScaleStore((s) => s.ambientAudioEnabled);

  const setLanguage = useScaleStore((s) => s.setLanguage);
  const setQuality = useScaleStore((s) => s.setQuality);
  const setActiveMode = useScaleStore((s) => s.setActiveMode);
  const setEncyclopediaOpen = useScaleStore((s) => s.setEncyclopediaOpen);
  const setShareModalOpen = useScaleStore((s) => s.setShareModalOpen);
  const setUiHidden = useScaleStore((s) => s.setUiHidden);
  const focusOnEntity = useScaleStore((s) => s.focusOnEntity);
  const setTargetLogScale = useScaleStore((s) => s.setTargetLogScale);
  const setAmbientAudioEnabled = useScaleStore((s) => s.setAmbientAudioEnabled);

  const [query, setQuery] = useState('');
  const [searchFocused, setSearchFocused] = useState(false);
  const [showPerf, setShowPerf] = useState(false);
  const [perfStats, setPerfStats] = useState({ fps: 60, calls: 0 });

  useEffect(() => {
    if (!showPerf) return;
    const timer = setInterval(() => {
      setPerfStats({
        fps: scaleEngine.fpsEstimate,
        calls: scaleEngine.drawCalls,
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [showPerf]);

  const currentRealm = getRealmForLogScale(logScale);
  const zh = language === 'zh';

  const searchResults = useMemo(() => {
    if (!query.trim()) return [];
    return searchEntities(query).slice(0, 8);
  }, [query]);

  const parsedScaleJump = useMemo(() => parseScaleInput(query), [query]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (parsedScaleJump !== null) {
      setActiveMode('explore');
      setTargetLogScale(parsedScaleJump, true);
      setSearchFocused(false);
      setQuery('');
      return;
    }
    if (searchResults.length > 0) {
      setActiveMode('explore');
      focusOnEntity(searchResults[0].id);
      setSearchFocused(false);
      setQuery('');
    }
  };

  const toggleAudio = () => {
    const next = !ambientAudioEnabled;
    setAmbientAudioEnabled(next);
    if (next) {
      ambientAudioEngine.start();
      ambientAudioEngine.updateScaleAtmosphere(logScale);
    } else {
      ambientAudioEngine.stop();
    }
  };

  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      void document.documentElement.requestFullscreen().catch(() => {});
    } else {
      void document.exitFullscreen().catch(() => {});
    }
  };

  return (
    <header className="fixed top-3 left-3 right-3 z-30 flex items-center justify-between gap-3 pointer-events-none">
      {/* Brand & Live Realm Badge */}
      <div className="museum-glass rounded-2xl px-4 py-2.5 flex items-center gap-3 pointer-events-auto">
        <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-sky-400/30 to-indigo-600/30 border border-sky-400/40 flex items-center justify-center">
          <Sparkles className="w-4 h-4 text-sky-300" />
        </div>
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-sm font-bold tracking-wide text-white">
              {zh ? '尺度之旅' : 'SCALE OF EVERYTHING'}
            </h1>
            <span
              className="text-[11px] px-2 py-0.5 rounded-full font-medium border"
              style={{
                color: currentRealm.accentHex,
                borderColor: `${currentRealm.accentHex}55`,
                backgroundColor: `${currentRealm.accentHex}18`,
              }}
            >
              {zh ? currentRealm.nameZh : currentRealm.nameEn}
            </span>
          </div>
          <p className="text-[11px] text-slate-400 hidden xl:block">
            {zh
              ? '10⁻³⁵ m – 10²⁷ m · 跨62个数量级三维数字科学博物馆'
              : '10⁻³⁵ m – 10²⁷ m · 62 Orders of Magnitude 3D Science Museum'}
          </p>
        </div>
      </div>

      {/* Omnibox Search & Mode Switcher */}
      <div className="flex items-center gap-2 pointer-events-auto">
        <div className="relative">
          <form onSubmit={handleSearchSubmit} className="museum-glass rounded-xl flex items-center px-3 py-2 w-56 md:w-72">
            <Search className="w-4 h-4 text-slate-400 mr-2 shrink-0" />
            <input
              type="text"
              value={query}
              onFocus={() => setSearchFocused(true)}
              onBlur={() => setTimeout(() => setSearchFocused(false), 180)}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={
                zh
                  ? '搜索展品或输入 1.6e-35 / 1 AU / 93 Gly...'
                  : 'Search exhibit or type 1e-10 / 1 AU...'
              }
              className="bg-transparent text-xs text-slate-100 placeholder-slate-400 focus:outline-none w-full"
            />
          </form>

          {searchFocused && query.trim() && (
            <div className="absolute top-11 left-0 right-0 museum-glass rounded-xl p-2 z-50 max-h-80 overflow-y-auto">
              {parsedScaleJump !== null && (
                <button
                  type="button"
                  onMouseDown={() => {
                    setActiveMode('explore');
                    setTargetLogScale(parsedScaleJump, true);
                    setQuery('');
                  }}
                  className="w-full text-left px-3 py-2 rounded-lg hover:bg-sky-500/20 text-xs text-sky-300 flex items-center justify-between border-b border-slate-800/80 mb-1"
                >
                  <span>{zh ? `直接跳转至尺度 10^${parsedScaleJump.toFixed(2)} m` : `Jump to 10^${parsedScaleJump.toFixed(2)} m`}</span>
                  <span className="font-mono text-[10px] bg-sky-500/20 px-1.5 py-0.5 rounded">Enter</span>
                </button>
              )}
              {searchResults.length === 0 && parsedScaleJump === null ? (
                <div className="px-3 py-2 text-xs text-slate-400">
                  {zh ? '未找到匹配展品或有效科学计数法' : 'No matching exhibit or scale notation'}
                </div>
              ) : (
                searchResults.map((ent) => (
                  <button
                    key={ent.id}
                    type="button"
                    onMouseDown={() => {
                      setActiveMode('explore');
                      focusOnEntity(ent.id);
                      setQuery('');
                    }}
                    className="w-full text-left px-3 py-2 rounded-lg hover:bg-slate-800/70 flex items-center justify-between gap-2 text-xs"
                  >
                    <div className="truncate">
                      <span className="text-slate-100 font-medium">
                        {zh ? ent.nameZh : ent.nameEn}
                      </span>
                      <span className="text-slate-400 ml-2 text-[11px]">
                        {zh ? ent.categoryZh : ent.categoryEn}
                      </span>
                    </div>
                    <span className="font-mono text-[11px] text-sky-300 shrink-0">
                      {ent.scientificNotation}
                    </span>
                  </button>
                ))
              )}
            </div>
          )}
        </div>

        {/* Core Mode Tabs */}
        <nav className="museum-glass rounded-xl p-1 hidden lg:flex items-center gap-1">
          <button
            type="button"
            onClick={() => setActiveMode('explore')}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium flex items-center gap-1.5 transition ${
              activeMode === 'explore'
                ? 'bg-sky-500/25 text-sky-200 border border-sky-400/40'
                : 'text-slate-300 hover:text-white hover:bg-slate-800/50'
            }`}
          >
            <Compass className="w-3.5 h-3.5" />
            {zh ? '三维探索' : 'Explore'}
          </button>

          <button
            type="button"
            onClick={() => setActiveMode('compare')}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium flex items-center gap-1.5 transition ${
              activeMode === 'compare'
                ? 'bg-amber-500/25 text-amber-200 border border-amber-400/40'
                : 'text-slate-300 hover:text-white hover:bg-slate-800/50'
            }`}
          >
            <Scale className="w-3.5 h-3.5" />
            {zh ? '比较实验室' : 'Compare Lab'}
          </button>

          <button
            type="button"
            onClick={() => setActiveMode('tour')}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium flex items-center gap-1.5 transition ${
              activeMode === 'tour'
                ? 'bg-purple-500/25 text-purple-200 border border-purple-400/40'
                : 'text-slate-300 hover:text-white hover:bg-slate-800/50'
            }`}
          >
            <Film className="w-3.5 h-3.5" />
            {zh ? '自动巡航' : 'Auto-Cruise'}
          </button>

          <button
            type="button"
            onClick={() => setEncyclopediaOpen(true)}
            className="px-3 py-1.5 rounded-lg text-xs font-medium flex items-center gap-1.5 text-slate-300 hover:text-white hover:bg-slate-800/50 transition"
          >
            <BookOpen className="w-3.5 h-3.5" />
            {zh ? '科学数据库' : 'Database'}
          </button>
        </nav>
      </div>

      {/* Right Utility Controls */}
      <div className="museum-glass rounded-xl px-2.5 py-1.5 flex items-center gap-1.5 pointer-events-auto">
        {showPerf && (
          <span className="font-mono text-[10px] px-2 py-0.5 rounded bg-emerald-500/15 border border-emerald-400/40 text-emerald-300 hidden md:inline">
            {perfStats.fps} FPS · {perfStats.calls} DC
          </span>
        )}
        <button
          type="button"
          onClick={() => setShowPerf(!showPerf)}
          title={zh ? '实时帧率与WebGL绘制监控' : 'Live FPS & WebGL Draw Telemetry'}
          className={`p-1.5 rounded-lg text-xs transition hidden sm:flex ${
            showPerf
              ? 'bg-emerald-500/20 text-emerald-300'
              : 'text-slate-400 hover:text-slate-100 hover:bg-slate-800/60'
          }`}
        >
          <Activity className="w-4 h-4" />
        </button>
        <button
          type="button"
          onClick={toggleAudio}
          title={zh ? '原创跨尺度环境音乐' : 'Generative Scale Soundscape'}
          className={`p-1.5 rounded-lg text-xs transition ${
            ambientAudioEnabled
              ? 'bg-sky-500/25 text-sky-300'
              : 'text-slate-400 hover:text-slate-100 hover:bg-slate-800/60'
          }`}
        >
          {ambientAudioEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
        </button>

        {/* Quality Selector */}
        <select
          aria-label="Graphics Quality"
          value={quality}
          onChange={(e) => setQuality(e.target.value as QualityLevel)}
          className="bg-slate-900/80 border border-slate-700/60 rounded-lg px-2 py-1 text-[11px] text-slate-200 focus:outline-none cursor-pointer"
        >
          <option value="auto">{zh ? '画质: 自动' : 'Quality: Auto'}</option>
          <option value="low">{zh ? '画质: 低' : 'Quality: Low'}</option>
          <option value="medium">{zh ? '画质: 中' : 'Quality: Med'}</option>
          <option value="high">{zh ? '画质: 高' : 'Quality: High'}</option>
          <option value="ultra">{zh ? '画质: 4K极高' : 'Quality: Ultra'}</option>
        </select>

        {/* Language Toggle */}
        <button
          type="button"
          onClick={() => setLanguage(zh ? 'en' : 'zh')}
          className="px-2 py-1 rounded-lg text-xs font-medium text-slate-200 hover:bg-slate-800/70 flex items-center gap-1 transition"
        >
          <Globe className="w-3.5 h-3.5 text-sky-400" />
          <span>{zh ? 'EN' : '中文'}</span>
        </button>

        {/* 4K Screenshot & Share */}
        <button
          type="button"
          onClick={() => setShareModalOpen(true)}
          title={zh ? '4K截图与分享' : '4K Capture & Share'}
          className="p-1.5 rounded-lg text-slate-300 hover:text-white hover:bg-slate-800/70 transition"
        >
          <Camera className="w-4 h-4 text-amber-300" />
        </button>

        {/* Pure Photography Mode (Hide All UI) */}
        <button
          type="button"
          onClick={() => setUiHidden(true)}
          title={zh ? '无UI摄影模式 (快捷键 H)' : 'Pure Photography Mode (Key H)'}
          className="p-1.5 rounded-lg text-slate-300 hover:text-white hover:bg-slate-800/70 transition"
        >
          <EyeOff className="w-4 h-4" />
        </button>

        {/* Fullscreen */}
        <button
          type="button"
          onClick={toggleFullscreen}
          title={zh ? '全屏沉浸模式' : 'Fullscreen Mode'}
          className="p-1.5 rounded-lg text-slate-300 hover:text-white hover:bg-slate-800/70 transition hidden sm:flex"
        >
          <Maximize2 className="w-4 h-4" />
        </button>
      </div>
    </header>
  );
};
