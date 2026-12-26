import React, { useRef, useState } from 'react';
import { Gauge, Minus, Plus } from 'lucide-react';
import { useScaleStore } from '../../store/useScaleStore';
import { REALMS } from '../../data/realms';
import { ALL_ENTITIES, getEntityById } from '../../data/scienceDatabase';
import {
  computeDynamicScaleBar,
  formatRatioFromLogDiff,
  formatReadableScale,
  parseScaleInput,
  PHYSICAL_CONSTANTS,
  PreferredUnitSystem,
  toSuperscript,
} from '../../utils/units';

const MAJOR_TICKS = [-35, -30, -25, -20, -15, -10, -5, 0, 5, 10, 15, 20, 25];

export const BottomScaleTimeline: React.FC = () => {
  const logScale = useScaleStore((s) => s.logScale);
  const language = useScaleStore((s) => s.language);
  const unitSystem = useScaleStore((s) => s.unitSystem);
  const zoomSpeed = useScaleStore((s) => s.zoomSpeed);
  const selectedEntityId = useScaleStore((s) => s.selectedEntityId);
  const previousEntityId = useScaleStore((s) => s.previousEntityId);

  const setTargetLogScale = useScaleStore((s) => s.setTargetLogScale);
  const addScrollDelta = useScaleStore((s) => s.addScrollDelta);
  const setUnitSystem = useScaleStore((s) => s.setUnitSystem);
  const setZoomSpeed = useScaleStore((s) => s.setZoomSpeed);

  const trackRef = useRef<HTMLDivElement>(null);
  const [dragging, setDragging] = useState(false);
  const [jumpInput, setJumpInput] = useState('');

  const zh = language === 'zh';
  const readable = formatReadableScale(logScale, language, unitSystem);
  const scaleBar = computeDynamicScaleBar(logScale, 260, language);

  const currentEnt = getEntityById(selectedEntityId);
  const prevEnt = getEntityById(previousEntityId);
  const prevDiffText =
    currentEnt && prevEnt && currentEnt.id !== prevEnt.id
      ? formatRatioFromLogDiff(currentEnt.logScale - prevEnt.logScale, language)
      : null;

  const minL = PHYSICAL_CONSTANTS.MIN_LOG_SCALE;
  const maxL = PHYSICAL_CONSTANTS.MAX_LOG_SCALE;
  const spanL = maxL - minL;
  const thumbPercent = Math.max(0, Math.min(100, ((logScale - minL) / spanL) * 100));

  const scrubFromClientX = (clientX: number) => {
    const el = trackRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const frac = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
    setTargetLogScale(minL + frac * spanL, true);
  };

  const handleJumpSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = parseScaleInput(jumpInput);
    if (parsed !== null) {
      setTargetLogScale(parsed, true);
      setJumpInput('');
    }
  };

  return (
    <footer className="fixed bottom-3 left-3 right-3 z-20 flex flex-col gap-2 pointer-events-none">
      {/* Upper Telemetry Row: Dynamic Scale Bar + Live Ratios */}
      <div className="flex flex-wrap items-end justify-between gap-2 px-1">
        {/* Live Dynamic 1-2-5 Scientific Scale Ruler */}
        <div className="museum-pill rounded-xl px-3.5 py-2 pointer-events-auto flex items-center gap-3">
          <div>
            <div className="text-[10px] uppercase tracking-wider text-slate-400 mb-1">
              {zh ? '动态科学比例尺' : 'Live Metric Scale Bar'}
            </div>
            <div className="flex items-center gap-2.5">
              <div className="relative flex items-center" style={{ width: `${scaleBar.widthPx}px` }}>
                <div className="w-0.5 h-2.5 bg-sky-400" />
                <div className="flex-1 h-0.5 bg-sky-400" />
                <div className="w-0.5 h-2.5 bg-sky-400" />
              </div>
              <span className="font-mono text-xs font-semibold text-sky-300 whitespace-nowrap">
                {scaleBar.label}
              </span>
            </div>
          </div>
        </div>

        {/* Center Readout HUD */}
        <div className="museum-glass rounded-2xl px-4 py-2 pointer-events-auto flex flex-wrap items-center gap-4">
          <div>
            <div className="text-[10px] text-slate-400">
              {zh ? '当前观察尺度' : 'Current Viewport Scale'}
            </div>
            <div className="flex items-baseline gap-2">
              <span className="font-mono text-base md:text-lg font-bold text-white">
                {readable.primary}
              </span>
              <span className="font-mono text-xs text-sky-300">
                ({readable.scientific})
              </span>
            </div>
          </div>

          <div className="h-7 w-px bg-slate-800 hidden sm:block" />

          <div className="text-[11px] space-y-0.5 hidden sm:block">
            <div>
              <span className="text-slate-400">{zh ? '当前数量级：' : 'Magnitude: '}</span>
              <span className="font-mono text-slate-200">
                10{toSuperscript(readable.orderOfMagnitude)} m
              </span>
            </div>
            <div>
              <span className="text-slate-400">{zh ? '相对成年人体：' : 'vs Human (1.72m): '}</span>
              <span className="font-mono text-amber-300">{readable.humanRatioText}</span>
            </div>
          </div>

          {prevDiffText && prevEnt && (
            <>
              <div className="h-7 w-px bg-slate-800 hidden xl:block" />
              <div className="text-[11px] hidden xl:block">
                <div className="text-slate-400">
                  {zh
                    ? `相对上一展品 (${prevEnt.nameZh.split('（')[0]})`
                    : `vs Previous (${prevEnt.nameEn.split(' (')[0]})`}
                </div>
                <div className="font-mono text-emerald-300">{prevDiffText}</div>
              </div>
            </>
          )}
        </div>

        {/* Unit & Speed Controls */}
        <div className="museum-pill rounded-xl px-3 py-2 pointer-events-auto hidden md:flex items-center gap-2 text-xs">
          <select
            aria-label="Unit System"
            value={unitSystem}
            onChange={(e) => setUnitSystem(e.target.value as PreferredUnitSystem)}
            className="bg-slate-900/90 border border-slate-700/70 rounded-lg px-2 py-1 text-[11px] text-slate-200 focus:outline-none"
          >
            <option value="auto">{zh ? '单位: 智能自动' : 'Unit: Smart Auto'}</option>
            <option value="scientific">{zh ? '单位: 科学计数法' : 'Unit: Scientific'}</option>
            <option value="metric">{zh ? '单位: 米制前缀' : 'Unit: Metric SI'}</option>
            <option value="astronomical">{zh ? '单位: 天文 pc/AU' : 'Unit: AU / pc'}</option>
          </select>

          <div className="flex items-center gap-1 bg-slate-900/80 border border-slate-800 rounded-lg px-1.5 py-0.5">
            <Gauge className="w-3.5 h-3.5 text-slate-400" />
            {[0.5, 1, 2, 4].map((spd) => (
              <button
                key={spd}
                type="button"
                onClick={() => setZoomSpeed(spd)}
                className={`px-1.5 py-0.5 rounded text-[10px] font-mono transition ${
                  zoomSpeed === spd
                    ? 'bg-sky-500/30 text-sky-200 font-bold'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                {spd}x
              </button>
            ))}
          </div>

          <form onSubmit={handleJumpSubmit} className="flex items-center">
            <input
              type="text"
              value={jumpInput}
              onChange={(e) => setJumpInput(e.target.value)}
              placeholder={zh ? '输入如 10^-15' : 'e.g. 10^-15'}
              className="w-24 bg-slate-900/90 border border-slate-700/70 rounded-lg px-2 py-1 text-[11px] font-mono text-slate-100 placeholder-slate-500 focus:outline-none focus:border-sky-400"
            />
          </form>
        </div>
      </div>

      {/* Bottom 62-Order Logarithmic Timeline Bar */}
      <div className="museum-glass rounded-2xl px-3 py-2.5 pointer-events-auto flex items-center gap-2.5">
        <button
          type="button"
          onClick={() => addScrollDelta(-0.5)}
          title={zh ? '向微观放大 (深入量子)' : 'Zoom In toward Quantum'}
          className="p-1.5 rounded-lg bg-slate-900/80 border border-slate-800 text-slate-300 hover:text-white hover:border-sky-400/60 transition"
        >
          <Minus className="w-3.5 h-3.5" />
        </button>

        <span className="font-mono text-[10px] text-purple-300 hidden sm:inline shrink-0">
          10⁻³⁵m
        </span>

        {/* Draggable Logarithmic Track */}
        <div
          ref={trackRef}
          onPointerDown={(e) => {
            e.currentTarget.setPointerCapture(e.pointerId);
            setDragging(true);
            scrubFromClientX(e.clientX);
          }}
          onPointerMove={(e) => {
            if (dragging) scrubFromClientX(e.clientX);
          }}
          onPointerUp={() => setDragging(false)}
          onPointerCancel={() => setDragging(false)}
          className="relative flex-1 h-7 flex items-center cursor-ew-resize select-none"
        >
          {/* Realm Color Strip */}
          <div className="w-full h-2 rounded-full overflow-hidden flex bg-slate-900">
            {REALMS.map((r) => {
              const widthPct = ((r.maxLog - r.minLog) / spanL) * 100;
              return (
                <div
                  key={r.id}
                  style={{
                    width: `${widthPct}%`,
                    backgroundColor: r.accentHex,
                    opacity: 0.42,
                  }}
                  title={zh ? r.nameZh : r.nameEn}
                />
              );
            })}
          </div>

          {/* Exhibit Subtle Milestone Dots */}
          {ALL_ENTITIES.filter((e) => e.isAxisSpine).map((e) => {
            const leftPct = ((e.logScale - minL) / spanL) * 100;
            return (
              <div
                key={e.id}
                style={{ left: `${leftPct}%` }}
                className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-1 h-1 rounded-full bg-white/60 pointer-events-none"
              />
            );
          })}

          {/* Major Power-of-10 Tick Labels */}
          {MAJOR_TICKS.map((tick) => {
            const leftPct = ((tick - minL) / spanL) * 100;
            return (
              <div
                key={tick}
                style={{ left: `${leftPct}%` }}
                className="absolute -bottom-1.5 -translate-x-1/2 text-[9px] font-mono text-slate-400 pointer-events-none hidden md:block"
              >
                10{toSuperscript(tick)}
              </div>
            );
          })}

          {/* Current Scale Indicator Thumb */}
          <div
            style={{ left: `${thumbPercent}%` }}
            className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-4 h-5 rounded-md bg-sky-400 border-2 border-white shadow-[0_0_14px_rgba(56,189,248,0.9)] pointer-events-none transition-transform"
          />
        </div>

        <span className="font-mono text-[10px] text-indigo-300 hidden sm:inline shrink-0">
          10²⁷m
        </span>

        <button
          type="button"
          onClick={() => addScrollDelta(0.5)}
          title={zh ? '向宏观拉远 (飞向宇宙)' : 'Zoom Out toward Cosmos'}
          className="p-1.5 rounded-lg bg-slate-900/80 border border-slate-800 text-slate-300 hover:text-white hover:border-sky-400/60 transition"
        >
          <Plus className="w-3.5 h-3.5" />
        </button>
      </div>
    </footer>
  );
};
