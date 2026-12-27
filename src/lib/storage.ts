import { DEFAULT_STUDIO_DATA } from '../data/defaultStudio';

export function cleanInstagramUrl(url: string): string {
  const trimmed = url.trim();
  if (!trimmed) return DEFAULT_STUDIO_DATA.settings.instagramUrl;
  try {
    const parsed = new URL(trimmed.startsWith('http') ? trimmed : `https://${trimmed}`);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
      return DEFAULT_STUDIO_DATA.settings.instagramUrl;
    }
    parsed.search = '';
    parsed.hash = '';
    return parsed.toString();
  } catch {
    return DEFAULT_STUDIO_DATA.settings.instagramUrl;
  }
}

export function extractInstagramHandle(url: string): string {
  try {
    const parsed = new URL(cleanInstagramUrl(url));
    const segments = parsed.pathname.split('/').filter(Boolean);
    return segments[0] ? `@${segments[0]}` : '@kuntal.visuals';
  } catch {
    return '@kuntal.visuals';
  }
}

export function getInstagramDmUrl(url: string): string {
  try {
    const parsed = new URL(cleanInstagramUrl(url));
    const segments = parsed.pathname.split('/').filter(Boolean);
    if (segments[0] && segments[0] !== 'p' && segments[0] !== 'reel') {
      return `https://ig.me/m/${encodeURIComponent(segments[0])}`;
    }
    return cleanInstagramUrl(url);
  } catch {
    return 'https://ig.me/m/kuntal.visuals';
  }
}

export function sanitizeWhatsappNumber(raw: string): string {
  return raw.replace(/[^\d]/g, '');
}
