import React from 'react';
import { Music, ShieldCheck, Zap } from 'lucide-react';
import type { VideoItem } from '../types/youtube';
import { formatCount, formatRelativeTime } from '../lib/format';

interface VideoCardProps {
  video: VideoItem;
  onSelect: (video: VideoItem) => void;
  onChannelClick?: (channelId: string) => void;
}

export const VideoCard: React.FC<VideoCardProps> = ({ video, onSelect, onChannelClick }) => {
  const isMusic = video.source === 'music' || video.categoryId === '10';

  return (
    <article
      onClick={() => onSelect(video)}
      className="group cursor-pointer flex flex-col gap-2.5"
    >
      {/* Thumbnail */}
      <div className="relative aspect-video w-full rounded-xl overflow-hidden bg-[#1e1e1e]">
        {video.thumbnail ? (
          <img
            src={video.thumbnail}
            alt={video.title}
            loading="lazy"
            className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center text-[#555555] text-xs">
            No thumbnail
          </div>
        )}

        {/* Source Badge */}
        <div className="absolute top-2 left-2 flex items-center gap-1">
          {video.isShort ? (
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-[#ff0033]/90 text-white text-[10px] font-semibold backdrop-blur-sm">
              <Zap className="w-2.5 h-2.5" />
              Short
            </span>
          ) : isMusic ? (
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-[#0f766e]/90 text-white text-[10px] font-semibold backdrop-blur-sm">
              <Music className="w-2.5 h-2.5" />
              Music Mix
            </span>
          ) : (
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-black/75 text-[#4ade80] text-[10px] font-semibold backdrop-blur-sm">
              <ShieldCheck className="w-2.5 h-2.5" />
              Subscribed
            </span>
          )}
        </div>

        {/* Duration */}
        {video.durationFormatted && (
          <span
            className={`absolute bottom-2 right-2 px-1.5 py-0.5 rounded text-[11px] font-semibold ${
              video.durationFormatted === 'LIVE'
                ? 'bg-[#ff0033] text-white'
                : 'bg-black/85 text-white'
            }`}
          >
            {video.durationFormatted}
          </span>
        )}
      </div>

      {/* Metadata */}
      <div className="flex gap-3 min-w-0">
        {video.channelThumbnail ? (
          <img
            src={video.channelThumbnail}
            alt={video.channelTitle}
            className="w-9 h-9 rounded-full object-cover shrink-0 bg-[#272727] mt-0.5"
            onClick={(e) => {
              if (onChannelClick) {
                e.stopPropagation();
                onChannelClick(video.channelId);
              }
            }}
          />
        ) : (
          <div className="w-9 h-9 rounded-full bg-[#272727] shrink-0 mt-0.5 flex items-center justify-center text-xs font-bold text-zinc-300">
            {(video.channelTitle || 'C').slice(0, 2).toUpperCase()}
          </div>
        )}

        <div className="flex-1 min-w-0">
          <h3 className="text-[14px] font-semibold leading-snug text-[#f1f1f1] line-clamp-2 group-hover:text-white">
            {video.title}
          </h3>
          <p
            className="text-[12.5px] text-[#aaaaaa] mt-1 truncate hover:text-white transition"
            onClick={(e) => {
              if (onChannelClick) {
                e.stopPropagation();
                onChannelClick(video.channelId);
              }
            }}
          >
            {video.channelTitle}
          </p>
          <p className="text-[12px] text-[#888888] truncate">
            {video.viewCount ? `${formatCount(video.viewCount)} views` : ''}
            {video.viewCount && video.publishedAt ? ' • ' : ''}
            {video.publishedAt ? formatRelativeTime(video.publishedAt) : ''}
          </p>
        </div>
      </div>
    </article>
  );
};
