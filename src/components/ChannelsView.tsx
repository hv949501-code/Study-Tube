import React, { useMemo, useState } from 'react';
import {
  Check,
  Eye,
  EyeOff,
  Loader2,
  Plus,
  RefreshCw,
  Search,
  Trash2,
  Users,
  GraduationCap,
  Music,
  Tag,
} from 'lucide-react';
import type { Channel, ChannelRole, GoogleSession } from '../types/youtube';
import { formatCount } from '../lib/format';

interface ChannelsViewProps {
  channels: Channel[];
  googleSession: GoogleSession | null;
  hasApiKey: boolean;
  onAddChannel: (input: string) => Promise<void>;
  onToggleChannel: (channelId: string) => void;
  onSetCategory: (channelId: string, category: Exclude<ChannelRole, 'all'>) => void;
  onRemoveChannel: (channelId: string) => void;
  onSyncGoogleSubscriptions: () => Promise<void>;
  onGoToSettings: () => void;
  isSyncingSubs: boolean;
}

export const ChannelsView: React.FC<ChannelsViewProps> = ({
  channels,
  googleSession,
  hasApiKey,
  onAddChannel,
  onToggleChannel,
  onSetCategory,
  onRemoveChannel,
  onSyncGoogleSubscriptions,
  onGoToSettings,
  isSyncingSubs,
}) => {
  const [newChannelInput, setNewChannelInput] = useState('');
  const [isAdding, setIsAdding] = useState(false);
  const [addError, setAddError] = useState('');
  const [searchFilter, setSearchFilter] = useState('');
  const [roleTab, setRoleTab] = useState<ChannelRole>('all');

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newChannelInput.trim()) return;
    setAddError('');
    setIsAdding(true);
    try {
      await onAddChannel(newChannelInput.trim());
      setNewChannelInput('');
    } catch (err) {
      setAddError(err instanceof Error ? err.message : 'Failed to add channel.');
    } finally {
      setIsAdding(false);
    }
  };

  // Show ALL channels (educational or not), with optional filter tabs
  const filteredChannels = useMemo(() => {
    const q = searchFilter.trim().toLowerCase();
    return channels.filter((ch) => {
      if (roleTab !== 'all' && ch.category !== roleTab) return false;
      if (q && !ch.title.toLowerCase().includes(q) && !(ch.handle || '').toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });
  }, [channels, searchFilter, roleTab]);

  const enabledCount = channels.filter((c) => c.enabled).length;

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-5 space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-white flex items-center gap-2.5">
            <Users className="w-6 h-6 text-[#3ea6ff]" />
            All Subscribed Channels
          </h1>
          <p className="text-xs sm:text-sm text-[#aaaaaa] mt-1">
            Every channel you&apos;re subscribed to is shown here — whether educational or not.
            Toggle <strong className="text-white">Show in Feed</strong> to control what appears in Home, Shorts &amp; Search.
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {googleSession ? (
            <button
              onClick={onSyncGoogleSubscriptions}
              disabled={isSyncingSubs}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-[#3ea6ff] text-black text-xs font-bold hover:bg-[#62b5ff] transition disabled:opacity-60"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isSyncingSubs ? 'animate-spin' : ''}`} />
              {isSyncingSubs ? 'Syncing...' : 'Sync My YouTube Subs'}
            </button>
          ) : (
            <button
              onClick={onGoToSettings}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-[#242424] text-white text-xs font-semibold border border-[#3a3a3a] hover:bg-[#303030] transition"
            >
              Connect Google Account
            </button>
          )}
        </div>
      </div>

      {/* Add Channel Bar */}
      <form
        onSubmit={handleAdd}
        className="p-4 rounded-2xl bg-[#161616] border border-[#2a2a2a] space-y-2.5"
      >
        <label className="text-xs font-semibold text-zinc-200 block">
          Subscribe / Add a Channel by Name, @handle, or YouTube URL
        </label>
        <div className="flex flex-col sm:flex-row gap-2">
          <input
            type="text"
            value={newChannelInput}
            onChange={(e) => setNewChannelInput(e.target.value)}
            placeholder="e.g. @PhysicsWallah, @khangsresearchcentre1685, or https://youtube.com/@NextToppers"
            className="flex-1 h-10 px-3.5 rounded-xl bg-[#0f0f0f] border border-[#333333] focus:border-[#3ea6ff] text-sm text-white placeholder-[#777777] outline-none"
          />
          <button
            type="submit"
            disabled={isAdding || !newChannelInput.trim()}
            className="inline-flex items-center justify-center gap-1.5 h-10 px-5 rounded-xl bg-white text-black text-sm font-semibold hover:bg-zinc-200 transition disabled:opacity-50"
          >
            {isAdding ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />}
            Add Channel
          </button>
        </div>
        {addError && <p className="text-xs text-[#ff6b6b]">{addError}</p>}
        {!hasApiKey && (
          <p className="text-[11px] text-[#aaaaaa]">
            Add your YouTube Data API v3 Key in{' '}
            <button
              type="button"
              onClick={onGoToSettings}
              className="text-[#3ea6ff] hover:underline"
            >
              Settings
            </button>{' '}
            to resolve live channels &amp; fetch real videos.
          </p>
        )}
      </form>

      {/* Filter Toolbar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
          {(['all', 'study', 'music', 'other'] as ChannelRole[]).map((tab) => (
            <button
              key={tab}
              onClick={() => setRoleTab(tab)}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold capitalize whitespace-nowrap transition ${
                roleTab === tab
                  ? 'bg-white text-black'
                  : 'bg-[#222222] text-zinc-300 hover:bg-[#303030]'
              }`}
            >
              {tab === 'all' ? `All (${channels.length})` : tab}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-64">
          <Search className="w-3.5 h-3.5 text-[#888888] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchFilter}
            onChange={(e) => setSearchFilter(e.target.value)}
            placeholder="Filter your channels..."
            className="w-full h-9 pl-8 pr-3 rounded-lg bg-[#161616] border border-[#2c2c2c] focus:border-[#3ea6ff] text-xs text-white placeholder-[#777777] outline-none"
          />
        </div>
      </div>

      {/* Stats Row */}
      <div className="text-xs text-[#999999] flex items-center gap-3">
        <span>
          <strong className="text-[#4ade80]">{enabledCount}</strong> enabled in Feed
        </span>
        <span>•</span>
        <span>
          <strong className="text-zinc-300">{channels.length - enabledCount}</strong> hidden from Feed
        </span>
      </div>

      {/* Channel Cards Grid */}
      {filteredChannels.length === 0 ? (
        <div className="py-16 text-center rounded-2xl bg-[#161616] border border-[#282828] px-4">
          <Users className="w-10 h-10 text-[#666666] mx-auto mb-3" />
          <p className="text-sm font-semibold text-white">No channels found</p>
          <p className="text-xs text-[#999999] mt-1">
            Sync your Google account subscriptions or add channels above using their @handle or URL.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {filteredChannels.map((ch) => (
            <div
              key={ch.id}
              className={`p-4 rounded-2xl border transition flex flex-col gap-3 ${
                ch.enabled
                  ? 'bg-[#171717] border-[#2e2e2e]'
                  : 'bg-[#121212] border-[#222222] opacity-70'
              }`}
            >
              <div className="flex items-start gap-3">
                <img
                  src={ch.thumbnail}
                  alt={ch.title}
                  className="w-12 h-12 rounded-full object-cover bg-[#272727] shrink-0"
                />
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <h3 className="text-sm font-bold text-white truncate">{ch.title}</h3>
                    {ch.source === 'google' && (
                      <span className="text-[10px] px-1.5 py-0.5 rounded bg-[#3ea6ff]/15 text-[#3ea6ff] font-medium shrink-0">
                        Synced
                      </span>
                    )}
                    {ch.source === 'demo' && (
                      <span className="text-[10px] px-1.5 py-0.5 rounded bg-zinc-700/60 text-zinc-300 font-medium shrink-0">
                        Preview
                      </span>
                    )}
                  </div>
                  <p className="text-[11.5px] text-[#999999] truncate">
                    {ch.handle || ch.id}
                    {ch.subscriberCount ? ` • ${formatCount(ch.subscriberCount)} subs` : ''}
                    {ch.videoCount ? ` • ${formatCount(ch.videoCount)} videos` : ''}
                  </p>
                  {ch.description && (
                    <p className="text-[11.5px] text-[#777777] line-clamp-1 mt-1">
                      {ch.description}
                    </p>
                  )}
                </div>
              </div>

              <div className="flex items-center justify-between gap-2 pt-2 border-t border-[#262626]">
                {/* Category Tag Switcher */}
                <div className="flex items-center gap-1">
                  <button
                    onClick={() => onSetCategory(ch.id, 'study')}
                    className={`inline-flex items-center gap-1 px-2 py-1 rounded-md text-[10.5px] font-medium transition ${
                      ch.category === 'study'
                        ? 'bg-[#3ea6ff]/20 text-[#3ea6ff] border border-[#3ea6ff]/40'
                        : 'bg-[#222222] text-[#888888] hover:text-white'
                    }`}
                    title="Tag as Study"
                  >
                    <GraduationCap className="w-3 h-3" />
                    Study
                  </button>
                  <button
                    onClick={() => onSetCategory(ch.id, 'music')}
                    className={`inline-flex items-center gap-1 px-2 py-1 rounded-md text-[10.5px] font-medium transition ${
                      ch.category === 'music'
                        ? 'bg-[#2dd4bf]/20 text-[#2dd4bf] border border-[#2dd4bf]/40'
                        : 'bg-[#222222] text-[#888888] hover:text-white'
                    }`}
                    title="Tag as Music"
                  >
                    <Music className="w-3 h-3" />
                    Music
                  </button>
                  <button
                    onClick={() => onSetCategory(ch.id, 'other')}
                    className={`inline-flex items-center gap-1 px-2 py-1 rounded-md text-[10.5px] font-medium transition ${
                      ch.category === 'other'
                        ? 'bg-zinc-600/30 text-zinc-200 border border-zinc-500/40'
                        : 'bg-[#222222] text-[#888888] hover:text-white'
                    }`}
                    title="Tag as Other"
                  >
                    <Tag className="w-3 h-3" />
                    Other
                  </button>
                </div>

                {/* Enable/Hide + Remove */}
                <div className="flex items-center gap-1.5">
                  <button
                    onClick={() => onToggleChannel(ch.id)}
                    className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-semibold transition ${
                      ch.enabled
                        ? 'bg-[#2ba640]/20 text-[#4ade80] border border-[#2ba640]/40 hover:bg-[#2ba640]/30'
                        : 'bg-[#2a2a2a] text-[#aaaaaa] border border-[#3a3a3a] hover:bg-[#363636]'
                    }`}
                  >
                    {ch.enabled ? (
                      <>
                        <Eye className="w-3 h-3" />
                        In Feed
                      </>
                    ) : (
                      <>
                        <EyeOff className="w-3 h-3" />
                        Hidden
                      </>
                    )}
                  </button>
                  <button
                    onClick={() => onRemoveChannel(ch.id)}
                    className="p-1.5 rounded-full text-[#777777] hover:text-[#ff6b6b] hover:bg-[#2a1919] transition"
                    title="Remove channel"
                    aria-label="Remove channel"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Subtle explanation */}
      <div className="p-3.5 rounded-xl bg-[#141414] border border-[#242424] flex items-center gap-2.5 text-[11.5px] text-[#999999]">
        <Check className="w-4 h-4 text-[#4ade80] shrink-0" />
        <span>
          Disabling a channel here hides its videos and Shorts from your Home, Shorts, and Search — while keeping it visible on this page so you stay in full control.
        </span>
      </div>
    </div>
  );
};
