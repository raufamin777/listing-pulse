import Link from 'next/link';
import { LEGAL, SUPPORT_EMAIL } from '../../lib/legal';
import Footer from './Footer';

export default function LegalPage({ k }: { k: keyof typeof LEGAL }) {
  const doc = LEGAL[k];
  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col">
      <nav className="bg-white border-b border-slate-200">
        <div className="max-w-3xl mx-auto px-4 h-14 flex items-center">
          <Link href="/" className="font-bold text-lg hover:text-indigo-600">← ListingPulse</Link>
        </div>
      </nav>
      <main className="flex-1 max-w-3xl w-full mx-auto px-4 py-10">
        <h1 className="text-3xl font-bold">{doc.t}</h1>
        {doc.p.map((x, i) => <p key={i} className="text-slate-600 mt-4 leading-relaxed">{x}</p>)}
        <p className="mt-6">Contact: <a className="text-indigo-600 underline" href={`mailto:${SUPPORT_EMAIL}`}>{SUPPORT_EMAIL}</a></p>
      </main>
      <Footer />
    </div>
  );
}
