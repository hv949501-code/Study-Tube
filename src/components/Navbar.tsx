import React, { useState } from 'react';
import {
  Menu,
  Search,
  ShieldCheck,
  X,
  RefreshCw,
  LogIn,
  GraduationCap,
} from 'lucide-react';
import type { GoogleSession, NavView } from '../types/youtube';

interface NavbarProps {
  searchQuery: string;
  onSearchChange: (q: string) => void;
  onSearchSubmit: (q: string) => void;
  onToggleSidebar: () => void;
  onNavigate: (view: NavView) => void;
  onSyncAll: () => void;
  isSyncing: boolean;
  hasApiKey: boolean;
  googleSession: GoogleSession | null;
  demoMode: boolean;
}

export const Navbar: React.FC<NavbarProps> = ({
  searchQuery,
  onSearchChange,
  onSearchSubmit,
  onToggleSidebar,
  onNavigate,
  onSyncAll,
  isSyncing,
  hasApiKey,
  googleSession,
  demoMode,
}) => {
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      onSearchSubmit(searchQuery.trim());
      setMobileSearchOpen(false);
    }
  };

  return (
    <header className="sticky top-0 z-40 h-14 bg-[#0f0f0f]/95 backdrop-blur-md border-b border-[#242424] px-3 sm:px-4 flex items-center justify-between gap-2">
      {/* Left: Menu + Brand */}
      <div className={`flex items-center gap-2 sm:gap-3 shrink-0 ${mobileSearchOpen ? 'hidden sm:flex' : 'flex'}`}>
        <button
          onClick={onToggleSidebar}
          className="hidden md:flex p-2 rounded-full hover:bg-[#272727] text-white transition"
          aria-label="Toggle menu"
        >
          <Menu className="w-5 h-5" />
        </button>

        <button
          onClick={() => onNavigate('home')}
          className="flex items-center gap-2 group"
          title="StudyTube Home"
        >
          <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-[#ff1a45] to-[#b80025] flex items-center justify-center shadow-md shadow-red-900/30">
            <GraduationCap className="w-5 h-5 text-white" />
          </div>
          <div className="flex flex-col items-start leading-none">
            <span className="font-bold text-[15px] tracking-tight text-white">
              Study<span className="text-[#ff335c]">Tube</span>
            </span>
            <span className="text-[10px] font-medium text-[#2ba640] flex items-center gap-0.5 mt-0.5">
              <ShieldCheck className="w-2.5 h-2.5" />
              {demoMode ? 'Preview' : hasApiKey ? 'Focus Live' : 'Setup'}
            </span>
          </div>
        </button>
      </div>

      {/* Center: Strict Search Bar */}
      <form
        onSubmit={handleSubmit}
        className={`flex-1 max-w-2xl mx-auto ${mobileSearchOpen ? 'flex' : 'hidden sm:flex'} items-center gap-2`}
      >
        {mobileSearchOpen && (
          <button
            type="button"
            onClick={() => setMobileSearchOpen(false)}
            className="p-2 rounded-full hover:bg-[#272727] text-zinc-300 sm:hidden"
            aria-label="Close search"
          >
            <X className="w-5 h-5" />
          </button>
        )}
        <div className="flex flex-1 items-center bg-[#121212] border border-[#303030] focus-within:border-[#3ea6ff] rounded-full overflow-hidden h-10 transition">
          <div className="hidden lg:flex items-center gap-1 pl-3.5 pr-2 text-[11px] font-medium text-[#2ba640] border-r border-[#2a2a2a] shrink-0">
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>Subs + Music</span>
          </div>
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Search subscribed channels & music only..."
            className="flex-1 bg-transparent px-3.5 text-sm text-white placeholder-[#888888] outline-none min-w-0"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => onSearchChange('')}
              className="p-2 text-[#888888] hover:text-white transition"
              aria-label="Clear search"
            >
              <X className="w-4 h-4" />
            </button>
          )}
          <button
            type="submit"
            className="h-full px-4 bg-[#222222] hover:bg-[#303030] border-l border-[#303030] text-white transition flex items-center justify-center"
            aria-label="Search"
          >
            <Search className="w-4 h-4" />
          </button>
        </div>
      </form>

      {/* Right: Actions */}
      <div className={`flex items-center gap-1.5 sm:gap-2 shrink-0 ${mobileSearchOpen ? 'hidden sm:flex' : 'flex'}`}>
        <button
          onClick={() => setMobileSearchOpen(true)}
          className="sm:hidden p-2 rounded-full hover:bg-[#272727] text-white transition"
          aria-label="Open search"
        >
          <Search className="w-5 h-5" />
        </button>

        {hasApiKey && (
          <button
            onClick={onSyncAll}
            disabled={isSyncing}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#222222] hover:bg-[#303030] text-xs font-medium text-white border border-[#333333] transition disabled:opacity-60"
            title="Refresh subscribed channels & music feeds"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isSyncing ? 'animate-spin text-[#3ea6ff]' : ''}`} />
            <span className="hidden sm:inline">{isSyncing ? 'Syncing...' : 'Sync'}</span>
          </button>
        )}

        <button
          onClick={() => onNavigate('settings')}
          className="flex items-center gap-2 pl-1 pr-2.5 sm:pr-3 py-1 rounded-full bg-[#1e1e1e] hover:bg-[#2c2c2c] border border-[#333333] transition"
          title="Settings & Google Sign-In"
        >
          {googleSession?.userPicture ? (
            <img
              src={googleSession.userPicture}
              alt={googleSession.userName || 'Account'}
              className="w-6 h-6 rounded-full object-cover"
            />
          ) : (
            <div className="w-6 h-6 rounded-full bg-[#3ea6ff]/15 text-[#3ea6ff] flex items-center justify-center">
              <LogIn className="w-3.5 h-3.5" />
            </div>
          )}
          <span className="text-xs font-medium text-zinc-100 hidden sm:inline">
            {googleSession?.userName?.split(' ')[0] || (hasApiKey ? 'Settings' : 'Connect')}
          </span>
        </button>
      </div>
    </header>
  );
};
