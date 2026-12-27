const FALLBACK_INSTAGRAM_URL = 'https://www.instagram.com/kuntal.visuals/';

export function cleanInstagramUrl(url: string): string {
  const trimmed = url.trim();
  if (!trimmed) return FALLBACK_INSTAGRAM_URL;
  try {
    const parsed = new URL(trimmed.startsWith('http') ? trimmed : `https://${trimmed}`);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
      return FALLBACK_INSTAGRAM_URL;
    }
    parsed.search = '';
    parsed.hash = '';
    return parsed.toString();
  } catch {
    return FALLBACK_INSTAGRAM_URL;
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

const _OBF_MASK = [75, 86, 115, 41, 109];
const _OBF_DATA = 'YG9CCVV6ZkIdTXplShxU';

function decodeContactValue(encoded: string): string {
  if (typeof atob !== 'function') return '';
  try {
    const raw = atob(encoded);
    const bytes = new Uint8Array(raw.length);
    for (let i = 0; i < raw.length; i++) {
      bytes[i] = raw.charCodeAt(i) ^ _OBF_MASK[i % _OBF_MASK.length];
    }
    return new TextDecoder().decode(bytes);
  } catch {
    return '';
  }
}

/**
 * Reads the contact phone/WhatsApp number from VITE_CONTACT_PHONE when provided
 * (recommended for open-source deployments), otherwise decodes the obfuscated
 * default at runtime so raw digits are not stored in plaintext in the repository.
 */
export function resolveContactPhone(): string {
  const fromEnv =
    typeof import.meta !== 'undefined' && import.meta.env
      ? import.meta.env.VITE_CONTACT_PHONE?.trim()
      : undefined;
  if (fromEnv) return fromEnv;
  return decodeContactValue(_OBF_DATA);
}

