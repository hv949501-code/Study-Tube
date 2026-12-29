import React, { useMemo } from 'react';
import { ArrowLeft, Music, ShieldCheck, Sparkles } from 'lucide-react';
import type { VideoItem } from '../types/youtube';
import { formatCount, formatRelativeTime } from '../lib/format';

interface WatchViewProps {
  video: VideoItem;
  allVideos: VideoItem[];
  musicVideos: VideoItem[];
  onSelectVideo: (video: VideoItem) => void;
  onBack: () => void;
  onGoToSettings: () => void;
}

export const WatchView: React.FC<WatchViewProps> = ({
  video,
  allVideos,
  musicVideos,
  onSelectVideo,
  onBack,
  onGoToSettings,
}) => {
  const isMusic = video.source === 'music' || video.categoryId === '10';

  // Distraction-free sidebar: ONLY more from this channel or your other subscriptions/music!
  const upNext = useMemo(() => {
    const pool = [...allVideos, ...musicVideos];
    const seen = new Set<string>([video.id]);
    const sameChannel = pool.filter((v) => {
      if (seen.has(v.id)) return false;
      if (v.channelId === video.channelId && !v.isShort) {
        seen.add(v.id);
        return true;
      }
      return false;
    });
    const others = pool.filter((v) => {
      if (seen.has(v.id) || v.isShort) return false;
      seen.add(v.id);
      return true;
    });
    return [...sameChannel, ...others].slice(0, 12);
  }, [video.id, video.channelId, allVideos, musicVideos]);

  return (
    <div className="max-w-[1440px] mx-auto px-4 sm:px-6 py-4">
      <button
        onClick={onBack}
        className="inline-flex items-center gap-1.5 text-xs font-medium text-[#aaaaaa] hover:text-white mb-3 transition"
      >
        <ArrowLeft className="w-4 h-4" />
        Back
      </button>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Main Player Column */}
        <div className="lg:col-span-2 space-y-4">
          <div className="aspect-video w-full rounded-2xl overflow-hidden bg-black border border-[#262626]">
            {video.isDemo && !isMusic ? (
              <div className="relative w-full h-full flex flex-col items-center justify-center text-center px-6">
                <img
                  src={video.thumbnail}
                  alt={video.title}
                  className="absolute inset-0 w-full h-full object-cover opacity-35"
                />
                <div className="relative z-10 max-w-md space-y-3">
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-black/80 text-[#3ea6ff] text-xs font-semibold border border-[#3ea6ff]/40">
                    <Sparkles className="w-3.5 h-3.5" />
                    Preview Lecture Placeholder
                  </span>
                  <h2 className="text-lg font-bold text-white">{video.title}</h2>
                  <p className="text-xs text-zinc-200 leading-relaxed">
                    To stream live Physics Wallah, Khan Sir, Next Toppers, and your real YouTube subscriptions inside StudyTube, add your YouTube Data API v3 Key in Settings.
                  </p>
                  <button
                    onClick={onGoToSettings}
                    className="px-5 py-2 rounded-full bg-white text-black text-xs font-bold hover:bg-zinc-200 transition"
                  >
                    Connect Live YouTube API
                  </button>
                </div>
              </div>
            ) : (
              <iframe
                title={video.title}
                src={`https://www.youtube-nocookie.com/embed/${video.id}?rel=0&modestbranding=1&autoplay=1`}
                className="w-full h-full border-0"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                allowFullScreen
              />
            )}
          </div>

          <div className="space-y-3">
            <div className="flex flex-wrap items-center gap-2">
              {isMusic ? (
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#0f766e]/20 text-[#2dd4bf] text-[11px] font-semibold border border-[#2dd4bf]/30">
                  <Music className="w-3 h-3" />
                  Music &amp; Mixes
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#2ba640]/15 text-[#4ade80] text-[11px] font-semibold border border-[#2ba640]/30">
                  <ShieldCheck className="w-3 h-3" />
                  Subscribed Channel
                </span>
              )}
              <span className="text-xs text-[#888888]">
                Related distractions disabled (`rel=0`)
              </span>
            </div>

            <h1 className="text-lg sm:text-xl font-bold text-white leading-snug">
              {video.title}
            </h1>

            <div className="flex items-center justify-between gap-3 py-2 border-y border-[#242424]">
              <div className="flex items-center gap-3 min-w-0">
                {video.channelThumbnail ? (
                  <img
                    src={video.channelThumbnail}
                    alt={video.channelTitle}
                    className="w-10 h-10 rounded-full object-cover bg-[#272727] shrink-0"
                  />
                ) : (
                  <div className="w-10 h-10 rounded-full bg-[#272727] flex items-center justify-center text-xs font-bold text-white shrink-0">
                    {video.channelTitle.slice(0, 2).toUpperCase()}
                  </div>
                )}
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-white truncate">{video.channelTitle}</p>
                  <p className="text-xs text-[#999999]">
                    {video.viewCount ? `${formatCount(video.viewCount)} views` : ''}
                    {video.viewCount && video.publishedAt ? ' • ' : ''}
                    {video.publishedAt ? formatRelativeTime(video.publishedAt) : ''}
                  </p>
                </div>
              </div>
            </div>

            {video.description && (
              <div className="p-4 rounded-xl bg-[#181818] text-xs sm:text-[13px] text-zinc-300 leading-relaxed whitespace-pre-line">
                {video.description}
              </div>
            )}
          </div>
        </div>

        {/* Safe Up-Next Sidebar */}
        <aside className="space-y-3">
          <div className="flex items-center gap-2 text-xs font-semibold text-[#4ade80]">
            <ShieldCheck className="w-4 h-4" />
            <span>More from your Subscriptions &amp; Music</span>
          </div>

          <div className="space-y-3">
            {upNext.map((item) => (
              <button
                key={item.id}
                onClick={() => onSelectVideo(item)}
                className="w-full flex gap-2.5 text-left group rounded-xl p-1.5 -mx-1.5 hover:bg-[#1a1a1a] transition"
              >
                <div className="relative w-40 aspect-video rounded-lg overflow-hidden bg-[#222222] shrink-0">
                  <img
                    src={item.thumbnail}
                    alt={item.title}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                  />
                  {item.durationFormatted && (
                    <span className="absolute bottom-1 right-1 px-1 py-0.5 rounded bg-black/85 text-[10px] font-semibold text-white">
                      {item.durationFormatted}
                    </span>
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <h3 className="text-xs font-semibold text-zinc-100 line-clamp-2 leading-snug group-hover:text-white">
                    {item.title}
                  </h3>
                  <p className="text-[11px] text-[#999999] mt-1 truncate">{item.channelTitle}</p>
                  <p className="text-[10.5px] text-[#777777]">
                    {item.viewCount ? `${formatCount(item.viewCount)} views` : ''}
                  </p>
                </div>
              </button>
            ))}
          </div>
        </aside>
      </div>
    </div>
  );
};
