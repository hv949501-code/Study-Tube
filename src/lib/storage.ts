import type { AppSettings, Channel, GoogleSession, VideoItem } from '../types/youtube';

const KEYS = {
  settings: 'studytube_settings_v1',
  channels: 'studytube_channels_v1',
  videos: 'studytube_videos_cache_v1',
  music: 'studytube_music_cache_v1',
  watchedShorts: 'studytube_watched_shorts_v1',
  googleSession: 'studytube_google_session_v1',
};

export const DEFAULT_SETTINGS: AppSettings = {
  apiKey: '',
  clientId: '',
  allowMusicInHome: true,
  allowMusicInSearch: true,
  hideWatchedShorts: true,
  demoMode: false,
};

function readJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function writeJson<T>(key: string, value: T): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // ignore storage quota errors
  }
}

export function loadSettings(): AppSettings {
  return { ...DEFAULT_SETTINGS, ...readJson<Partial<AppSettings>>(KEYS.settings, {}) };
}

export function saveSettings(settings: AppSettings): void {
  writeJson(KEYS.settings, settings);
}

export function loadChannels(): Channel[] {
  return readJson<Channel[]>(KEYS.channels, []);
}

export function saveChannels(channels: Channel[]): void {
  writeJson(KEYS.channels, channels);
}

export function loadCachedVideos(): { items: VideoItem[]; updatedAt: number } {
  return readJson(KEYS.videos, { items: [], updatedAt: 0 });
}

export function saveCachedVideos(items: VideoItem[]): void {
  writeJson(KEYS.videos, { items, updatedAt: Date.now() });
}

export function loadCachedMusic(): { items: VideoItem[]; updatedAt: number } {
  return readJson(KEYS.music, { items: [], updatedAt: 0 });
}

export function saveCachedMusic(items: VideoItem[]): void {
  writeJson(KEYS.music, { items, updatedAt: Date.now() });
}

export function loadWatchedShorts(): string[] {
  return readJson<string[]>(KEYS.watchedShorts, []);
}

export function saveWatchedShorts(ids: string[]): void {
  writeJson(KEYS.watchedShorts, Array.from(new Set(ids)));
}

export function loadGoogleSession(): GoogleSession | null {
  const session = readJson<GoogleSession | null>(KEYS.googleSession, null);
  if (!session) return null;
  if (session.expiresAt && Date.now() > session.expiresAt) {
    localStorage.removeItem(KEYS.googleSession);
    return null;
  }
  return session;
}

export function saveGoogleSession(session: GoogleSession | null): void {
  if (!session) {
    localStorage.removeItem(KEYS.googleSession);
    return;
  }
  writeJson(KEYS.googleSession, session);
}

export function clearFeedCaches(): void {
  localStorage.removeItem(KEYS.videos);
  localStorage.removeItem(KEYS.music);
}
