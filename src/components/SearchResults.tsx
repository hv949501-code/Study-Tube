import React from 'react';
import { Loader2, Music, ShieldAlert, ShieldCheck } from 'lucide-react';
import type { SearchFilterResult, VideoItem } from '../types/youtube';
import { VideoCard } from './VideoCard';

interface SearchResultsProps {
  query: string;
  isLoading: boolean;
  result: SearchFilterResult | null;
  allowMusicInSearch: boolean;
  onSelectVideo: (video: VideoItem) => void;
  onBackHome: () => void;
}

export const SearchResults: React.FC<SearchResultsProps> = ({
  query,
  isLoading,
  result,
  allowMusicInSearch,
  onSelectVideo,
  onBackHome,
}) => {
  if (isLoading) {
    return (
      <div className="min-h-[60vh] flex flex-col items-center justify-center gap-3 px-4">
        <Loader2 className="w-8 h-8 animate-spin text-[#3ea6ff]" />
        <p className="text-sm text-[#aaaaaa]">
          Searching subscribed channels{allowMusicInSearch ? ' & Music' : ''} for &ldquo;{query}&rdquo;...
        </p>
      </div>
    );
  }

  if (!result) return null;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-5 space-y-5">
      {/* Transparency Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 rounded-2xl bg-[#161a17] border border-[#2ba640]/30">
        <div className="flex items-start sm:items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-[#2ba640]/15 flex items-center justify-center shrink-0">
            <ShieldCheck className="w-5 h-5 text-[#4ade80]" />
          </div>
          <div>
            <h1 className="text-base font-bold text-white">
              Results for &ldquo;{result.query}&rdquo;
            </h1>
            <p className="text-xs text-[#9cb0a1] mt-0.5">
              Focus Shield active: showing{' '}
              <strong className="text-white">{result.fromSubscriptions}</strong> from subscribed channels
              {allowMusicInSearch && (
                <>
                  {' '}
                  and <strong className="text-[#2dd4bf]">{result.fromMusic}</strong> from Music &amp; Mixes
                </>
              )}
              .
            </p>
          </div>
        </div>

        {result.blockedCount > 0 && (
          <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#2a1919] border border-[#ff4d4d]/30 text-xs font-semibold text-[#ff8080] self-start sm:self-center shrink-0">
            <ShieldAlert className="w-3.5 h-3.5" />
            {result.blockedCount} distraction{result.blockedCount === 1 ? '' : 's'} blocked
          </div>
        )}
      </div>

      {/* Results or Clean Blocked State */}
      {result.results.length === 0 ? (
        <div className="py-16 px-4 text-center rounded-2xl bg-[#161616] border border-[#282828]">
          <div className="w-14 h-14 mx-auto rounded-2xl bg-[#2a1919] border border-[#ff4d4d]/30 flex items-center justify-center mb-4">
            <ShieldAlert className="w-7 h-7 text-[#ff6b6b]" />
          </div>
          <h2 className="text-lg font-bold text-white">No matching study or music results</h2>
          <p className="text-sm text-[#aaaaaa] mt-2 max-w-md mx-auto leading-relaxed">
            Any comedy, prank, gaming, or non-subscribed results for{' '}
            <strong className="text-white">&ldquo;{result.query}&rdquo;</strong> were automatically
            blocked to keep your focus intact.
          </p>
          {allowMusicInSearch && (
            <p className="inline-flex items-center gap-1.5 text-xs text-[#2dd4bf] mt-3">
              <Music className="w-3.5 h-3.5" />
              Try searching a song name, lofi mix, or a lecture topic from your subscribed teachers.
            </p>
          )}
          <div className="mt-6">
            <button
              onClick={onBackHome}
              className="px-5 py-2.5 rounded-full bg-white text-black text-sm font-semibold hover:bg-zinc-200 transition"
            >
              Back to Study Home
            </button>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-x-4 gap-y-6">
          {result.results.map((video) => (
            <VideoCard key={video.id} video={video} onSelect={onSelectVideo} />
          ))}
        </div>
      )}
    </div>
  );
};
