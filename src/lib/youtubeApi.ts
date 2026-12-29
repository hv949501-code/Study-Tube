import type { Channel, GoogleSession, SearchFilterResult, VideoItem } from '../types/youtube';
import {
  decodeHtmlEntities,
  extractChannelIdentifier,
  formatDuration,
  isLikelyShort,
  parseIsoDuration,
} from './format';

const YT_BASE = 'https://www.googleapis.com/youtube/v3';

declare global {
  interface Window {
    google?: {
      accounts?: {
        oauth2?: {
          initTokenClient: (config: {
            client_id: string;
            scope: string;
            callback: (response: {
              access_token?: string;
              expires_in?: number;
              error?: string;
              error_description?: string;
            }) => void;
            error_callback?: (err: { type?: string; message?: string }) => void;
          }) => { requestAccessToken: (opts?: { prompt?: string }) => void };
        };
      };
    };
  }
}

export class YouTubeApiError extends Error {
  status?: number;
  constructor(message: string, status?: number) {
    super(message);
    this.name = 'YouTubeApiError';
    this.status = status;
  }
}

async function ytFetch<T>(
  endpoint: string,
  params: Record<string, string | number | undefined>,
  opts: { apiKey?: string; accessToken?: string }
): Promise<T> {
  const url = new URL(`${YT_BASE}/${endpoint}`);
  Object.entries(params).forEach(([k, v]) => {
    if (v !== undefined && v !== '') {
      url.searchParams.set(k, String(v));
    }
  });
  if (opts.apiKey) {
    url.searchParams.set('key', opts.apiKey);
  }
  const headers: Record<string, string> = {};
  if (opts.accessToken) {
    headers.Authorization = `Bearer ${opts.accessToken}`;
  }
  const res = await fetch(url.toString(), { headers });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const apiMsg =
      data?.error?.message ||
      `YouTube API request failed (${res.status}). Check your API key, quota, or OAuth token.`;
    throw new YouTubeApiError(apiMsg, res.status);
  }
  return data as T;
}

export function loadGoogleIdentityScript(): Promise<void> {
  return new Promise((resolve, reject) => {
    if (window.google?.accounts?.oauth2) {
      resolve();
      return;
    }
    const existing = document.querySelector<HTMLScriptElement>(
      'script[src="https://accounts.google.com/gsi/client"]'
    );
    if (existing) {
      existing.addEventListener('load', () => resolve());
      existing.addEventListener('error', () => reject(new Error('Failed to load Google Sign-In script.')));
      return;
    }
    const script = document.createElement('script');
    script.src = 'https://accounts.google.com/gsi/client';
    script.async = true;
    script.defer = true;
    script.onload = () => resolve();
    script.onerror = () => reject(new Error('Failed to load Google Sign-In script.'));
    document.head.appendChild(script);
  });
}

export async function requestGoogleSession(clientId: string): Promise<GoogleSession> {
  if (!clientId.trim()) {
    throw new Error('Please enter your Google OAuth 2.0 Client ID in Settings first.');
  }
  await loadGoogleIdentityScript();
  const oauth2 = window.google?.accounts?.oauth2;
  if (!oauth2) {
    throw new Error('Google Identity Services could not initialize.');
  }

  return new Promise((resolve, reject) => {
    const client = oauth2.initTokenClient({
      client_id: clientId.trim(),
      scope:
        'https://www.googleapis.com/auth/youtube.readonly https://www.googleapis.com/auth/userinfo.profile https://www.googleapis.com/auth/userinfo.email',
      callback: async (response) => {
        if (response.error || !response.access_token) {
          reject(new Error(response.error_description || response.error || 'Google sign-in failed.'));
          return;
        }
        const expiresAt = Date.now() + (response.expires_in || 3600) * 1000 - 30_000;
        let userEmail: string | undefined;
        let userName: string | undefined;
        let userPicture: string | undefined;
        try {
          const infoRes = await fetch('https://www.googleapis.com/oauth2/v3/userinfo', {
            headers: { Authorization: `Bearer ${response.access_token}` },
          });
          if (infoRes.ok) {
            const info = await infoRes.json();
            userEmail = info.email;
            userName = info.name;
            userPicture = info.picture;
          }
        } catch {
          // optional profile metadata
        }
        resolve({
          accessToken: response.access_token,
          expiresAt,
          userEmail,
          userName,
          userPicture,
        });
      },
      error_callback: (err) => {
        reject(new Error(err?.message || 'Google sign-in popup was closed or blocked.'));
      },
    });
    client.requestAccessToken({ prompt: 'consent' });
  });
}

