'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { auditListing, BAD_EXAMPLE, TITLE_LIMIT, type Level } from '../../lib/audit';

const inp = 'w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-300';
const STYLE: Record<Level, { box: string; icon: string }> = {
  error: { box: 'border-red-200 bg-red-50 text-red-800', icon: '✕' },
  warn: { box: 'border-amber-200 bg-amber-50 text-amber-800', icon: '!' },
  ok: { box: 'border-emerald-200 bg-emerald-50 text-emerald-800', icon: '✓' },
  info: { box: 'border-slate-200 bg-slate-50 text-slate-600', icon: 'i' },
};

export default function AuditTool() {
  const [mk, setMk] = useState<'amazon' | 'walmart'>('amazon');
  const [title, setTitle] = useState('');
  const [bullets, setBullets] = useState('');
  const [terms, setTerms] = useState('');
  const [kw, setKw] = useState('');

  const bulletList = useMemo(() => bullets.split('\n').map((b) => b.trim()).filter(Boolean), [bullets]);
  const keywords = useMemo(() => kw.split(',').map((k) => k.trim()).filter(Boolean), [kw]);
  const started = title.trim() !== '' || bulletList.length > 0;
  const result = useMemo(
    () => auditListing({ marketplace: mk, title, bullets: bulletList, terms, keywords }),
    [mk, title, bulletList, terms, keywords]
  );

  const loadExample = () => {
    setMk(BAD_EXAMPLE.marketplace);
    setTitle(BAD_EXAMPLE.title);
    setBullets(BAD_EXAMPLE.bullets.join('\n'));
    setTerms(BAD_EXAMPLE.terms);
    setKw(BAD_EXAMPLE.keywords.join(', '));
  };

  // Carry the listing into the generator so the visitor does not retype it.
  const rewrite = () => {
    try {
      sessionStorage.setItem(
        'lp_prefill',
        JSON.stringify({ mk, name: title.slice(0, 150), specs: bulletList.join('\n').slice(0, 3000), kw: keywords.join(', ').slice(0, 500) })
      );
    } catch {
      /* storage blocked: the generator just opens empty */
    }
  };

  const color = result.score >= 85 ? 'text-emerald-600' : result.score >= 65 ? 'text-amber-600' : 'text-red-600';
  const order: Level[] = ['error', 'warn', 'ok', 'info'];
  const sorted = [...result.checks].sort((a, b) => order.indexOf(a.level) - order.indexOf(b.level));
  const problems = result.checks.filter((c) => c.level === 'error' || c.level === 'warn').length;

  return (
    <div className="grid lg:grid-cols-2 gap-6">
      <section className="bg-white rounded-xl border border-slate-200 shadow-sm p-5 space-y-4 self-start">
        <div className="flex items-center justify-between">
          <h2 className="font-semibold">Your current listing</h2>
          <button onClick={loadExample} className="text-xs font-medium text-indigo-600 hover:underline">Load a bad example</button>
        </div>
        <div className="grid grid-cols-2 gap-1 bg-slate-100 rounded-lg p-1">
          {(['amazon', 'walmart'] as const).map((m) => (
            <button key={m} onClick={() => setMk(m)} className={'rounded-md py-1.5 text-sm font-medium capitalize ' + (mk === m ? 'bg-white shadow text-indigo-700' : 'text-slate-500')}>{m}</button>
          ))}
        </div>
        <label className="block text-xs font-medium text-slate-600">
          Product title <span className="float-right text-slate-400">{title.length}/{TITLE_LIMIT[mk]}</span>
          <textarea rows={2} className={inp + ' mt-1'} value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Paste your current product title" />
        </label>
        <label className="block text-xs font-medium text-slate-600">Bullet points (one per line)
          <textarea rows={6} className={inp + ' mt-1'} value={bullets} onChange={(e) => setBullets(e.target.value)} placeholder="Paste your bullets, one per line" />
        </label>
        <label className="block text-xs font-medium text-slate-600">Target keywords <span className="text-slate-400">(optional, comma separated)</span>
          <input className={inp + ' mt-1'} value={kw} onChange={(e) => setKw(e.target.value)} placeholder="garlic press, stainless steel" />
        </label>
        <label className="block text-xs font-medium text-slate-600">Backend search terms <span className="text-slate-400">(optional)</span>
          <textarea rows={2} className={inp + ' mt-1'} value={terms} onChange={(e) => setTerms(e.target.value)} placeholder="Paste your hidden search terms" />
        </label>
        <p className="text-[11px] text-slate-400">Everything is checked in your browser. Nothing you paste here is sent or saved.</p>
      </section>

      <section className="space-y-4">
        {!started ? (
          <div className="min-h-[280px] flex flex-col items-center justify-center text-center text-slate-500 border-2 border-dashed border-slate-300 rounded-xl p-8">
            <p className="font-medium text-slate-700">Your audit appears here as you type</p>
            <p className="text-sm mt-1">Paste a listing, or click “Load a bad example” to see how it works.</p>
          </div>
        ) : (
          <>
            <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-5 flex items-center gap-5">
              <div className="text-center">
                <div className={'text-5xl font-bold leading-none ' + color}>{result.score}</div>
                <div className="text-xs text-slate-500 mt-1">out of 100</div>
              </div>
              <div>
                <div className="font-semibold">{result.verdict}</div>
                <div className="text-sm text-slate-500">{problems === 0 ? 'No problems found in the checks below.' : `${problems} thing${problems === 1 ? '' : 's'} to fix.`}</div>
                <div className="text-[11px] text-slate-400 mt-1">A checklist of common issues, not a ranking guarantee.</div>
              </div>
            </div>

            <div className="space-y-2">
              {sorted.map((c, i) => (
                <div key={i} className={'rounded-lg border p-3 text-sm flex gap-3 ' + STYLE[c.level].box}>
                  <span className="font-bold w-4 text-center shrink-0">{STYLE[c.level].icon}</span>
                  <div>
                    <div className="font-medium">{c.label}</div>
                    {c.detail && <div className="text-xs mt-0.5 opacity-90">{c.detail}</div>}
                  </div>
                </div>
              ))}
            </div>

            <div className="rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 text-white p-5">
              <div className="font-semibold">Want these fixed automatically?</div>
              <p className="text-sm opacity-90 mt-1">ListingPulse rewrites your title, 5 bullets, description and search terms from your specs and competitor complaints. 3 free credits, no card.</p>
              <Link href="/?start=1" onClick={rewrite} className="inline-block mt-3 bg-white text-indigo-700 font-medium text-sm rounded-lg px-4 py-2 hover:bg-indigo-50">Rewrite this listing with AI</Link>
            </div>
          </>
        )}
      </section>
    </div>
  );
}
