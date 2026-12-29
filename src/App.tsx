import React, { useCallback, useEffect, useMemo, useState } from 'react';
import type {
  AppSettings,
  Channel,
  ChannelRole,
  GoogleSession,
  NavView,
  SearchFilterResult,
  VideoItem,
} from './types/youtube';
import {
  clearFeedCaches,
  loadCachedMusic,
  loadCachedVideos,
  loadChannels,
  loadGoogleSession,
  loadSettings,
  loadWatchedShorts,
  saveCachedMusic,
  saveCachedVideos,
  saveChannels,
  saveGoogleSession,
  saveSettings,
  saveWatchedShorts,
} from './lib/storage';
import {
  fetchMusicMixes,
  fetchMySubscriptions,
  fetchSubscribedFeed,
  requestGoogleSession,
  resolveChannel,
  strictSearch,
} from './lib/youtubeApi';
import { DEMO_CHANNELS, DEMO_VIDEOS } from './data/demoData';
import { Navbar } from './components/Navbar';
import { Sidebar } from './components/Sidebar';
import { HomeFeed } from './components/HomeFeed';
import { ShortsFeed } from './components/ShortsFeed';
import { ChannelsView } from './components/ChannelsView';
import { SearchResults } from './components/SearchResults';
import { WatchView } from './components/WatchView';
import { SettingsView } from './components/SettingsView';

