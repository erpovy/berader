import React, { useEffect, useMemo, useRef, useState } from 'react';
import CreateChannelModal from './CreateChannelModal';
import { containsDisallowedText } from '../utils/moderation';
import { getUsernameColorClass } from '../utils/userColor';

const SUPERADMINS = ['darkovy', 'mchtter', 'alphawolf', 'darkfox'];
const CLAN_SLOGANS = [
  'Forge your legend, one match at a time.',
  'Play fearless, rise relentless.',
  'No excuses, only comebacks.',
  'Great squads are built under pressure.',
  'Every round is a chance to rewrite history.',
  'Discipline wins when talent gets tired.',
  'You were not made for easy lobbies.',
  'Victory starts with one brave push.',
  'Own the objective, own the night.',
  'We do not queue to participate, we queue to dominate.',
  'Sharpen your aim, sharpen your mind.',
  'The grind remembers who stayed.',
  'Play smart, strike hard, finish clean.',
  'Champions are calm in chaos.',
  'Your next game can change everything.',
  'Commit to the play, trust the team.',
  'Pressure creates power players.',
  'Outthink. Outplay. Outlast.',
  'No tilt, just tactics.',
  'Turn setbacks into skill points.',
  'Every respawn is a new opportunity.',
  'Energy up, excuses down.',
  'Play with purpose, not panic.',
  'Leave no round unfinished.',
  'Train today, carry tomorrow.',
  'Legends are consistent, not lucky.',
  'Push limits, not blame.',
  'When it gets hard, level up.',
  'The scoreboard rewards courage.',
  'Your team needs your best right now.',
  'Stay focused and make the clutch happen.',
  'Small improvements create huge win streaks.',
  'Win the mind game, then win the map.',
  'One coordinated move beats ten random plays.',
  'Keep your cool and take control.',
  'Master the basics, break the meta.',
  'No fear in voice, no doubt in aim.',
  'Play to improve, improve to win.',
  'Every callout can save a round.',
  'Make your mechanics match your ambition.',
  'Stay sharp when others slow down.',
  'Your consistency is your superpower.',
  'Earn respect in every engagement.',
  'Read the fight, lead the fight.',
  'A strong mindset is broken-proof armor.',
  'Build momentum, then never let go.',
  'Trust your reps, trust your instincts.',
  'The hardest lobby builds the best player.',
  'Clutch is a habit, not an accident.',
  'Keep pressure high and mistakes low.',
  'Focus beats noise every single time.',
  'Turn communication into domination.',
  'Play cleaner than yesterday.',
  'Lock in and let skill speak.',
  'Be the reason your squad believes.',
  'No autopilot, only intent.',
  'Stack wins with discipline.',
  'Fearless entries create winning rounds.',
  'Your next decision is the biggest one.',
  'Defend together, attack together, win together.',
  'Good teams react. Great teams predict.',
  'Stay patient, strike perfect.',
  'Outwork your rank.',
  'Your ceiling rises with every session.',
  'Progress is the real MVP.',
  'Bring confidence, bring composure.',
  'The map favors the prepared.',
  'When in doubt, trust the plan.',
  'Keep comms clear and aim cleaner.',
  'Winning starts before the first shot.',
  'Hard practice, easy clutch.',
  'Play the long game, claim the short rounds.',
  'Peak under pressure and punish hesitation.',
  'Make every duel count.',
  'Consistency turns players into monsters.',
  'Calm hands, deadly outcomes.',
  'Compete with hunger, finish with class.',
  'Be loud in results, quiet in excuses.',
  'Push with precision, not chaos.',
  'Read rotations and break defenses.',
  'The comeback begins with one confident play.',
  'You are one play away from momentum.',
  'Stay united, stay dangerous.',
  'Own your role and elevate the squad.',
  'Your growth is visible every match.',
  'Play with honor, win with fire.',
  'A clear head wins tight games.',
  'Apply pressure until the round breaks.',
  'Great mechanics deserve great decisions.',
  'No luck required when fundamentals are sharp.',
  'Take space, take control, take victory.',
  'Hustle in silence, top frag in public.',
  'Mistakes are data, not destiny.',
  'The best players keep learning.',
  'Start strong, adapt faster, finish harder.',
  'Stay brave when the score gets close.',
  'Win your duel, then win the map.',
  'Momentum belongs to the prepared team.',
  'Play bold, think deeper, execute cleaner.',
  'Rise together and make the lobby remember.'
];

