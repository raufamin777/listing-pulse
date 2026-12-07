/* Pure helpers for listing generation (kept separate so they are easy to test). */
import disposableDomains from 'disposable-email-domains';

export const BANNED = ['best', '#1', 'guarantee', '100%', 'cure', 'free shipping', 'fda', 'eco-friendly'];

const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// Whole-word match (so "secure" does not trip "cure"), allowing simple suffixes like "guaranteed".
const BANNED_RE = BANNED.map((w) => ({
  w,
  re: new RegExp('(?<![\\w])' + esc(w) + (/^[a-z]+$/i.test(w) ? '(?:s|d|ed)?' : '') + '(?![\\w])', 'i'),
}));

export const findBanned = (text: string): string[] => BANNED_RE.filter(({ re }) => re.test(text)).map(({ w }) => w);

export const byteLen = (s: string) => new TextEncoder().encode(s).length;

/** Cut to `limit` characters at a word boundary instead of mid-word. */
export function trimToChars(input: string, limit: number): string {
  const s = input.trim();
  if (s.length <= limit) return s;
  const cut = s.slice(0, limit);
  const i = cut.lastIndexOf(' ');
  const out = i > limit * 0.6 ? cut.slice(0, i) : cut;
  return out.replace(/[\s,;:\-–|]+$/, '');
}

/**
 * Clean backend search terms: no commas, no duplicates, no words already in the title,
 * and strictly within `maxBytes` (whole words only).
 */
export function cleanTerms(raw: string, title: string, maxBytes = 249): string {
  const inTitle = new Set(title.toLowerCase().split(/[^a-z0-9]+/).filter(Boolean));
  const seen = new Set<string>();
  const out: string[] = [];
  let used = 0;
  for (const w of raw.replace(/,/g, ' ').split(/\s+/).filter(Boolean)) {
    const k = w.toLowerCase();
    if (inTitle.has(k) || seen.has(k)) continue;
    const add = byteLen(w) + (out.length ? 1 : 0);
    if (used + add > maxBytes) break;
    seen.add(k);
    out.push(w);
    used += add;
  }
  return out.join(' ');
}

export const LIMITS = { name: 150, specs: 3000, keywords: 500, reviews: 4000 };
export const MARKETS = ['amazon', 'walmart'] as const;
export const TONES = ['Persuasive', 'Professional', 'Friendly'] as const;

export type CleanInput = {
  marketplace: (typeof MARKETS)[number];
  tone: (typeof TONES)[number];
  name: string;
  specs: string;
  keywords: string;
  reviews: string;
};

/** Validate + normalise the request body. Returns an error string or the clean input. */
export function validateInput(body: unknown): { error: string } | { value: CleanInput } {
  if (!body || typeof body !== 'object') return { error: 'Invalid request.' };
  const b = body as Record<string, unknown>;
  const str = (v: unknown) => (typeof v === 'string' ? v.trim() : '');
  const marketplace = MARKETS.find((m) => m === b.marketplace) ?? 'amazon';
  const tone = TONES.find((t) => t === b.tone) ?? 'Persuasive';
  const name = str(b.name);
  const specs = str(b.specs);
  const keywords = str(b.keywords);
  const reviews = str(b.reviews);
  if (!name) return { error: 'Please enter a Product Name.' };
  if (specs.split('\n').filter((l) => l.trim()).length < 2) return { error: 'Please enter at least 2 supplier specs (one per line).' };
  if (name.length > LIMITS.name) return { error: `Product name is too long (max ${LIMITS.name} characters).` };
  if (specs.length > LIMITS.specs) return { error: `Specs are too long (max ${LIMITS.specs} characters).` };
  if (keywords.length > LIMITS.keywords) return { error: `Keywords are too long (max ${LIMITS.keywords} characters).` };
  if (reviews.length > LIMITS.reviews) return { error: `Reviews are too long (max ${LIMITS.reviews} characters).` };
  return { value: { marketplace, tone, name, specs, keywords, reviews } };
}

/** Normalise an email so alias tricks (a.b+x@gmail.com) compare equal. Used to block self-referrals. */
export function normalizeEmail(email: string | null | undefined): string {
  const e = (email ?? '').trim().toLowerCase();
  const at = e.lastIndexOf('@');
  if (at < 1) return e;
  let local = e.slice(0, at).split('+')[0];
  let domain = e.slice(at + 1);
  if (domain === 'googlemail.com') domain = 'gmail.com';
  if (domain === 'gmail.com') local = local.replace(/\./g, '');
  return `${local}@${domain}`;
}

const DISPOSABLE_SET = new Set<string>(disposableDomains as string[]);

/** Returns true if the email uses a known temporary/burner domain. */
export function isDisposableEmail(email: string | null | undefined): boolean {
  const e = (email ?? '').trim().toLowerCase();
  const at = e.lastIndexOf('@');
  if (at < 1) return false;
  const domain = e.slice(at + 1);
  return DISPOSABLE_SET.has(domain);
}