interface RawSubscriptionItem {
  snippet?: {
    title?: string;
    description?: string;
    resourceId?: { channelId?: string };
    thumbnails?: {
      high?: { url?: string };
      medium?: { url?: string };
      default?: { url?: string };
    };
  };
}

interface RawChannelItem {
  id: string;
  snippet?: {
    title?: string;
    customUrl?: string;
    description?: string;
    thumbnails?: {
      high?: { url?: string };
      medium?: { url?: string };
      default?: { url?: string };
    };
  };
  contentDetails?: {
    relatedPlaylists?: { uploads?: string };
  };
  statistics?: {
    subscriberCount?: string;
    videoCount?: string;
  };
}

interface RawVideoItem {
  id: string;
  snippet?: {
    title?: string;
    description?: string;
    channelId?: string;
    channelTitle?: string;
    publishedAt?: string;
    categoryId?: string;
    thumbnails?: {
      maxres?: { url?: string };
      high?: { url?: string };
      medium?: { url?: string };
      default?: { url?: string };
    };
  };
  contentDetails?: {
    duration?: string;
  };
  statistics?: {
    viewCount?: string;
  };
}

function pickThumb(
  t?: { maxres?: { url?: string }; high?: { url?: string }; medium?: { url?: string }; default?: { url?: string } }
): string {
  return t?.maxres?.url || t?.high?.url || t?.medium?.url || t?.default?.url || '';
}

function chunkArray<T>(arr: T[], size: number): T[][] {
  const out: T[][] = [];
  for (let i = 0; i < arr.length; i += size) out.push(arr.slice(i, i + size));
  return out;
}

/**
 * Fetches ALL subscribed channels for the signed-in Google user,
 * whether educational or not (per user preference).
 */
export async function fetchMySubscriptions(
  accessToken: string,
  apiKey?: string,
  maxChannels = 200
): Promise<Channel[]> {
  const channelIds: string[] = [];
  const fallbackMap = new Map<string, Channel>();
  let pageToken: string | undefined;

  while (channelIds.length < maxChannels) {
    const data = await ytFetch<{
      items?: RawSubscriptionItem[];
      nextPageToken?: string;
    }>(
      'subscriptions',
      {
        part: 'snippet',
        mine: 'true',
        maxResults: 50,
        order: 'alphabetical',
        pageToken,
      },
      { accessToken, apiKey }
    );

    for (const item of data.items || []) {
      const id = item.snippet?.resourceId?.channelId;
      if (!id) continue;
      channelIds.push(id);
      fallbackMap.set(id, {
        id,
        title: decodeHtmlEntities(item.snippet?.title || 'Unknown Channel'),
        description: item.snippet?.description || '',
        thumbnail: pickThumb(item.snippet?.thumbnails),
        source: 'google',
        enabled: true,
        category: 'other',
      });
    }

    if (!data.nextPageToken || !data.items?.length) break;
    pageToken = data.nextPageToken;
  }

  if (!channelIds.length) return [];

  // Enrich with uploadsPlaylistId, handle, subscriberCount, videoCount
  const enriched: Channel[] = [];
  for (const batch of chunkArray(channelIds, 50)) {
    const res = await ytFetch<{ items?: RawChannelItem[] }>(
      'channels',
      {
        part: 'snippet,contentDetails,statistics',
        id: batch.join(','),
      },
      { accessToken, apiKey }
    );
    const seen = new Set<string>();
    for (const ch of res.items || []) {
      seen.add(ch.id);
      enriched.push({
        id: ch.id,
        title: decodeHtmlEntities(ch.snippet?.title || 'Unknown Channel'),
        handle: ch.snippet?.customUrl,
        description: ch.snippet?.description || '',
        thumbnail: pickThumb(ch.snippet?.thumbnails),
        uploadsPlaylistId: ch.contentDetails?.relatedPlaylists?.uploads,
        subscriberCount: ch.statistics?.subscriberCount,
        videoCount: ch.statistics?.videoCount,
        source: 'google',
        enabled: true,
        category: 'other',
      });
    }
    for (const id of batch) {
      if (!seen.has(id)) {
        const fb = fallbackMap.get(id);
        if (fb) enriched.push(fb);
      }
    }
  }

  return enriched.sort((a, b) => a.title.localeCompare(b.title));
}