const pickClanSlogan = (clanKey) => {
  const key = String(clanKey || 'berader-default');
  let hash = 0;
  for (let i = 0; i < key.length; i += 1) {
    hash = ((hash << 5) - hash + key.charCodeAt(i)) | 0;
  }
  const idx = Math.abs(hash) % CLAN_SLOGANS.length;
  return CLAN_SLOGANS[idx];
};

const sortUsersByPresence = (a, b) => {
  const aOnline = !!a?.isOnline;
  const bOnline = !!b?.isOnline;
  if (aOnline !== bOnline) return aOnline ? -1 : 1;
  return String(a?.username || '').localeCompare(String(b?.username || ''), 'tr');
};

const ClanHome = ({
  currentUser,
  activeClanObj,
  channels = [],
  onlineUsers = [],
  onUserClick,
  onChannelSelect: _onChannelSelect,
  activeVoiceRoom,
  setActiveVoiceRoom,
  apiUrl,
  token
}) => {
  const [isCreateChannelModalOpen, setIsCreateChannelModalOpen] = useState(false);
  const [selectedChannelId, setSelectedChannelId] = useState('');
  const [messages, setMessages] = useState([]);
  const [lobbyText, setLobbyText] = useState('');
  const [lobbyError, setLobbyError] = useState('');
  const [voiceMembers, setVoiceMembers] = useState([]);
  const [localSpeaking, setLocalSpeaking] = useState(false);
  const [contextMenu, setContextMenu] = useState({ open: false, x: 0, y: 0, user: null });
  const [actionNotice, setActionNotice] = useState('');
  const [actionError, setActionError] = useState('');
  const lobbyMessagesRef = useRef(null);
  const [textPaneRatio, setTextPaneRatio] = useState(62);
  const [isResizingLayout, setIsResizingLayout] = useState(false);
  const splitLayoutRef = useRef(null);

  const textChannels = useMemo(() => channels.filter((c) => c.type === 'text'), [channels]);
  const channelUsers = useMemo(() => {
    const map = new Map();
    if (Array.isArray(onlineUsers) && onlineUsers.length > 0) {
      onlineUsers.forEach((u) => {
        const username = typeof u === 'string' ? u : u?.username;
        if (!username) return;
        const isOnline = typeof u === 'string' ? true : !!u.isOnline;
        const activity = typeof u === 'string' ? '' : String(u?.activity || '');
        map.set(username, { username, isOnline, activity });
      });
    } else {
      messages.forEach((m) => {
        if (!m?.user) return;
        if (!map.has(m.user)) map.set(m.user, { username: m.user, isOnline: false, activity: '' });
      });
    }
    return Array.from(map.values()).sort((a, b) => a.username.localeCompare(b.username, 'tr'));
  }, [onlineUsers, messages]);
  const selectedChannel = useMemo(
    () => textChannels.find((c) => c.id === selectedChannelId) || textChannels[0] || null,
    [textChannels, selectedChannelId]
  );
  const rawChannelGroups = useMemo(() => {
    const all = activeClanObj?.channelGroups;
    if (!all || !selectedChannel?.id) return [];
    return Array.isArray(all[selectedChannel.id]) ? all[selectedChannel.id] : [];
  }, [activeClanObj?.channelGroups, selectedChannel?.id]);
  const channelGroups = useMemo(() => {
    const byUsername = new Map(channelUsers.map((u) => [String(u.username || '').toLowerCase(), u]));
    return rawChannelGroups.map((group) => {
      const members = Array.isArray(group.members) ? group.members : [];
      const resolved = members
        .map((name) => byUsername.get(String(name || '').toLowerCase()))
        .filter(Boolean);
      return {
        id: group.id,
        name: group.name,
        users: resolved.sort(sortUsersByPresence)
      };
    }).filter((g) => g.name && g.users.length > 0);
  }, [rawChannelGroups, channelUsers]);
  const groupedUserKeys = useMemo(() => {
    const set = new Set();
    channelGroups.forEach((g) => g.users.forEach((u) => set.add(String(u.username || '').toLowerCase())));
    return set;
  }, [channelGroups]);
  const ungroupedUsers = useMemo(
    () =>
      channelUsers
        .filter((u) => !groupedUserKeys.has(String(u.username || '').toLowerCase()))
        .sort(sortUsersByPresence),
    [channelUsers, groupedUserKeys]
  );
  const totalMembers = useMemo(() => {
    const fromClan = Array.isArray(activeClanObj?.members) ? activeClanObj.members.length : 0;
    if (fromClan > 0) return fromClan;
    return Array.isArray(onlineUsers) ? onlineUsers.length : 0;
  }, [activeClanObj, onlineUsers]);
  const onlineCount = useMemo(() => {
    if (!Array.isArray(onlineUsers)) return 0;
    return onlineUsers.filter((u) => (typeof u === 'object' ? !!u.isOnline : true)).length;
  }, [onlineUsers]);
  const clanTitle = useMemo(
    () => String(activeClanObj?.name || 'Social Grid').toUpperCase(),
    [activeClanObj?.name]
  );
  const clanSlogan = useMemo(
    () => pickClanSlogan(activeClanObj?.id || activeClanObj?.name || 'berader-default'),
    [activeClanObj?.id, activeClanObj?.name]
  );
  const voiceRoomId = activeVoiceRoom?.id || selectedChannel?.id || '';

  const isSuperAdmin = currentUser && SUPERADMINS.includes(currentUser.username.toLowerCase());
  const isOwner = activeClanObj?.owner === currentUser?.username;
  const isSystemClan = activeClanObj?.id === 'berader' || activeClanObj?.owner === 'system';
  const clanPerms = useMemo(() => {
    const key = String(currentUser?.username || '').toLowerCase();
    if (!key) return {};
    return activeClanObj?.permissions?.[key] || {};
  }, [activeClanObj?.permissions, currentUser?.username]);
  const canCreateChannel = isOwner || (isSystemClan && isSuperAdmin) || !!clanPerms.canCreateChannel;
  const canKickUsers = isOwner || (isSystemClan && isSuperAdmin) || !!clanPerms.canKickUsers;
  const canMuteUsers = isOwner || (isSystemClan && isSuperAdmin) || !!clanPerms.canMuteUsers;
  const canManageChannelGroups = isOwner || (isSystemClan && isSuperAdmin) || !!clanPerms.canManageChannelGroups;
  const canModerateUsers = canKickUsers || canMuteUsers || canManageChannelGroups;

  useEffect(() => {
    if (!selectedChannel && textChannels.length > 0) {
      setSelectedChannelId(textChannels[0].id);
      return;
    }
    if (selectedChannel && !textChannels.some((c) => c.id === selectedChannel.id)) {
      setSelectedChannelId(textChannels[0]?.id || '');
    }
  }, [selectedChannel, textChannels]);

  useEffect(() => {
    if (!selectedChannel?.id || apiUrl == null) return;
    let disposed = false;
    let intervalId = null;

    const loadMessages = async () => {
      try {
        const res = await fetch(`${apiUrl}/api/messages?since=0&channelId=${encodeURIComponent(selectedChannel.id)}`, {
          headers: token ? { 'x-token': token } : {}
        });
        if (!res.ok) return;
        const data = await res.json();
        if (!disposed && Array.isArray(data)) {
          setMessages(data.slice(-30));
        }
      } catch (_) {}
    };

    loadMessages();
    intervalId = setInterval(loadMessages, 3500);
    return () => {
      disposed = true;
      if (intervalId) clearInterval(intervalId);
    };
  }, [selectedChannel?.id, apiUrl, token]);

  useEffect(() => {
    if (!lobbyMessagesRef.current) return;
    lobbyMessagesRef.current.scrollTop = lobbyMessagesRef.current.scrollHeight;
  }, [messages, selectedChannel?.id]);

  useEffect(() => {
    if (!voiceRoomId || apiUrl == null) {
      setVoiceMembers([]);
      return;
    }
    let disposed = false;
    let intervalId = null;

    const loadVoiceMembers = async () => {
      try {
        const res = await fetch(`${apiUrl}/api/voice?roomId=${encodeURIComponent(voiceRoomId)}`);
        if (!res.ok) return;
        const data = await res.json();
        if (!disposed && Array.isArray(data)) {
          setVoiceMembers(data);
        }
      } catch (_) {}
    };

    loadVoiceMembers();
    intervalId = setInterval(loadVoiceMembers, 2200);
    return () => {
      disposed = true;
      if (intervalId) clearInterval(intervalId);
    };
  }, [voiceRoomId, apiUrl]);

  useEffect(() => {
    const handleSpeaking = (event) => {
      setLocalSpeaking(!!event?.detail?.speaking);
    };
    window.addEventListener('berader:voice-speaking', handleSpeaking);
    return () => {
      window.removeEventListener('berader:voice-speaking', handleSpeaking);
    };
  }, []);

  const sendLobbyMessage = async () => {
    const content = lobbyText.trim();
    if (!content || !selectedChannel?.id || !token) return;
    setLobbyError('');
    if (containsDisallowedText(content)) {
      setLobbyError('Message is not allowed by community rules.');
      return;
    }
    try {
      const res = await fetch(`${apiUrl}/api/messages`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-token': token
        },
        body: JSON.stringify({ content, channelId: selectedChannel.id })
      });
      const data = await res.json();
      if (data?.ok) {
        setLobbyText('');
        setMessages((prev) => [...prev.slice(-29), data.message]);
      } else if (data?.message) {
        setLobbyError(data.message);
      }
    } catch (_) {}
  };

  const isInVoice = !!selectedChannel && activeVoiceRoom?.id === selectedChannel.id;

  useEffect(() => {
    if (!isResizingLayout) return undefined;

    const onPointerMove = (event) => {
      const container = splitLayoutRef.current;
      if (!container) return;
      const rect = container.getBoundingClientRect();
      if (!rect.width) return;
      const clientX =
        event.touches && event.touches.length > 0 ? event.touches[0].clientX : event.clientX;
      let next = ((clientX - rect.left) / rect.width) * 100;
      next = Math.max(42, Math.min(78, next));
      setTextPaneRatio(next);
      if (event.cancelable) event.preventDefault();
    };

    const onPointerUp = () => {
      setIsResizingLayout(false);
    };

    const prevCursor = document.body.style.cursor;
    const prevUserSelect = document.body.style.userSelect;
    document.body.style.cursor = 'col-resize';
    document.body.style.userSelect = 'none';

    window.addEventListener('mousemove', onPointerMove);
    window.addEventListener('mouseup', onPointerUp);
    window.addEventListener('touchmove', onPointerMove, { passive: false });
    window.addEventListener('touchend', onPointerUp);

    return () => {
      document.body.style.cursor = prevCursor;
      document.body.style.userSelect = prevUserSelect;
      window.removeEventListener('mousemove', onPointerMove);
      window.removeEventListener('mouseup', onPointerUp);
      window.removeEventListener('touchmove', onPointerMove);
      window.removeEventListener('touchend', onPointerUp);
    };
  }, [isResizingLayout]);

  useEffect(() => {
    if (!contextMenu.open) return;
    const close = () => setContextMenu({ open: false, x: 0, y: 0, user: null });
    window.addEventListener('click', close);
    window.addEventListener('blur', close);
    window.addEventListener('scroll', close, true);
    return () => {
      window.removeEventListener('click', close);
      window.removeEventListener('blur', close);
      window.removeEventListener('scroll', close, true);
    };
  }, [contextMenu.open]);

  const openUserContextMenu = (event, userObj) => {
    if (!userObj?.username) return;
    const targetLower = String(userObj.username || '').toLowerCase();
    if (targetLower === String(currentUser?.username || '').toLowerCase()) return;
    if (targetLower === String(activeClanObj?.owner || '').toLowerCase()) return;
    event.preventDefault();
    setContextMenu({
      open: true,
      x: event.clientX,
      y: event.clientY,
      user: userObj
    });
  };
  const openUserContextMenuByMouse = (event, userObj) => {
    if (event.button !== 2) return;
    openUserContextMenu(event, userObj);
  };

  const runModerationAction = async (action) => {
    const targetUser = contextMenu.user?.username;
    if (!targetUser || !apiUrl || !token || !activeClanObj?.id) return;
    setActionError('');
    setActionNotice('');
    try {
      if (action.type === 'kick') {
        const res = await fetch(`${apiUrl}/api/clans/${activeClanObj.id}/members/${encodeURIComponent(targetUser)}/kick`, {
          method: 'POST',
          headers: { 'x-token': token }
        });
        const data = await res.json();
        if (!res.ok || !data?.success) throw new Error(data?.message || 'Kick failed.');
        setActionNotice(`${targetUser} was kicked from clan.`);
      } else if (action.type === 'mute') {
        const res = await fetch(`${apiUrl}/api/clans/${activeClanObj.id}/members/${encodeURIComponent(targetUser)}/mute`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'x-token': token
          },
          body: JSON.stringify({
            muted: action.muted,
            durationMinutes: action.durationMinutes || 0
          })
        });
        const data = await res.json();
        if (!res.ok || !data?.success) throw new Error(data?.message || 'Mute update failed.');
        if (!action.muted) setActionNotice(`${targetUser} mute removed.`);
        else if (action.durationMinutes > 0) setActionNotice(`${targetUser} muted for ${action.durationMinutes} minutes.`);
        else setActionNotice(`${targetUser} muted.`);
      } else if (action.type === 'move-group') {
        const channelId = selectedChannel?.id;
        if (!channelId) throw new Error('No active channel selected.');
        const allGroups = activeClanObj?.channelGroups && typeof activeClanObj.channelGroups === 'object'
          ? activeClanObj.channelGroups
          : {};
        const channelList = Array.isArray(allGroups[channelId]) ? allGroups[channelId] : [];
        const targetLower = String(targetUser || '').toLowerCase();
        const updated = channelList.map((group) => ({
          ...group,
          members: (Array.isArray(group.members) ? group.members : []).filter((m) => String(m || '').toLowerCase() !== targetLower)
        })).map((group) => {
          if (!action.groupId || group.id !== action.groupId) return group;
          return {
            ...group,
            members: [...(Array.isArray(group.members) ? group.members : []), targetUser]
          };
        });
        const nextGroups = { ...allGroups, [channelId]: updated };
        const res = await fetch(`${apiUrl}/api/clans/${activeClanObj.id}`, {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
            'x-token': token
          },
          body: JSON.stringify({ channelGroups: nextGroups })
        });
        const data = await res.json();
        if (!res.ok || !data?.success) throw new Error(data?.message || 'Group move failed.');
        setActionNotice(action.groupId ? `${targetUser} moved to group.` : `${targetUser} moved to Clan Members.`);
      }
    } catch (err) {
      setActionError(err?.message || 'Action failed.');
    } finally {
      setContextMenu({ open: false, x: 0, y: 0, user: null });
    }
  };

  return (
    <div className="relative isolate flex-1 overflow-y-auto custom-scrollbar">
      <div className="pointer-events-none absolute inset-0">
        <div className="absolute inset-0 bg-[#040811]/72" />
        <div className="absolute top-10 left-[8%] h-72 w-72 rounded-full bg-purple-500/10 blur-3xl" />
        <div className="absolute bottom-10 right-[10%] h-80 w-80 rounded-full bg-cyan-500/10 blur-3xl" />
      </div>
      <div className="relative z-10 min-h-full p-6 lg:p-8">
        <div className="w-[90vw] mx-auto">
          <div className="max-w-6xl">
          <header className="mb-6">
            <h1 className="text-4xl md:text-5xl font-black italic text-white">{clanTitle}</h1>
            <p className="text-purple-300 text-xs md:text-sm uppercase tracking-[0.16em] font-bold mt-2">
              {clanSlogan}
            </p>
          </header>

        </div>

          <div className="w-[90vw] mx-auto">
            <div className="grid grid-cols-1 xl:grid-cols-[minmax(0,1fr)_320px] gap-4 items-start">
            <section className="rounded-3xl glass-strong overflow-hidden shadow-[0_24px_60px_rgba(0,0,0,0.55)]">
              <div className="px-4 py-3 border-b arc-divider flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                <div>
                  <div className="text-slate-400 text-xs uppercase tracking-[0.16em] font-bold">
                    Lobby
                  </div>
                  <div className="text-xl font-black text-white">
                    {selectedChannel ? `#${selectedChannel.label}` : 'No channel'}
                  </div>
                </div>
                {selectedChannel && (
                  <button
                    onClick={() =>
                      isInVoice
                        ? setActiveVoiceRoom(null)
                        : setActiveVoiceRoom({ id: selectedChannel.id, label: selectedChannel.label, clanId: activeClanObj?.id })
                    }
                    className={`px-4 py-2 rounded-xl text-xs uppercase tracking-[0.12em] font-black ${
                      isInVoice
                        ? 'bg-red-500/20 text-red-300 border border-red-500/40'
                        : 'bg-cyan-500/20 text-cyan-200 border border-cyan-500/40'
                    }`}
                  >
                    {isInVoice ? 'Leave Voice' : 'Join Voice'}
                  </button>
                )}
              </div>

              <div
                ref={splitLayoutRef}
                style={{ '--text-pane': `${textPaneRatio}%` }}
                className="flex flex-col lg:flex-row"
              >
                <div className="h-[clamp(480px,65vh,820px)] flex flex-col border-r arc-divider lg:basis-[var(--text-pane)] lg:shrink-0">
                <div className="px-4 py-3 text-[11px] uppercase tracking-[0.14em] text-slate-400 font-bold">
                  Text Messages
                </div>
                <div className="flex-1 min-h-0 flex">
                  <div className="w-72 border-r arc-divider px-3 py-2 overflow-y-auto custom-scrollbar">
                    {channelGroups.map((group) => (
                      <div key={group.id} className="mb-4">
                        <div className="text-[10px] uppercase tracking-[0.14em] text-purple-300 font-black mb-2">
                          {group.name} - {group.users.length}
                        </div>
                        <div className="space-y-1.5">
                          {group.users.map((u) => (
                            <button
                              type="button"
                              key={`${group.id}-${u.username}`}
                              onClick={() => onUserClick && onUserClick(u)}
                              onContextMenu={(e) => openUserContextMenu(e, u)}
                              onMouseDown={(e) => openUserContextMenuByMouse(e, u)}
                              className={`w-full text-left flex items-start gap-2 text-xs rounded-md px-1 py-0.5 transition-colors ${
                                u.isOnline ? 'text-slate-200 hover:bg-white/5' : 'text-slate-400 hover:bg-white/5'
                              }`}
                            >
                              <span className={`w-2 h-2 rounded-full mt-1.5 ${u.isOnline ? 'bg-lime-400' : 'bg-slate-500'}`} />
                              <div className="min-w-0">
                                <div className="truncate">{u.username}</div>
                                {u.activity && (
                                  <div className={`truncate text-[10px] mt-0.5 ${u.isOnline ? 'text-cyan-300' : 'text-slate-500'}`}>{u.activity}</div>
                                )}
                              </div>
                            </button>
                          ))}
                        </div>
                      </div>
                    ))}

                    {ungroupedUsers.length > 0 && (
                      <div className="mb-4">
                        <div className="text-[10px] uppercase tracking-[0.14em] text-purple-300 font-black mb-2">
                          Clan Members - {ungroupedUsers.length}
                        </div>
                        <div className="space-y-1.5">
                          {ungroupedUsers.map((u) => (
                            <button
                              type="button"
                              key={`user-${u.username}`}
                              onClick={() => onUserClick && onUserClick(u)}
                              onContextMenu={(e) => openUserContextMenu(e, u)}
                              onMouseDown={(e) => openUserContextMenuByMouse(e, u)}
                              className={`w-full text-left flex items-start gap-2 text-xs rounded-md px-1 py-0.5 transition-colors ${
                                u.isOnline ? 'text-slate-200 hover:bg-white/5' : 'text-slate-400 hover:bg-white/5'
                              }`}
                            >
                              <span className={`w-2 h-2 rounded-full mt-1.5 ${u.isOnline ? 'bg-lime-400' : 'bg-slate-500'}`} />
                              <div className="min-w-0">
                                <div className="truncate">{u.username}</div>
                                {u.activity && (
                                  <div className={`truncate text-[10px] mt-0.5 ${u.isOnline ? 'text-cyan-300' : 'text-slate-500'}`}>{u.activity}</div>
                                )}
                              </div>
                            </button>
                          ))}
                        </div>
                      </div>
                    )}

                  </div>

                  <div ref={lobbyMessagesRef} className="flex-1 px-4 pb-3 overflow-y-auto custom-scrollbar space-y-2">
                    {messages.map((m) => (
                      <div key={m.id} className="rounded-xl bg-[#050a14]/92 backdrop-blur-xl border border-slate-300/22 p-3">
                        <div className={`text-[11px] font-bold ${getUsernameColorClass(m.user)}`}>{m.user}</div>
                        <div className="text-sm text-slate-200 mt-1">{m.content}</div>
                      </div>
                    ))}
                    {messages.length === 0 && (
                      <div className="text-sm text-slate-500 italic">No messages yet.</div>
                    )}
                  </div>
                </div>
                <div className="p-3 border-t arc-divider">
                  {actionNotice && (
                    <div className="mb-2 rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-xs text-emerald-300">
                      {actionNotice}
                    </div>
                  )}
                  {actionError && (
                    <div className="mb-2 rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2 text-xs text-red-300">
                      {actionError}
                    </div>
                  )}
                  <div className="flex items-center gap-2">
                    <input
                      value={lobbyText}
                      onChange={(e) => setLobbyText(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') sendLobbyMessage();
                      }}
                      placeholder="Message lobby..."
                      className="flex-1 rounded-xl arc-input px-3 py-2 text-sm"
                    />
                    <button
                      onClick={sendLobbyMessage}
                      className="px-3 py-2 rounded-xl bg-purple-500 hover:bg-purple-400 text-white text-xs font-black uppercase"
                    >
                      Send
                    </button>
                  </div>
                  {lobbyError && (
                    <div className="mt-2 rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2 text-xs text-red-300">
                      {lobbyError}
                    </div>
                  )}
                </div>
              </div>

                <div
                  role="separator"
                  aria-orientation="vertical"
                  onMouseDown={() => setIsResizingLayout(true)}
                  onTouchStart={() => setIsResizingLayout(true)}
                  className="hidden lg:flex w-2 cursor-col-resize select-none items-center justify-center bg-purple-500/5 hover:bg-purple-500/15 transition-colors"
                >
                  <div className="h-16 w-[2px] rounded-full bg-purple-400/70" />
                </div>

                <div className="h-[clamp(480px,65vh,820px)] flex flex-col lg:basis-[calc(100%-var(--text-pane))] lg:shrink-0">
                <div className="px-4 py-3 text-[11px] uppercase tracking-[0.14em] text-slate-400 font-bold">
                  Voice Members
                </div>
                <div className="flex-1 px-4 pb-4">
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                    {voiceMembers.map((v) => {
                      const isTalking =
                        !!v.speaking ||
                        (v.username === currentUser?.username && localSpeaking);
                      return (
                        <div key={v.peerId} className="rounded-2xl border border-cyan-500/30 bg-[#07101c]/80 backdrop-blur-lg p-3 text-center">
                          <div className={`w-14 h-14 mx-auto rounded-full border-2 flex items-center justify-center text-sm font-bold transition-all ${
                            isTalking
                              ? 'border-lime-400/90 text-lime-200 shadow-[0_0_0_3px_rgba(132,204,22,0.35),0_0_22px_rgba(132,204,22,0.45)] bg-lime-500/15'
                              : 'border-cyan-400/60 text-cyan-200 bg-cyan-500/20'
                          }`}>
                            {(v.username || '??').slice(0, 2).toUpperCase()}
                          </div>
                          <div className={`mt-2 text-xs font-bold truncate ${isTalking ? 'text-lime-300' : 'text-cyan-300'}`}>
                            {v.username}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                  {voiceMembers.length === 0 && (
                    <div className="text-sm text-slate-500 italic mt-2">No one in voice room.</div>
                  )}
                </div>
              </div>
              </div>
            </section>
            <aside className="rounded-3xl glass-strong p-3 shadow-[0_24px_60px_rgba(0,0,0,0.5)]">
              <div className="flex items-center justify-between gap-2 mb-3">
                <p className="text-xs uppercase tracking-[0.16em] font-bold text-slate-500">
                  Clan Channels ({textChannels.length})
                </p>
                {canCreateChannel && (
                  <button
                    onClick={() => setIsCreateChannelModalOpen(true)}
                    className="px-2.5 py-1.5 rounded-lg bg-purple-500 hover:bg-purple-400 text-white text-[10px] font-bold uppercase tracking-[0.1em]"
                  >
                    New
                  </button>
                )}
              </div>
              <div className="space-y-3 max-h-[clamp(480px,65vh,820px)] overflow-y-auto custom-scrollbar pr-1">
                {textChannels.map((ch) => {
                  const selected = selectedChannel?.id === ch.id;
                  const isVoiceSelected = activeVoiceRoom?.id === ch.id;
                  return (
                    <button
                      key={ch.id}
                      onClick={() => setSelectedChannelId(ch.id)}
                      className={`w-full rounded-2xl p-4 min-h-[142px] text-left border transition-all ${
                        selected
                          ? 'border-purple-500 bg-[#050b16]/96 shadow-[0_0_0_2px_rgba(168,85,247,0.35)]'
                          : 'border-white/20 bg-[#091224]/82 hover:bg-[#0b1529]/92'
                      }`}
                    >
                      <div className="w-10 h-10 arc-icon-chip mb-3">
                        <span className="material-symbols-outlined text-lg">{ch.icon || 'tag'}</span>
                      </div>
                      <div className="text-xl font-black text-white leading-none">{ch.label.toUpperCase()}</div>
                      <div className="text-[11px] mt-2 uppercase tracking-[0.15em] text-cyan-300 font-bold">
                        {isVoiceSelected ? 'In Voice' : 'Open Lobby'}
                      </div>
                      <div className="text-[10px] mt-1 uppercase tracking-[0.14em] text-slate-400 font-bold">
                        {totalMembers} members
                      </div>
                      <div className="text-[10px] mt-1 uppercase tracking-[0.14em] text-lime-300 font-bold">
                        {onlineCount} online
                      </div>
                    </button>
                  );
                })}
              </div>
            </aside>
            </div>
          </div>
        </div>
      </div>

      {contextMenu.open && (
        <div
          className="fixed z-[11000] min-w-[220px] rounded-xl border border-purple-500/30 bg-[#0d0f16]/95 backdrop-blur-xl shadow-[0_18px_40px_rgba(0,0,0,0.55)] p-2"
          style={{ left: contextMenu.x, top: contextMenu.y }}
          onClick={(e) => e.stopPropagation()}
        >
          <div className="px-2 py-1.5 text-[11px] uppercase tracking-[0.12em] text-slate-400 font-bold border-b border-white/10 mb-1.5">
            {contextMenu.user?.username}
          </div>
          <div className="space-y-1">
            <button
              type="button"
              onClick={() => {
                if (contextMenu.user && onUserClick) onUserClick(contextMenu.user);
                setContextMenu({ open: false, x: 0, y: 0, user: null });
              }}
              className="w-full text-left px-2 py-1.5 rounded-lg text-xs text-cyan-300 hover:bg-cyan-500/15"
            >
              Send Direct Message
            </button>
            {canKickUsers && (
              <button
                type="button"
                onClick={() => runModerationAction({ type: 'kick' })}
                className="w-full text-left px-2 py-1.5 rounded-lg text-xs text-red-300 hover:bg-red-500/15"
              >
                Kick User
              </button>
            )}
            {canMuteUsers && (
              <>
                <button
                  type="button"
                  onClick={() => runModerationAction({ type: 'mute', muted: true, durationMinutes: 15 })}
                  className="w-full text-left px-2 py-1.5 rounded-lg text-xs text-amber-300 hover:bg-amber-500/15"
                >
                  Timeout (15 min)
                </button>
                <button
                  type="button"
                  onClick={() => runModerationAction({ type: 'mute', muted: true, durationMinutes: 60 })}
                  className="w-full text-left px-2 py-1.5 rounded-lg text-xs text-amber-300 hover:bg-amber-500/15"
                >
                  Timeout (1 hour)
                </button>
                <button
                  type="button"
                  onClick={() => runModerationAction({ type: 'mute', muted: true, durationMinutes: 1440 })}
                  className="w-full text-left px-2 py-1.5 rounded-lg text-xs text-amber-300 hover:bg-amber-500/15"
                >
                  Timeout (24 hours)
                </button>
                <button
                  type="button"
                  onClick={() => runModerationAction({ type: 'mute', muted: true })}
                  className="w-full text-left px-2 py-1.5 rounded-lg text-xs text-amber-300 hover:bg-amber-500/15"
                >
                  Mute (Permanent)
                </button>
                <button
                  type="button"
                  onClick={() => runModerationAction({ type: 'mute', muted: false })}
                  className="w-full text-left px-2 py-1.5 rounded-lg text-xs text-emerald-300 hover:bg-emerald-500/15"
                >
                  Remove Mute
                </button>
              </>
            )}
            {canManageChannelGroups && rawChannelGroups.length > 0 && (
              <>
                <div className="px-2 pt-1.5 pb-0.5 text-[10px] uppercase tracking-[0.12em] text-slate-500 font-bold">Move To Group</div>
                {rawChannelGroups.map((g) => (
                  <button
                    key={`ctx-move-${g.id}`}
                    type="button"
                    onClick={() => runModerationAction({ type: 'move-group', groupId: g.id })}
                    className="w-full text-left px-2 py-1.5 rounded-lg text-xs text-cyan-300 hover:bg-cyan-500/15"
                  >
                    {g.name}
                  </button>
                ))}
                <button
                  type="button"
                  onClick={() => runModerationAction({ type: 'move-group', groupId: null })}
                  className="w-full text-left px-2 py-1.5 rounded-lg text-xs text-cyan-300 hover:bg-cyan-500/15"
                >
                  Clan Members
                </button>
              </>
            )}
          </div>
        </div>
      )}

      <CreateChannelModal
        isOpen={isCreateChannelModalOpen}
        onClose={() => setIsCreateChannelModalOpen(false)}
        apiUrl={apiUrl}
        token={token}
        clanId={activeClanObj?.id}
        currentUser={currentUser}
        channels={channels}
        onChannelCreated={(newChan) => {
          setSelectedChannelId(newChan.id);
        }}
      />
    </div>
  );
};

export default ClanHome;


