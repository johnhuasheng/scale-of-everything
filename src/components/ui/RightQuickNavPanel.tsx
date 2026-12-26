import React, { useState } from 'react';
import { ChevronLeft, ChevronRight, Layers, Route } from 'lucide-react';
import { useScaleStore } from '../../store/useScaleStore';
import { REALMS } from '../../data/realms';
import { ALL_ENTITIES, getEntityById } from '../../data/scienceDatabase';
import { EXPLORATION_ROUTES } from '../../data/tours';
import { RealmId } from '../../types/science';
import { toSuperscript } from '../../utils/units';

export const RightQuickNavPanel: React.FC = () => {
  const language = useScaleStore((s) => s.language);
  const rightPanelOpen = useScaleStore((s) => s.rightPanelOpen);
  const selectedEntityId = useScaleStore((s) => s.selectedEntityId);
  const logScale = useScaleStore((s) => s.logScale);

  const setRightPanelOpen = useScaleStore((s) => s.setRightPanelOpen);
  const focusOnEntity = useScaleStore((s) => s.focusOnEntity);

  const [expandedRealm, setExpandedRealm] = useState<RealmId | 'routes'>('routes');
  const zh = language === 'zh';

  if (!rightPanelOpen) {
    return (
      <button
        type="button"
        onClick={() => setRightPanelOpen(true)}
        className="fixed right-3 top-20 z-20 museum-glass rounded-xl px-3 py-2.5 text-xs text-slate-200 hover:text-white flex items-center gap-2 transition"
      >
        <ChevronLeft className="w-3.5 h-3.5 text-slate-400" />
        <Layers className="w-4 h-4 text-sky-400" />
        <span>{zh ? '尺度导航' : 'Scale Nav'}</span>
      </button>
    );
  }

  return (
    <aside className="fixed right-3 top-20 bottom-28 w-68 md:w-72 z-20 museum-glass rounded-2xl flex flex-col overflow-hidden">
      <div className="px-4 py-3 border-b border-slate-800/80 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Layers className="w-4 h-4 text-sky-400" />
          <span className="text-xs font-semibold text-white">
            {zh ? '跨尺度展馆快捷导航' : 'Realm & Route Navigator'}
          </span>
        </div>
        <button
          type="button"
          onClick={() => setRightPanelOpen(false)}
          title={zh ? '折叠导航面板' : 'Collapse Navigator'}
          className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800/70 transition"
        >
          <ChevronRight className="w-4 h-4" />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto p-2.5 space-y-2 text-xs">
        {/* Canonical Cross-Scale Exploration Routes (Section 10) */}
        <div className="rounded-xl bg-slate-900/70 border border-slate-800 overflow-hidden">
          <button
            type="button"
            onClick={() => setExpandedRealm(expandedRealm === 'routes' ? 'everyday' : 'routes')}
            className="w-full px-3 py-2 flex items-center justify-between text-left font-medium text-sky-300 hover:bg-slate-800/50"
          >
            <span className="flex items-center gap-1.5">
              <Route className="w-3.5 h-3.5" />
              {zh ? '经典连续探索路线' : 'Canonical Scale Routes'}
            </span>
            <span className="text-[10px] text-slate-400">2</span>
          </button>

          {expandedRealm === 'routes' && (
            <div className="px-2.5 pb-2.5 space-y-2.5 border-t border-slate-800/70 pt-2">
              {[EXPLORATION_ROUTES.route1Micro, EXPLORATION_ROUTES.route2Macro].map((route) => (
                <div key={route.id} className="space-y-1">
                  <div className="text-[11px] font-medium text-slate-300">
                    {zh ? route.labelZh : route.labelEn}
                  </div>
                  <div className="flex flex-wrap gap-1">
                    {route.entityIds.map((id) => {
                      const ent = getEntityById(id);
                      if (!ent) return null;
                      const active = id === selectedEntityId;
                      return (
                        <button
                          key={id}
                          type="button"
                          onClick={() => focusOnEntity(id)}
                          className={`px-2 py-0.5 rounded-md text-[11px] transition border ${
                            active
                              ? 'bg-sky-500/30 border-sky-400 text-white font-medium'
                              : 'bg-slate-950/70 border-slate-800 text-slate-300 hover:border-slate-600 hover:text-white'
                          }`}
                        >
                          {zh ? ent.nameZh.split('（')[0].split(' (')[0] : ent.nameEn.split(' (')[0]}
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* All 9 Scientific Realm Galleries */}
        {[...REALMS].reverse().map((realm) => {
          const realmEntities = ALL_ENTITIES.filter((e) => e.realm === realm.id).sort(
            (a, b) => b.logScale - a.logScale
          );
          const isCurrentRealm = logScale >= realm.minLog && logScale < realm.maxLog;
          const isOpen = expandedRealm === realm.id;

          return (
            <div
              key={realm.id}
              className={`rounded-xl border transition overflow-hidden ${
                isCurrentRealm
                  ? 'bg-slate-900/85 border-slate-600/80'
                  : 'bg-slate-950/45 border-slate-800/70'
              }`}
            >
              <button
                type="button"
                onClick={() => setExpandedRealm(isOpen ? 'routes' : realm.id)}
                className="w-full px-3 py-2 flex items-center justify-between text-left hover:bg-slate-800/40"
              >
                <div className="flex items-center gap-2 truncate">
                  <span
                    className="w-2 h-2 rounded-full shrink-0"
                    style={{ backgroundColor: realm.accentHex }}
                  />
                  <span className="font-medium text-slate-100 truncate">
                    {zh ? realm.nameZh : realm.nameEn}
                  </span>
                </div>
                <span className="font-mono text-[10px] text-slate-400 shrink-0">
                  10{toSuperscript(Math.round(realm.minLog))}..10{toSuperscript(Math.round(realm.maxLog))}
                </span>
              </button>

              {isOpen && (
                <div className="border-t border-slate-800/70 py-1 max-h-56 overflow-y-auto">
                  {realmEntities.map((ent) => {
                    const active = ent.id === selectedEntityId;
                    return (
                      <button
                        key={ent.id}
                        type="button"
                        onClick={() => focusOnEntity(ent.id)}
                        className={`w-full px-3 py-1.5 text-left flex items-center justify-between gap-2 text-[11px] transition ${
                          active
                            ? 'bg-sky-500/20 text-sky-200 font-medium'
                            : 'text-slate-300 hover:bg-slate-800/60 hover:text-white'
                        }`}
                      >
                        <span className="truncate">
                          {zh ? ent.nameZh : ent.nameEn}
                        </span>
                        <span className="font-mono text-[10px] text-slate-400 shrink-0">
                          10{toSuperscript(Math.floor(ent.logScale))}m
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </aside>
  );
};