/**
 * Resolves a YouTube channel from URL, @handle, UC... ID, or channel name search.
 */
export async function resolveChannel(input: string, apiKey: string): Promise<Channel> {
  if (!apiKey.trim()) {
    throw new Error('Add your YouTube Data API v3 Key in Settings to search live channels.');
  }
  const parsed = extractChannelIdentifier(input);
  let targetId: string | undefined;

  if (parsed.type === 'id') {
    targetId = parsed.value;
  } else if (parsed.type === 'handle') {
    const res = await ytFetch<{ items?: RawChannelItem[] }>(
      'channels',
      {
        part: 'snippet,contentDetails,statistics',
        forHandle: parsed.value.replace(/^@/, ''),
      },
      { apiKey }
    );
    const ch = res.items?.[0];
    if (ch) {
      return {
        id: ch.id,
        title: decodeHtmlEntities(ch.snippet?.title || parsed.value),
        handle: ch.snippet?.customUrl,
        description: ch.snippet?.description || '',
        thumbnail: pickThumb(ch.snippet?.thumbnails),
        uploadsPlaylistId: ch.contentDetails?.relatedPlaylists?.uploads,
        subscriberCount: ch.statistics?.subscriberCount,
        videoCount: ch.statistics?.videoCount,
        source: 'manual',
        enabled: true,
        category: 'study',
      };
    }
  }

  if (!targetId) {
    const searchRes = await ytFetch<{
      items?: Array<{ id?: { channelId?: string } }>;
    }>(
      'search',
      {
        part: 'snippet',
        type: 'channel',
        maxResults: 1,
        q: parsed.value,
      },
      { apiKey }
    );
    targetId = searchRes.items?.[0]?.id?.channelId;
  }

  if (!targetId) {
    throw new Error(`No YouTube channel found for "${input}". Try pasting the @handle or channel URL.`);
  }

  const chRes = await ytFetch<{ items?: RawChannelItem[] }>(
    'channels',
    {
      part: 'snippet,contentDetails,statistics',
      id: targetId,
    },
    { apiKey }
  );
  const ch = chRes.items?.[0];
  if (!ch) {
    throw new Error(`Channel details could not be loaded for "${input}".`);
  }

  return {
    id: ch.id,
    title: decodeHtmlEntities(ch.snippet?.title || input),
    handle: ch.snippet?.customUrl,
    description: ch.snippet?.description || '',
    thumbnail: pickThumb(ch.snippet?.thumbnails),
    uploadsPlaylistId: ch.contentDetails?.relatedPlaylists?.uploads,
    subscriberCount: ch.statistics?.subscriberCount,
    videoCount: ch.statistics?.videoCount,
    source: 'manual',
    enabled: true,
    category: 'study',
  };
}

/**
 * Fetches rich video metadata for a list of video IDs.
 */
