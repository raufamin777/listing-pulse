import Link from 'next/link';
import { SUPPORT_EMAIL } from '../../lib/legal';

const LINKS = [
  ['/audit', 'Free Listing Audit'],
  ['/terms', 'Terms of Service'],
  ['/privacy', 'Privacy Policy'],
  ['/refund', 'Refund Policy'],
  ['/support', 'Support'],
] as const;

export default function Footer() {
  return (
    <footer className="border-t border-slate-200 bg-white mt-10">
      <div className="max-w-6xl mx-auto px-4 py-6 flex flex-wrap items-center justify-between gap-3 text-sm text-slate-500">
        <span>© 2026 ListingPulse. All rights reserved.</span>
        <div className="flex flex-wrap gap-x-4 gap-y-1">
          {LINKS.map(([href, label]) => (
            <Link key={href} href={href} className="hover:text-indigo-600 hover:underline">{label}</Link>
          ))}
          <a href={`mailto:${SUPPORT_EMAIL}`} className="hover:text-indigo-600 hover:underline">{SUPPORT_EMAIL}</a>
        </div>
      </div>
    </footer>
  );
}
