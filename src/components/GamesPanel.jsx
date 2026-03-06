import React, { useEffect, useMemo, useState } from 'react';

const DEFAULT_CATEGORY = 'All';

const CATEGORY_LABELS = {
  tumu: 'All',
  all: 'All',
  action: 'Action',
  fps: 'FPS',
  rpg: 'RPG',
  shooter: 'Shooter',
  indie: 'Indie',
};

const CATEGORY_STYLES = {
  all: 'from-violet-500/25 to-cyan-500/20 border-violet-400/30',
  fps: 'from-rose-500/25 to-orange-500/20 border-rose-400/30',
  rpg: 'from-indigo-500/25 to-fuchsia-500/20 border-indigo-400/30',
  action: 'from-amber-500/25 to-pink-500/20 border-amber-400/30',
  shooter: 'from-red-500/25 to-violet-500/20 border-red-400/30',
  indie: 'from-emerald-500/25 to-cyan-500/20 border-emerald-400/30',
};

const safeLower = (value) => String(value || '').toLowerCase();
const getCategoryLabel = (value) => {
  const key = safeLower(value);
  return CATEGORY_LABELS[key] || value;
};
const fixMojibake = (value) => String(value || '')
  .replace(/Ã§/g, 'ç')
  .replace(/Ã‡/g, 'Ç')
  .replace(/Ä±/g, 'ı')
  .replace(/Ä°/g, 'İ')
  .replace(/Ã¼/g, 'ü')
  .replace(/Ãœ/g, 'Ü')
  .replace(/Ã¶/g, 'ö')
  .replace(/Ã–/g, 'Ö')
  .replace(/ÅŸ/g, 'ş')
  .replace(/Åž/g, 'Ş')
  .replace(/ÄŸ/g, 'ğ')
  .replace(/Äž/g, 'Ğ');

const normalizeCategoryToEnglish = (value) => {
  const fixed = safeLower(fixMojibake(value));
  if (!fixed || fixed === 'all' || fixed === 'tumu' || fixed === 'tümü') return 'All';
  if (fixed.includes('acik dunya') || fixed.includes('açık dünya') || fixed.includes('open world')) return 'Open World';
  if (fixed.includes('aksiyon') || fixed.includes('action')) return 'Action';
  if (fixed.includes('nisanci') || fixed.includes('nişancı') || fixed.includes('shooter')) return 'Shooter';
  if (fixed.includes('bagimsiz') || fixed.includes('bağımsız') || fixed.includes('indie')) return 'Indie';
  if (fixed.includes('fps')) return 'FPS';
  if (fixed.includes('rpg')) return 'RPG';
  return value || 'Action';
};

const hasTurkishContent = (value) => /[çğıöşüÇĞİÖŞÜ]|\b(oyun|dünya|aksiyon|macera|hikaye|yeni|devam|kooperatif|nişancı|açık|savaş|deneyim|karşı|beklenen|seri)\b/i.test(String(value || ''));

const toEnglishDescription = ({ title, category, description }) => {
  const fixed = fixMojibake(description).trim();
  if (!fixed) {
    return 'Description will be added soon.';
  }
  if (!hasTurkishContent(fixed)) {
    return fixed;
  }
  const cat = normalizeCategoryToEnglish(category).toLowerCase();
  return `${title} is an upcoming ${cat} title. Check the official page for full details.`;
};

const toEnglishMessage = (value) => {
  const fixed = fixMojibake(String(value || '')).trim();
  if (!fixed) return 'Request failed. Please try again.';
  if (/zaten oy verdiniz/i.test(fixed)) return 'You already voted for this game.';
  if (/oy ver/i.test(fixed)) return 'Voting request failed.';
  if (/sunucu hatas/i.test(fixed)) return 'Server error. Please try again.';
  if (hasTurkishContent(fixed)) return 'Request failed. Please try again.';
  return fixed;
};

const normalizeGame = (game, index) => {
  const title = String(game?.title || `Game ${index + 1}`);
  const category = normalizeCategoryToEnglish(String(game?.category || 'Action'));
  return {
    id: game?.id || `${safeLower(title).replace(/[^a-z0-9]+/g, '-')}-${index}`,
    title,
    category,
    description: toEnglishDescription({
      title,
      category,
      description: String(game?.description || ''),
    }),
    publisher: fixMojibake(String(game?.publisher || 'Unknown studio')),
    image: String(game?.image || '').trim(),
    url: String(game?.url || '').trim(),
    releaseDate: String(game?.releaseDate || 'TBA'),
    platforms: Array.isArray(game?.platforms) ? game.platforms.filter(Boolean) : [],
    communityClanId: game?.communityClanId || '',
    accentClass: CATEGORY_STYLES[safeLower(category)] || CATEGORY_STYLES.all,
  };
};

