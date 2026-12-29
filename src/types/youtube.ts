export type NavView = 'home' | 'shorts' | 'channels' | 'music' | 'search' | 'watch' | 'settings';

export type ChannelRole = 'all' | 'study' | 'music' | 'other';

export interface Channel {
  id: string;
  title: string;
  handle?: string;
  description: string;
  thumbnail: string;
  uploadsPlaylistId?: string;
  subscriberCount?: string;
  videoCount?: string;
  source: 'google' | 'manual' | 'demo';
  /** Whether videos & shorts from this channel appear in Home / Shorts / Search feeds */
  enabled: boolean;
  /** User-editable tag; ALL channels are visible in Channels view regardless of tag */
  category: Exclude<ChannelRole, 'all'>;
}

export interface VideoItem {
  id: string;
  title: string;
  description: string;
  channelId: string;
  channelTitle: string;
  channelThumbnail?: string;
  thumbnail: string;
  publishedAt: string;
  durationSeconds: number;
  durationFormatted: string;
  viewCount?: string;
  categoryId?: string;
  isShort: boolean;
  source: 'subscription' | 'music';
  isDemo?: boolean;
}

export interface AppSettings {
  apiKey: string;
  clientId: string;
  allowMusicInHome: boolean;
  allowMusicInSearch: boolean;
  hideWatchedShorts: boolean;
  demoMode: boolean;
}

export interface SearchFilterResult {
  query: string;
  results: VideoItem[];
  blockedCount: number;
  fromSubscriptions: number;
  fromMusic: number;
  searchedAt: string;
}

export interface GoogleSession {
  accessToken: string;
  expiresAt: number;
  userEmail?: string;
  userName?: string;
  userPicture?: string;
}
