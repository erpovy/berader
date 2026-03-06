import React, { useEffect, useMemo, useState } from 'react';
import BrandWordmark from './BrandWordmark';

const ArcadeShell = ({
  currentUser,
  activeClanObj: _activeClanObj,
  activeChannelObj: _activeChannelObj,
  apiUrl,
  token,
  searchQuery = '',
  onSearchQueryChange,
  searchEnabled = false,
  appVersion = '',
  allowVersionCheck = false,
  onVersionClick,
  onSettingsClick,
  onLogout,
  children
}) => {
  const [latencyMs, setLatencyMs] = useState(null);
  const [lastProbeLabel, setLastProbeLabel] = useState('--:--:--');

  const pingUrl = useMemo(() => `${apiUrl || ''}/api/ping`, [apiUrl]);

  useEffect(() => {
    let disposed = false;
    let intervalId = null;

    const measureLatency = async () => {
      const startedAt = performance.now();
      try {
        const res = await fetch(pingUrl, {
          method: 'GET',
          headers: token ? { 'x-token': token } : {}
        });

        if (!res.ok) throw new Error(`Latency probe failed: ${res.status}`);
        const elapsed = Math.round(performance.now() - startedAt);
        if (!disposed) {
          setLatencyMs(elapsed);
          setLastProbeLabel(new Date().toLocaleTimeString('tr-TR', { hour12: false }));
        }
      } catch (e) {
        if (!disposed) {
          setLatencyMs(null);
          setLastProbeLabel('--:--:--');
        }
      }
    };

    measureLatency();
    intervalId = setInterval(() => {
      if (!document.hidden) measureLatency();
    }, 3000);

    const onVisibility = () => {
      if (!document.hidden) measureLatency();
    };
    document.addEventListener('visibilitychange', onVisibility);

    return () => {
      disposed = true;
      if (intervalId) clearInterval(intervalId);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [pingUrl, token]);

  return (
    <div className="relative isolate h-screen overflow-hidden flex flex-col text-slate-100">
      <div className="pointer-events-none absolute inset-0">
        <div className="absolute -top-40 left-16 h-[28rem] w-[28rem] rounded-full bg-purple-500/10 blur-3xl" />
        <div className="absolute -bottom-40 right-10 h-[30rem] w-[30rem] rounded-full bg-cyan-500/10 blur-3xl" />
      </div>
      <header className="relative z-10 h-[84px] shrink-0 arc-panel arc-divider border-x-0 border-t-0">
        <div className="h-full px-4 md:px-6 flex items-center justify-end gap-4 relative">
          <div className="flex items-center gap-3 min-w-0 mr-auto">
            <div className="w-[72px] h-[72px] flex items-center justify-center overflow-hidden">
              <img
                src="/be3.svg?v=20260305"
                alt="Berader logo"
                className="w-[72px] h-[72px] object-contain"
              />
            </div>
            <div className="min-w-0">
              <h1 className="text-base md:text-lg font-black italic tracking-tight truncate">
                <BrandWordmark />
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <div className="hidden md:flex items-center w-[280px] rounded-xl arc-input px-3 py-1.5">
              <span className="material-symbols-outlined text-slate-500 text-base">search</span>
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => onSearchQueryChange && onSearchQueryChange(e.target.value)}
                placeholder={searchEnabled ? 'Search in current channel...' : 'Select a channel to search'}
                disabled={!searchEnabled}
                className="ml-2 flex-1 bg-transparent text-sm text-white placeholder:text-slate-600 focus:outline-none disabled:opacity-50"
              />
            </div>
            <button
              type="button"
              onClick={onSettingsClick}
              title="User Settings"
              className="p-2 arc-btn-icon text-slate-400 hover:text-white hover:bg-white/10"
            >
              <span className="material-symbols-outlined text-[18px]">settings</span>
            </button>
            <button
              type="button"
              onClick={onLogout}
              title="Log Out"
              className="p-2 rounded-lg border border-red-500/25 bg-[#0b1324]/70 text-slate-400 hover:text-red-300 hover:bg-red-500/10 transition-colors backdrop-blur-lg"
            >
              <span className="material-symbols-outlined text-[18px]">logout</span>
            </button>
            <div className="hidden sm:flex items-center gap-2 px-2.5 py-1.5 rounded-lg border border-white/15 bg-[#0b1324]/60 backdrop-blur-xl">
              <div className="w-7 h-7 rounded-md bg-cyan-500/20 border border-cyan-400/35 text-cyan-300 flex items-center justify-center text-xs font-bold">
                {currentUser?.username?.slice(0, 2).toUpperCase() || '??'}
              </div>
              <div className="leading-tight">
                <p className="text-xs font-bold text-white truncate max-w-[120px]">
                  {currentUser?.username || 'Guest'}
                </p>
                <p className="text-[10px] uppercase tracking-[0.14em] text-lime-400">online</p>
              </div>
            </div>
          </div>
        </div>
      </header>

      <div className="relative z-10 flex-1 min-h-0 flex overflow-hidden">{children}</div>

      <footer className="relative z-10 h-7 shrink-0 arc-panel arc-divider border-x-0 border-b-0 px-4 flex items-center justify-between text-[10px] uppercase tracking-[0.12em] text-slate-500">
        {allowVersionCheck ? (
          <button
            type="button"
            onClick={onVersionClick}
            className="flex items-center gap-2 text-slate-500 hover:text-slate-300 transition-colors"
            title="Guncelleme kontrol et"
          >
            <span className="w-2 h-2 rounded-full bg-lime-400" />
            Version: v{appVersion || '--'}
          </button>
        ) : (
          <div className="flex items-center gap-2 text-slate-500">
            <span className="w-2 h-2 rounded-full bg-lime-400" />
            Version: v{appVersion || '--'}
          </div>
        )}
        <div className="hidden sm:block">Latency Live: {latencyMs === null ? '--' : `${latencyMs}ms`} - {lastProbeLabel}</div>
      </footer>
    </div>
  );
};

export default ArcadeShell;