const VotePill = ({ gameId, count, hasVoted, isVoting, onVote }) => {
  return (
    <button
      type="button"
      onClick={() => onVote(gameId)}
      disabled={hasVoted || isVoting}
      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-black tracking-wide transition-all ${hasVoted
        ? 'bg-rose-500/20 text-rose-300 border border-rose-400/40'
        : 'bg-white/5 text-slate-300 border border-white/10 hover:bg-white/10'
      } ${isVoting ? 'opacity-60 cursor-wait' : ''}`}
    >
      <span className="material-symbols-outlined text-sm" style={{ fontVariationSettings: hasVoted ? "'FILL' 1" : "'FILL' 0" }}>
        favorite
      </span>
      {count}
    </button>
  );
};

const StatCard = ({ icon, label, value }) => (
  <div className="rounded-xl border border-white/15 bg-[#0b1324]/62 backdrop-blur-xl px-3 py-2.5">
    <div className="flex items-center gap-2 text-[10px] uppercase tracking-[0.15em] text-slate-500 font-bold">
      <span className="material-symbols-outlined text-sm">{icon}</span>
      {label}
    </div>
    <div className="text-base font-black text-white mt-1">{value}</div>
  </div>
);

const GameCard = ({ game, voteData, isVoting, onVote, onNavigateToCommunity }) => {
  const [imgOk, setImgOk] = useState(true);

  return (
    <article className="group rounded-2xl border border-white/15 bg-[#0b1222]/68 backdrop-blur-xl overflow-hidden transition-all duration-300 hover:-translate-y-1 hover:border-violet-300/35 hover:shadow-[0_18px_35px_rgba(0,0,0,0.32)]">
      <div className={`h-36 relative border-b border-white/10 bg-gradient-to-br ${game.accentClass}`}>
        {game.image && imgOk ? (
          <img
            src={game.image}
            alt={game.title}
            onError={() => setImgOk(false)}
            className="absolute inset-0 w-full h-full object-cover opacity-85 group-hover:scale-105 transition-transform duration-500"
          />
        ) : (
          <div className="absolute inset-0 grid place-items-center text-slate-300/80">
            <span className="material-symbols-outlined text-4xl">sports_esports</span>
          </div>
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/35 to-transparent" />

        <div className="absolute top-3 left-3 flex items-center gap-1.5">
          <span className="px-2.5 py-1 rounded-full bg-black/35 border border-white/15 text-[10px] text-white font-bold uppercase tracking-[0.11em]">
            {getCategoryLabel(game.category)}
          </span>
        </div>

        <div className="absolute bottom-3 left-3 right-3">
          <h3 className="text-white text-lg font-black leading-tight line-clamp-1">{game.title}</h3>
          <p className="text-[11px] text-slate-300 mt-0.5 line-clamp-1">{game.publisher}</p>
        </div>
      </div>

      <div className="p-4">
        <p className="text-slate-300/90 text-sm leading-relaxed min-h-[2.7rem] line-clamp-2">{game.description}</p>

        <div className="mt-3 flex flex-wrap gap-1.5 min-h-[1.5rem]">
          {game.platforms.length > 0 ? game.platforms.map((platform) => (
            <span key={`${game.id}-${platform}`} className="px-2 py-0.5 rounded-md text-[10px] font-bold uppercase tracking-wide bg-white/5 border border-white/10 text-slate-300">
              {platform}
            </span>
          )) : (
            <span className="text-[11px] text-slate-500">Platform data not available.</span>
          )}
        </div>

        <div className="mt-4 flex items-center justify-between gap-2">
          <VotePill
            gameId={game.id}
            count={voteData?.count || 0}
            hasVoted={voteData?.hasVoted || false}
            isVoting={isVoting}
            onVote={onVote}
          />
          <span className="text-[11px] text-slate-500">Release: {game.releaseDate}</span>
        </div>

        <div className="mt-3 grid grid-cols-2 gap-2">
          {game.communityClanId ? (
            <button
              type="button"
              onClick={() => onNavigateToCommunity(game.communityClanId)}
              className="py-2 rounded-xl border border-white/15 bg-white/5 text-white text-xs font-bold hover:bg-white/10 transition-colors"
            >
              Community
            </button>
          ) : (
            <button
              type="button"
              disabled
              className="py-2 rounded-xl border border-white/10 bg-white/5 text-slate-500 text-xs font-bold cursor-not-allowed"
            >
              No Community
            </button>
          )}
          {game.url ? (
            <a
              href={game.url}
              target="_blank"
              rel="noopener noreferrer"
              className="py-2 rounded-xl bg-gradient-to-r from-violet-500 to-cyan-500 text-white text-xs font-bold text-center hover:brightness-110 transition-all"
            >
              Open
            </a>
          ) : (
            <button
              type="button"
              disabled
              className="py-2 rounded-xl bg-white/5 border border-white/10 text-slate-500 text-xs font-bold cursor-not-allowed"
            >
              Link Missing
            </button>
          )}
        </div>
      </div>
    </article>
  );
};

const GamesPanel = ({ onNavigateToClan, apiUrl, token }) => {
  const apiBase = typeof apiUrl === 'string' ? apiUrl : '';
  const [activeCategory, setActiveCategory] = useState(DEFAULT_CATEGORY);
  const [searchQuery, setSearchQuery] = useState('');
  const [games, setGames] = useState([]);
  const [votes, setVotes] = useState({});
  const [loadingGames, setLoadingGames] = useState(true);
  const [loadingVotes, setLoadingVotes] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [votingGameId, setVotingGameId] = useState('');

  const fetchGames = async ({ silent = false } = {}) => {
    if (!silent) {
      setLoadingGames(true);
    } else {
      setRefreshing(true);
    }

    try {
      setError('');
      const res = await fetch(`${apiBase}/api/games`, { cache: 'no-store' });
      if (!res.ok) throw new Error(`Games request failed (${res.status})`);
      const data = await res.json();
      const normalized = Array.isArray(data) ? data.map(normalizeGame) : [];
      setGames(normalized);
    } catch (err) {
      console.error('Failed to fetch games:', err);
      setError('Could not load games. Please try refresh.');
    } finally {
      setLoadingGames(false);
      setRefreshing(false);
    }
  };

  const fetchVotes = async () => {
    setLoadingVotes(true);
    try {
      const headers = token ? { 'x-token': token } : {};
      const res = await fetch(`${apiBase}/api/games/votes`, { headers, cache: 'no-store' });
      if (!res.ok) throw new Error(`Votes request failed (${res.status})`);
      const data = await res.json();
      setVotes(data && typeof data === 'object' ? data : {});
    } catch (err) {
      console.error('Failed to fetch votes:', err);
      setVotes({});
    } finally {
      setLoadingVotes(false);
    }
  };

  useEffect(() => {
    fetchGames();
  }, [apiBase]);

  useEffect(() => {
    fetchVotes();
  }, [apiBase, token]);

  const categories = useMemo(() => {
    const set = new Set([DEFAULT_CATEGORY]);
    games.forEach((game) => set.add(String(game.category || 'Action')));
    return Array.from(set);
  }, [games]);

  const filteredGames = useMemo(() => {
    const q = safeLower(searchQuery).trim();
    return games.filter((game) => {
      const categoryOk = activeCategory === DEFAULT_CATEGORY || game.category === activeCategory;
      const searchOk =
        !q ||
        safeLower(game.title).includes(q) ||
        safeLower(game.description).includes(q) ||
        safeLower(game.publisher).includes(q) ||
        game.platforms.some((platform) => safeLower(platform).includes(q));
      return categoryOk && searchOk;
    });
  }, [games, activeCategory, searchQuery]);

  const topVoted = useMemo(() => {
    if (games.length === 0) return null;
    const sorted = [...games].sort((a, b) => (votes[b.id]?.count || 0) - (votes[a.id]?.count || 0));
    return sorted[0] || null;
  }, [games, votes]);

  const handleVote = async (gameId) => {
    if (!token) {
      setNotice('You need to be logged in to vote.');
      return;
    }

    const current = votes[gameId] || { count: 0, hasVoted: false };
    if (current.hasVoted || votingGameId) return;

    setNotice('');
    setVotingGameId(gameId);

    setVotes((prev) => ({
      ...prev,
      [gameId]: {
        count: (prev[gameId]?.count || 0) + 1,
        hasVoted: true,
      },
    }));

    try {
      const res = await fetch(`${apiBase}/api/games/vote`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-token': token,
        },
        body: JSON.stringify({ gameId }),
      });

      const data = await res.json();
      if (!res.ok || !data?.success) {
        throw new Error(toEnglishMessage(data?.message || 'Vote failed.'));
      }
    } catch (err) {
      console.error('Failed to vote:', err);
      setVotes((prev) => ({
        ...prev,
        [gameId]: {
          count: Math.max(0, (prev[gameId]?.count || 1) - 1),
          hasVoted: false,
        },
      }));
      setNotice(toEnglishMessage(err?.message || 'Vote could not be submitted.'));
    } finally {
      setVotingGameId('');
    }
  };

  return (
    <section className="flex-1 flex flex-col bg-surface relative overflow-hidden">
      <div className="absolute inset-0 pointer-events-none">
        <div className="absolute top-[-12%] left-[8%] w-[560px] h-[560px] bg-violet-500/10 rounded-full blur-3xl" />
        <div className="absolute bottom-[-22%] right-[8%] w-[520px] h-[520px] bg-cyan-500/10 rounded-full blur-3xl" />
      </div>

      <div className="relative z-10 px-6 md:px-8 pt-7 pb-4 border-b border-white/15 bg-[#0b1324]/62 backdrop-blur-xl">
        <div className="flex flex-col xl:flex-row xl:items-center xl:justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="w-14 h-14 rounded-2xl grid place-items-center bg-gradient-to-br from-violet-500 to-cyan-500 shadow-[0_14px_30px_rgba(34,211,238,0.22)]">
              <span className="material-symbols-outlined text-white text-3xl">sports_esports</span>
            </div>
            <div>
              <h1 className="text-2xl md:text-3xl font-black tracking-tight text-white">Game Hub</h1>
              <p className="text-slate-300 text-sm">Discover games, vote favorites, and jump into communities.</p>
            </div>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-2.5">
            <StatCard icon="stadia_controller" label="Games" value={String(games.length)} />
            <StatCard icon="thumb_up" label="Votes" value={String(Object.values(votes).reduce((acc, v) => acc + Number(v?.count || 0), 0))} />
            <StatCard icon="bolt" label="Status" value={loadingGames ? 'Loading' : (error ? 'Error' : 'Live')} />
            <StatCard icon="workspace_premium" label="Top" value={topVoted ? topVoted.title.slice(0, 12) : '-'} />
          </div>
        </div>

        <div className="mt-4 grid grid-cols-1 lg:grid-cols-[1fr_auto] gap-3">
          <div className="relative">
            <span className="material-symbols-outlined absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500 text-lg">search</span>
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by title, studio, genre or platform"
              className="w-full rounded-xl pl-10 pr-4 py-3 bg-[#0c1527]/65 border border-white/15 backdrop-blur-lg text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-violet-400/50"
            />
          </div>

          <button
            type="button"
            onClick={() => {
              fetchGames({ silent: true });
              fetchVotes();
            }}
            className="px-4 py-3 rounded-xl bg-[#0c1527]/65 border border-white/15 backdrop-blur-lg text-white text-xs font-bold uppercase tracking-[0.12em] hover:bg-white/10 transition-colors disabled:opacity-60"
            disabled={refreshing || loadingGames || loadingVotes}
          >
            {refreshing ? 'Refreshing...' : 'Refresh'}
          </button>
        </div>

        <div className="mt-3 flex flex-wrap gap-2">
          {categories.map((category) => (
            <button
              key={category}
              type="button"
              onClick={() => setActiveCategory(category)}
              className={`px-3.5 py-1.5 rounded-full border text-xs font-bold uppercase tracking-[0.11em] transition-all ${activeCategory === category
                ? 'bg-violet-500 text-white border-violet-400 shadow-[0_0_18px_rgba(168,85,247,0.35)]'
                : 'bg-[#0c1527]/65 text-slate-300 border-white/15 hover:bg-white/10'
              }`}
            >
              {getCategoryLabel(category)}
            </button>
          ))}
        </div>

        {notice && (
          <div className="mt-3 rounded-lg border border-amber-400/30 bg-amber-400/10 px-3 py-2 text-xs text-amber-200">
            {notice}
          </div>
        )}
        {error && (
          <div className="mt-3 rounded-lg border border-red-400/30 bg-red-500/10 px-3 py-2 text-xs text-red-200">
            {error}
          </div>
        )}
      </div>

      <div className="relative z-10 flex-1 overflow-y-auto px-6 md:px-8 pb-8 pt-4 custom-scrollbar">
        {loadingGames ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4 gap-4">
            {Array.from({ length: 8 }).map((_, idx) => (
              <div key={`skeleton-${idx}`} className="rounded-2xl border border-white/15 bg-[#0b1324]/62 h-[300px] animate-pulse backdrop-blur-xl" />
            ))}
          </div>
        ) : filteredGames.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4 gap-4">
            {filteredGames.map((game) => (
              <GameCard
                key={game.id}
                game={game}
                voteData={votes[game.id]}
                isVoting={votingGameId === game.id}
                onVote={handleVote}
                onNavigateToCommunity={onNavigateToClan}
              />
            ))}
          </div>
        ) : (
          <div className="h-[46vh] rounded-2xl border border-white/15 bg-[#0b1324]/62 backdrop-blur-xl grid place-items-center text-center px-6">
            <div>
              <span className="material-symbols-outlined text-5xl text-slate-500">search_off</span>
              <h3 className="text-xl font-black text-white mt-3">No games found</h3>
              <p className="text-slate-400 text-sm mt-1">Try another category or a broader search query.</p>
            </div>
          </div>
        )}
      </div>
    </section>
  );
};

export default GamesPanel;