async function hydrateVideos(
  ids: string[],
  source: 'subscription' | 'music',
  apiKey: string,
  channelThumbMap?: Map<string, string>
): Promise<VideoItem[]> {
  const uniqueIds = Array.from(new Set(ids)).filter(Boolean);
  if (!uniqueIds.length) return [];

  const results: VideoItem[] = [];
  for (const batch of chunkArray(uniqueIds, 50)) {
    const res = await ytFetch<{ items?: RawVideoItem[] }>(
      'videos',
      {
        part: 'snippet,contentDetails,statistics',
        id: batch.join(','),
      },
      { apiKey }
    );
    for (const v of res.items || []) {
      const durationSeconds = parseIsoDuration(v.contentDetails?.duration);
      const title = decodeHtmlEntities(v.snippet?.title || '');
      const description = v.snippet?.description || '';
      const channelId = v.snippet?.channelId || '';
      results.push({
        id: v.id,
        title,
        description,
        channelId,
        channelTitle: decodeHtmlEntities(v.snippet?.channelTitle || ''),
        channelThumbnail: channelThumbMap?.get(channelId),
        thumbnail: pickThumb(v.snippet?.thumbnails),
        publishedAt: v.snippet?.publishedAt || '',
        durationSeconds,
        durationFormatted: formatDuration(durationSeconds),
        viewCount: v.statistics?.viewCount,
        categoryId: v.snippet?.categoryId,
        isShort: source === 'subscription' && isLikelyShort(durationSeconds, title, description),
        source,
      });
    }
  }
  return results;
}

/**
 * Fetches recent uploads (both lectures & Shorts) from enabled subscribed channels.
 * Uses uploads playlist (1 quota unit/channel) instead of search (100 quota units!).
 */
export async function fetchSubscribedFeed(
  channels: Channel[],
  apiKey: string,
  perChannel = 10,
  maxChannelsToPoll = 25
): Promise<VideoItem[]> {
  const activeChannels = channels.filter((c) => c.enabled && c.source !== 'demo').slice(0, maxChannelsToPoll);
  if (!activeChannels.length || !apiKey.trim()) return [];

  const thumbMap = new Map<string, string>();
  activeChannels.forEach((c) => thumbMap.set(c.id, c.thumbnail));

  const videoIds: string[] = [];
  await Promise.all(
    activeChannels.map(async (ch) => {
      const playlistId = ch.uploadsPlaylistId || (ch.id.startsWith('UC') ? `UU${ch.id.slice(2)}` : '');
      if (!playlistId) return;
      try {
        const res = await ytFetch<{
          items?: Array<{ contentDetails?: { videoId?: string } }>;
        }>(
          'playlistItems',
          {
            part: 'contentDetails',
            playlistId,
            maxResults: perChannel,
          },
          { apiKey }
        );
        for (const item of res.items || []) {
          if (item.contentDetails?.videoId) {
            videoIds.push(item.contentDetails.videoId);
          }
        }
      } catch {
        // Skip private/empty playlists without breaking the whole feed
      }
    })
  );

  const hydrated = await hydrateVideos(videoIds, 'subscription', apiKey, thumbMap);
  return hydrated.sort((a, b) => new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime());
}

/**
 * Fetches Music & Mixes (YouTube videoCategoryId = 10).
 */
export async function fetchMusicMixes(
  apiKey: string,
  query = 'lofi study music mix songs'
): Promise<VideoItem[]> {
  if (!apiKey.trim()) return [];
  const res = await ytFetch<{
    items?: Array<{ id?: { videoId?: string } }>;
  }>(
    'search',
    {
      part: 'snippet',
      type: 'video',
      videoCategoryId: '10',
      maxResults: 16,
      q: query,
      safeSearch: 'strict',
    },
    { apiKey }
  );
  const ids = (res.items || []).map((i) => i.id?.videoId || '').filter(Boolean);
  return hydrateVideos(ids, 'music', apiKey);
}

/**
 * Strict Focus Search:
 * - Searches subscribed channels directly (matching channel titles/IDs)
 * - Optionally includes Music & Mixes (videoCategoryId=10)
 * - Filters out ALL non-subscribed comedy/prank/vlog/gaming videos!
 */
