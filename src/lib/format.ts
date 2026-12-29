export function parseIsoDuration(iso: string | undefined): number {
  if (!iso) return 0;
  const match = iso.match(/PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?/);
  if (!match) return 0;
  const hours = parseInt(match[1] || '0', 10);
  const minutes = parseInt(match[2] || '0', 10);
  const seconds = parseInt(match[3] || '0', 10);
  return hours * 3600 + minutes * 60 + seconds;
}

export function formatDuration(totalSeconds: number): string {
  if (!totalSeconds || totalSeconds <= 0) return '0:00';
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  if (hours > 0) {
    return `${hours}:${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
  }
  return `${minutes}:${String(seconds).padStart(2, '0')}`;
}

export function formatCount(raw: string | number | undefined): string {
  if (raw === undefined || raw === null || raw === '') return '';
  const num = typeof raw === 'string' ? parseInt(raw, 10) : raw;
  if (Number.isNaN(num)) return String(raw);
  if (num >= 1_000_000_000) return `${(num / 1_000_000_000).toFixed(1).replace(/\.0$/, '')}B`;
  if (num >= 1_000_000) return `${(num / 1_000_000).toFixed(1).replace(/\.0$/, '')}M`;
  if (num >= 1_000) return `${(num / 1_000).toFixed(1).replace(/\.0$/, '')}K`;
  return String(num);
}

export function formatRelativeTime(isoDate: string): string {
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) return '';
  const diffSec = Math.floor((Date.now() - date.getTime()) / 1000);
  if (diffSec < 60) return 'just now';
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  const diffDay = Math.floor(diffHr / 24);
  if (diffDay < 30) return `${diffDay}d ago`;
  const diffMonth = Math.floor(diffDay / 30);
  if (diffMonth < 12) return `${diffMonth}mo ago`;
  const diffYear = Math.floor(diffDay / 365);
  return `${diffYear}y ago`;
}

export function isLikelyShort(durationSeconds: number, title: string, description = ''): boolean {
  if (durationSeconds > 0 && durationSeconds <= 62) return true;
  const combined = `${title} ${description}`.toLowerCase();
  if (combined.includes('#shorts') || combined.includes('#short')) {
    return durationSeconds === 0 || durationSeconds <= 90;
  }
  return false;
}

export function extractChannelIdentifier(input: string): {
  type: 'id' | 'handle' | 'query';
  value: string;
} {
  const trimmed = input.trim();
  if (/^UC[a-zA-Z0-9_-]{20,}$/.test(trimmed)) {
    return { type: 'id', value: trimmed };
  }
  try {
    const url = new URL(trimmed.startsWith('http') ? trimmed : `https://${trimmed}`);
    if (url.hostname.includes('youtube.com')) {
      const parts = url.pathname.split('/').filter(Boolean);
      if (parts[0] === 'channel' && parts[1]) {
        return { type: 'id', value: parts[1] };
      }
      if (parts[0] && parts[0].startsWith('@')) {
        return { type: 'handle', value: parts[0] };
      }
      if ((parts[0] === 'c' || parts[0] === 'user') && parts[1]) {
        return { type: 'query', value: parts[1] };
      }
    }
  } catch {
    // not a URL
  }
  if (trimmed.startsWith('@')) {
    return { type: 'handle', value: trimmed };
  }
  return { type: 'query', value: trimmed };
}

export function decodeHtmlEntities(text: string): string {
  const txt = document.createElement('textarea');
  txt.innerHTML = text;
  return txt.value;
}
