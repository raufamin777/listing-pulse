import { byteLen, findBanned } from './listing-utils';

export type Level = 'error' | 'warn' | 'ok' | 'info';
export type Check = { level: Level; label: string; detail: string };
export type AuditInput = {
  marketplace: 'amazon' | 'walmart';
  title: string;
  bullets: string[]; // one per entry, blanks removed
  terms: string;
  keywords: string[];
};
export type AuditResult = { score: number; verdict: string; checks: Check[] };

const STOP = new Set(['and', 'for', 'the', 'with', 'you', 'your', 'our', 'set', 'pack']);

export const TITLE_LIMIT = { amazon: 200, walmart: 100 } as const;

export function auditListing(inp: AuditInput): AuditResult {
  const checks: Check[] = [];
  const add = (level: Level, label: string, detail: string) => checks.push({ level, label, detail });
  const title = inp.title.trim();
  const lim = TITLE_LIMIT[inp.marketplace];
  const bullets = inp.bullets.map((b) => b.trim()).filter(Boolean);
  const terms = inp.terms.trim();

  /* ---- title ---- */
  if (!title) {
    add('error', 'Title is empty', 'Add your product title to start the audit.');
  } else {
    if (title.length > lim) add('error', `Title too long (${title.length}/${lim})`, `Over the ${lim}-character limit used by this tool for ${inp.marketplace}. Shorten it or the marketplace may reject or cut it.`);
    else if (title.length < lim * 0.6) add('warn', `Title is short (${title.length}/${lim})`, 'You have room for more relevant keywords and key features.');
    else add('ok', `Title length is good (${title.length}/${lim})`, '');

    const tb = findBanned(title);
    if (tb.length) add('error', 'Risky claim words in title', `Remove: ${tb.join(', ')}. Marketplaces often flag superlatives, guarantees and unverified claims.`);
    else add('ok', 'No risky claim words in title', '');

    const sc = title.match(/[!$?_{}^¬¦]/g);
    if (sc) add('warn', 'Special characters in title', `Found: ${Array.from(new Set(sc)).join(' ')}. Amazon commonly rejects these in titles.`);

    const words = title.split(/\s+/).filter((w) => /[a-z]/i.test(w));
    const caps = words.filter((w) => w.replace(/[^a-z]/gi, '').length >= 3 && w === w.toUpperCase());
    if (words.length && caps.length / words.length > 0.3) add('warn', 'Too many ALL-CAPS words in title', 'Use Title Case (capitalise the first letter of each word) instead of shouting.');

    const counts = new Map<string, number>();
    for (const w of title.toLowerCase().split(/[^a-z0-9]+/).filter((x) => x.length >= 3 && !STOP.has(x))) counts.set(w, (counts.get(w) ?? 0) + 1);
    const rep = [...counts].filter(([, n]) => n >= 3).map(([w, n]) => `${w} ×${n}`);
    if (rep.length) add('warn', 'Repeated words in title', `${rep.join(', ')}. Words repeated 3+ times look like keyword stuffing.`);
  }

  /* ---- bullets ---- */
  if (bullets.length === 0) {
    add('error', 'No bullet points', 'Add your bullets, one per line. Bullets are where most shoppers decide.');
  } else {
    if (bullets.length < 5) add('warn', `Only ${bullets.length} bullet${bullets.length === 1 ? '' : 's'}`, 'Use all 5 bullets: features, benefits and objections handled.');
    else if (bullets.length > 5) add('warn', `${bullets.length} bullets`, 'Most listings use 5; extra bullets may be hidden or ignored in some categories.');
    else add('ok', '5 bullets', '');

    const long = bullets.map((b, i) => [i + 1, b.length] as const).filter(([, n]) => n > 255);
    const tooLong = long.filter(([, n]) => n > 500);
    const short = bullets.map((b, i) => [i + 1, b.length] as const).filter(([, n]) => n < 30);
    if (tooLong.length) add('error', 'Bullets over 500 characters', `Bullet ${tooLong.map(([i, n]) => `${i} (${n})`).join(', ')}. These risk rejection and nobody reads them.`);
    else if (long.length) add('warn', 'Some bullets are long', `Bullet ${long.map(([i, n]) => `${i} (${n})`).join(', ')}. Shoppers skim; aim for about 150 to 255 characters.`);
    if (short.length) add('warn', 'Some bullets are very short', `Bullet ${short.map(([i]) => i).join(', ')}. Add the benefit, not just a feature.`);
    if (!tooLong.length && !long.length && !short.length) add('ok', 'Bullet lengths look healthy', '');

    const bb = bullets.map((b, i) => [i + 1, findBanned(b)] as const).filter(([, w]) => w.length);
    if (bb.length) add('error', 'Risky claim words in bullets', bb.map(([i, w]) => `Bullet ${i}: ${w.join(', ')}`).join('. ') + '.');
    else add('ok', 'No risky claim words in bullets', '');

    const noHead = bullets.filter((b) => !/^[^:\-–—]{3,45}[:\-–—]/.test(b)).length;
    if (noHead > 0) add('warn', 'Bullets lack a headline', `${noHead} of ${bullets.length} don't start with a short benefit headline like “RUST-PROOF: …”. Headlines make bullets scannable.`);

    const shout = bullets.filter((b) => {
      const l = b.replace(/[^a-z]/gi, '');
      return l.length > 20 && (l.match(/[A-Z]/g)?.length ?? 0) / l.length > 0.6;
    }).length;
    if (shout) add('warn', 'Whole bullets in capitals', `${shout} bullet${shout === 1 ? ' is' : 's are'} mostly capitals. Keep capitals for the headline only.`);
  }

  /* ---- keywords ---- */
  if (inp.keywords.length) {
    const norm = (x: string) => ' ' + x.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim() + ' ';
    const has = (hay: string, k: string) => norm(hay).includes(norm(k));
    const all = `${title} ${bullets.join(' ')}`;
    const notTitle = inp.keywords.filter((k) => !has(title, k));
    const nowhere = inp.keywords.filter((k) => !has(all, k));
    if (nowhere.length) add('error', 'Keywords missing from title and bullets', nowhere.join(', '));
    if (notTitle.length && notTitle.length > nowhere.length) add('warn', 'Keywords not in the title', notTitle.filter((k) => !nowhere.includes(k)).join(', ') + '. Your most important keywords belong in the title.');
    if (!nowhere.length && !notTitle.length) add('ok', `All ${inp.keywords.length} target keywords are in the title`, '');
  } else {
    add('info', 'Add target keywords to check coverage', 'Type your main keywords (comma separated) to see which ones your listing is missing.');
  }

  /* ---- backend search terms ---- */
  if (terms) {
    const b = byteLen(terms);
    if (b > 249) add('error', `Search terms too long (${b}/250 bytes)`, 'Over 250 bytes, Amazon may ignore the whole field. Trim it.');
    else add('ok', `Search terms fit (${b}/250 bytes)`, '');
    if (terms.includes(',')) add('warn', 'Commas in search terms', 'Commas are unnecessary and waste bytes. Separate words with spaces.');
    const inTitle = new Set(title.toLowerCase().split(/[^a-z0-9]+/).filter(Boolean));
    const dupTitle = Array.from(new Set(terms.toLowerCase().split(/[^a-z0-9]+/).filter((w) => w && inTitle.has(w))));
    if (dupTitle.length) add('warn', 'Search terms repeat title words', `${dupTitle.slice(0, 8).join(', ')}${dupTitle.length > 8 ? '…' : ''}. Repeating them wastes bytes; use new synonyms instead.`);
  } else {
    add('info', 'Add backend search terms to check them', 'Optional: paste your hidden search terms to check length and duplicates.');
  }

  const errors = checks.filter((c) => c.level === 'error').length;
  const warns = checks.filter((c) => c.level === 'warn').length;
  const score = title || bullets.length ? Math.max(0, 100 - errors * 15 - warns * 6) : 0;
  const verdict = score >= 85 ? 'Strong' : score >= 65 ? 'Needs work' : 'Weak';
  return { score, verdict, checks };
}

export const BAD_EXAMPLE: AuditInput = {
  marketplace: 'amazon',
  title: 'BEST Garlic Press!!! 100% GUARANTEED Garlic Crusher Garlic Mincer Garlic Press FREE SHIPPING',
  bullets: [
    'Strong and durable',
    'EASY TO CLEAN AND DISHWASHER SAFE SO YOU WILL LOVE IT EVERY DAY AND YOUR FAMILY WILL LOVE IT TOO',
    'Great gift for cooks',
  ],
  terms: 'garlic press, garlic crusher, kitchen tool, garlic mincer, ginger, cooking',
  keywords: ['garlic press', 'stainless steel', 'rust proof'],
};
