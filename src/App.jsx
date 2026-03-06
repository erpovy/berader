import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { invoke } from '@tauri-apps/api/core';
import { listen } from '@tauri-apps/api/event';
import ServerSidebar from './components/ServerSidebar';
import ChatArea from './components/ChatArea';
import MemberSidebar from './components/MemberSidebar';
import Login from './components/Login';
import AdminPanel from './components/AdminPanel';
import WelcomeScreen from './components/WelcomeScreen';
import ClanHome from './components/ClanHome';
import Discover from './components/Discover';
import ClanSettingsModal from './components/ClanSettingsModal';
import ScreenShareViewer from './components/ScreenShareViewer';
import DMContainer from './components/DMContainer';
import GamesPanel from './components/GamesPanel';
import SpeedTestPanel from './components/SpeedTestPanel';
import ArcadeShell from './components/ArcadeShell';
import VoiceRoom from './components/VoiceRoom';
import UserSettingsModal from './components/UserSettingsModal';
import DesktopSplash from './components/DesktopSplash';
import AppDialog from './components/AppDialog';
import { containsDisallowedText } from './utils/moderation';

const isTauriRuntime = typeof window !== 'undefined' && (
  !!window.__TAURI_INTERNALS__ ||
  !!window.__TAURI__ ||
  (typeof navigator !== 'undefined' && navigator.userAgent.includes('Tauri')) ||
  window.location.protocol === 'tauri:'
);

const API =
  import.meta.env.VITE_API_URL ||
  import.meta.env.VITE_BACKEND_URL ||
  (window.location.hostname === 'localhost'
    ? 'http://localhost:3000'
    : (isTauriRuntime ? (import.meta.env.VITE_DESKTOP_API_URL || 'https://wolfox.erpovy.com') : ''));

const DESKTOP_UPDATE_MANUAL_URL =
  import.meta.env.VITE_DESKTOP_UPDATE_URL ||
  'https://github.com/erpovy/berader/releases/latest';
const DESKTOP_UPDATE_METADATA_URL =
  import.meta.env.VITE_DESKTOP_UPDATE_METADATA_URL ||
  'https://github.com/erpovy/berader/releases/latest/download/latest.json';
const WEB_APP_VERSION = import.meta.env.VITE_WEB_APP_VERSION || '0.1.63';
const DESKTOP_SPLASH_DURATION_MS = 8000;

