/** Estimate password entropy score 0–100 */
export function passwordScore(pw: string): number {
  if (!pw) return 0;
  let pool = 0;
  if (/[a-z]/.test(pw)) pool += 26;
  if (/[A-Z]/.test(pw)) pool += 26;
  if (/[0-9]/.test(pw)) pool += 10;
  if (/[^a-zA-Z0-9]/.test(pw)) pool += 32;
  const entropy = pw.length * Math.log2(pool || 1);
  return Math.min(100, Math.round((entropy / 80) * 100));
}

export function scoreLabel(score: number): { label: string; color: string } {
  if (score >= 80) return { label: 'Very Strong', color: 'var(--kv-accent)' };
  if (score >= 60) return { label: 'Strong', color: 'var(--kv-success)' };
  if (score >= 40) return { label: 'Fair', color: 'var(--kv-warning)' };
  return { label: 'Weak', color: 'var(--kv-danger)' };
}

/** Format ISO timestamp to relative string */
export function relativeTime(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime();
  const m = Math.floor(diff / 60000);
  if (m < 1) return 'just now';
  if (m < 60) return `${m}m ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h ago`;
  const d = Math.floor(h / 24);
  return `${d}d ago`;
}

/** First URL from pipe-delimited list */
export function primaryUrl(urls: string | null): string {
  if (!urls) return '';
  return urls.split('|')[0].trim();
}

/** Derive display domain from URL */
export function domainFromUrl(url: string): string {
  try {
    return new URL(url).hostname.replace('www.', '');
  } catch {
    return url;
  }
}

/** Group entries by first letter of title */
export function groupByLetter<T extends { title: string }>(items: T[]): Map<string, T[]> {
  const map = new Map<string, T[]>();
  for (const item of items) {
    const key = item.title[0]?.toUpperCase() ?? '#';
    const group = map.get(key) ?? [];
    group.push(item);
    map.set(key, group);
  }
  return map;
}

/** Favicon URL via Google service (no tracking) */
export function faviconUrl(url: string): string {
  try {
    const { origin } = new URL(url);
    return `https://www.google.com/s2/favicons?domain=${origin}&sz=32`;
  } catch {
    return '';
  }
}
