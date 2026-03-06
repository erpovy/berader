import React, { useEffect, useState } from 'react';

const Discover = ({ apiUrl, token, onClanJoined }) => {
  const [publicClans, setPublicClans] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [joiningClanId, setJoiningClanId] = useState(null);
  const [passwordInput, setPasswordInput] = useState('');

  useEffect(() => {
    const fetchClans = async () => {
      try {
        const res = await fetch(`${apiUrl}/api/clans/discover`);
        const data = await res.json();
        setPublicClans(Array.isArray(data) ? data : []);
      } catch {
        setError('Failed to load discoverable clans.');
      } finally {
        setLoading(false);
      }
    };
    fetchClans();
  }, [apiUrl]);

  const handleJoin = async (clan) => {
    if (clan.hasPassword && joiningClanId !== clan.id) {
      setJoiningClanId(clan.id);
      setPasswordInput('');
      return;
    }

    try {
      const res = await fetch(`${apiUrl}/api/clans/join`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-token': token,
        },
        body: JSON.stringify({
          clanId: clan.id,
          password: passwordInput,
        }),
      });
      const data = await res.json();
      if (data.success) {
        if (onClanJoined) onClanJoined(data.clan.id);
      } else {
        alert(data.message || 'An error occurred.');
      }
    } catch {
      alert('Could not reach the server. Please try again.');
    }
  };

  return (
    <div className="flex-1 overflow-y-auto custom-scrollbar">
      <div className="min-h-full p-6 lg:p-8">
        <div className="max-w-7xl mx-auto">
          <header className="mb-8">
            <div className="flex items-center gap-4">
              <div className="w-14 h-14 rounded-2xl bg-cyan-500/15 border border-cyan-400/45 flex items-center justify-center">
                <span className="material-symbols-outlined text-cyan-300 text-3xl">explore</span>
              </div>
              <div>
                <h1 className="text-4xl md:text-5xl font-black italic">
                  CLAN <span className="text-purple-500">DISCOVERY</span>
                </h1>
                <p className="text-sm uppercase tracking-[0.18em] text-slate-400 mt-1">
                  Find your next squad
                </p>
              </div>
            </div>
          </header>

          {loading ? (
            <div className="h-52 arc-panel-soft rounded-2xl flex items-center justify-center">
              <span className="material-symbols-outlined animate-spin text-4xl text-purple-400">sync</span>
            </div>
          ) : error ? (
            <div className="p-4 rounded-xl border border-red-500/30 bg-red-500/10 text-red-300">{error}</div>
          ) : publicClans.length === 0 ? (
            <div className="h-52 arc-panel-soft rounded-2xl flex flex-col items-center justify-center text-slate-400">
              <span className="material-symbols-outlined text-5xl mb-2">search_off</span>
              No public clans found.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
              {publicClans.map((clan, idx) => (
                <article
                  key={clan.id}
                  className="relative glass-strong rounded-2xl p-5"
                >
                  <div className={`absolute inset-x-0 top-0 h-1 rounded-t-2xl ${idx % 2 ? 'bg-cyan-400/70' : 'bg-purple-500/80'}`} />
                  <div className="flex items-center justify-between">
                    <div className="w-12 h-12 rounded-xl arc-icon-chip">
                      <span className="material-symbols-outlined text-2xl">{clan.icon || 'shield'}</span>
                    </div>
                    <span className="px-2 py-1 rounded-full bg-black/35 border border-white/10 text-[11px] text-slate-300">
                      {clan.memberCount || 0} members
                    </span>
                  </div>

                  <h3 className="mt-4 text-2xl font-black text-white">{clan.name}</h3>
                  <p className="text-xs text-slate-500 mt-1 font-mono">{clan.id}</p>

                  <div className="mt-5">
                    {joiningClanId === clan.id ? (
                      <div className="space-y-2">
                        <input
                          type="password"
                          value={passwordInput}
                          onChange={(e) => setPasswordInput(e.target.value)}
                          placeholder="Enter clan password"
                          className="w-full rounded-xl arc-input px-3 py-2 text-sm"
                        />
                        <div className="flex gap-2">
                          <button
                            onClick={() => setJoiningClanId(null)}
                            className="flex-1 py-2 rounded-lg bg-white/10 hover:bg-white/20 text-sm text-slate-200"
                          >
                            Cancel
                          </button>
                          <button
                            onClick={() => handleJoin(clan)}
                            className="flex-1 py-2 rounded-lg bg-purple-500 hover:bg-purple-400 text-sm font-bold text-white"
                          >
                            Join
                          </button>
                        </div>
                      </div>
                    ) : (
                      <button
                        onClick={() => handleJoin(clan)}
                        className="w-full py-2.5 rounded-xl bg-cyan-500/15 border border-cyan-400/40 hover:bg-cyan-500/25 text-cyan-200 font-bold text-sm"
                      >
                        {clan.hasPassword ? 'Join Private Clan' : 'Join Clan'}
                      </button>
                    )}
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default Discover;