function App() {
  const [currentUser, setCurrentUser] = useState(null);
  const [token, setToken] = useState(null);
  const [isAdminOpen, setIsAdminOpen] = useState(false);
  const [isClanSettingsOpen, setIsClanSettingsOpen] = useState(false);
  const [isUserSettingsOpen, setIsUserSettingsOpen] = useState(false);
  const [isInitialized, setIsInitialized] = useState(false);
  const [activeClan, setActiveClan] = useState('berader');
  const [activeChannel, setActiveChannel] = useState(''); // Always open unified ClanHome first
  const [activeVoiceRoom, setActiveVoiceRoom] = useState(null); // { id, label, clanId }
  const [messages, setMessages] = useState([]);
  const [openedReadUntilId, setOpenedReadUntilId] = useState(0);
  const [onlineUsers, setOnlineUsers] = useState([]);
  const [channels, setChannels] = useState([]); // Dynamic channels
  const [clans, setClans] = useState([]); // Dynamic clans
  const [activeScreenShares, setActiveScreenShares] = useState([]); // Array of { peerId, username, stream, isMe }
  const [globalSearchQuery, setGlobalSearchQuery] = useState('');
  const [autoActivity, setAutoActivity] = useState('');
  const [updateState, setUpdateState] = useState({
    phase: 'idle',
    version: '',
    downloaded: 0,
    total: 0
  });
  const [appVersion, setAppVersion] = useState('');
  const [showDesktopSplash, setShowDesktopSplash] = useState(isTauriRuntime);
  const hasTriggeredSplashUpdateCheck = useRef(false);
  const lastMsgId = useRef(0);
  const activeChannelRef = useRef(activeChannel);
  const activeClanRef = useRef(activeClan);
  const autoActivityRef = useRef('');
  const clansRef = useRef(clans);

  const [selectedDMUser, setSelectedDMUser] = useState(null);
  const [unreadDMCounts, setUnreadDMCounts] = useState({}); // { username: count }
  const [dialogState, setDialogState] = useState({
    isOpen: false,
    title: '',
    message: '',
    confirmText: 'OK',
    cancelText: 'Cancel',
    showCancel: false,
    tone: 'info'
  });
  const dialogResolveRef = useRef(null);

  const closeDialog = useCallback((result) => {
    const resolver = dialogResolveRef.current;
    dialogResolveRef.current = null;
    setDialogState(prev => ({ ...prev, isOpen: false }));
    if (typeof resolver === 'function') resolver(result);
  }, []);

  const openDialog = useCallback((config) => {
    return new Promise((resolve) => {
      dialogResolveRef.current = resolve;
      setDialogState({
        isOpen: true,
        title: config?.title || 'Notice',
        message: config?.message || '',
        confirmText: config?.confirmText || 'OK',
        cancelText: config?.cancelText || 'Cancel',
        showCancel: !!config?.showCancel,
        tone: config?.tone || 'info'
      });
    });
  }, []);

  const showInfoDialog = useCallback(async (title, message, tone = 'info') => {
    await openDialog({ title, message, tone, confirmText: 'OK', showCancel: false });
  }, [openDialog]);

  const showConfirmDialog = useCallback(async ({ title, message, confirmText = 'Confirm', cancelText = 'Cancel', tone = 'info' }) => {
    return openDialog({ title, message, confirmText, cancelText, tone, showCancel: true });
  }, [openDialog]);

  const compareSemver = useCallback((a, b) => {
    const pa = String(a || '0.0.0').split('.').map((x) => Number.parseInt(x, 10) || 0);
    const pb = String(b || '0.0.0').split('.').map((x) => Number.parseInt(x, 10) || 0);
    const len = Math.max(pa.length, pb.length);
    for (let i = 0; i < len; i += 1) {
      const da = pa[i] || 0;
      const db = pb[i] || 0;
      if (da > db) return 1;
      if (da < db) return -1;
    }
    return 0;
  }, []);

  const checkHostedUpdateMetadata = useCallback(async () => {
    const res = await fetch(`${DESKTOP_UPDATE_METADATA_URL}?t=${Date.now()}`, { cache: 'no-store' });
    if (!res.ok) throw new Error(`Metadata fetch failed: HTTP ${res.status}`);
    const data = await res.json();
    const remoteVersion = String(data?.version || '');
    const downloadUrl = String(data?.platforms?.['windows-x86_64']?.url || '');
    return { remoteVersion, downloadUrl };
  }, []);
  const mergedOnlineUsers = useMemo(() => {
    if (!currentUser) return onlineUsers;
    const key = (currentUser.username || '').toLowerCase();
    let found = false;
    const next = (onlineUsers || []).map((u) => {
      const username = typeof u === 'string' ? u : u.username;
      if ((username || '').toLowerCase() !== key) return u;
      found = true;
      if (typeof u === 'string') {
        return { username, isOnline: true, activity: autoActivity || '' };
      }
      return { ...u, isOnline: true, activity: autoActivity || u.activity || '' };
    });
    if (!found) {
      next.unshift({
        username: currentUser.username,
        isOnline: true,
        activity: autoActivity || '',
        isPro: !!currentUser.isPro
      });
    }
    return next;
  }, [onlineUsers, currentUser, autoActivity]);

  const runUpdateCheck = useCallback(async ({ silentNoUpdate = false } = {}) => {
    if (!isTauriRuntime) return;
    try {
      setUpdateState(prev => ({ ...prev, phase: 'checking' }));
      const version = await invoke('check_for_updates');
      if (!version) {
        // Fallback: check hosted metadata directly so users get clear feedback
        // even when the embedded updater endpoint is outdated/misconfigured.
        try {
          const { remoteVersion, downloadUrl } = await checkHostedUpdateMetadata();
          const current = String(appVersion || '');
          if (remoteVersion && current && compareSemver(remoteVersion, current) > 0) {
            setUpdateState({ phase: 'available', version: remoteVersion, downloaded: 0, total: 0 });
            const okManual = await showConfirmDialog({
              title: 'Update Available',
              message: `New version ${remoteVersion} is available, but automatic channel did not return it. Open manual installer?`,
              confirmText: 'Open Installer',
              cancelText: 'Later'
            });
            if (okManual) {
              window.open(downloadUrl || DESKTOP_UPDATE_MANUAL_URL, '_blank', 'noopener,noreferrer');
            }
            setUpdateState(prev => ({ ...prev, phase: 'idle' }));
            return;
          }
          if (!silentNoUpdate) {
            await showInfoDialog('No Update', 'No update available right now.');
          }
        } catch (fallbackErr) {
          console.warn('Hosted metadata fallback failed:', fallbackErr);
          if (!silentNoUpdate) {
            await showInfoDialog('Update Check', 'Update check completed, no package returned from updater channel.');
          }
        }
        setUpdateState(prev => ({ ...prev, phase: 'idle' }));
        return;
      }

      setUpdateState({ phase: 'available', version: String(version), downloaded: 0, total: 0 });
      const ok = await showConfirmDialog({
        title: 'Update Available',
        message: `New version ${version} is available. Install now?`,
        confirmText: 'Install',
        cancelText: 'Later'
      });
      if (!ok) {
        setUpdateState(prev => ({ ...prev, phase: 'cancelled' }));
        return;
      }

      setUpdateState(prev => ({ ...prev, phase: 'downloading', downloaded: 0, total: 0 }));
      const installed = await invoke('install_update');
      if (installed === true) {
        setUpdateState(prev => ({ ...prev, phase: 'done' }));
        await showInfoDialog('Update Installed', 'Update installed. Please restart the app.', 'success');
      } else {
        setUpdateState(prev => ({ ...prev, phase: 'failed' }));
        const manualUrl = DESKTOP_UPDATE_MANUAL_URL;
        await showInfoDialog('Update Failed', `Automatic install could not be completed.\nManual update: ${manualUrl}`, 'error');
      }
    } catch (err) {
      setUpdateState(prev => ({ ...prev, phase: 'error' }));
      const manualUrl = DESKTOP_UPDATE_MANUAL_URL;
      await showInfoDialog('Update Failed', `Update failed: ${String(err)}\nManual update: ${manualUrl}`, 'error');
      console.warn('Updater check failed:', err);
    }
  }, [appVersion, checkHostedUpdateMetadata, compareSemver, showConfirmDialog, showInfoDialog]);

  useEffect(() => {
    if (!isTauriRuntime) return;
    let unlistenStatus = null;
    let unlistenProgress = null;

    const bindUpdateListeners = async () => {
      try {
        unlistenStatus = await listen('update-status', (event) => {
          const phase = String(event.payload || '');
          setUpdateState(prev => ({ ...prev, phase: phase || prev.phase }));
        });
        unlistenProgress = await listen('update-progress', (event) => {
          const payload = event.payload || {};
          const downloaded = Number(payload.downloaded || 0);
          const total = Number(payload.total || 0);
          setUpdateState(prev => ({ ...prev, downloaded, total }));
        });
      } catch (err) {
        console.warn('Could not bind update listeners:', err);
      }
    };

    bindUpdateListeners();
    return () => {
      if (typeof unlistenStatus === 'function') unlistenStatus();
      if (typeof unlistenProgress === 'function') unlistenProgress();
    };
  }, [runUpdateCheck]);

  useEffect(() => {
    if (!isTauriRuntime) {
      setAppVersion(WEB_APP_VERSION);
      return;
    }
    let disposed = false;
    const loadVersion = async () => {
      try {
        const v = await invoke('get_app_version');
        if (!disposed) setAppVersion(typeof v === 'string' ? v : '');
      } catch (err) {
        if (!disposed) setAppVersion('');
      }
    };
    loadVersion();
    return () => {
      disposed = true;
    };
  }, []);

  // --- Callbacks (must be declared BEFORE effects that reference them) ---
  const handleLogin = useCallback((user, authToken, rememberMe) => {
    setCurrentUser(user);
    setToken(authToken);
    setActiveClan('berader');
    setActiveChannel('');
    const authData = JSON.stringify({ user, token: authToken });
    if (rememberMe) {
      localStorage.setItem('berader_auth', authData);
    } else {
      sessionStorage.setItem('berader_auth', authData);
    }
  }, []);

  const handleLogout = useCallback(async () => {
    if (token) {
      try {
        await fetch(`${API}/api/logout`, {
          method: 'POST',
          headers: { 'x-token': token }
        });
      } catch (e) { }
    }
    setCurrentUser(null);
    setToken(null);
    setActiveVoiceRoom(null);
    setIsAdminOpen(false);
    setIsClanSettingsOpen(false);
    setIsUserSettingsOpen(false);
    localStorage.removeItem('berader_auth');
    sessionStorage.removeItem('berader_auth');
  }, [token]);

  const handleSendMessage = useCallback(async (content) => {
    if (!currentUser || !token) return;
    if (containsDisallowedText(content)) {
      await showInfoDialog('Message Blocked', 'This message is not allowed by community rules.', 'error');
      throw new Error('Mesaj uygunsuz i?erik i?eriyor.');
    }
    const res = await fetch(`${API}/api/messages`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-token': token
      },
      body: JSON.stringify({ content, channelId: activeChannelRef.current })
    });
    const data = await res.json();
    if (!data?.ok && !data?.success) {
      throw new Error(data?.message || 'Mesaj g?nderilemedi.');
    }
  }, [currentUser, token, showInfoDialog]);

  const handleEditMessage = useCallback(async (messageId, content) => {
    if (!token) return;
    if (containsDisallowedText(content)) {
      await showInfoDialog('Message Blocked', 'This message is not allowed by community rules.', 'error');
      throw new Error('Mesaj uygunsuz iÃ§erik iÃ§eriyor.');
    }
    const res = await fetch(`${API}/api/messages/${messageId}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        'x-token': token
      },
      body: JSON.stringify({ content })
    });
    const data = await res.json();
    if (!data.success) throw new Error(data.message || 'Failed to edit message');
    setMessages(prev => prev.map(m => (m.id === messageId ? data.message : m)));
  }, [token, showInfoDialog]);

  const handleDeleteMessage = useCallback(async (messageId) => {
    if (!token) return;
    const res = await fetch(`${API}/api/messages/${messageId}`, {
      method: 'DELETE',
      headers: { 'x-token': token }
    });
    const data = await res.json();
    if (!data.success) throw new Error(data.message || 'Failed to delete message');
    setMessages(prev => prev.filter(m => m.id !== messageId));
  }, [token]);

  // --- Effects ---
  // Sync refs for polling function closure
  useEffect(() => { activeChannelRef.current = activeChannel; }, [activeChannel]);
  useEffect(() => { activeClanRef.current = activeClan; }, [activeClan]);
  useEffect(() => { autoActivityRef.current = autoActivity; }, [autoActivity]);
  useEffect(() => { clansRef.current = clans; }, [clans]);

  // Disable native right-click context menu globally (web + desktop).
  useEffect(() => {
    const blockContextMenu = (event) => event.preventDefault();
    window.addEventListener('contextmenu', blockContextMenu, true);
    return () => {
      window.removeEventListener('contextmenu', blockContextMenu, true);
    };
  }, []);

  // Backward compatibility: if system clan id is still "wolfox" on server data, switch automatically.
  useEffect(() => {
    if (!Array.isArray(clans) || clans.length === 0) return;
    if (!activeClan || ['dms', 'discover', 'games', 'speedtest'].includes(activeClan)) return;
    const exists = clans.some(c => c?.id === activeClan);
    if (exists) return;
    const fallbackClan = clans[0]?.id || '';
    if (fallbackClan && fallbackClan !== activeClan) {
      setActiveClan(fallbackClan);
      setActiveChannel('');
    }
  }, [clans, activeClan]);

  // Clear messages and save channel history when switching channels
  useEffect(() => {
    setMessages([]);
    lastMsgId.current = 0;
    setGlobalSearchQuery('');
    if (activeChannel) {
      const storedRead = parseInt(localStorage.getItem(`berader_read_${activeChannel}`) || '0', 10);
      setOpenedReadUntilId(Number.isFinite(storedRead) ? storedRead : 0);
    } else {
      setOpenedReadUntilId(0);
    }

    // Persist channel per clan
    if (activeClan && activeChannel && activeClan !== 'games' && activeClan !== 'discover') {
      localStorage.setItem(`berader_last_chan_${activeClan}`, activeChannel);
    }
  }, [activeChannel, activeClan]);

  useEffect(() => {
    if (!activeChannel || messages.length === 0) return;
    const latestId = messages[messages.length - 1]?.id || 0;
    if (latestId > 0) {
      localStorage.setItem(`berader_read_${activeChannel}`, String(latestId));
    }
  }, [messages, activeChannel]);

  // Instantly fetch channels & users when clan changes (don't wait for polling)
  useEffect(() => {
    if (!token || !activeClan || activeClan === 'dms' || activeClan === 'discover' || activeClan === 'games' || activeClan === 'speedtest') return;
    const fetchClanData = async () => {
      try {
        const [channelsRes, usersRes] = await Promise.all([
          fetch(`${API}/api/channels?clanId=${activeClan}`),
          fetch(`${API}/api/users?clanId=${activeClan}`, { headers: { 'x-token': token } })
        ]);
        if (channelsRes.ok) {
          const data = await channelsRes.json();
          if (Array.isArray(data)) setChannels(data);
        }
        if (usersRes.ok) {
          const data = await usersRes.json();
          if (Array.isArray(data)) setOnlineUsers(data);
        }
      } catch (e) { }
    };
    fetchClanData();
  }, [activeClan, token]);

  // Polling: messages + users + heartbeat + unread counts (adaptive interval)
  useEffect(() => {
    if (!token) return;

    let pollCounter = 0;
    let timeoutId = null;
    let disposed = false;
    let pollInFlight = false;

    const poll = async () => {
      if (disposed) return;
      if (pollInFlight) return;
      pollInFlight = true;
      try {
        pollCounter++;

        // High Frequency: Messages (every 2s)
        if (activeChannelRef.current) {
          const msgRes = await fetch(`${API}/api/messages?since=${lastMsgId.current}&channelId=${activeChannelRef.current}`, {
            headers: { 'x-token': token }
          });
          if (msgRes.status === 401) { handleLogout(); return; }
          if (msgRes.ok) {
            const newMsgs = await msgRes.json();
            if (Array.isArray(newMsgs) && newMsgs.length > 0) {
              setMessages(prev => {
                const merged = [...prev];
                newMsgs.forEach(m => {
                  if (!merged.find(x => x.id === m.id)) merged.push(m);
                });
                return merged;
              });
              lastMsgId.current = newMsgs[newMsgs.length - 1].id;
            }
          }
        }

        // Mid Frequency: Active Users & Unread (every 4s)
        if (pollCounter % 2 === 0 || pollCounter === 1) {
          const unreadRes = await fetch(`${API}/api/dms/unread-counts`, {
            headers: { 'x-token': token }
          });
          if (unreadRes.ok) {
            const unreadData = await unreadRes.json();
            if (unreadData && typeof unreadData === 'object') setUnreadDMCounts(unreadData);
          }

          const usersRes = await fetch(`${API}/api/users${activeClanRef.current ? `?clanId=${activeClanRef.current}` : ''}`, {
            headers: { 'x-token': token }
          });
          if (usersRes.ok) {
            const users = await usersRes.json();
            if (Array.isArray(users)) setOnlineUsers(users);
          }
        }

        // Low Frequency: Clans & Channels (every 10s)
        if (pollCounter % 5 === 0 || pollCounter === 1) {
          const clansRes = await fetch(`${API}/api/clans`, { headers: { 'x-token': token } });
          if (clansRes.status === 401) {
            handleLogout();
            return;
          }
          if (clansRes.ok) {
            const clansData = await clansRes.json();
            if (Array.isArray(clansData)) setClans(clansData);
          }

          const fallbackClanId = activeClanRef.current || clansRef.current?.[0]?.id || 'berader';
          const channelsRes = await fetch(`${API}/api/channels?clanId=${fallbackClanId}`);
          if (channelsRes.ok) {
            const channelsData = await channelsRes.json();
            if (Array.isArray(channelsData)) setChannels(channelsData);
          }
        }

      } catch (e) {
        console.error("Polling error:", e);
      } finally {
        pollInFlight = false;
        if (!disposed) {
          const delay = document.hidden ? 6000 : 2000;
          timeoutId = setTimeout(poll, delay);
        }
      }
    };

    poll();
    const handleVisibility = () => {
      if (disposed) return;
      if (!document.hidden) {
        if (timeoutId) clearTimeout(timeoutId);
        poll();
      }
    };
    document.addEventListener('visibilitychange', handleVisibility);
    return () => {
      disposed = true;
      if (timeoutId) clearTimeout(timeoutId);
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, [token, handleLogout]);

  // Dedicated presence heartbeat so activity updates are not blocked by polling errors.
  useEffect(() => {
    if (!token) return;
    let disposed = false;
    let timerId = null;
    let loggedError = false;
    let inFlight = false;

    const sendPresence = async () => {
      if (disposed || inFlight) return;
      inFlight = true;
      try {
        let activityToSend = '';
        if (isTauriRuntime) {
          try {
            const detected = await invoke('detect_activity');
            const next = typeof detected === 'string' ? detected : '';
            activityToSend = next;
            setAutoActivity(prev => (prev === next ? prev : next));
          } catch (detectErr) {
            activityToSend = '';
            setAutoActivity(prev => (prev === '' ? prev : ''));
            if (!loggedError) {
              loggedError = true;
              console.warn('Activity detection failed:', detectErr);
            }
          }
        } else {
          activityToSend = autoActivityRef.current || '';
        }

        await fetch(`${API}/api/heartbeat`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'x-token': token },
          body: JSON.stringify({
            channelId: activeChannelRef.current,
            activity: activityToSend
          })
        });
      } catch (e) {
        if (!loggedError) {
          loggedError = true;
          console.warn('Presence heartbeat failed:', e);
        }
      } finally {
        inFlight = false;
      }
    };

    sendPresence();
    timerId = setInterval(sendPresence, 8000);
    return () => {
      disposed = true;
      if (timerId) clearInterval(timerId);
    };
  }, [token]);

  // Restore session on mount
  useEffect(() => {
    const savedAuth = localStorage.getItem('berader_auth') || sessionStorage.getItem('berader_auth');
    if (savedAuth) {
      try {
        const { user, token } = JSON.parse(savedAuth);
        setCurrentUser(user);
        setToken(token);
      } catch (e) {
        localStorage.removeItem('berader_auth');
        sessionStorage.removeItem('berader_auth');
      }
    }
    setIsInitialized(true);
  }, []);

  useEffect(() => {
    if (!isTauriRuntime) return undefined;
    if (!hasTriggeredSplashUpdateCheck.current) {
      hasTriggeredSplashUpdateCheck.current = true;
      runUpdateCheck({ silentNoUpdate: true });
    }
    const timerId = setTimeout(() => {
      setShowDesktopSplash(false);
    }, DESKTOP_SPLASH_DURATION_MS);
    return () => clearTimeout(timerId);
  }, [runUpdateCheck]);

  // (handleLogin, handleLogout, handleSendMessage moved above effects)

  if (!isInitialized) return null;

  if (!currentUser) {
    return (
      <>
        <Login onLogin={handleLogin} apiUrl={API} />
        <DesktopSplash
          visible={showDesktopSplash}
          durationMs={DESKTOP_SPLASH_DURATION_MS}
        />
        <AppDialog
          isOpen={dialogState.isOpen}
          title={dialogState.title}
          message={dialogState.message}
          confirmText={dialogState.confirmText}
          cancelText={dialogState.cancelText}
          showCancel={dialogState.showCancel}
          tone={dialogState.tone}
          onConfirm={() => closeDialog(true)}
          onCancel={() => closeDialog(false)}
        />
      </>
    );
  }

  const canSearchInChannel =
    !isAdminOpen &&
    !!activeClan &&
    !!activeChannel &&
    activeClan !== 'dms' &&
    activeClan !== 'discover' &&
    activeClan !== 'games' &&
    activeClan !== 'speedtest';

  const isUpdating = ['available', 'checking', 'downloading', 'installing'].includes(updateState.phase);
  const downloadPercent = updateState.total > 0
    ? Math.max(0, Math.min(100, Math.floor((updateState.downloaded / updateState.total) * 100)))
    : 0;

  return (
    <>
      <DesktopSplash
        visible={showDesktopSplash}
        durationMs={DESKTOP_SPLASH_DURATION_MS}
      />
      <AppDialog
        isOpen={dialogState.isOpen}
        title={dialogState.title}
        message={dialogState.message}
        confirmText={dialogState.confirmText}
        cancelText={dialogState.cancelText}
        showCancel={dialogState.showCancel}
        tone={dialogState.tone}
        onConfirm={() => closeDialog(true)}
        onCancel={() => closeDialog(false)}
      />
      {isTauriRuntime && isUpdating && (
        <div className="fixed top-3 left-1/2 -translate-x-1/2 z-[9999] arc-panel border arc-divider px-3 py-2 rounded-lg min-w-[260px]">
          <div className="text-[11px] font-semibold text-purple-300 tracking-wide">
            Update {updateState.version ? `v${updateState.version}` : ''}
          </div>
          <div className="text-[11px] text-slate-300 mt-1">
            {updateState.phase === 'available' && 'Waiting for confirmation...'}
            {updateState.phase === 'checking' && 'Checking update package...'}
            {updateState.phase === 'downloading' && `Downloading... ${downloadPercent}%`}
            {updateState.phase === 'installing' && 'Installing...'}
          </div>
          {updateState.phase === 'downloading' && (
            <div className="mt-2 h-1.5 rounded bg-white/10 overflow-hidden">
              <div className="h-full bg-purple-500 transition-all" style={{ width: `${downloadPercent}%` }} />
            </div>
          )}
        </div>
      )}
      <ArcadeShell
        currentUser={currentUser}
        activeClanObj={clans.find(c => c.id === activeClan)}
        activeChannelObj={channels.find(c => c.id === activeChannel)}
        apiUrl={API}
        token={token}
        searchQuery={globalSearchQuery}
        onSearchQueryChange={setGlobalSearchQuery}
        searchEnabled={canSearchInChannel}
        appVersion={appVersion}
        allowVersionCheck={isTauriRuntime}
        onVersionClick={runUpdateCheck}
        onSettingsClick={() => setIsUserSettingsOpen(true)}
        onLogout={handleLogout}
      >
      <ServerSidebar
        activeClan={activeClan}
        activeClanObj={clans.find(c => c.id === activeClan)}
        onClanSelect={(id) => {
          setActiveClan(id);
          // Open clan home first so unified channel/voice layout is visible.
          setActiveChannel('');
        }}
        currentUser={currentUser}
        onAdminClick={() => setIsAdminOpen(true)}
        onClanSettingsClick={() => setIsClanSettingsOpen(true)}
        onHomeClick={() => { setActiveClan(''); setActiveChannel(''); }}
        clans={clans}
        totalUnreadDMs={Object.values(unreadDMCounts).reduce((a, b) => a + b, 0)}
      />
      {isAdminOpen ? (
        <AdminPanel currentUser={currentUser} apiUrl={API} token={token} onClose={() => setIsAdminOpen(false)} />
      ) : activeClan === 'dms' ? (
        <DMContainer
          currentUser={currentUser}
          apiUrl={API}
          token={token}
          initialUser={selectedDMUser}
          unreadCounts={unreadDMCounts}
          onMarkRead={(username) => {
            setUnreadDMCounts(prev => {
              const next = { ...prev };
              delete next[username];
              return next;
            });
          }}
        />
      ) : activeClan === 'discover' ? (
        <Discover
          apiUrl={API} token={token}
          onClanJoined={(id) => { setActiveClan(id); setActiveChannel(''); }}
        />
      ) : activeClan === 'games' ? (
        <GamesPanel
          onNavigateToClan={(id) => { setActiveClan(id); setActiveChannel(''); }}
          apiUrl={API}
          token={token}
        />
      ) : activeClan === 'speedtest' ? (
        <SpeedTestPanel
          apiUrl={API}
        />
      ) : (
        <>
          {!activeClan ? (
            <WelcomeScreen
              currentUser={currentUser} apiUrl={API} token={token}
              onClanJoined={(id) => { setActiveClan(id); setActiveChannel(''); }}
              clans={clans}
            />
          ) : (
            <>
              {!activeChannel ? (
                <ClanHome
                  currentUser={currentUser}
                  activeClanObj={clans.find(c => c.id === activeClan)}
                  channels={channels}
                  onlineUsers={mergedOnlineUsers}
                  onUserClick={(user) => {
                    const username = typeof user === 'string' ? user : user?.username;
                    if (!username || username === currentUser?.username) return;
                    setSelectedDMUser(username);
                    setActiveClan('dms');
                  }}
                  onChannelSelect={setActiveChannel}
                  activeVoiceRoom={activeVoiceRoom}
                  setActiveVoiceRoom={setActiveVoiceRoom}
                  onCreateClanClick={() => setActiveClan('')}
                  apiUrl={API}
                  token={token}
                />
              ) : (
                <>
              <ChatArea
                activeChannel={activeChannel}
                activeChannelObj={channels.find(c => c.id === activeChannel)}
                messages={messages}
                onSendMessage={handleSendMessage}
                onEditMessage={handleEditMessage}
                onDeleteMessage={handleDeleteMessage}
                currentUser={currentUser}
                readUntilId={openedReadUntilId}
                externalSearchQuery={globalSearchQuery}
              />
              <MemberSidebar
                onlineUsers={mergedOnlineUsers}
                currentUser={currentUser}
                onUserClick={(user) => {
                  if (user.username !== currentUser.username) {
                    setSelectedDMUser(user.username);
                    setActiveClan('dms');
                  }
                }}
              />
                </>
              )}
            </>
          )}
        </>
      )}

      {isClanSettingsOpen && activeClan && activeClan !== 'discover' && (
        <ClanSettingsModal
          isOpen={isClanSettingsOpen}
          onClose={() => setIsClanSettingsOpen(false)}
          currentUser={currentUser}
          clan={clans.find(c => c.id === activeClan)}
          apiUrl={API}
          token={token}
        />
      )}
      <UserSettingsModal
        isOpen={isUserSettingsOpen}
        onClose={() => setIsUserSettingsOpen(false)}
        currentUser={currentUser}
        apiUrl={API}
        token={token}
      />

      {/* Global Screen Share Viewer */}
      <ScreenShareViewer
        streams={activeScreenShares}
        onCloseStream={streamObj => {
          if (streamObj.isMe) {
            // we will handle local stream stopping in VoiceRoom
            const track = streamObj.stream.getVideoTracks()[0];
            if (track) track.stop();
          }
          setActiveScreenShares(prev => prev.filter(s => s.peerId !== streamObj.peerId));
        }}
      />

      {activeVoiceRoom && (
        <div className="fixed bottom-10 right-3 sm:right-4 z-[1000] w-[min(92vw,340px)]">
          <VoiceRoom
            roomId={activeVoiceRoom.id}
            roomName={activeVoiceRoom.label}
            currentUser={currentUser}
            apiUrl={API}
            token={token}
            onDisconnect={() => setActiveVoiceRoom(null)}
            activeScreenShares={activeScreenShares}
            setActiveScreenShares={setActiveScreenShares}
          />
        </div>
      )}
      </ArcadeShell>
    </>
  );
}

export default App;