export function App() {
  const [settings, setSettings] = useState<AppSettings>(() => loadSettings());
  const [channels, setChannels] = useState<Channel[]>(() => loadChannels());
  const [videos, setVideos] = useState<VideoItem[]>(() => loadCachedVideos().items);
  const [musicVideos, setMusicVideos] = useState<VideoItem[]>(() => loadCachedMusic().items);
  const [watchedShorts, setWatchedShorts] = useState<string[]>(() => loadWatchedShorts());
  const [googleSession, setGoogleSession] = useState<GoogleSession | null>(() => loadGoogleSession());

  const [activeView, setActiveView] = useState<NavView>('home');
  const [previousView, setPreviousView] = useState<NavView>('home');
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);

  const [searchQuery, setSearchQuery] = useState('');
  const [searchResult, setSearchResult] = useState<SearchFilterResult | null>(null);
  const [isSearching, setIsSearching] = useState(false);

  const [selectedVideo, setSelectedVideo] = useState<VideoItem | null>(null);
  const [isSyncing, setIsSyncing] = useState(false);
  const [isSyncingSubs, setIsSyncingSubs] = useState(false);
  const [toast, setToast] = useState<{ text: string; tone: 'ok' | 'err' } | null>(null);

  const [deferredInstallPrompt, setDeferredInstallPrompt] = useState<Event | null>(null);

  const showToast = useCallback((text: string, tone: 'ok' | 'err' = 'ok') => {
    setToast({ text, tone });
    setTimeout(() => setToast(null), 3500);
  }, []);

  // Capture PWA beforeinstallprompt event
  useEffect(() => {
    const handler = (e: Event) => {
      e.preventDefault();
      setDeferredInstallPrompt(e);
    };
    window.addEventListener('beforeinstallprompt', handler);
    return () => window.removeEventListener('beforeinstallprompt', handler);
  }, []);

  // Effective data (switches seamlessly between Live API data and Preview Mode)
  const effectiveChannels = useMemo(() => {
    if (settings.demoMode) {
      const liveIds = new Set(channels.map((c) => c.id));
      return [...channels, ...DEMO_CHANNELS.filter((c) => !liveIds.has(c.id))];
    }
    return channels;
  }, [settings.demoMode, channels]);

  const effectiveVideos = useMemo(() => {
    if (settings.demoMode) {
      const liveIds = new Set(videos.map((v) => v.id));
      return [...videos, ...DEMO_VIDEOS.filter((v) => v.source === 'subscription' && !liveIds.has(v.id))];
    }
    return videos;
  }, [settings.demoMode, videos]);

  const effectiveMusic = useMemo(() => {
    if (settings.demoMode) {
      const liveIds = new Set(musicVideos.map((v) => v.id));
      return [...musicVideos, ...DEMO_VIDEOS.filter((v) => v.source === 'music' && !liveIds.has(v.id))];
    }
    return musicVideos;
  }, [settings.demoMode, musicVideos]);

  const unwatchedShortsCount = useMemo(() => {
    const enabledIds = new Set(effectiveChannels.filter((c) => c.enabled).map((c) => c.id));
    const watchedSet = new Set(watchedShorts);
    return effectiveVideos.filter((v) => v.isShort && enabledIds.has(v.channelId) && !watchedSet.has(v.id)).length;
  }, [effectiveChannels, effectiveVideos, watchedShorts]);

  const handleSaveSettings = (next: AppSettings) => {
    setSettings(next);
    saveSettings(next);
  };

  const handleEnableDemo = () => {
    const next = { ...settings, demoMode: true };
    handleSaveSettings(next);
    showToast('Preview Mode enabled — explore PW, Khan Sir, Next Toppers & Lofi!');
  };

  const handleSyncAll = useCallback(async () => {
    if (!settings.apiKey.trim()) {
      setActiveView('settings');
      return;
    }
    setIsSyncing(true);
    try {
      const [subFeed, musicFeed] = await Promise.all([
        fetchSubscribedFeed(channels, settings.apiKey),
        fetchMusicMixes(settings.apiKey),
      ]);
      setVideos(subFeed);
      saveCachedVideos(subFeed);
      setMusicVideos(musicFeed);
      saveCachedMusic(musicFeed);
      showToast(`Synced ${subFeed.length} videos & Shorts + ${musicFeed.length} music mixes`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Sync failed. Check your API key.', 'err');
    } finally {
      setIsSyncing(false);
    }
  }, [channels, settings.apiKey, showToast]);

  const handleSyncGoogleSubscriptions = useCallback(async () => {
    if (!googleSession) {
      setActiveView('settings');
      return;
    }
    setIsSyncingSubs(true);
    try {
      const fetched = await fetchMySubscriptions(googleSession.accessToken, settings.apiKey);
      // Preserve user's existing enabled/category preferences for already-known channels
      const existingMap = new Map(channels.map((c) => [c.id, c]));
      const merged: Channel[] = fetched.map((ch) => {
        const prev = existingMap.get(ch.id);
        return prev ? { ...ch, enabled: prev.enabled, category: prev.category } : ch;
      });
      // Keep manually added channels too
      const fetchedIds = new Set(fetched.map((c) => c.id));
      for (const ch of channels) {
        if (ch.source === 'manual' && !fetchedIds.has(ch.id)) {
          merged.push(ch);
        }
      }
      setChannels(merged);
      saveChannels(merged);
      showToast(`Imported all ${fetched.length} YouTube subscriptions!`);

      // Auto-fetch recent videos & Shorts if API key is present
      if (settings.apiKey.trim()) {
        const [subFeed, musicFeed] = await Promise.all([
          fetchSubscribedFeed(merged, settings.apiKey),
          fetchMusicMixes(settings.apiKey),
        ]);
        setVideos(subFeed);
        saveCachedVideos(subFeed);
        setMusicVideos(musicFeed);
        saveCachedMusic(musicFeed);
      }
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to sync subscriptions.', 'err');
    } finally {
      setIsSyncingSubs(false);
    }
  }, [googleSession, settings.apiKey, channels, showToast]);

  const handleGoogleSignIn = async () => {
    const session = await requestGoogleSession(settings.clientId);
    setGoogleSession(session);
    saveGoogleSession(session);
    showToast(`Signed in as ${session.userName || session.userEmail || 'Google User'}`);

    // Immediately pull all subscribed channels
    setIsSyncingSubs(true);
    try {
      const fetched = await fetchMySubscriptions(session.accessToken, settings.apiKey);
      const existingMap = new Map(channels.map((c) => [c.id, c]));
      const merged = fetched.map((ch) => {
        const prev = existingMap.get(ch.id);
        return prev ? { ...ch, enabled: prev.enabled, category: prev.category } : ch;
      });
      setChannels(merged);
      saveChannels(merged);
      showToast(`Synced all ${fetched.length} YouTube subscriptions!`);
      if (settings.apiKey.trim()) {
        const [subFeed, musicFeed] = await Promise.all([
          fetchSubscribedFeed(merged, settings.apiKey),
          fetchMusicMixes(settings.apiKey),
        ]);
        setVideos(subFeed);
        saveCachedVideos(subFeed);
        setMusicVideos(musicFeed);
        saveCachedMusic(musicFeed);
      }
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Could not fetch subscriptions.', 'err');
    } finally {
      setIsSyncingSubs(false);
    }
  };

  const handleGoogleSignOut = () => {
    setGoogleSession(null);
    saveGoogleSession(null);
    showToast('Signed out of Google.');
  };

  const handleAddChannel = async (input: string) => {
    const resolved = await resolveChannel(input, settings.apiKey);
    if (channels.some((c) => c.id === resolved.id)) {
      showToast(`${resolved.title} is already in your channels.`);
      return;
    }
    const next = [resolved, ...channels];
    setChannels(next);
    saveChannels(next);
    showToast(`Added ${resolved.title}!`);

    // Pull videos from the newly added channel
    try {
      const addedVideos = await fetchSubscribedFeed([resolved], settings.apiKey, 15, 1);
      if (addedVideos.length) {
        const map = new Map(videos.map((v) => [v.id, v]));
        addedVideos.forEach((v) => map.set(v.id, v));
        const mergedVideos = Array.from(map.values()).sort(
          (a, b) => new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime()
        );
        setVideos(mergedVideos);
        saveCachedVideos(mergedVideos);
      }
    } catch {
      // non-fatal
    }
  };

  const handleToggleChannel = (channelId: string) => {
    // Handle demo channel toggle cleanly if user is in Preview Mode
    const inLive = channels.some((c) => c.id === channelId);
    if (!inLive && settings.demoMode) {
      const demo = DEMO_CHANNELS.find((c) => c.id === channelId);
      if (demo) {
        const next = [{ ...demo, enabled: !demo.enabled }, ...channels];
        setChannels(next);
        saveChannels(next);
      }
      return;
    }
    const next = channels.map((c) => (c.id === channelId ? { ...c, enabled: !c.enabled } : c));
    setChannels(next);
    saveChannels(next);
  };

  const handleSetCategory = (channelId: string, category: Exclude<ChannelRole, 'all'>) => {
    const inLive = channels.some((c) => c.id === channelId);
    if (!inLive && settings.demoMode) {
      const demo = DEMO_CHANNELS.find((c) => c.id === channelId);
      if (demo) {
        const next = [{ ...demo, category }, ...channels];
        setChannels(next);
        saveChannels(next);
      }
      return;
    }
    const next = channels.map((c) => (c.id === channelId ? { ...c, category } : c));
    setChannels(next);
    saveChannels(next);
  };

  const handleRemoveChannel = (channelId: string) => {
    const next = channels.filter((c) => c.id !== channelId);
    setChannels(next);
    saveChannels(next);
    showToast('Channel removed.');
  };

  const handleMarkShortWatched = (videoId: string) => {
    setWatchedShorts((prev) => {
      if (prev.includes(videoId)) return prev;
      const next = [...prev, videoId];
      saveWatchedShorts(next);
      return next;
    });
  };

  const handleResetWatchedShorts = () => {
    setWatchedShorts([]);
    saveWatchedShorts([]);
    showToast('Watched Shorts history reset.');
  };

  const handleClearCache = () => {
    clearFeedCaches();
    setVideos([]);
    setMusicVideos([]);
    showToast('Cached feeds cleared.');
  };

  const handleSearchSubmit = async (query: string) => {
    setPreviousView(activeView);
    setActiveView('search');
    setIsSearching(true);
    try {
      if (settings.apiKey.trim()) {
        const res = await strictSearch(
          query,
          channels,
          videos,
          settings.apiKey,
          settings.allowMusicInSearch
        );
        setSearchResult(res);
      } else {
        // Preview Mode local strict search
        const q = query.toLowerCase();
        const enabledIds = new Set(effectiveChannels.filter((c) => c.enabled).map((c) => c.id));
        const subMatches = effectiveVideos.filter(
          (v) =>
            enabledIds.has(v.channelId) &&
            (v.title.toLowerCase().includes(q) ||
              v.channelTitle.toLowerCase().includes(q) ||
              v.description.toLowerCase().includes(q))
        );
        const musicMatches = settings.allowMusicInSearch
          ? effectiveMusic.filter(
              (v) =>
                v.title.toLowerCase().includes(q) ||
                v.channelTitle.toLowerCase().includes(q) ||
                v.description.toLowerCase().includes(q)
            )
          : [];
        const map = new Map<string, VideoItem>();
        subMatches.forEach((v) => map.set(v.id, v));
        musicMatches.forEach((v) => map.set(v.id, v));
        setSearchResult({
          query,
          results: Array.from(map.values()),
          blockedCount: subMatches.length + musicMatches.length === 0 ? 12 : 0,
          fromSubscriptions: subMatches.length,
          fromMusic: musicMatches.length,
          searchedAt: new Date().toISOString(),
        });
      }
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Search failed.', 'err');
    } finally {
      setIsSearching(false);
    }
  };

  const handleSelectVideo = (video: VideoItem) => {
    setPreviousView(activeView);
    setSelectedVideo(video);
    setActiveView('watch');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleInstallPwa = async () => {
    const promptEvent = deferredInstallPrompt as {
      prompt?: () => Promise<void>;
      userChoice?: Promise<{ outcome: string }>;
    } | null;
    if (!promptEvent?.prompt) return;
    await promptEvent.prompt();
    setDeferredInstallPrompt(null);
  };

  return (
    <div className="min-h-screen bg-[#0f0f0f] text-white flex flex-col">
      <Navbar
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        onSearchSubmit={handleSearchSubmit}
        onToggleSidebar={() => setSidebarCollapsed((s) => !s)}
        onNavigate={setActiveView}
        onSyncAll={handleSyncAll}
        isSyncing={isSyncing}
        hasApiKey={Boolean(settings.apiKey.trim())}
        googleSession={googleSession}
        demoMode={settings.demoMode}
      />

      <div className="flex flex-1 min-h-0">
        <Sidebar
          activeView={activeView}
          collapsed={sidebarCollapsed}
          onNavigate={setActiveView}
          unwatchedShortsCount={unwatchedShortsCount}
          channelsCount={effectiveChannels.length}
        />

        <main className="flex-1 min-w-0 pb-16 md:pb-8">
          {activeView === 'home' && (
            <HomeFeed
              videos={effectiveVideos}
              musicVideos={effectiveMusic}
              channels={effectiveChannels}
              allowMusicInHome={settings.allowMusicInHome}
              onSelectVideo={handleSelectVideo}
              onNavigate={setActiveView}
              onEnableDemo={handleEnableDemo}
              onSyncAll={handleSyncAll}
              isSyncing={isSyncing}
              hasApiKey={Boolean(settings.apiKey.trim())}
              demoMode={settings.demoMode}
              mode="home"
            />
          )}

          {activeView === 'music' && (
            <HomeFeed
              videos={effectiveVideos}
              musicVideos={effectiveMusic}
              channels={effectiveChannels}
              allowMusicInHome={true}
              onSelectVideo={handleSelectVideo}
              onNavigate={setActiveView}
              onEnableDemo={handleEnableDemo}
              onSyncAll={handleSyncAll}
              isSyncing={isSyncing}
              hasApiKey={Boolean(settings.apiKey.trim())}
              demoMode={settings.demoMode}
              mode="music"
            />
          )}

          {activeView === 'shorts' && (
            <ShortsFeed
              videos={effectiveVideos}
              channels={effectiveChannels}
              watchedIds={watchedShorts}
              hideWatched={settings.hideWatchedShorts}
              onMarkWatched={handleMarkShortWatched}
              onResetWatched={handleResetWatchedShorts}
              onNavigate={setActiveView}
            />
          )}

          {activeView === 'channels' && (
            <ChannelsView
              channels={effectiveChannels}
              googleSession={googleSession}
              hasApiKey={Boolean(settings.apiKey.trim())}
              onAddChannel={handleAddChannel}
              onToggleChannel={handleToggleChannel}
              onSetCategory={handleSetCategory}
              onRemoveChannel={handleRemoveChannel}
              onSyncGoogleSubscriptions={handleSyncGoogleSubscriptions}
              onGoToSettings={() => setActiveView('settings')}
              isSyncingSubs={isSyncingSubs}
            />
          )}

          {activeView === 'search' && (
            <SearchResults
              query={searchQuery}
              isLoading={isSearching}
              result={searchResult}
              allowMusicInSearch={settings.allowMusicInSearch}
              onSelectVideo={handleSelectVideo}
              onBackHome={() => setActiveView('home')}
            />
          )}

          {activeView === 'watch' && selectedVideo && (
            <WatchView
              video={selectedVideo}
              allVideos={effectiveVideos}
              musicVideos={effectiveMusic}
              onSelectVideo={handleSelectVideo}
              onBack={() => setActiveView(previousView === 'watch' ? 'home' : previousView)}
              onGoToSettings={() => setActiveView('settings')}
            />
          )}

          {activeView === 'settings' && (
            <SettingsView
              settings={settings}
              googleSession={googleSession}
              onSaveSettings={handleSaveSettings}
              onGoogleSignIn={handleGoogleSignIn}
              onGoogleSignOut={handleGoogleSignOut}
              onResetWatchedShorts={handleResetWatchedShorts}
              onClearCache={handleClearCache}
              watchedShortsCount={watchedShorts.length}
              deferredInstallPrompt={deferredInstallPrompt}
              onInstallPwa={handleInstallPwa}
            />
          )}
        </main>
      </div>

      {/* Toast Notification */}
      {toast && (
        <div
          className={`fixed bottom-20 md:bottom-5 left-1/2 -translate-x-1/2 z-50 px-4 py-2.5 rounded-full text-xs font-semibold shadow-2xl border backdrop-blur-md transition ${
            toast.tone === 'err'
              ? 'bg-[#2a1515]/95 border-[#ff4d4d]/40 text-[#ffb3b3]'
              : 'bg-[#17211b]/95 border-[#2ba640]/40 text-[#bbf7d0]'
          }`}
        >
          {toast.text}
        </div>
      )}
    </div>
  );
}

export default App;
