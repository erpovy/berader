import React from 'react';

const SUPERADMINS = ['darkovy', 'mchtter', 'alphawolf', 'darkfox'];

const ServerSidebar = ({ activeClan, activeClanObj, onClanSelect, currentUser, onAdminClick, onClanSettingsClick, onHomeClick, clans = [], totalUnreadDMs = 0 }) => {

    const isOwner = activeClanObj && currentUser && activeClanObj.owner === currentUser.username;
    const permissionKey = String(currentUser?.username || '').toLowerCase();
    const memberPerms = permissionKey && activeClanObj?.permissions
        ? activeClanObj.permissions[permissionKey]
        : null;
    const canOpenClanSettings = !!(
        isOwner ||
        (currentUser && SUPERADMINS.includes(currentUser.username.toLowerCase())) ||
        memberPerms?.canKickUsers ||
        memberPerms?.canMuteUsers ||
        memberPerms?.canManageChannelGroups ||
        memberPerms?.canCreateChannel
    );

    return (
        <aside className="w-[72px] flex flex-col items-center py-4 gap-2 arc-panel border-l-0 border-y-0 shrink-0">
            {/* Logo */}
            <button
                onClick={onHomeClick}
                title="Return to Welcome Screen"
                className="w-10 h-10 mb-2 arc-icon-chip hover:bg-purple-500/35 transition-colors"
            >
                <span className="material-symbols-outlined text-xl">pets</span>
            </button>

            {/* Discover */}
            <button
                onClick={() => onClanSelect('discover')}
                title="Discover Clans"
                className={`group relative w-12 h-12 mb-2 rounded-2xl flex items-center justify-center transition-all duration-200
                    ${activeClan === 'discover'
                        ? 'bg-cyan-500 text-slate-950 rounded-xl'
                        : 'bg-white/10 text-slate-400 hover:bg-cyan-500/20 hover:text-cyan-300 hover:rounded-xl'
                    }`}
            >
                <span className="material-symbols-outlined text-xl">explore</span>
                {activeClan === 'discover' && (
                    <span className="absolute -left-1 top-1/2 -translate-y-1/2 w-1 h-6 bg-cyan-400 rounded-r-full" />
                )}
            </button>

            {/* Games */}
            <button
                onClick={() => onClanSelect('games')}
                title="Berader Games"
                className={`group relative w-12 h-12 mb-2 rounded-2xl flex items-center justify-center transition-all duration-200
                    ${activeClan === 'games'
                        ? 'bg-amber-500 text-white rounded-xl'
                        : 'bg-white/10 text-slate-400 hover:bg-purple-500/20 hover:text-purple-300 hover:rounded-xl'
                    }`}
            >
                <span className="material-symbols-outlined text-xl">stadia_controller</span>
                {activeClan === 'games' && (
                    <span className="absolute -left-1 top-1/2 -translate-y-1/2 w-1 h-6 bg-amber-500 rounded-r-full" />
                )}
            </button>

            {/* Speed Test */}
            <button
                onClick={() => onClanSelect('speedtest')}
                title="Internet Speed Test"
                className={`group relative w-12 h-12 mb-2 rounded-2xl flex items-center justify-center transition-all duration-200
                    ${activeClan === 'speedtest'
                        ? 'bg-cyan-500 text-slate-950 rounded-xl'
                        : 'bg-white/10 text-slate-400 hover:bg-cyan-500/20 hover:text-cyan-300 hover:rounded-xl'
                    }`}
            >
                <span className="material-symbols-outlined text-xl">speed</span>
                {activeClan === 'speedtest' && (
                    <span className="absolute -left-1 top-1/2 -translate-y-1/2 w-1 h-6 bg-cyan-400 rounded-r-full" />
                )}
            </button>

            {/* Create / Join Clan */}
            <button
                onClick={() => onClanSelect('')}
                title="Create / Join Clan"
                className={`group relative w-12 h-12 mb-2 rounded-2xl flex items-center justify-center transition-all duration-200
                    ${activeClan === ''
                        ? 'bg-lime-500 text-slate-950 rounded-xl'
                        : 'bg-white/10 text-slate-400 hover:bg-lime-500/20 hover:text-lime-300 hover:rounded-xl'
                    }`}
            >
                <span className="material-symbols-outlined text-xl">add</span>
                {activeClan === '' && (
                    <span className="absolute -left-1 top-1/2 -translate-y-1/2 w-1 h-6 bg-lime-400 rounded-r-full" />
                )}
            </button>

            <div className="w-8 h-px bg-purple-500/20 mb-2" />


            {/* DMs */}
            <button
                onClick={() => onClanSelect('dms')}
                title="Direct Messages"
                className={`group relative w-12 h-12 mb-2 rounded-2xl flex items-center justify-center transition-all duration-200
                    ${activeClan === 'dms'
                        ? 'bg-cyan-500 text-slate-950 rounded-xl'
                        : 'bg-white/10 text-slate-400 hover:bg-cyan-500/20 hover:text-cyan-300 hover:rounded-xl'
                    }`}
            >
                <span className="material-symbols-outlined text-xl">chat_bubble</span>
                {totalUnreadDMs > 0 && (
                    <span className="absolute -top-1 -right-1 flex h-4 w-4">
                        <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75"></span>
                        <span className="relative inline-flex rounded-full h-4 w-4 bg-red-500 border border-[#10131c] items-center justify-center text-[9px] font-bold text-white leading-none">
                            {totalUnreadDMs > 9 ? '9+' : totalUnreadDMs}
                        </span>
                    </span>
                )}
                {activeClan === 'dms' && (
                    <span className="absolute -left-1 top-1/2 -translate-y-1/2 w-1 h-6 bg-cyan-400 rounded-r-full" />
                )}
            </button>

            {clans.map((clan) => (
                <button
                    key={clan.id}
                    onClick={() => onClanSelect(clan.id)}
                    title={clan.name}
                    className={`group relative w-12 h-12 rounded-2xl flex items-center justify-center transition-all duration-200
                        ${activeClan === clan.id
                            ? 'bg-purple-500 text-white rounded-xl'
                            : 'bg-white/10 text-slate-400 hover:bg-purple-500/20 hover:text-purple-300 hover:rounded-xl'
                        }`}
                >
                    <span className="material-symbols-outlined text-xl">{clan.icon || 'shield'}</span>
                    {/* Active pill indicator */}
                    {activeClan === clan.id && (
                        <span className="absolute -left-1 top-1/2 -translate-y-1/2 w-1 h-6 bg-purple-400 rounded-r-full" />
                    )}
                </button>
            ))}

            <div className="mt-auto flex flex-col gap-2">
                {currentUser && SUPERADMINS.includes(currentUser.username.toLowerCase()) && (
                    <button
                        onClick={onAdminClick}
                        title="Superadmin Panel"
                        className="w-12 h-12 mb-1 rounded-2xl flex items-center justify-center bg-red-500/10 text-red-400 hover:bg-red-500 hover:text-white hover:rounded-xl transition-all duration-200"
                    >
                        <span className="material-symbols-outlined text-xl">admin_panel_settings</span>
                    </button>
                )}

                {canOpenClanSettings && (
                    <button
                        onClick={onClanSettingsClick}
                        title="Clan Settings"
                        className="w-12 h-12 rounded-2xl flex items-center justify-center bg-purple-500/10 text-purple-400 hover:bg-purple-500 hover:text-white hover:rounded-xl transition-all duration-200"
                    >
                        <span className="material-symbols-outlined text-xl">admin_panel_settings</span>
                    </button>
                )}
            </div>
        </aside>
    );
};

export default ServerSidebar;


