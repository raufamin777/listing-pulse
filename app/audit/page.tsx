import type { Metadata } from 'next';
import Link from 'next/link';
import AuditTool from '../components/AuditTool';
import Footer from '../components/Footer';

export const metadata: Metadata = {
  title: 'Free Amazon & Walmart Listing Audit',
  description:
    'Paste your Amazon or Walmart listing and instantly check title length, risky claim words, bullet quality, keyword coverage and backend search terms. Free, no signup.',
  alternates: { canonical: '/audit' },
};

const CHECKS = [
  ['Title', 'Length, risky claim words (best, #1, guaranteed…), special characters, ALL-CAPS, and repeated keywords.'],
  ['Bullets', 'Count, length, benefit headlines, shouting in capitals and risky claims.'],
  ['Keywords', 'Which of your target keywords are missing from the title or the whole listing.'],
  ['Backend search terms', 'The 250-byte limit, commas, and words that waste space by repeating your title.'],
];

export default function AuditPage() {
  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col">
      <nav className="bg-white border-b border-slate-200">
        <div className="max-w-6xl mx-auto px-4 h-14 flex items-center justify-between">
          <Link href="/" className="font-bold text-lg hover:text-indigo-600">ListingPulse</Link>
          <Link href="/?start=1" className="text-sm font-medium bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg px-4 py-1.5">Try the AI writer free</Link>
        </div>
      </nav>

      <main className="flex-1 max-w-6xl w-full mx-auto px-4 py-10">
        <header className="max-w-2xl mb-8">
          <h1 className="text-3xl sm:text-4xl font-bold tracking-tight">Free Amazon &amp; Walmart Listing Audit</h1>
          <p className="text-slate-600 mt-3">Paste your listing and see what to fix in seconds: title, bullets, keywords and backend search terms. No signup, and nothing leaves your browser.</p>
        </header>

        <AuditTool />

        <section className="max-w-3xl mt-14">
          <h2 className="text-xl font-bold">What this audit checks</h2>
          <div className="grid sm:grid-cols-2 gap-3 mt-4">
            {CHECKS.map(([t, d]) => (
              <div key={t} className="bg-white rounded-xl border border-slate-200 p-4">
                <div className="font-medium">{t}</div>
                <p className="text-sm text-slate-600 mt-1">{d}</p>
              </div>
            ))}
          </div>
          <p className="text-sm text-slate-500 mt-6">Marketplace rules change and differ by category, so always confirm limits in Seller Central or Walmart Seller Center before you publish. This tool is a checklist of common issues, not a guarantee of ranking or approval.</p>
        </section>
      </main>
      <Footer />
    </div>
  );
}