export async function strictSearch(
  query: string,
  channels: Channel[],
  cachedVideos: VideoItem[],
  apiKey: string,
  allowMusicInSearch: boolean
): Promise<SearchFilterResult> {
  const cleanQuery = query.trim();
  const qLower = cleanQuery.toLowerCase();
  const enabledChannels = channels.filter((c) => c.enabled && c.source !== 'demo');
  const enabledChannelIds = new Set(enabledChannels.map((c) => c.id));
  const thumbMap = new Map<string, string>();
  enabledChannels.forEach((c) => thumbMap.set(c.id, c.thumbnail));

  // 1. Instant local match across already-synced subscription videos
  const localMatches = cachedVideos.filter(
    (v) =>
      !v.isDemo &&
      enabledChannelIds.has(v.channelId) &&
      (v.title.toLowerCase().includes(qLower) ||
        v.channelTitle.toLowerCase().includes(qLower) ||
        v.description.toLowerCase().includes(qLower))
  );

  // 2. Live YouTube API check for Music (category 10) + verifying general query against subscribed IDs
  const musicIds: string[] = [];
  const generalSubMatchedIds: string[] = [];
  let blockedCount = 0;

  if (apiKey.trim()) {
    const tasks: Promise<void>[] = [];

    // Search general YouTube briefly to capture fresh videos from subscribed channels
    // while strictly blocking every non-subscribed result.
    tasks.push(
      ytFetch<{
        items?: Array<{ id?: { videoId?: string }; snippet?: { channelId?: string } }>;
      }>(
        'search',
        {
          part: 'snippet',
          type: 'video',
          maxResults: 25,
          q: cleanQuery,
          safeSearch: 'strict',
        },
        { apiKey }
      )
        .then((res) => {
          for (const item of res.items || []) {
            const vid = item.id?.videoId;
            const cid = item.snippet?.channelId;
            if (!vid || !cid) continue;
            if (enabledChannelIds.has(cid)) {
              generalSubMatchedIds.push(vid);
            } else {
              blockedCount += 1;
            }
          }
        })
        .catch(() => {})
    );

    // Search specifically inside Music & Mixes (category 10) if enabled
    if (allowMusicInSearch) {
      tasks.push(
        ytFetch<{
          items?: Array<{ id?: { videoId?: string } }>;
        }>(
          'search',
          {
            part: 'snippet',
            type: 'video',
            videoCategoryId: '10',
            maxResults: 12,
            q: cleanQuery,
            safeSearch: 'strict',
          },
          { apiKey }
        )
          .then((res) => {
            for (const item of res.items || []) {
              if (item.id?.videoId) musicIds.push(item.id.videoId);
            }
          })
          .catch(() => {})
      );
    }

    await Promise.all(tasks);
  }

  const [subHydrated, musicHydrated] = await Promise.all([
    hydrateVideos(generalSubMatchedIds, 'subscription', apiKey, thumbMap),
    allowMusicInSearch ? hydrateVideos(musicIds, 'music', apiKey) : Promise.resolve([]),
  ]);

  // Deduplicate keeping subscription source priority
  const byId = new Map<string, VideoItem>();
  for (const v of localMatches) byId.set(v.id, v);
  for (const v of subHydrated) byId.set(v.id, v);
  for (const v of musicHydrated) {
    if (!byId.has(v.id)) {
      // Double check categoryId is actually Music (10)
      if (v.categoryId === '10') {
        byId.set(v.id, v);
      } else {
        blockedCount += 1;
      }
    }
  }

  const results = Array.from(byId.values());
  const fromSubscriptions = results.filter((v) => v.source === 'subscription').length;
  const fromMusic = results.filter((v) => v.source === 'music').length;

  return {
    query: cleanQuery,
    results,
    blockedCount,
    fromSubscriptions,
    fromMusic,
    searchedAt: new Date().toISOString(),
  };
}
