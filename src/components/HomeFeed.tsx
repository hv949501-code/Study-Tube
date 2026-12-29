import React, { useMemo, useState } from 'react';
import {
  ShieldCheck,
  Music,
  Zap,
  Sparkles,
  Settings,
  Users,
  RefreshCw,
} from 'lucide-react';
import type { Channel, NavView, VideoItem } from '../types/youtube';
import { VideoCard } from './VideoCard';

interface HomeFeedProps {
  videos: VideoItem[];
  musicVideos: VideoItem[];
  channels: Channel[];
  allowMusicInHome: boolean;
  onSelectVideo: (video: VideoItem) => void;
  onNavigate: (view: NavView) => void;
  onEnableDemo: () => void;
  onSyncAll: () => void;
  isSyncing: boolean;
  hasApiKey: boolean;
  demoMode: boolean;
  mode?: 'home' | 'music';
}

export const HomeFeed: React.FC<HomeFeedProps> = ({
  videos,
  musicVideos,
  channels,
  allowMusicInHome,
  onSelectVideo,
  onNavigate,
  onEnableDemo,
  onSyncAll,
  isSyncing,
  hasApiKey,
  demoMode,
  mode = 'home',
}) => {
  const [filterChip, setFilterChip] = useState<'all' | 'study' | 'music' | string>('all');

  const enabledChannels = useMemo(
    () => channels.filter((c) => c.enabled),
    [channels]
  );
  const enabledIds = useMemo(
    () => new Set(enabledChannels.map((c) => c.id)),
    [enabledChannels]
  );

  const longVideos = useMemo(
    () => videos.filter((v) => !v.isShort && enabledIds.has(v.channelId)),
    [videos, enabledIds]
  );

  const shortsCount = useMemo(
    () => videos.filter((v) => v.isShort && enabledIds.has(v.channelId)).length,
    [videos, enabledIds]
  );

  const displayVideos = useMemo(() => {
    if (mode === 'music') {
      const musicFromSubs = longVideos.filter((v) => v.source === 'music' || v.categoryId === '10');
      const map = new Map<string, VideoItem>();
      [...musicVideos, ...musicFromSubs].forEach((v) => map.set(v.id, v));
      return Array.from(map.values());
    }

    if (filterChip === 'study') {
      return longVideos.filter((v) => v.source !== 'music');
    }
    if (filterChip === 'music') {
      const map = new Map<string, VideoItem>();
      musicVideos.forEach((v) => map.set(v.id, v));
      longVideos.filter((v) => v.source === 'music' || v.categoryId === '10').forEach((v) => map.set(v.id, v));
      return Array.from(map.values());
    }
    if (filterChip !== 'all') {
      return longVideos.filter((v) => v.channelId === filterChip);
    }

    const map = new Map<string, VideoItem>();
    longVideos.forEach((v) => map.set(v.id, v));
    if (allowMusicInHome) {
      musicVideos.forEach((v) => {
        if (!map.has(v.id)) map.set(v.id, v);
      });
    }
    return Array.from(map.values()).sort(
      (a, b) => new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime()
    );
  }, [mode, filterChip, longVideos, musicVideos, allowMusicInHome]);

  // Empty / First-time Setup Hero
  if (!hasApiKey && !demoMode && displayVideos.length === 0) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-12 sm:py-20 text-center">
        <div className="w-16 h-16 mx-auto rounded-2xl bg-[#2ba640]/15 border border-[#2ba640]/30 flex items-center justify-center mb-6">
          <ShieldCheck className="w-9 h-9 text-[#2ba640]" />
        </div>
        <h1 className="text-2xl sm:text-4xl font-bold tracking-tight text-white">
          YouTube without the distractions.
        </h1>
        <p className="mt-3 text-sm sm:text-base text-[#aaaaaa] max-w-xl mx-auto leading-relaxed">
          Connect your live <strong className="text-white">YouTube Data API v3 Key</strong> and{' '}
          <strong className="text-white">Google Sign-In</strong> to import all your subscribed
          channels. Home, Shorts, and Search will only ever show your subscriptions plus Music &amp; Mixes.
        </p>

        <div className="mt-8 flex flex-col sm:flex-row items-center justify-center gap-3">
          <button
            onClick={() => onNavigate('settings')}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3 rounded-full bg-white text-black font-semibold text-sm hover:bg-zinc-200 transition"
          >
            <Settings className="w-4 h-4" />
            Connect YouTube API &amp; Google
          </button>
          <button
            onClick={onEnableDemo}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3 rounded-full bg-[#222222] text-white font-semibold text-sm border border-[#3a3a3a] hover:bg-[#2f2f2f] transition"
          >
            <Sparkles className="w-4 h-4 text-[#3ea6ff]" />
            Try Preview Mode (PW, Khan Sir, Lofi)
          </button>
        </div>

        <div className="mt-12 grid grid-cols-1 sm:grid-cols-3 gap-4 text-left">
          <div className="p-4 rounded-xl bg-[#181818] border border-[#2a2a2a]">
            <Users className="w-5 h-5 text-[#3ea6ff] mb-2" />
            <h3 className="text-sm font-semibold text-white">All Subscriptions First</h3>
            <p className="text-xs text-[#999999] mt-1">
              See every channel you subscribe to — study or not — and toggle which ones appear in your feed.
            </p>
          </div>
          <div className="p-4 rounded-xl bg-[#181818] border border-[#2a2a2a]">
            <Zap className="w-5 h-5 text-[#ff335c] mb-2" />
            <h3 className="text-sm font-semibold text-white">Finite Shorts Feed</h3>
            <p className="text-xs text-[#999999] mt-1">
              Only Shorts from your subscribed channels. Finish them and you hit a clean &ldquo;End of Feed&rdquo;.
            </p>
          </div>
          <div className="p-4 rounded-xl bg-[#181818] border border-[#2a2a2a]">
            <Music className="w-5 h-5 text-[#2dd4bf] mb-2" />
            <h3 className="text-sm font-semibold text-white">Music &amp; Mixes Allowed</h3>
            <p className="text-xs text-[#999999] mt-1">
              Songs, lofi beats, and mixes stay available alongside lectures in Home &amp; Search.
            </p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="px-4 sm:px-6 py-4 space-y-5">
      {/* Preview Mode Banner */}
      {demoMode && (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 px-4 py-2.5 rounded-xl bg-[#1e293b]/70 border border-[#3ea6ff]/30 text-xs">
          <div className="flex items-center gap-2 text-[#cbd5e1]">
            <Sparkles className="w-4 h-4 text-[#3ea6ff] shrink-0" />
            <span>
              <strong className="text-white">Preview Mode:</strong> Showing sample PW, Khan Sir, Next Toppers &amp; live Lofi embeds. Add your YouTube API key for live channel uploads.
            </span>
          </div>
          <button
            onClick={() => onNavigate('settings')}
            className="text-[#3ea6ff] font-semibold hover:underline shrink-0 text-left sm:text-right"
          >
            Connect Live API →
          </button>
        </div>
      )}

      {/* Header / Chips */}
      {mode === 'music' ? (
        <div className="flex items-center justify-between gap-3">
          <div>
            <h1 className="text-xl sm:text-2xl font-bold text-white flex items-center gap-2">
              <Music className="w-6 h-6 text-[#2dd4bf]" />
              Music &amp; Mixes
            </h1>
            <p className="text-xs text-[#aaaaaa] mt-0.5">
              Songs, lofi study mixes &amp; focus playlists (YouTube Music category only).
            </p>
          </div>
        </div>
      ) : (
        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
          <button
            onClick={() => setFilterChip('all')}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition ${
              filterChip === 'all'
                ? 'bg-white text-black'
                : 'bg-[#222222] text-zinc-200 hover:bg-[#303030]'
            }`}
          >
            All ({longVideos.length + (allowMusicInHome ? musicVideos.length : 0)})
          </button>
          <button
            onClick={() => setFilterChip('study')}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition ${
              filterChip === 'study'
                ? 'bg-white text-black'
                : 'bg-[#222222] text-zinc-200 hover:bg-[#303030]'
            }`}
          >
            Subscribed Channels
          </button>
          {allowMusicInHome && (
            <button
              onClick={() => setFilterChip('music')}
              className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition ${
                filterChip === 'music'
                  ? 'bg-[#2dd4bf] text-black'
                  : 'bg-[#222222] text-zinc-200 hover:bg-[#303030]'
              }`}
            >
              <Music className="w-3.5 h-3.5" />
              Music &amp; Mixes
            </button>
          )}
          {enabledChannels.slice(0, 8).map((ch) => (
            <button
              key={ch.id}
              onClick={() => setFilterChip(ch.id)}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap transition ${
                filterChip === ch.id
                  ? 'bg-white text-black'
                  : 'bg-[#222222] text-zinc-300 hover:bg-[#303030]'
              }`}
            >
              {ch.title}
            </button>
          ))}
        </div>
      )}

      {/* Quick Shorts Banner on Home */}
      {mode === 'home' && filterChip === 'all' && shortsCount > 0 && (
        <button
          onClick={() => onNavigate('shorts')}
          className="w-full flex items-center justify-between gap-3 px-4 py-3 rounded-xl bg-gradient-to-r from-[#241216] via-[#1b1214] to-[#161616] border border-[#ff335c]/30 hover:border-[#ff335c]/60 transition text-left"
        >
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-lg bg-[#ff0033]/20 flex items-center justify-center shrink-0">
              <Zap className="w-5 h-5 text-[#ff335c]" />
            </div>
            <div className="min-w-0">
              <p className="text-sm font-semibold text-white truncate">
                {shortsCount} Short{shortsCount === 1 ? '' : 's'} from your subscribed channels
              </p>
              <p className="text-xs text-[#aaaaaa] truncate">
                Finite feed — ends cleanly when you finish watching them all.
              </p>
            </div>
          </div>
          <span className="text-xs font-semibold text-[#ff335c] shrink-0">Watch →</span>
        </button>
      )}

      {/* Video Grid */}
      {displayVideos.length === 0 ? (
        <div className="py-16 text-center bg-[#151515] border border-[#262626] rounded-2xl px-4">
          <Users className="w-10 h-10 text-[#666666] mx-auto mb-3" />
          <h2 className="text-base font-semibold text-white">No videos yet</h2>
          <p className="text-xs text-[#999999] mt-1 max-w-md mx-auto">
            {enabledChannels.length === 0
              ? 'Open Channels to enable or add your subscribed YouTube channels.'
              : 'Click Sync to fetch the latest uploads from your enabled channels.'}
          </p>
          <div className="mt-4 flex items-center justify-center gap-2">
            <button
              onClick={() => onNavigate('channels')}
              className="px-4 py-2 rounded-full bg-white text-black text-xs font-semibold hover:bg-zinc-200 transition"
            >
              Manage Channels
            </button>
            {hasApiKey && (
              <button
                onClick={onSyncAll}
                disabled={isSyncing}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#222222] text-white text-xs font-semibold border border-[#333333] hover:bg-[#303030] transition"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${isSyncing ? 'animate-spin' : ''}`} />
                Sync Feed
              </button>
            )}
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-x-4 gap-y-6">
          {displayVideos.map((video) => (
            <VideoCard
              key={video.id}
              video={video}
              onSelect={onSelectVideo}
              onChannelClick={(cid) => setFilterChip(cid)}
            />
          ))}
        </div>
      )}
    </div>
  );
};
