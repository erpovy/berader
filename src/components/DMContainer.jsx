import React, { useEffect, useState } from 'react';
import ChatArea from './ChatArea';

const DMContainer = ({ currentUser, apiUrl, token, initialUser, unreadCounts = {}, onMarkRead }) => {
  const [selectedUser, setSelectedUser] = useState(null);
  const [recentDMs, setRecentDMs] = useState([]);
  const [dmMessages, setDmMessages] = useState([]);

  useEffect(() => {
    if (!initialUser) return;
    setSelectedUser(initialUser);
    setRecentDMs((prev) => (prev.includes(initialUser) ? prev : [initialUser, ...prev]));
  }, [initialUser]);

  useEffect(() => {
    if (!selectedUser || !token || !unreadCounts[selectedUser]) return;
    fetch(`${apiUrl}/api/dms/read`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-token': token },
      body: JSON.stringify({ fromUser: selectedUser }),
    })
      .then(() => onMarkRead && onMarkRead(selectedUser))
      .catch(() => {});
  }, [selectedUser, token, unreadCounts, apiUrl, onMarkRead]);

  useEffect(() => {
    if (!token) return;
    const fetchDMs = async () => {
      try {
        const res = await fetch(`${apiUrl}/api/dms`, { headers: { 'x-token': token } });
        const allDms = await res.json();
        if (!Array.isArray(allDms)) return;
        const uniqueUsers = new Set();
        allDms.forEach((m) => {
          if (m.from !== currentUser.username) uniqueUsers.add(m.from);
          if (m.to !== currentUser.username) uniqueUsers.add(m.to);
        });
        setRecentDMs(Array.from(uniqueUsers));
      } catch {}
    };
    fetchDMs();
    const interval = setInterval(fetchDMs, 5000);
    return () => clearInterval(interval);
  }, [token, apiUrl, currentUser.username]);

  useEffect(() => {
    if (!selectedUser || !token) return;
    const fetchConvo = async () => {
      try {
        const res = await fetch(`${apiUrl}/api/dms?withUser=${selectedUser}`, { headers: { 'x-token': token } });
        const data = await res.json();
        if (!Array.isArray(data)) return;
        setDmMessages(data.map((m) => ({ id: m.id, user: m.from, content: m.content, time: m.time })));
      } catch {}
    };
    fetchConvo();
    const interval = setInterval(fetchConvo, 2000);
    return () => clearInterval(interval);
  }, [selectedUser, token, apiUrl]);

  const handleSendDM = async (content) => {
    if (!selectedUser || !token) return;
    try {
      await fetch(`${apiUrl}/api/dms`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-token': token },
        body: JSON.stringify({ to: selectedUser, content }),
      });
      setDmMessages((prev) => [
        ...prev,
        {
          id: Date.now(),
          user: currentUser.username,
          content,
          time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        },
      ]);
    } catch {}
  };

  return (
    <div className="flex-1 flex overflow-hidden">
      <aside className="w-64 md:w-72 arc-panel border-l-0 border-y-0 flex flex-col shrink-0">
        <header className="h-14 px-4 flex items-center border-b arc-divider">
          <h3 className="text-sm font-black uppercase tracking-[0.14em] text-white">Direct Messages</h3>
        </header>
        <div className="flex-1 overflow-y-auto py-4 px-2 space-y-1 custom-scrollbar">
          {recentDMs.map((username) => {
            const count = unreadCounts[username] || 0;
            return (
              <button
                key={username}
                onClick={() => setSelectedUser(username)}
                className={`w-full flex items-center gap-3 px-3 py-2 rounded-xl transition-all ${
                  selectedUser === username
                    ? 'bg-purple-500/20 border border-purple-500/35 text-white'
                    : 'text-slate-400 hover:bg-purple-500/10 hover:text-slate-100'
                }`}
              >
                <div className="w-8 h-8 rounded-full bg-cyan-500/20 border border-cyan-400/30 text-cyan-200 flex items-center justify-center text-xs font-bold">
                  {username.slice(0, 2).toUpperCase()}
                </div>
                <span className="text-sm truncate font-medium flex-1 text-left">{username}</span>
                {count > 0 && selectedUser !== username && (
                  <span className="bg-red-500 text-white text-[10px] font-bold px-1.5 py-0.5 rounded-full min-w-[18px] text-center">
                    {count}
                  </span>
                )}
              </button>
            );
          })}
          {recentDMs.length === 0 && (
            <div className="text-center py-12 px-4 text-slate-500">
              <span className="material-symbols-outlined text-4xl mb-2">inbox</span>
              <p className="text-sm">No active conversations yet.</p>
            </div>
          )}
        </div>
      </aside>

      {selectedUser ? (
        <ChatArea
          activeChannel={selectedUser}
          activeChannelObj={{ label: selectedUser, icon: 'person', desc: `Private conversation with ${selectedUser}` }}
          messages={dmMessages}
          onSendMessage={handleSendDM}
          currentUser={currentUser}
        />
      ) : (
        <div className="flex-1 flex flex-col items-center justify-center text-slate-500 relative">
          <div className="absolute inset-0 pointer-events-none bg-[radial-gradient(circle_at_50%_35%,rgba(168,85,247,0.12),transparent_45%)]" />
          <div className="w-20 h-20 rounded-3xl bg-purple-500/10 border border-purple-500/25 backdrop-blur-xl flex items-center justify-center mb-6 relative z-10">
            <span className="material-symbols-outlined text-purple-300 text-4xl">alternate_email</span>
          </div>
          <h2 className="text-3xl font-black italic text-white relative z-10">Your Messages</h2>
          <p className="relative z-10 mt-2">Select a conversation to start chatting.</p>
        </div>
      )}
    </div>
  );
};

export default DMContainer;

