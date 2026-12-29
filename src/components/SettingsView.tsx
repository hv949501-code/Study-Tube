import React, { useState } from 'react';
import {
  CheckCircle2,
  Download,
  ExternalLink,
  KeyRound,
  LogIn,
  LogOut,
  Monitor,
  Music,
  RefreshCw,
  RotateCcw,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Trash2,
} from 'lucide-react';
import type { AppSettings, GoogleSession } from '../types/youtube';

interface SettingsViewProps {
  settings: AppSettings;
  googleSession: GoogleSession | null;
  onSaveSettings: (next: AppSettings) => void;
  onGoogleSignIn: () => Promise<void>;
  onGoogleSignOut: () => void;
  onResetWatchedShorts: () => void;
  onClearCache: () => void;
  watchedShortsCount: number;
  deferredInstallPrompt: Event | null;
  onInstallPwa: () => void;
}

export const SettingsView: React.FC<SettingsViewProps> = ({
  settings,
  googleSession,
  onSaveSettings,
  onGoogleSignIn,
  onGoogleSignOut,
  onResetWatchedShorts,
  onClearCache,
  watchedShortsCount,
  deferredInstallPrompt,
  onInstallPwa,
}) => {
  const [apiKey, setApiKey] = useState(settings.apiKey);
  const [clientId, setClientId] = useState(settings.clientId);
  const [savedNotice, setSavedNotice] = useState(false);
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState('');

  const handleSaveKeys = (e: React.FormEvent) => {
    e.preventDefault();
    onSaveSettings({
      ...settings,
      apiKey: apiKey.trim(),
      clientId: clientId.trim(),
      demoMode: apiKey.trim() ? false : settings.demoMode,
    });
    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 2500);
  };

  const handleSignInClick = async () => {
    setAuthError('');
    // Persist latest clientId first
    onSaveSettings({
      ...settings,
      apiKey: apiKey.trim(),
      clientId: clientId.trim(),
    });
    setAuthLoading(true);
    try {
      await onGoogleSignIn();
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Google Sign-In failed.');
    } finally {
      setAuthLoading(false);
    }
  };

  const originUrl = typeof window !== 'undefined' ? window.location.origin : 'http://localhost:5173';

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-6 space-y-6">
      <div>
        <h1 className="text-xl sm:text-2xl font-bold text-white flex items-center gap-2.5">
          <KeyRound className="w-6 h-6 text-[#3ea6ff]" />
          YouTube API &amp; Focus Settings
        </h1>
        <p className="text-xs sm:text-sm text-[#aaaaaa] mt-1">
          Your API key and OAuth Client ID are stored locally on your device (`localStorage`) — never sent to any third-party server.
        </p>
      </div>

      {/* Live API & Google OAuth Setup */}
      <form
        onSubmit={handleSaveKeys}
        className="p-5 rounded-2xl bg-[#161616] border border-[#2a2a2a] space-y-4"
      >
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-sm font-bold text-white">1. Connect Live YouTube Data API v3</h2>
          <a
            href="https://console.cloud.google.com/apis/library/youtube.googleapis.com"
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1 text-[11px] font-medium text-[#3ea6ff] hover:underline"
          >
            Google Cloud Console
            <ExternalLink className="w-3 h-3" />
          </a>
        </div>

        <div className="space-y-1.5">
          <label className="text-xs font-medium text-zinc-300 block">
            YouTube Data API v3 Key <span className="text-[#ff6b6b]">*</span>
          </label>
          <input
            type="password"
            value={apiKey}
            onChange={(e) => setApiKey(e.target.value)}
            placeholder="AIzaSy..."
            className="w-full h-10 px-3.5 rounded-xl bg-[#0f0f0f] border border-[#333333] focus:border-[#3ea6ff] text-sm text-white placeholder-[#666666] outline-none"
          />
          <p className="text-[11px] text-[#888888]">
            Required for live channel lookup, video uploads, Shorts detection, Music mixes, and strict search.
          </p>
        </div>

        <div className="space-y-1.5">
          <label className="text-xs font-medium text-zinc-300 block">
            Google OAuth 2.0 Web Client ID (for syncing real YouTube subscriptions)
          </label>
          <input
            type="text"
            value={clientId}
            onChange={(e) => setClientId(e.target.value)}
            placeholder="123456789-abcdef.apps.googleusercontent.com"
            className="w-full h-10 px-3.5 rounded-xl bg-[#0f0f0f] border border-[#333333] focus:border-[#3ea6ff] text-sm text-white placeholder-[#666666] outline-none"
          />
          <p className="text-[11px] text-[#888888]">
            In Google Cloud Console → OAuth Client ID → add Authorized JavaScript Origin:{' '}
            <code className="px-1.5 py-0.5 rounded bg-[#222222] text-zinc-200">{originUrl}</code>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 pt-1">
          <button
            type="submit"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-white text-black text-xs font-bold hover:bg-zinc-200 transition"
          >
            {savedNotice ? (
              <>
                <CheckCircle2 className="w-4 h-4 text-[#16a34a]" />
                Saved!
              </>
            ) : (
              'Save API Credentials'
            )}
          </button>

          {googleSession ? (
            <button
              type="button"
              onClick={onGoogleSignOut}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-[#2a1919] text-[#ff8080] border border-[#ff4d4d]/30 text-xs font-semibold hover:bg-[#362020] transition"
            >
              <LogOut className="w-3.5 h-3.5" />
              Sign out ({googleSession.userEmail || 'Google'})
            </button>
          ) : (
            <button
              type="button"
              onClick={handleSignInClick}
              disabled={authLoading || !clientId.trim()}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-[#3ea6ff] text-black text-xs font-bold hover:bg-[#62b5ff] transition disabled:opacity-40"
            >
              <LogIn className="w-3.5 h-3.5" />
              {authLoading ? 'Connecting...' : 'Sign in with Google & Sync Subs'}
            </button>
          )}
        </div>
        {authError && <p className="text-xs text-[#ff6b6b]">{authError}</p>}
      </form>

      {/* Focus & Music Controls */}
      <div className="p-5 rounded-2xl bg-[#161616] border border-[#2a2a2a] space-y-4">
        <h2 className="text-sm font-bold text-white flex items-center gap-2">
          <ShieldCheck className="w-4 h-4 text-[#4ade80]" />
          2. Feed &amp; Music Preferences
        </h2>

        <label className="flex items-center justify-between gap-4 cursor-pointer">
          <div>
            <p className="text-xs font-semibold text-white flex items-center gap-1.5">
              <Music className="w-3.5 h-3.5 text-[#2dd4bf]" />
              Allow Music &amp; Mixes on Home
            </p>
            <p className="text-[11px] text-[#888888] mt-0.5">
              Show songs &amp; focus mixes alongside your subscribed channels on the Home screen.
            </p>
          </div>
          <input
            type="checkbox"
            checked={settings.allowMusicInHome}
            onChange={(e) =>
              onSaveSettings({ ...settings, allowMusicInHome: e.target.checked })
            }
            className="w-5 h-5 accent-[#2ba640] rounded cursor-pointer"
          />
        </label>

        <label className="flex items-center justify-between gap-4 cursor-pointer pt-3 border-t border-[#242424]">
          <div>
            <p className="text-xs font-semibold text-white flex items-center gap-1.5">
              <Music className="w-3.5 h-3.5 text-[#2dd4bf]" />
              Allow Music &amp; Mixes in Search
            </p>
            <p className="text-[11px] text-[#888888] mt-0.5">
              Let students search for songs &amp; mixes while still blocking comedy, pranks &amp; unrelated videos.
            </p>
          </div>
          <input
            type="checkbox"
            checked={settings.allowMusicInSearch}
            onChange={(e) =>
              onSaveSettings({ ...settings, allowMusicInSearch: e.target.checked })
            }
            className="w-5 h-5 accent-[#2ba640] rounded cursor-pointer"
          />
        </label>

        <label className="flex items-center justify-between gap-4 cursor-pointer pt-3 border-t border-[#242424]">
          <div>
            <p className="text-xs font-semibold text-white">Hide already-watched Shorts</p>
            <p className="text-[11px] text-[#888888] mt-0.5">
              Once you finish a Short from a subscribed channel, skip it next time so you quickly reach &ldquo;End of Feed&rdquo;.
            </p>
          </div>
          <input
            type="checkbox"
            checked={settings.hideWatchedShorts}
            onChange={(e) =>
              onSaveSettings({ ...settings, hideWatchedShorts: e.target.checked })
            }
            className="w-5 h-5 accent-[#2ba640] rounded cursor-pointer"
          />
        </label>

        <label className="flex items-center justify-between gap-4 cursor-pointer pt-3 border-t border-[#242424]">
          <div>
            <p className="text-xs font-semibold text-white flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-[#3ea6ff]" />
              Preview Mode (Sample Data)
            </p>
            <p className="text-[11px] text-[#888888] mt-0.5">
              Show sample PW, Khan Sir, Next Toppers &amp; Lofi channels when live API key isn&apos;t added.
            </p>
          </div>
          <input
            type="checkbox"
            checked={settings.demoMode}
            onChange={(e) => onSaveSettings({ ...settings, demoMode: e.target.checked })}
            className="w-5 h-5 accent-[#3ea6ff] rounded cursor-pointer"
          />
        </label>
      </div>

      {/* Maintenance & Reset */}
      <div className="p-5 rounded-2xl bg-[#161616] border border-[#2a2a2a] flex flex-wrap gap-2.5">
        <button
          onClick={onResetWatchedShorts}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#222222] hover:bg-[#303030] border border-[#333333] text-xs font-semibold text-zinc-200 transition"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          Reset Watched Shorts ({watchedShortsCount})
        </button>
        <button
          onClick={onClearCache}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#222222] hover:bg-[#303030] border border-[#333333] text-xs font-semibold text-zinc-200 transition"
        >
          <Trash2 className="w-3.5 h-3.5" />
          Clear Cached Feeds
        </button>
      </div>

      {/* Install on Mobile & Desktop */}
      <div className="p-5 rounded-2xl bg-[#14191e] border border-[#3ea6ff]/25 space-y-3">
        <h2 className="text-sm font-bold text-white flex items-center gap-2">
          <Download className="w-4 h-4 text-[#3ea6ff]" />
          3. Install on Web, Mobile &amp; Desktop
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs text-[#b5c2d1]">
          <div className="p-3 rounded-xl bg-[#0f1317] border border-[#25303b]">
            <p className="font-semibold text-white flex items-center gap-1.5 mb-1">
              <Smartphone className="w-3.5 h-3.5 text-[#3ea6ff]" />
              Android / iPhone
            </p>
            <p className="leading-relaxed">
              Open in Chrome/Safari → Menu → <strong>Add to Home Screen</strong>. Runs full-screen like a native app!
            </p>
          </div>
          <div className="p-3 rounded-xl bg-[#0f1317] border border-[#25303b]">
            <p className="font-semibold text-white flex items-center gap-1.5 mb-1">
              <Monitor className="w-3.5 h-3.5 text-[#3ea6ff]" />
              Windows / Mac / Linux
            </p>
            <p className="leading-relaxed">
              In Chrome or Edge click the <strong>Install StudyTube</strong> icon in the address bar for a dedicated desktop window.
            </p>
          </div>
        </div>
        {deferredInstallPrompt && (
          <button
            onClick={onInstallPwa}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#3ea6ff] text-black text-xs font-bold hover:bg-[#62b5ff] transition"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            Install StudyTube App Now
          </button>
        )}
      </div>
    </div>
  );
};
