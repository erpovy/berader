import React, { useState, useRef, useCallback, useEffect } from 'react';
import CreateChannelModal from './CreateChannelModal';

const ChannelSidebar = ({ activeChannel, onChannelSelect, activeVoiceRoom, setActiveVoiceRoom, currentUser, apiUrl, token, onLogout: _onLogout, channels = [], activeClanObj, activeScreenShares: _activeScreenShares, setActiveScreenShares: _setActiveScreenShares }) => {
    const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
    const [width, setWidth] = useState(() => {
        const saved = localStorage.getItem('berader_sidebar_width');
        return saved ? parseInt(saved, 10) : 240;
    });
    const [isResizing, setIsResizing] = useState(false);
    const sidebarRef = useRef(null);

    const handleMouseDown = useCallback((e) => {
        e.preventDefault();
        setIsResizing(true);
    }, []);

    useEffect(() => {
        const handleMouseMove = (e) => {
            if (!isResizing || !sidebarRef.current) return;
            const rect = sidebarRef.current.getBoundingClientRect();
            const newWidth = e.clientX - rect.left;
            // Min width 180px, max width 480px
            if (newWidth >= 180 && newWidth <= 480) {
                setWidth(newWidth);
            }
        };

        const handleMouseUp = () => {
            setIsResizing(false);
            if (sidebarRef.current) {
                localStorage.setItem('berader_sidebar_width', sidebarRef.current.style.width.replace('px', ''));
            }
        };

        if (isResizing) {
            document.addEventListener('mousemove', handleMouseMove);
            document.addEventListener('mouseup', handleMouseUp);
        }

        return () => {
            document.removeEventListener('mousemove', handleMouseMove);
            document.removeEventListener('mouseup', handleMouseUp);
        };
    }, [isResizing]);

    const textChannels = channels.filter(c => c.type === 'text');

    const SUPERADMINS = ['darkovy', 'mchtter', 'alphawolf', 'darkfox'];
    const isSuperAdmin = currentUser && SUPERADMINS.includes(currentUser.username.toLowerCase());
    const isOwner = activeClanObj?.owner === currentUser?.username;
    const isSystemClan = activeClanObj?.id === 'berader' || activeClanObj?.owner === 'system';

    const canCreateChannel = isOwner || (isSystemClan && isSuperAdmin);

    return (
        <nav
            ref={sidebarRef}
            style={{ width: `${width}px` }}
            className={`flex flex-col arc-panel border-l-0 border-y-0 shrink-0 relative max-w-[82vw] sm:max-w-none ${isResizing ? 'select-none' : ''}`}
        >
            {/* Server name header */}
            <header className="px-4 py-3 flex flex-col justify-center border-b arc-divider cursor-pointer hover:bg-purple-500/5 transition-colors group relative">
                <div className="flex items-center justify-between">
                    <span className="font-bold text-white tracking-tight truncate">{activeClanObj?.name || 'Welcome'}</span>
                    <span className="material-symbols-outlined text-slate-500 group-hover:text-white transition-colors text-sm">expand_more</span>
                </div>
                {!isSystemClan && activeClanObj && (
                    <div className="text-[10px] text-slate-500 mt-0.5 flex items-center gap-1">
                        Clan ID: <span className="text-slate-300 font-mono bg-white/5 px-1 rounded select-all">{activeClanObj.id}</span>
                    </div>
                )}
            </header>

            {/* Channels */}
            <div className="flex-1 overflow-y-auto custom-scrollbar py-3 px-2 space-y-0.5 relative">
                <div className="flex items-center justify-between px-2 pt-2 pb-1">
                    <p className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">
                        Channels
                    </p>
                    {canCreateChannel && (
                        <button
                            onClick={() => setIsCreateModalOpen(true)}
                            className="text-slate-500 hover:text-white transition-colors"
                            title="Create Channel"
                        >
                            <span className="material-symbols-outlined text-sm">add</span>
                        </button>
                    )}
                </div>
                {textChannels.map((ch) => (
                    <button
                        key={ch.id}
                        onClick={() => onChannelSelect(ch.id)}
                        className={`w-full flex items-center gap-2 px-2 py-1.5 rounded-lg transition-all duration-150 group
                            ${activeChannel === ch.id
                        ? 'bg-purple-500/20 text-white border border-purple-500/35 backdrop-blur-xl'
                        : 'text-slate-400 hover:bg-white/10 hover:text-slate-200'
                            }`}
                    >
                        <span className={`material-symbols-outlined text-lg transition-colors
                            ${activeChannel === ch.id ? 'text-purple-300' : 'text-slate-500 group-hover:text-slate-300'}`}>
                            {ch.icon || 'tag'}
                        </span>
                        <span className="text-sm font-medium flex-1 truncate text-left">{ch.label}</span>
                        <button
                            type="button"
                            onClick={(e) => {
                                e.stopPropagation();
                                if (activeVoiceRoom?.id === ch.id) {
                                    setActiveVoiceRoom(null);
                                } else {
                                    setActiveVoiceRoom({ id: ch.id, label: ch.label, clanId: activeClanObj?.id });
                                }
                            }}
                            className={`mr-1 rounded-md px-1.5 py-1 transition-colors ${
                                activeVoiceRoom?.id === ch.id
                                    ? 'bg-cyan-500/20 text-cyan-300'
                                    : 'text-slate-500 hover:bg-white/10 hover:text-cyan-300'
                            }`}
                            title={activeVoiceRoom?.id === ch.id ? 'Leave Voice' : 'Join Voice'}
                        >
                            <span className="material-symbols-outlined text-[16px]">volume_up</span>
                        </button>
                        {ch.activeUserCount > 0 && (
                            <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded-full transition-colors
                                ${activeChannel === ch.id ? 'bg-purple-500/20 text-purple-300' : 'bg-white/10 text-slate-500 group-hover:bg-white/15 group-hover:text-slate-300'}`}>
                                {ch.activeUserCount}
                            </span>
                        )}
                    </button>
                ))}

                {textChannels.length === 0 && (
                    <div className="px-3 py-2 text-xs text-slate-500 italic">No text channels yet.</div>
                )}

            </div>

            {/* Resizer Handle */}
            <div
                className={`absolute top-0 right-0 w-1.5 h-full cursor-col-resize z-50 hover:bg-purple-500/50 transition-colors hidden md:block ${isResizing ? 'bg-purple-500' : 'bg-transparent'}`}
                onMouseDown={handleMouseDown}
            />

            {/* Create Channel Modal */}
            <CreateChannelModal
                isOpen={isCreateModalOpen}
                onClose={() => setIsCreateModalOpen(false)}
                apiUrl={apiUrl}
                token={token}
                clanId={activeClanObj?.id}
                currentUser={currentUser}
                channels={channels}
                onChannelCreated={() => {}}
            />
        </nav>
    );
};

export default ChannelSidebar;

