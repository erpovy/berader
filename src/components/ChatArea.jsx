import React, { useMemo, useState, useRef, useEffect } from 'react';
import { getUserAvatarColorClass, getUsernameColorClass } from '../utils/userColor';

const getInitials = (name = '') => name.slice(0, 2).toUpperCase() || '??';

const SUPERADMINS = ['darkovy', 'mchtter', 'alphawolf', 'darkfox'];

const formatDayLabel = (isoLike, fallbackId) => {
    if (!isoLike) return `Day #${Math.floor((fallbackId || 0) / 100)}`;
    const date = new Date(isoLike);
    if (Number.isNaN(date.getTime())) return `Day #${Math.floor((fallbackId || 0) / 100)}`;
    const today = new Date();
    const yesterday = new Date();
    yesterday.setDate(today.getDate() - 1);

    const isSame = (a, b) =>
        a.getFullYear() === b.getFullYear() &&
        a.getMonth() === b.getMonth() &&
        a.getDate() === b.getDate();

    if (isSame(date, today)) return 'Today';
    if (isSame(date, yesterday)) return 'Yesterday';
    return date.toLocaleDateString();
};

const ChatArea = ({
    activeChannelObj,
    activeChannel,
    messages,
    onSendMessage,
    onEditMessage,
    onDeleteMessage,
    currentUser,
    readUntilId = 0,
    externalSearchQuery = '',
}) => {
    const [inputValue, setInputValue] = useState('');
    const [searchQuery, setSearchQuery] = useState('');
    const [editingId, setEditingId] = useState(null);
    const [editValue, setEditValue] = useState('');
    const [savingEdit, setSavingEdit] = useState(false);
    const [sendError, setSendError] = useState('');
    const scrollRef = useRef(null);
    const meta = activeChannelObj || { label: activeChannel, icon: 'tag', desc: 'User created text channel' };

    const isSuperAdmin = currentUser && SUPERADMINS.includes(currentUser.username.toLowerCase());
    const isReadOnly = meta.createdBy === 'system' && !isSuperAdmin;

    const filteredMessages = useMemo(() => {
        const q = searchQuery.trim().toLowerCase();
        if (!q) return messages;
        return messages.filter((m) =>
            String(m.content || '').toLowerCase().includes(q) ||
            String(m.user || '').toLowerCase().includes(q)
        );
    }, [messages, searchQuery]);

    useEffect(() => {
        if (scrollRef.current) {
            scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
        }
    }, [filteredMessages, activeChannel]);

    useEffect(() => {
        const next = externalSearchQuery || '';
        setSearchQuery(next);
    }, [externalSearchQuery, activeChannel]);

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (!inputValue.trim()) return;
        setSendError('');
        try {
            await onSendMessage(inputValue);
            setInputValue('');
        } catch (err) {
            setSendError(err?.message || 'Message could not be sent.');
        }
    };

    const handleKeyDown = async (e) => {
        if (e.key === 'Enter' && !e.shiftKey) {
            await handleSubmit(e);
        }
    };

    const startEdit = (msg) => {
        setEditingId(msg.id);
        setEditValue(msg.content || '');
    };

    const cancelEdit = () => {
        setEditingId(null);
        setEditValue('');
    };

    const submitEdit = async () => {
        if (!editingId || !editValue.trim()) return;
        setSavingEdit(true);
        try {
            await onEditMessage(editingId, editValue.trim());
            cancelEdit();
        } catch (err) {
            alert(err?.message || 'Failed to update message.');
        } finally {
            setSavingEdit(false);
        }
    };

    let lastDayLabel = '';
    let unreadLineRendered = false;

    return (
        <main className="flex-1 flex flex-col min-w-0 relative">
            <header className="h-14 px-4 flex items-center justify-between border-b arc-divider arc-panel-soft shrink-0 gap-3">
                <div className="flex items-center gap-3 min-w-0">
                    <div className="p-1.5 rounded-lg bg-purple-500/15 shrink-0 border border-purple-500/30">
                        <span className="material-symbols-outlined text-purple-300 text-lg">{meta.icon}</span>
                    </div>
                    <div className="flex flex-col justify-center min-w-0">
                        <div className="flex items-center gap-1.5 leading-tight">
                            <span className="text-slate-500 text-sm italic">#</span>
                            <h2 className="font-bold text-white text-sm tracking-tight truncate">{meta.label}</h2>
                        </div>
                        <div className="flex items-center gap-2 mt-0.5">
                            <p className="text-[9px] text-slate-500 font-mono bg-white/5 px-1 rounded uppercase">{activeChannel}</p>
                            <span className="w-1 h-1 bg-white/10 rounded-full" />
                            <p className="text-[10px] text-slate-500 truncate max-w-[200px]">{meta.desc}</p>
                        </div>
                    </div>
                </div>

                <p className="text-xs text-slate-500 whitespace-nowrap shrink-0">
                    {searchQuery.trim() ? `${filteredMessages.length} results` : `${messages.length} messages`}
                </p>
            </header>

            <div ref={scrollRef} className="flex-1 overflow-y-auto custom-scrollbar px-4 py-6 space-y-1 bg-[#040811]/35">
                <div className="mb-8 pb-6 border-b arc-divider">
                    <div className="w-14 h-14 rounded-2xl bg-purple-500/20 border border-purple-500/40 flex items-center justify-center mb-3 shadow-glow backdrop-blur-lg">
                        <span className="material-symbols-outlined text-purple-300 text-2xl">{meta.icon}</span>
                    </div>
                    <h1 className="text-2xl font-bold text-white mb-1">Welcome to #{meta.label}</h1>
                    <div className="flex items-center gap-2 text-sm text-slate-400">
                        <span className="font-mono bg-white/10 px-1.5 py-0.5 rounded text-xs text-slate-400">{activeChannel}</span>
                        <span>•</span>
                        <p>{meta.desc}. Be respectful and have fun.</p>
                    </div>
                </div>

                {filteredMessages.map((msg, idx) => {
                    const isMe = msg.user === currentUser?.username;
                    const prevMsg = filteredMessages[idx - 1];
                    const isGrouped = prevMsg && prevMsg.user === msg.user;
                    const avatarColorClass = getUserAvatarColorClass(msg.user);
                    const usernameColorClass = getUsernameColorClass(msg.user);
                    const dayLabel = formatDayLabel(msg.createdAt, msg.id);
                    const showDayDivider = dayLabel !== lastDayLabel;
                    if (showDayDivider) lastDayLabel = dayLabel;

                    const canManage = isMe || isSuperAdmin;
                    const showUnreadLine = !unreadLineRendered && msg.id > readUntilId;
                    if (showUnreadLine) unreadLineRendered = true;

                    return (
                        <React.Fragment key={msg.id}>
                            {showDayDivider && (
                                <div className="flex items-center gap-3 py-2">
                                    <div className="h-px flex-1 bg-white/10" />
                                    <span className="text-[10px] uppercase tracking-wider text-slate-500 font-semibold">{dayLabel}</span>
                                    <div className="h-px flex-1 bg-white/10" />
                                </div>
                            )}
                            {showUnreadLine && (
                                <div className="flex items-center gap-3 py-1">
                                    <div className="h-px flex-1 bg-purple-500/40" />
                                    <span className="text-[10px] uppercase tracking-wider text-purple-400 font-bold">Unread</span>
                                    <div className="h-px flex-1 bg-purple-500/40" />
                                </div>
                            )}
                            <div
                                className={`group flex items-start gap-3 px-2 py-1 rounded-lg hover:bg-white/[0.05] transition-colors msg-enter ${isGrouped ? 'mt-0.5' : 'mt-3'
                                    }`}
                            >
                                {isGrouped ? (
                                    <div className="w-10 shrink-0 flex items-center justify-center">
                                        <span className="text-[10px] text-slate-600 opacity-0 group-hover:opacity-100 transition-opacity font-mono">
                                            {msg.time}
                                        </span>
                                    </div>
                                ) : (
                                    <div className={`w-10 h-10 rounded-full border border-white/20 bg-[#091123]/75 backdrop-blur-md flex items-center justify-center text-xs font-bold shrink-0 mt-0.5 ${avatarColorClass}`}>
                                        {getInitials(msg.user)}
                                    </div>
                                )}

                                <div className="flex-1 min-w-0">
                                    {!isGrouped && (
                                        <div className="flex items-baseline gap-2 mb-0.5">
                                            <span className={`text-sm font-semibold flex items-center gap-1 ${usernameColorClass}`}>
                                                {msg.user}
                                                {msg.isPro && (
                                                    <span className="material-symbols-outlined text-[14px] text-amber-500" title="Berader Pro">star</span>
                                                )}
                                            </span>
                                            <span className="text-[10px] text-slate-600 font-medium">{msg.time}</span>
                                            {msg.editedAt && <span className="text-[10px] text-slate-500 italic">(edited)</span>}
                                        </div>
                                    )}

                                    {editingId === msg.id ? (
                                        <div className="flex items-center gap-2">
                                            <input
                                                type="text"
                                                value={editValue}
                                                onChange={(e) => setEditValue(e.target.value)}
                                                className="flex-1 bg-black/30 border border-white/10 rounded-lg px-2 py-1 text-sm text-white"
                                            />
                                            <button
                                                type="button"
                                                onClick={submitEdit}
                                                disabled={savingEdit || !editValue.trim()}
                                            className="px-2 py-1 rounded bg-purple-500 text-white text-xs font-bold disabled:opacity-50"
                                        >
                                                Save
                                            </button>
                                            <button type="button" onClick={cancelEdit} className="px-2 py-1 rounded bg-white/10 text-slate-300 text-xs font-bold">
                                                Cancel
                                            </button>
                                        </div>
                                    ) : (
                                        <p className="text-slate-200 text-sm leading-relaxed break-words">{msg.content}</p>
                                    )}
                                </div>

                                {canManage && editingId !== msg.id && (
                                    <div className="opacity-0 group-hover:opacity-100 transition-opacity flex items-center gap-1">
                                        <button
                                            type="button"
                                            onClick={() => startEdit(msg)}
                                            className="p-1 rounded hover:bg-white/10 text-slate-400 hover:text-white"
                                            title="Edit"
                                        >
                                            <span className="material-symbols-outlined text-base">edit</span>
                                        </button>
                                        <button
                                            type="button"
                                            onClick={async () => {
                                                try {
                                                    await onDeleteMessage(msg.id);
                                                } catch (err) {
                                                    alert(err?.message || 'Failed to delete message.');
                                                }
                                            }}
                                            className="p-1 rounded hover:bg-red-500/15 text-slate-400 hover:text-red-400"
                                            title="Delete"
                                        >
                                            <span className="material-symbols-outlined text-base">delete</span>
                                        </button>
                                    </div>
                                )}
                            </div>
                        </React.Fragment>
                    );
                })}

                {filteredMessages.length === 0 && (
                    <div className="flex flex-col items-center justify-center h-40 text-slate-600 text-sm text-center">
                        <span className="material-symbols-outlined text-4xl mb-3">forum</span>
                        <p>No messages found.</p>
                    </div>
                )}
            </div>

            <div className="px-4 pb-6 shrink-0">
                {isReadOnly ? (
                    <div className="flex items-center justify-center p-3 arc-panel-soft rounded-xl text-slate-500 text-sm">
                        <span className="material-symbols-outlined text-base mr-2">lock</span>
                        This channel is read-only.
                    </div>
                ) : (
                    <form
                        onSubmit={handleSubmit}
                        className="flex items-center gap-2 arc-panel rounded-xl px-3 py-2 shadow-[0_8px_22px_rgba(0,0,0,0.35)]"
                    >
                        <input
                            type="text"
                            value={inputValue}
                            onChange={(e) => setInputValue(e.target.value)}
                            onKeyDown={handleKeyDown}
                            placeholder={`Message #${meta.label}`}
                        className="flex-1 bg-transparent border-none outline-none text-white text-sm placeholder:text-slate-500 py-1.5 font-medium"
                        />
                        <button
                            type="submit"
                            disabled={!inputValue.trim()}
                            className="ml-1 p-1.5 rounded-lg transition-all disabled:text-slate-600 disabled:cursor-not-allowed enabled:text-purple-300 enabled:hover:bg-purple-500/20"
                        >
                            <span className="material-symbols-outlined text-xl">send</span>
                        </button>
                    </form>
                )}
                {sendError && (
                    <div className="mt-2 rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2 text-xs text-red-300">
                        {sendError}
                    </div>
                )}
            </div>
        </main>
    );
};

export default ChatArea;


