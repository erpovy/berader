import React from 'react';

const getActivityIcon = (activity = '') => {
    const lower = activity.toLowerCase();
    if (lower.startsWith('playing')) return 'sports_esports';
    if (lower.startsWith('listening')) return 'music_note';
    return 'bolt';
};

const MemberSidebar = ({ onlineUsers, currentUser, onUserClick }) => {
    const online = onlineUsers.filter((u) => (typeof u === 'string' ? true : u.isOnline));
    const offline = onlineUsers.filter((u) => (typeof u === 'string' ? false : !u.isOnline));

    return (
        <aside className="w-56 flex flex-col arc-panel border-r-0 border-y-0 shrink-0">
            <div className="h-14 px-4 flex items-center border-b arc-divider">
                <h3 className="text-[11px] font-bold text-slate-500 uppercase tracking-widest">Members - {onlineUsers.length}</h3>
            </div>

            <div className="flex-1 overflow-y-auto custom-scrollbar py-4 px-3 space-y-4">
                <div className="space-y-0.5">
                    {online.length > 0 && (
                        <p className="text-[10px] font-bold text-lime-400 uppercase tracking-widest px-2 pb-2">
                            Online - {online.length}
                        </p>
                    )}
                    {online.map((user, i) => {
                        const username = typeof user === 'string' ? user : user.username;
                        const isMe = currentUser?.username === username;
                        const initials = username ? username.slice(0, 2).toUpperCase() : '??';
                        const activity = typeof user === 'string' ? '' : (user.activity || '');

                        return (
                            <div
                                key={username || i}
                                onClick={() => onUserClick && onUserClick(user)}
                                title={activity || ''}
                                className="relative flex items-center gap-2.5 px-2 py-1.5 rounded-lg hover:bg-purple-500/10 cursor-pointer group transition-colors"
                            >
                                <div className="relative shrink-0">
                                    <div
                                        className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold ${
                                            isMe
                                                ? 'bg-purple-500/30 text-purple-300 border border-purple-500/40'
                                                : 'bg-white/10 text-slate-300 border border-white/10'
                                        }`}
                                    >
                                        {initials}
                                    </div>
                                    <span className="absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 bg-green-500 rounded-full border-2 border-[#10131c]" />
                                </div>
                                <div className="min-w-0">
                                    <span className={`text-sm truncate transition-colors flex items-center gap-1.5 ${isMe ? 'text-purple-300 font-semibold' : 'text-slate-400 group-hover:text-white'}`}>
                                        {username}
                                        {user.isPro && (
                                            <span className="material-symbols-outlined text-[14px] text-amber-500 drop-shadow-[0_0_8px_rgba(245,158,11,0.5)]" title="Berader Pro">star</span>
                                        )}
                                        {isMe && <span className="ml-1 text-[9px] font-bold text-slate-500">(you)</span>}
                                    </span>
                                    {activity && (
                                        <span className="mt-0.5 text-[10px] text-cyan-300/90 flex items-center gap-1 truncate">
                                            <span className="material-symbols-outlined text-[12px]">{getActivityIcon(activity)}</span>
                                            {activity}
                                        </span>
                                    )}
                                </div>
                                {activity && (
                                <div className="pointer-events-none absolute right-full top-1/2 mr-2 -translate-y-1/2 opacity-0 group-hover:opacity-100 transition-opacity z-20">
                                        <div className="whitespace-nowrap rounded-md border arc-divider bg-[#091224]/88 backdrop-blur-xl px-2 py-1 text-[10px] text-cyan-200 shadow-lg">
                                            {activity}
                                        </div>
                                    </div>
                                )}
                            </div>
                        );
                    })}
                </div>

                <div className="space-y-0.5 opacity-60">
                    {offline.length > 0 && (
                        <p className="text-[10px] font-bold text-slate-500 uppercase tracking-widest px-2 pb-2">
                            Offline - {offline.length}
                        </p>
                    )}
                    {offline.map((user, i) => {
                        const username = user.username;
                        const initials = username ? username.slice(0, 2).toUpperCase() : '??';
                        return (
                            <div
                                key={username || i}
                                onClick={() => onUserClick && onUserClick(user)}
                                className="flex items-center gap-2.5 px-2 py-1.5 rounded-lg hover:bg-purple-500/10 cursor-pointer group transition-colors"
                            >
                                <div className="relative shrink-0">
                                    <div className="w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold bg-white/5 text-slate-500 border border-white/5">
                                        {initials}
                                    </div>
                                </div>
                                <span className="text-sm truncate text-slate-500 group-hover:text-slate-300 flex items-center gap-1.5">
                                    {username}
                                    {user.isPro && (
                                        <span className="material-symbols-outlined text-[14px] text-amber-500/50" title="Berader Pro User">star</span>
                                    )}
                                </span>
                            </div>
                        );
                    })}
                </div>

                {onlineUsers.length === 0 && (
                    <div className="flex flex-col items-center justify-center h-24 text-slate-600 text-xs text-center px-4">
                        <span className="material-symbols-outlined text-3xl mb-2">group_off</span>
                        No one here yet
                    </div>
                )}
            </div>
        </aside>
    );
};

export default MemberSidebar;

