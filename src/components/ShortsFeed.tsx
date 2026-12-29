import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Home,
  RotateCcw,
  ShieldCheck,
  Zap,
} from 'lucide-react';
import type { Channel, NavView, VideoItem } from '../types/youtube';
import { formatCount, formatRelativeTime } from '../lib/format';

interface ShortsFeedProps {
  videos: VideoItem[];
  channels: Channel[];
  watchedIds: string[];
  hideWatched: boolean;
  onMarkWatched: (videoId: string) => void;
  onResetWatched: () => void;
  onNavigate: (view: NavView) => void;
}

export const ShortsFeed: React.FC<ShortsFeedProps> = ({
  videos,
  channels,
  watchedIds,
  hideWatched,
  onMarkWatched,
  onResetWatched,
  onNavigate,
}) => {
  const enabledIds = useMemo(
    () => new Set(channels.filter((c) => c.enabled).map((c) => c.id)),
    [channels]
  );

  const allSubShorts = useMemo(
    () => videos.filter((v) => v.isShort && enabledIds.has(v.channelId)),
    [videos, enabledIds]
  );

  const watchedSet = useMemo(() => new Set(watchedIds), [watchedIds]);

  // Snapshot the queue on mount/reset so marking a Short watched doesn't jump the scroll position
  const [showAllOverride, setShowAllOverride] = useState(false);
  const queue = useMemo(() => {
    if (showAllOverride || !hideWatched) return allSubShorts;
    return allSubShorts.filter((s) => !watchedSet.has(s.id));
  }, [allSubShorts, hideWatched, showAllOverride, watchedSet]);

  // Keep a stable displayed list during active viewing session
  const [activeIndex, setActiveIndex] = useState(0);
  const [sessionIds, setSessionIds] = useState<string[]>(() => queue.map((s) => s.id));
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    // Only refresh session queue when underlying channel/shorts list changes drastically
    if (sessionIds.length === 0 && queue.length > 0 && !showAllOverride) {
      setSessionIds(queue.map((s) => s.id));
      setActiveIndex(0);
    }
  }, [allSubShorts.length]);

  const sessionShorts = useMemo(() => {
    const byId = new Map(allSubShorts.map((s) => [s.id, s]));
    if (sessionIds.length > 0) {
      return sessionIds.map((id) => byId.get(id)).filter((v): v is VideoItem => Boolean(v));
    }
    return queue;
  }, [allSubShorts, sessionIds, queue]);

  // Total slides = sessionShorts.length + 1 (the explicit END card!)
  const totalSlides = sessionShorts.length + 1;
  const isAtEnd = activeIndex >= sessionShorts.length;
  const currentShort = sessionShorts[activeIndex];

  // Auto-mark visible short as watched when user views it
  useEffect(() => {
    if (currentShort && !watchedSet.has(currentShort.id)) {
      onMarkWatched(currentShort.id);
    }
  }, [currentShort?.id]);

  // Keyboard navigation (ArrowUp / ArrowDown)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (e.key === 'ArrowDown' || e.key === 'j') {
        e.preventDefault();
        goTo(Math.min(activeIndex + 1, totalSlides - 1));
      } else if (e.key === 'ArrowUp' || e.key === 'k') {
        e.preventDefault();
        goTo(Math.max(activeIndex - 1, 0));
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeIndex, totalSlides]);

  const goTo = (index: number) => {
    const clamped = Math.max(0, Math.min(index, totalSlides - 1));
    setActiveIndex(clamped);
    const el = containerRef.current;
    if (el) {
      el.scrollTo({ top: clamped * el.clientHeight, behavior: 'smooth' });
    }
  };

  const handleScroll = () => {
    const el = containerRef.current;
    if (!el || el.clientHeight === 0) return;
    const idx = Math.round(el.scrollTop / el.clientHeight);
    if (idx !== activeIndex && idx >= 0 && idx < totalSlides) {
      setActiveIndex(idx);
    }
  };

  const handleReplayAll = () => {
    onResetWatched();
    setShowAllOverride(true);
    setSessionIds(allSubShorts.map((s) => s.id));
    setActiveIndex(0);
    setTimeout(() => {
      containerRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
    }, 50);
  };

  // No Shorts available at all from subscribed channels
  if (allSubShorts.length === 0) {
    return (
      <div className="min-h-[calc(100vh-56px)] flex items-center justify-center px-4 py-12">
        <div className="max-w-md w-full text-center bg-[#161616] border border-[#2a2a2a] rounded-3xl p-8">
          <div className="w-16 h-16 mx-auto rounded-2xl bg-[#2ba640]/15 border border-[#2ba640]/30 flex items-center justify-center mb-5">
            <ShieldCheck className="w-9 h-9 text-[#2ba640]" />
          </div>
          <h2 className="text-xl font-bold text-white">No Shorts from Subscribed Channels</h2>
          <p className="text-sm text-[#aaaaaa] mt-2 leading-relaxed">
            This feed only shows Shorts from channels you enable. No random or viral Shorts will ever appear here.
          </p>
          <div className="mt-6 flex flex-col sm:flex-row gap-2.5 justify-center">
            <button
              onClick={() => onNavigate('home')}
              className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-full bg-white text-black text-sm font-semibold hover:bg-zinc-200 transition"
            >
              <Home className="w-4 h-4" />
              Back to Study Home
            </button>
            <button
              onClick={() => onNavigate('channels')}
              className="px-5 py-2.5 rounded-full bg-[#242424] text-white text-sm font-semibold border border-[#3a3a3a] hover:bg-[#303030] transition"
            >
              Manage Channels
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="relative h-[calc(100vh-56px)] md:h-[calc(100vh-56px)] pb-14 md:pb-0 flex flex-col items-center justify-center bg-[#090909]">
      {/* Top Status Pill */}
      <div className="absolute top-3 left-1/2 -translate-x-1/2 z-20 flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-black/75 backdrop-blur-md border border-[#303030] text-[11px] font-medium text-white shadow-lg">
        <Zap className="w-3.5 h-3.5 text-[#ff335c]" />
        <span>
          {isAtEnd
            ? 'End of Feed'
            : `Short ${activeIndex + 1} of ${sessionShorts.length}`}
        </span>
        <span className="text-[#666666]">•</span>
        <span className="text-[#4ade80] flex items-center gap-1">
          <ShieldCheck className="w-3 h-3" />
          Subscribed Only
        </span>
      </div>

      {/* Desktop Prev / Next Controls */}
      <div className="hidden sm:flex flex-col gap-2 absolute right-5 top-1/2 -translate-y-1/2 z-20">
        <button
          onClick={() => goTo(activeIndex - 1)}
          disabled={activeIndex === 0}
          className="w-11 h-11 rounded-full bg-[#1f1f1f] hover:bg-[#2e2e2e] border border-[#333333] text-white flex items-center justify-center disabled:opacity-30 transition"
          aria-label="Previous Short"
        >
          <ChevronUp className="w-5 h-5" />
        </button>
        <button
          onClick={() => goTo(activeIndex + 1)}
          disabled={isAtEnd}
          className="w-11 h-11 rounded-full bg-[#1f1f1f] hover:bg-[#2e2e2e] border border-[#333333] text-white flex items-center justify-center disabled:opacity-30 transition"
          aria-label="Next Short"
        >
          <ChevronDown className="w-5 h-5" />
        </button>
      </div>

      {/* Vertical Snap Scroll Feed */}
      <div
        ref={containerRef}
        onScroll={handleScroll}
        className="w-full h-full overflow-y-auto shorts-snap-container no-scrollbar"
      >
        {sessionShorts.map((short, idx) => {
          const isCurrent = idx === activeIndex;
          return (
            <div
              key={short.id}
              className="shorts-snap-item w-full h-full flex items-center justify-center px-3 py-14 sm:py-12"
            >
              <div className="relative w-full max-w-[380px] h-full max-h-[680px] rounded-2xl overflow-hidden bg-[#141414] border border-[#2a2a2a] shadow-2xl flex flex-col">
                {/* Video / Preview area */}
                <div className="relative flex-1 bg-black overflow-hidden">
                  {short.isDemo ? (
                    <div className="relative w-full h-full flex flex-col items-center justify-center">
                      <img
                        src={short.thumbnail}
                        alt={short.title}
                        className="absolute inset-0 w-full h-full object-cover opacity-55"
                      />
                      <div className="relative z-10 text-center px-6">
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-black/75 text-[#3ea6ff] text-[11px] font-semibold border border-[#3ea6ff]/40 mb-3">
                          Preview Short
                        </span>
                        <h3 className="text-lg font-bold text-white leading-snug drop-shadow">
                          {short.title}
                        </h3>
                        <p className="text-xs text-zinc-200 mt-2 drop-shadow">
                          Connect your live YouTube Data API v3 Key in Settings to play real Shorts inline.
                        </p>
                      </div>
                    </div>
                  ) : isCurrent ? (
                    <iframe
                      title={short.title}
                      src={`https://www.youtube-nocookie.com/embed/${short.id}?rel=0&modestbranding=1&playsinline=1&autoplay=0`}
                      className="w-full h-full border-0"
                      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                      allowFullScreen
                    />
                  ) : (
                    <img
                      src={short.thumbnail}
                      alt={short.title}
                      className="w-full h-full object-cover opacity-80"
                    />
                  )}
                </div>

                {/* Bottom Metadata Bar */}
                <div className="p-3.5 bg-[#161616] border-t border-[#262626]">
                  <div className="flex items-center gap-2.5 mb-2">
                    {short.channelThumbnail ? (
                      <img
                        src={short.channelThumbnail}
                        alt={short.channelTitle}
                        className="w-8 h-8 rounded-full object-cover shrink-0 bg-[#272727]"
                      />
                    ) : (
                      <div className="w-8 h-8 rounded-full bg-[#272727] flex items-center justify-center text-xs font-bold text-white shrink-0">
                        {short.channelTitle.slice(0, 2).toUpperCase()}
                      </div>
                    )}
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-semibold text-white truncate">
                        {short.channelTitle}
                      </p>
                      <p className="text-[11px] text-[#888888]">
                        {short.viewCount ? `${formatCount(short.viewCount)} views` : ''}
                        {short.viewCount && short.publishedAt ? ' • ' : ''}
                        {formatRelativeTime(short.publishedAt)}
                      </p>
                    </div>
                    <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-[#2ba640]/15 text-[#4ade80] border border-[#2ba640]/30">
                      {short.durationFormatted}
                    </span>
                  </div>
                  <h3 className="text-[13px] font-medium text-zinc-100 line-clamp-2 leading-snug">
                    {short.title}
                  </h3>
                </div>
              </div>
            </div>
          );
        })}

        {/* THE EXPLICIT END OF FEED SLIDE — ZERO DISTRACTIONS */}
        <div className="shorts-snap-item w-full h-full flex items-center justify-center px-4 py-12">
          <div className="max-w-sm w-full rounded-3xl bg-gradient-to-b from-[#16201a] to-[#141414] border border-[#2ba640]/40 p-8 text-center shadow-2xl">
            <div className="w-16 h-16 mx-auto rounded-full bg-[#2ba640]/20 border border-[#2ba640]/40 flex items-center justify-center mb-5">
              <CheckCircle2 className="w-9 h-9 text-[#4ade80]" />
            </div>
            <h2 className="text-2xl font-bold text-white">You&apos;re all caught up!</h2>
            <p className="text-sm text-[#b5c2b9] mt-2 leading-relaxed">
              This is the <strong className="text-white">end of your Shorts feed</strong>.
              You watched all {sessionShorts.length} Short{sessionShorts.length === 1 ? '' : 's'} from
              your subscribed channels — zero random content will load.
            </p>
            <p className="text-xs text-[#7d8d82] mt-3">
              Now it&apos;s the perfect time to close Shorts and get back to your lecture.
            </p>

            <div className="mt-7 flex flex-col gap-2.5">
              <button
                onClick={() => onNavigate('home')}
                className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-full bg-white text-black font-semibold text-sm hover:bg-zinc-200 transition"
              >
                <Home className="w-4 h-4" />
                Back to Study Home
              </button>
              <button
                onClick={handleReplayAll}
                className="w-full inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-full bg-[#222222] text-zinc-200 font-medium text-xs border border-[#363636] hover:bg-[#2d2d2d] transition"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Replay Subscribed Shorts ({allSubShorts.length})
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
