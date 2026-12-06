import type { MetadataRoute } from 'next';

const base = process.env.NEXT_PUBLIC_SITE_URL ?? 'https://listing-pulse-hazel.vercel.app';

export default function sitemap(): MetadataRoute.Sitemap {
  return ['', '/audit', '/terms', '/privacy', '/refund', '/support'].map((p) => ({ url: base + p }));
}
