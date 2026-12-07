'use client';

import { useEffect, useRef, useState, type ReactNode } from 'react';
import Link from 'next/link';
import type { User } from '@supabase/supabase-js';
import { Turnstile, type TurnstileInstance } from '@marsidev/react-turnstile';
import { supabase } from '../lib/supabase';
import Footer from './components/Footer';

/* ---------- types ---------- */
type Bullet = { h: string; b: string; solves: string | null };
type Listing = {
  title: string; titleB: string; bullets: Bullet[]; desc: string; terms: string;
  lim: number; score: number; hit: number; kwn: number; solved: number; revn: number; flags: string[];
};
type Market = 'amazon' | 'walmart';
type Form = { name: string; specs: string; kw: string; rev: string };
type Hist = { id: string; n: string; mk: Market; s: number; o: Listing };
type HistRow = { id: string; name: string; marketplace: Market; score: number; output: Listing; created_at: string };
type ListingRow = { id: string; name: string; marketplace: Market; score: number; output: Listing };

/* ---------- constants ---------- */
const P = {
  check: '<path d="M20 6 9 17l-5-5"/>',
  copy: '<rect width="14" height="14" x="8" y="8" rx="2"/><path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2"/>',
  x: '<path d="M18 6 6 18M6 6l12 12"/>',
  spark: '<path d="m12 3-1.9 5.8a2 2 0 0 1-1.3 1.3L3 12l5.8 1.9a2 2 0 0 1 1.3 1.3L12 21l1.9-5.8a2 2 0 0 1 1.3-1.3L21 12l-5.8-1.9a2 2 0 0 1-1.3-1.3Z"/>',
  shield: '<path d="M20 13c0 5-3.5 7.5-7.7 8.9a1 1 0 0 1-.6 0C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.2-2.7a1.2 1.2 0 0 1 1.6 0C14.5 3.8 17 5 19 5a1 1 0 0 1 1 1z"/>',
};

const EMPTY: Form = { name: '', specs: '', kw: '', rev: '' };
const SAMPLE: Form = {
  name: 'Heavy-Duty Stainless Steel Garlic Press',
  specs: '18/10 stainless steel body\nLarge chamber holds 3 cloves\nDishwasher safe\nErgonomic non-slip handle\nIncludes silicone cleaning brush\nLifetime replacement warranty',
  kw: 'garlic press, garlic crusher, garlic mincer, kitchen gadget, ginger press, stainless steel',
  rev: 'Handle bent after two weeks\nRusted after a few dishwasher cycles\nHard to clean, garlic gets stuck in the holes\nHurts my hand when pressing\nToo small, have to cut cloves in half',
};

// Static example shown on the public landing page (no API call, no credit).
const SAMPLE_OUTPUT: Listing = {
  title: 'Heavy-Duty Stainless Steel Garlic Press - Garlic Crusher and Mincer with Large Chamber - Rust-Proof, Dishwasher Safe, Non-Slip Ergonomic Handle with Cleaning Brush',
  titleB: '',
  lim: 200, score: 92, hit: 5, kwn: 6, solved: 5, revn: 5, flags: [], desc: '',
  bullets: [
    { h: 'BUILT TO LAST, NEVER BENDS', b: 'Forged 18/10 stainless steel with a reinforced hinge stays rigid under pressure, so it won’t bend or snap like flimsy presses.', solves: 'Handle bent after two weeks' },
    { h: 'RUST-PROOF AND DISHWASHER SAFE', b: 'Premium corrosion-resistant stainless steel survives repeated dishwasher cycles with no rust or discoloration.', solves: 'Rusted after a few dishwasher cycles' },
    { h: 'CLEANS IN SECONDS', b: 'The included silicone cleaning brush pushes out every bit of garlic, so there’s no more picking at the holes.', solves: 'Hard to clean, garlic gets stuck in the holes' },
  ],
  terms: 'ginger squeezer mincing crushing cooking chef gift cooks home essentials utensil press tool',
};

// Single source of truth for pricing copy (landing page + upgrade modal).
const PLANS: [string, number, string[]][] = [
  ['Starter', 19, ['50 listings per month', 'Amazon and Walmart modes', 'Competitor review mining', 'A/B title variants and Listing Score', 'Compliance checker', 'Email support']],
  ['Pro', 39, ['Unlimited listings (fair use)', 'Everything in Starter', 'Priority support']],
];

const FAQ: [string, string][] = [
  ['Do I need to paste competitor reviews?', 'No, but it is the fastest way to get bullets that answer real buyer complaints. Without them you still get an SEO title, bullets, description and search terms.'],
  ['Does it work for Walmart as well as Amazon?', 'Yes. Pick Amazon or Walmart before you generate and the character limits and style adjust automatically.'],
  ['Can I trust the output as-is?', 'Treat it as a strong first draft. Always check facts, trademarks and marketplace policies before you publish. The Listing Score is a guide, not a ranking guarantee.'],
  ['Can I cancel or get a refund?', 'Cancel any time. If you are not happy with your first paid subscription, email us within 14 days for a full refund.'],
];

const bytes = (s: string) => new TextEncoder().encode(s).length;

const DISPOSABLE_DOMAINS = [
  'tempmail.com', '10minutemail.com', 'mailinator.com', 'guerrillamail.com', 'yopmail.com', 'trashmail.com',
  'throwawaymail.com', 'fakeinbox.com', 'getnada.com', 'sharklasers.com', 'dispostable.com', 'temp-mail.org',
];
const isDisposable = (email: string) => {
  const domain = email.trim().toLowerCase().split('@').pop() ?? '';
  return DISPOSABLE_DOMAINS.some((d) => domain === d || domain.endsWith('.' + d));
};
const inp = 'w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500';

/* ---------- small components ---------- */
function Ic({ n, c = 'w-4 h-4' }: { n: keyof typeof P; c?: string }) {
  return (
    <svg className={c} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" dangerouslySetInnerHTML={{ __html: P[n] }} />
  );
}

function CopyBtn({ text }: { text: string }) {
  const [ok, setOk] = useState(false);
  return (
    <button
      onClick={() => {
        navigator.clipboard?.writeText(text).catch(() => {});
        setOk(true);
        setTimeout(() => setOk(false), 1500);
      }}
      className={'flex items-center gap-1 text-xs font-medium px-2.5 py-1 rounded-md border ' + (ok ? 'bg-emerald-50 border-emerald-300 text-emerald-700' : 'bg-white border-slate-300 text-slate-600 hover:bg-slate-50')}
    >
      <Ic n={ok ? 'check' : 'copy'} c="w-3.5 h-3.5" />
      {ok ? 'Copied!' : 'Copy'}
    </button>
  );
}

function Card({ title, counter, over, text, children }: { title: string; counter: string; over?: boolean; text: string; children: ReactNode }) {
  return (
    <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-4">
      <div className="flex items-center justify-between mb-2 gap-2">
        <h3 className="font-semibold text-sm">{title}</h3>
        <div className="flex items-center gap-2">
          <span className={'text-xs tabular-nums ' + (over ? 'text-red-600' : 'text-slate-500')}>{counter}</span>
          <CopyBtn text={text} />
        </div>
      </div>
      {children}
    </div>
  );
}

function Dot({ v }: { v: number }) {
  return <span className={'font-semibold ' + (v >= 80 ? 'text-emerald-600' : v >= 60 ? 'text-amber-600' : 'text-red-600')}>{v}</span>;
}

function AuthModal({ onClose }: { onClose: () => void }) {
  const [mode, setMode] = useState<'in' | 'up' | 'forgot'>('in');
  const [email, setEmail] = useState('');
  const [pw, setPw] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [info, setInfo] = useState('');
  const [captchaToken, setCaptchaToken] = useState('');
  const tsRef = useRef<TurnstileInstance>(null);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErr('');
    setInfo('');
    if (!email.trim() || (mode !== 'forgot' && pw.length < 6)) {
      setErr(mode === 'forgot' ? 'Enter your email address.' : 'Enter a valid email and a password of at least 6 characters.');
      return;
    }
    if (isDisposable(email)) {
      setErr('Please use a permanent personal or business email address.');
      return;
    }
    if (!captchaToken) {
      setErr('Please complete the security check.');
      return;
    }
    setBusy(true);
    try {
      if (mode === 'forgot') {
        const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), { redirectTo: window.location.origin + '/?reset=1', captchaToken });
        if (error) setErr(error.message);
        else setInfo('If an account exists for that email, a reset link is on its way.');
      } else if (mode === 'in') {
        const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password: pw, options: { captchaToken } });
        if (error) setErr(error.message);
        else onClose();
      } else {
        let ref: string | undefined;
        try {
          ref = localStorage.getItem('lp_ref') || undefined; // set when the visitor arrived through a friend's invite link
        } catch {
          /* storage blocked */
        }
        const { data, error } = await supabase.auth.signUp({ email: email.trim(), password: pw, options: { captchaToken, data: ref ? { ref } : undefined } });
        if (error) setErr(error.message);
        else if (data.session) onClose();
        else setInfo('Check your email to confirm your account, then sign in.');
      }
    } catch {
      setErr('Something went wrong. Please try again.');
    } finally {
      setBusy(false);
      // Turnstile tokens are single-use: clear the token and reset the widget after every submission.
      setCaptchaToken('');
      tsRef.current?.reset();
    }
  };

  return (
    <div className="fixed inset-0 z-30 bg-slate-900/60 flex items-center justify-center p-4" onClick={onClose}>
      <div className="bg-white rounded-2xl max-w-sm w-full p-6 relative" onClick={(e) => e.stopPropagation()}>
        <button className="absolute right-4 top-4 text-slate-400" onClick={onClose}><Ic n="x" c="w-5 h-5" /></button>
        <h2 className="text-xl font-bold">{mode === 'in' ? 'Welcome back' : mode === 'up' ? 'Create your account' : 'Reset your password'}</h2>
        <p className="text-sm text-slate-500 mb-4">{mode === 'in' ? 'Sign in to generate and save listings.' : mode === 'up' ? 'Sign up to get free credits and save your listings.' : 'We will email you a link to choose a new password.'}</p>
        <form onSubmit={submit} className="space-y-3">
          <label className="block text-xs font-medium text-slate-600">Email
            <input type="email" autoComplete="email" className={inp + ' mt-1'} value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@store.com" />
          </label>
          {mode !== 'forgot' && (
            <label className="block text-xs font-medium text-slate-600">Password
              <input type="password" autoComplete={mode === 'in' ? 'current-password' : 'new-password'} className={inp + ' mt-1'} value={pw} onChange={(e) => setPw(e.target.value)} placeholder="At least 6 characters" />
            </label>
          )}
          {mode === 'in' && (
            <button type="button" onClick={() => { setMode('forgot'); setErr(''); setInfo(''); }} className="text-xs text-indigo-600 hover:underline">Forgot password?</button>
          )}
          <Turnstile
            ref={tsRef}
            siteKey={process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY!}
            onSuccess={setCaptchaToken}
            onExpire={() => setCaptchaToken('')}
          />
          {err && <div className="text-xs rounded-lg border border-red-200 bg-red-50 text-red-700 p-2.5">{err}</div>}
          {info && <div className="text-xs rounded-lg border border-emerald-200 bg-emerald-50 text-emerald-700 p-2.5">{info}</div>}
          <button type="submit" disabled={busy || !captchaToken} className="w-full bg-indigo-600 hover:bg-indigo-700 disabled:opacity-70 text-white font-medium rounded-lg py-2.5">
            {busy ? 'Please wait…' : mode === 'in' ? 'Sign In' : mode === 'up' ? 'Sign Up' : 'Send reset link'}
          </button>
        </form>
        <p className="text-xs text-slate-500 text-center mt-4">
          {mode === 'in' ? 'New to ListingPulse?' : mode === 'up' ? 'Already have an account?' : 'Remembered it?'}{' '}
          <button onClick={() => { setMode(mode === 'in' ? 'up' : 'in'); setErr(''); setInfo(''); }} className="text-indigo-600 font-medium hover:underline">
            {mode === 'in' ? 'Create an account' : 'Sign in'}
          </button>
        </p>
      </div>
    </div>
  );
}

function NewPasswordModal({ onDone, onCancel }: { onDone: (msg: string) => void; onCancel: () => void }) {
  const [pw, setPw] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (pw.length < 6) {
      setErr('Password must be at least 6 characters.');
      return;
    }
    setBusy(true);
    const { error } = await supabase.auth.updateUser({ password: pw });
    setBusy(false);
    if (error) setErr(error.message);
    else onDone('Password updated. You are signed in.');
  };
  return (
    <div className="fixed inset-0 z-30 bg-slate-900/60 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl max-w-sm w-full p-6">
        <h2 className="text-xl font-bold">Choose a new password</h2>
        <form onSubmit={submit} className="space-y-3 mt-4">
          <input type="password" autoComplete="new-password" className={inp} value={pw} onChange={(e) => setPw(e.target.value)} placeholder="New password (6+ characters)" />
          {err && <div className="text-xs rounded-lg border border-red-200 bg-red-50 text-red-700 p-2.5">{err}</div>}
          <button type="submit" disabled={busy} className="w-full bg-indigo-600 hover:bg-indigo-700 disabled:opacity-70 text-white font-medium rounded-lg py-2.5">{busy ? 'Saving…' : 'Update password'}</button>
          <button type="button" onClick={onCancel} className="w-full text-sm text-slate-500 hover:text-slate-700">Cancel</button>
        </form>
      </div>
    </div>
  );
}

const HIST_PAGE = 20;

async function fetchHistory(userId: string, paid: boolean, from: number, query: string, market: 'all' | Market) {
  let qb = supabase.from('listings').select('id, name, marketplace, score, output, created_at').eq('user_id', userId);
  const term = query.trim().replace(/[%_,()]/g, ' ').trim();
  if (term) qb = qb.ilike('name', '%' + term + '%');
  if (market !== 'all') qb = qb.eq('marketplace', market);
  const size = paid ? HIST_PAGE : 5;
  const { data } = await qb.order('created_at', { ascending: false }).range(from, from + size - 1);
  const list = (data ?? []) as HistRow[];
  return { list, more: paid && list.length === size };
}

function HistoryModal({ userId, paid, onClose, onOpen, onDeleted, onUpgrade, getToken, flash }: {
  userId: string; paid: boolean; onClose: () => void; onOpen: (r: HistRow) => void; onDeleted: (id: string) => void;
  onUpgrade: () => void; getToken: () => Promise<string>; flash: (m: string) => void;
}) {
  const [rows, setRows] = useState<HistRow[] | null>(null);
  const [more, setMore] = useState(false);
  const [total, setTotal] = useState<number | null>(null);
  const [q, setQ] = useState('');
  const [mkf, setMkf] = useState<'all' | Market>('all');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let alive = true;
    (async () => {
      const res = await fetchHistory(userId, paid, 0, '', 'all');
      const { count } = await supabase.from('listings').select('id', { count: 'exact', head: true }).eq('user_id', userId);
      if (!alive) return;
      setRows(res.list);
      setMore(res.more);
      setTotal(count ?? null);
    })();
    return () => {
      alive = false;
    };
  }, [userId, paid]);

  const run = async (query: string, market: 'all' | Market) => {
    setBusy(true);
    const res = await fetchHistory(userId, paid, 0, query, market);
    setRows(res.list);
    setMore(res.more);
    setBusy(false);
  };
  const loadMore = async () => {
    if (!rows) return;
    setBusy(true);
    const res = await fetchHistory(userId, paid, rows.length, q, mkf);
    setRows([...rows, ...res.list]);
    setMore(res.more);
    setBusy(false);
  };
  const del = async (id: string) => {
    if (!window.confirm('Delete this saved listing? This cannot be undone.')) return;
    const res = await fetch('/api/listings/' + encodeURIComponent(id), { method: 'DELETE', headers: { Authorization: 'Bearer ' + (await getToken()) } });
    if (res.ok) {
      setRows((r) => (r ? r.filter((x) => x.id !== id) : r));
      setTotal((t) => (t === null ? t : Math.max(0, t - 1)));
      onDeleted(id);
    } else {
      flash('Could not delete this listing. Please try again.');
    }
  };

  return (
    <div className="fixed inset-0 z-30 bg-slate-900/60 flex items-center justify-center p-4" onClick={onClose}>
      <div className="bg-white rounded-2xl max-w-2xl w-full max-h-[85vh] flex flex-col relative" onClick={(e) => e.stopPropagation()}>
        <div className="p-5 border-b border-slate-100">
          <button className="absolute right-4 top-4 text-slate-400" onClick={onClose}><Ic n="x" c="w-5 h-5" /></button>
          <h2 className="text-xl font-bold">Listing history</h2>
          <p className="text-sm text-slate-500">{total === null ? 'Loading…' : total + ' saved listing' + (total === 1 ? '' : 's')}</p>
          {paid ? (
            <div className="flex flex-wrap gap-2 mt-3">
              <form onSubmit={(e) => { e.preventDefault(); run(q, mkf); }} className="flex-1 min-w-[180px] flex gap-2">
                <input className={inp} value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search by product name" />
                <button type="submit" className="text-sm font-medium bg-slate-900 text-white rounded-lg px-3">Search</button>
              </form>
              <div className="flex bg-slate-100 rounded-lg p-0.5 text-xs font-medium">
                {(['all', 'amazon', 'walmart'] as const).map((m) => (
                  <button key={m} onClick={() => { setMkf(m); run(q, m); }} className={'px-2.5 rounded-md capitalize ' + (mkf === m ? 'bg-white shadow text-indigo-700' : 'text-slate-500')}>{m}</button>
                ))}
              </div>
            </div>
          ) : (
            total !== null && total > 5 && (
              <div className="mt-3 rounded-lg border border-indigo-200 bg-indigo-50 text-indigo-800 text-xs p-3 flex items-center justify-between gap-3">
                <span>The free plan shows your last 5 listings. Upgrade to search, filter and open all {total}.</span>
                <button onClick={onUpgrade} className="shrink-0 bg-indigo-600 text-white rounded-md px-3 py-1.5 font-medium">Upgrade</button>
              </div>
            )
          )}
        </div>
        <div className="overflow-y-auto p-5 space-y-2">
          {rows === null && <div className="h-16 bg-slate-100 rounded-lg animate-pulse" />}
          {rows !== null && rows.length === 0 && <p className="text-sm text-slate-500 text-center py-8">{q || mkf !== 'all' ? 'No listings match your search.' : 'No saved listings yet.'}</p>}
          {rows?.map((r) => (
            <div key={r.id} className="flex items-center gap-3 border border-slate-200 rounded-lg p-3">
              <div className="min-w-0 flex-1">
                <div className="text-sm font-medium truncate">{r.name}</div>
                <div className="text-xs text-slate-500 capitalize">{r.marketplace} · score <Dot v={r.score} /> · {new Date(r.created_at).toLocaleDateString()}</div>
              </div>
              <button onClick={() => onOpen(r)} className="text-xs font-medium bg-indigo-600 text-white rounded-md px-3 py-1.5">Open</button>
              <button onClick={() => del(r.id)} className="text-xs text-red-600 hover:underline">Delete</button>
            </div>
          ))}
          {more && <button onClick={loadMore} disabled={busy} className="w-full text-sm font-medium border border-slate-300 rounded-lg py-2 hover:bg-slate-50 disabled:opacity-60">{busy ? 'Loading…' : 'Load more'}</button>}
        </div>
      </div>
    </div>
  );
}

function ReferralCard({ code, count }: { code: string; count: number }) {
  const link = (typeof window !== 'undefined' ? window.location.origin : '') + '/?ref=' + code;
  return (
    <div className="rounded-lg border border-indigo-100 bg-indigo-50 p-3">
      <div className="text-xs font-semibold text-indigo-800">Invite a friend: you both get +3 credits</div>
      <div className="flex items-center gap-1.5 mt-2">
        <input readOnly value={link} onFocus={(e) => e.currentTarget.select()} className="flex-1 min-w-0 rounded-md border border-indigo-200 bg-white px-2 py-1.5 text-xs text-slate-600" />
        <CopyBtn text={link} />
      </div>
      <p className="text-[11px] text-indigo-700/80 mt-1.5">{count}/10 rewarded. Credits arrive once your friend confirms their email and creates their first listing.</p>
    </div>
  );
}

function Landing({ onDemo, onBuy }: { onDemo: () => void; onBuy: (p: string) => void }) {
  const o = SAMPLE_OUTPUT;
  const toPricing = () => document.getElementById('pricing')?.scrollIntoView({ behavior: 'smooth' });
  const steps = [
    ['1', 'Paste your product info', 'Add supplier specs, target keywords and the negative reviews your competitors get.'],
    ['2', 'Generate in seconds', 'ListingPulse writes an SEO title, 5 bullets, a description and backend search terms.'],
    ['3', 'Copy and publish', 'Every field has a one-click copy button and a live character or byte counter.'],
  ];
  const plans = PLANS;
  return (
    <div>
      <header className="bg-gradient-to-b from-indigo-50 to-slate-50">
        <div className="max-w-4xl mx-auto px-4 pt-16 pb-14 text-center">
          <span className="text-xs font-semibold bg-indigo-100 text-indigo-700 rounded-full px-3 py-1">For Amazon and Walmart sellers</span>
          <h1 className="text-4xl sm:text-5xl font-extrabold tracking-tight mt-4">Turn supplier specs and competitor complaints into listings that convert</h1>
          <p className="text-slate-600 mt-4 max-w-2xl mx-auto">ListingPulse is an AI listing optimizer. Paste your raw specs and your competitors’ negative reviews, and get an SEO-ready title, bullets that answer buyer complaints, a description and backend search terms in seconds.</p>
          <div className="mt-7 flex flex-wrap justify-center gap-3">
            <button onClick={onDemo} className="bg-indigo-600 hover:bg-indigo-700 text-white font-medium rounded-lg px-6 py-3">Try Live Demo</button>
            <button onClick={toPricing} className="bg-white border border-slate-300 rounded-lg px-6 py-3 font-medium text-slate-700">See pricing</button>
          </div>
          <p className="text-xs text-slate-500 mt-3">Free credits when you sign up. No card required.</p>
        </div>
      </header>

      <section className="max-w-5xl mx-auto px-4 py-12">
        <h2 className="text-2xl font-bold text-center mb-6">How it works</h2>
        <div className="grid sm:grid-cols-3 gap-4">
          {steps.map((s) => (
            <div key={s[0]} className="bg-white rounded-xl border border-slate-200 p-5">
              <div className="w-8 h-8 rounded-full bg-indigo-600 text-white flex items-center justify-center font-bold mb-3">{s[0]}</div>
              <div className="font-semibold">{s[1]}</div>
              <p className="text-sm text-slate-600 mt-1">{s[2]}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="max-w-5xl mx-auto px-4 py-6">
        <h2 className="text-2xl font-bold text-center">A real output preview</h2>
        <p className="text-center text-slate-500 text-sm mb-6">Sample output for a garlic press and five competitor complaints.</p>
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-slate-500">SEO PRODUCT TITLE · {o.title.length}/{o.lim} chars</span>
            <span className="text-xs font-semibold bg-emerald-50 text-emerald-700 rounded-full px-2 py-0.5">Listing Score {o.score}</span>
          </div>
          <p className="text-sm font-medium">{o.title}</p>
          <div className="text-xs font-semibold text-slate-500 pt-2">KEY BULLET POINTS (3 of 5 shown)</div>
          <ul className="space-y-2">
            {o.bullets.map((b, i) => (
              <li key={i} className="text-sm">
                <span className="font-semibold">{b.h}:</span> {b.b}
                {b.solves && <div className="mt-1 inline-block text-[11px] bg-emerald-50 text-emerald-700 border border-emerald-200 rounded px-2 py-0.5">Fixes complaint: “{b.solves.slice(0, 50)}”</div>}
              </li>
            ))}
          </ul>
          <div className="text-xs font-semibold text-slate-500 pt-2">BACKEND SEARCH TERMS · {bytes(o.terms)}/250 bytes</div>
          <p className="text-sm text-slate-700 break-words">{o.terms}</p>
          <button onClick={onDemo} className="text-sm font-medium text-indigo-600 hover:underline pt-1">Try it with your own product →</button>
        </div>
      </section>

      <section className="max-w-3xl mx-auto px-4 pt-4">
        <div className="bg-white rounded-xl border border-slate-200 p-5 flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="font-semibold">Already have a listing? Audit it free.</div>
            <p className="text-sm text-slate-500">Check title, bullets, keywords and search terms in seconds. No signup needed.</p>
          </div>
          <Link href="/audit" className="text-sm font-medium bg-slate-900 hover:bg-slate-800 text-white rounded-lg px-4 py-2">Run free audit</Link>
        </div>
      </section>

      <section id="pricing" className="max-w-3xl mx-auto px-4 py-12">
        <h2 className="text-2xl font-bold text-center">Simple pricing</h2>
        <p className="text-center text-slate-500 text-sm mb-6">Cancel any time. 14-day money-back guarantee on your first subscription.</p>
        <div className="grid sm:grid-cols-2 gap-4">
          {plans.map(([n, p, fs]) => (
            <div key={n} className={'bg-white rounded-xl border p-5 ' + (n === 'Pro' ? 'border-indigo-500 ring-2 ring-indigo-200' : 'border-slate-200')}>
              {n === 'Pro' && <div className="text-[10px] font-bold text-indigo-600 mb-1">MOST POPULAR</div>}
              <div className="font-semibold">{n}</div>
              <div className="text-4xl font-bold">${p}<span className="text-sm font-normal text-slate-500">/mo</span></div>
              <ul className="text-sm text-slate-600 my-4 space-y-1.5">
                {fs.map((x) => (
                  <li key={x} className="flex gap-2"><Ic n="check" c="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />{x}</li>
                ))}
              </ul>
              <button onClick={() => onBuy(n)} className={'w-full rounded-lg py-2.5 font-medium ' + (n === 'Pro' ? 'bg-indigo-600 text-white hover:bg-indigo-700' : 'bg-slate-100 text-slate-800 hover:bg-slate-200')}>Get {n}</button>
            </div>
          ))}
        </div>
      </section>

      <section className="max-w-3xl mx-auto px-4 pb-8">
        <h2 className="text-2xl font-bold text-center mb-6">Frequently asked questions</h2>
        <div className="space-y-3">
          {FAQ.map(([q, a]) => (
            <details key={q} className="bg-white rounded-xl border border-slate-200 p-4">
              <summary className="font-medium cursor-pointer">{q}</summary>
              <p className="text-sm text-slate-600 mt-2">{a}</p>
            </details>
          ))}
        </div>
      </section>
    </div>
  );
}

/* ---------- page ---------- */
export default function Page() {
  const [mk, setMk] = useState<Market>('amazon');
  const [tone, setTone] = useState('Persuasive');
  const [f, setF] = useState<Form>(EMPTY);
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [authOpen, setAuthOpen] = useState(false);
  const [credits, setCredits] = useState<number | null>(null);
  const [plan, setPlan] = useState<string | null>(null);
  const [modal, setModal] = useState(false);
  const [annual, setAnnual] = useState(false);
  const [load, setLoad] = useState(false);
  const [out, setOut] = useState<Listing | null>(null);
  const [hist, setHist] = useState<Hist[]>([]);
  const [ab, setAb] = useState<'A' | 'B'>('A');
  const [toast, setToast] = useState('');
  const [view, setView] = useState<'landing' | 'app'>('landing');
  const [warn, setWarn] = useState('');
  const [recovery, setRecovery] = useState(false);
  const [histOpen, setHistOpen] = useState(false);
  const [refCode, setRefCode] = useState<string | null>(null);
  const [refCount, setRefCount] = useState(0);

  const isPro = (plan ?? '').toLowerCase() === 'pro';
  const paid = isPro || (plan ?? '').toLowerCase() === 'starter';

  const flash = (m: string) => {
    setToast(m);
    setTimeout(() => setToast(''), 3500);
  };
  const set = (k: keyof Form) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    setF({ ...f, [k]: e.target.value });
    setWarn('');
  };

  /* ----- auth session ----- */
  useEffect(() => {
    let alive = true;
    // Read the address bar NOW: Supabase clears the #type=recovery hash while it signs the person in.
    const wasRecoveryLink = window.location.hash.includes('type=recovery') || new URLSearchParams(window.location.search).get('reset') === '1';

    const apply = (u: User | null) => {
      setUser(u);
      setAuthReady(true);
      if (!u) {
        setCredits(null);
        setPlan(null);
        setHist([]);
        setOut(null);
        setRefCode(null);
        setRefCount(0);
      }
    };

    const { data: sub } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === 'PASSWORD_RECOVERY') setRecovery(true);
      if (alive) apply(session?.user ?? null);
    });

    supabase.auth.getSession().then(({ data }) => {
      if (!alive) return;
      apply(data.session?.user ?? null);
      // Only show "choose a new password" when the reset link really signed the person in.
      if (wasRecoveryLink && data.session) setRecovery(true);

      const url = new URL(window.location.href);
      // Invited by a friend: remember the code until signup.
      const ref = (url.searchParams.get('ref') || '').trim().toLowerCase();
      if (/^[a-z0-9]{6,16}$/.test(ref)) {
        try {
          localStorage.setItem('lp_ref', ref);
        } catch {
          /* storage blocked */
        }
      }
      // Coming from the free audit tool: open the dashboard and fill the form.
      if (url.searchParams.get('start') === '1') {
        setView('app');
        try {
          const raw = sessionStorage.getItem('lp_prefill');
          if (raw) {
            const p = JSON.parse(raw) as { mk?: string; name?: string; specs?: string; kw?: string };
            setF({ name: String(p.name ?? '').slice(0, 150), specs: String(p.specs ?? '').slice(0, 3000), kw: String(p.kw ?? '').slice(0, 500), rev: '' });
            if (p.mk === 'amazon' || p.mk === 'walmart') setMk(p.mk);
            sessionStorage.removeItem('lp_prefill');
            flash('Your audited listing was loaded. Add competitor reviews for better bullets.');
          }
        } catch {
          /* ignore */
        }
      }
      if (url.searchParams.has('ref') || url.searchParams.has('start')) {
        url.searchParams.delete('ref');
        url.searchParams.delete('start');
        window.history.replaceState(null, '', url.pathname + url.search + url.hash);
      }
    });

    return () => {
      alive = false;
      sub.subscription.unsubscribe();
    };
  }, []);

  /* ----- load profile + last 5 listings when the user changes ----- */
  useEffect(() => {
    if (!user) return;
    let alive = true;
    (async () => {
      const { data: prof } = await supabase.from('profiles').select('credits, plan').eq('id', user.id).maybeSingle();
      if (!alive) return;
      if (prof) {
        setCredits(prof.credits ?? 0);
        setPlan(prof.plan ?? 'free');
      } else {
        // The profile row is created by a database trigger (see supabase/security.sql) or by the server on the
        // first generation. The browser must never write to `profiles`, so just show the default here.
        setCredits(3);
        setPlan('free');
      }
      // Referral fields live in a separate query so the app still works before referrals.sql has been run.
      const { data: rp, error: rpErr } = await supabase.from('profiles').select('referral_code, referral_count').eq('id', user.id).maybeSingle();
      if (!alive) return;
      if (!rpErr && rp) {
        setRefCode(rp.referral_code ?? null);
        setRefCount(rp.referral_count ?? 0);
      }
      const { data: rows } = await supabase
        .from('listings')
        .select('id, name, marketplace, score, output')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false })
        .limit(5);
      if (!alive) return;
      setHist(((rows ?? []) as ListingRow[]).map((r) => ({ id: r.id, n: r.name, mk: r.marketplace, s: r.score, o: r.output })));
    })();
    return () => {
      alive = false;
    };
  }, [user]);

  const closeRecovery = () => {
    setRecovery(false);
    try {
      const u = new URL(window.location.href);
      u.searchParams.delete('reset');
      window.history.replaceState(null, '', u.pathname + u.search);
    } catch {
      /* ignore */
    }
  };
  const getToken = async () => (await supabase.auth.getSession()).data.session?.access_token ?? '';

  const logOut = async () => {
    await supabase.auth.signOut();
    flash('You have been logged out.');
  };

  /* ----- generate ----- */
  const go = async () => {
    if (load) return;
    if (!user) {
      setAuthOpen(true);
      return;
    }
    if (credits === null) {
      flash('Loading your account… try again in a moment.');
      return;
    }
    if (credits <= 0 && !isPro) {
      setModal(true);
      return;
    }
    const sc = f.specs.split('\n').map((s) => s.trim()).filter(Boolean).length;
    const nm = !f.name.trim();
    if (nm || sc < 2) {
      setWarn(
        nm && sc < 2
          ? 'Please enter a Product Name and at least 2 supplier specs (one per line), or click “Fill Sample Product”. No credit was used.'
          : nm
          ? 'Please enter a Product Name, or click “Fill Sample Product”. No credit was used.'
          : 'Please enter at least 2 supplier specs (one per line), or click “Fill Sample Product”. No credit was used.'
      );
      return;
    }
    setWarn('');
    setLoad(true);
    try {
      const { data: sess } = await supabase.auth.getSession();
      const res = await fetch('/api/generate', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: 'Bearer ' + (sess.session?.access_token ?? ''),
        },
        body: JSON.stringify({ marketplace: mk, tone, name: f.name, specs: f.specs, keywords: f.kw, reviews: f.rev }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok || !data) throw new Error(data?.error || 'Generation failed. Please try again.');
      const o = data as Listing;

      setOut(o);
      setAb('A');
      if (!isPro && typeof (data as { remainingCredits?: number }).remainingCredits === 'number') {
        setCredits((data as { remainingCredits: number }).remainingCredits);
      }
      const bonus = (data as { bonus?: number }).bonus ?? 0;
      if (bonus > 0) flash('Referral bonus: +' + bonus + ' credits added to your account!');
      const savedId = (data as { savedId?: string | null }).savedId || String(Date.now());
      setHist((h) => [{ id: savedId, n: f.name.trim(), mk, s: o.score, o }, ...h].slice(0, 5));

    } catch (e) {
      const msg = e instanceof Error ? e.message : 'Something went wrong.';
flash(msg.includes('No credit was used') ? msg : msg + ' No credit was used.');
    } finally {
      setLoad(false);
    }
  };

  // TODO: replace with Paddle checkout. Plan changes must be written by your server/webhook, never by the browser.
  const buy = (p: string) => {
    setModal(false);
    if (!user) {
      setAuthOpen(true);
      return;
    }
    flash(p + ' checkout will open here once Paddle is connected.');
  };

  const title = out ? (ab === 'A' ? out.title : out.titleB || out.title) : '';
  const bulletText = out ? out.bullets.map((b) => '• ' + b.h + ': ' + b.b).join('\n') : '';
  const allText = out ? ['TITLE\n' + title, 'BULLETS\n' + bulletText, 'DESCRIPTION\n' + out.desc, 'SEARCH TERMS\n' + out.terms].join('\n\n') : '';

  const badge = !user
    ? 'Sign in to use credits'
    : credits === null
    ? 'Loading…'
    : isPro
    ? 'Pro · Unlimited'
    : credits + ' Credits Left';

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <nav className="sticky top-0 z-20 bg-white/90 backdrop-blur border-b border-slate-200">
        <div className="max-w-6xl mx-auto px-4 h-14 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 font-bold text-lg">
            <span className="bg-indigo-600 text-white rounded-lg p-1.5"><Ic n="spark" /></span>
            <span className="hidden sm:inline">ListingPulse</span>
          </div>
          <div className="flex items-center gap-2 sm:gap-3">
            <div className="flex bg-slate-100 rounded-lg p-0.5 text-xs font-medium">
              {([['landing', 'Landing'], ['app', 'Dashboard']] as const).map(([k, l]) => (
                <button key={k} onClick={() => { setView(k); window.scrollTo(0, 0); }} className={'px-2.5 sm:px-3 py-1 rounded-md ' + (view === k ? 'bg-white shadow text-indigo-700' : 'text-slate-500')}>{l}</button>
              ))}
            </div>
            <Link href="/audit" className="hidden md:inline text-sm text-slate-600 hover:text-indigo-600">Free Audit</Link>
            <span className={'text-xs font-medium bg-amber-100 text-amber-800 rounded-full px-3 py-1 ' + (view === 'app' ? 'hidden md:inline' : 'hidden')}>{badge}</span>
            {!isPro && (
              <button onClick={() => setModal(true)} className="hidden sm:block bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-medium rounded-lg px-4 py-1.5">Upgrade to Pro</button>
            )}
            {authReady && (user ? (
              <div className="flex items-center gap-2">
                <span className="hidden lg:inline text-xs text-slate-500 max-w-[160px] truncate">{user.email}</span>
                <button onClick={logOut} className="text-sm font-medium border border-slate-300 rounded-lg px-3 py-1.5 text-slate-700 hover:bg-slate-50">Log Out</button>
              </div>
            ) : (
              <button onClick={() => setAuthOpen(true)} className="text-sm font-medium border border-indigo-600 text-indigo-700 rounded-lg px-3 py-1.5 hover:bg-indigo-50">Sign In</button>
            ))}
          </div>
        </div>
      </nav>

      {view === 'landing' ? (
        <Landing onDemo={() => { setView('app'); window.scrollTo(0, 0); }} onBuy={buy} />
      ) : (
        <main className="max-w-6xl mx-auto px-4 py-6 grid lg:grid-cols-5 gap-6">
          <section className="lg:col-span-2 bg-white rounded-xl border border-slate-200 shadow-sm p-5 space-y-4 self-start">
            <div className="flex items-center justify-between">
              <h2 className="font-semibold">Product Details</h2>
              <button onClick={() => { setF(SAMPLE); setWarn(''); }} className="text-xs font-medium text-indigo-600 hover:underline">Fill Sample Product</button>
            </div>
            <div className="grid grid-cols-2 gap-1 bg-slate-100 rounded-lg p-1">
              {(['amazon', 'walmart'] as const).map((m) => (
                <button key={m} onClick={() => setMk(m)} className={'rounded-md py-1.5 text-sm font-medium capitalize ' + (mk === m ? 'bg-white shadow text-indigo-700' : 'text-slate-500')}>{m}</button>
              ))}
            </div>
            <label className="block text-xs font-medium text-slate-600">Product Name
              <input className={inp + ' mt-1'} value={f.name} onChange={set('name')} placeholder="e.g. Stainless Steel Garlic Press" />
            </label>
            <label className="block text-xs font-medium text-slate-600">Raw Supplier Specs
              <textarea rows={4} className={inp + ' mt-1'} value={f.specs} onChange={set('specs')} placeholder="One spec per line (at least 2)" />
            </label>
            <label className="block text-xs font-medium text-slate-600">Target Keywords
              <input className={inp + ' mt-1'} value={f.kw} onChange={set('kw')} placeholder="comma separated" />
            </label>
            <label className="block text-xs font-medium text-slate-600">Competitor Negative Reviews
              <textarea rows={4} className={inp + ' mt-1'} value={f.rev} onChange={set('rev')} placeholder="Paste 1–3 star complaints, one per line" />
            </label>
            <div className="flex gap-1.5">
              {['Persuasive', 'Professional', 'Friendly'].map((t) => (
                <button key={t} onClick={() => setTone(t)} className={'flex-1 text-xs rounded-md border py-1.5 ' + (tone === t ? 'border-indigo-500 bg-indigo-50 text-indigo-700' : 'border-slate-300 text-slate-600')}>{t}</button>
              ))}
            </div>
            {warn && (
              <div className="rounded-lg border border-amber-300 bg-amber-50 text-amber-800 text-xs p-3">
                {warn}{' '}
                <button onClick={() => { setF(SAMPLE); setWarn(''); }} className="underline font-medium">Fill Sample Product</button>
              </div>
            )}
            <button onClick={go} disabled={load} className="w-full bg-indigo-600 hover:bg-indigo-700 disabled:opacity-70 text-white font-medium rounded-lg py-2.5 flex items-center justify-center gap-2">
              {load ? (<><span className="w-4 h-4 border-2 border-white/40 border-t-white rounded-full animate-spin" />Generating…</>) : (<><Ic n="spark" />{user ? 'Generate Listing (1 credit)' : 'Sign in to Generate'}</>)}
            </button>
            {user && (
              <div>
                <div className="text-xs font-medium text-slate-500 mb-1">Recent listings</div>
                {hist.length === 0 && <p className="text-xs text-slate-400">Your last 5 listings will appear here.</p>}
                {hist.map((h) => (
                  <button key={h.id} onClick={() => { setOut(h.o); setAb('A'); }} className="w-full flex justify-between text-left text-xs py-1.5 border-t border-slate-100 hover:bg-slate-50">
                    <span className="truncate pr-2">{h.n}</span>
                    <span className="text-slate-500 capitalize shrink-0">{h.mk} · <Dot v={h.s} /></span>
                  </button>
                ))}
                <button onClick={() => setHistOpen(true)} className="w-full text-xs font-medium text-indigo-600 hover:underline text-left border-t border-slate-100 pt-2">View all history{paid ? ' · search and delete' : ''}</button>
              </div>
            )}
            {user && refCode && <ReferralCard code={refCode} count={refCount} />}
          </section>

          <section className="lg:col-span-3 space-y-4">
            {!out && !load && (
              <div className="h-full min-h-[320px] flex flex-col items-center justify-center text-center text-slate-500 border-2 border-dashed border-slate-300 rounded-xl p-8">
                <Ic n="spark" c="w-8 h-8 text-indigo-400 mb-2" />
                <p className="font-medium text-slate-700">Your optimized listing will appear here</p>
                <p className="text-sm">Tap “Fill Sample Product” then Generate to try it in one click.</p>
              </div>
            )}
            {load && (
              <div className="space-y-3">
                {[1, 2, 3, 4].map((i) => <div key={i} className="h-28 bg-slate-200 rounded-xl animate-pulse" />)}
              </div>
            )}
            {out && !load && (
              <>
                <div className="bg-gradient-to-r from-indigo-600 to-violet-600 text-white rounded-xl p-4 flex flex-wrap items-center gap-4">
                  <div className="text-center">
                    <div className="text-3xl font-bold leading-none">{out.score}</div>
                    <div className="text-[11px] opacity-80">Listing Score</div>
                  </div>
                  <div className="text-xs space-y-0.5 flex-1 min-w-[180px]">
                    <div>Keywords used: {out.hit}/{out.kwn}</div>
                    <div>Competitor complaints answered: {out.solved}/{out.revn}</div>
                    <div className="flex items-center gap-1">
                      <Ic n="shield" c="w-3.5 h-3.5" />
                      {out.flags.length ? 'Policy risk words: ' + out.flags.join(', ') : 'Compliance check passed: no banned claims'}
                    </div>
                  </div>
                  <CopyBtn text={allText} />
                  <span className="text-xs -ml-2 opacity-90">all</span>
                </div>

                <Card title="SEO Product Title" counter={title.length + '/' + out.lim + ' chars'} over={title.length > out.lim} text={title}>
                  <div className="flex gap-1 mb-2">
                    {(['A', 'B'] as const).map((v) => (
                      <button key={v} onClick={() => setAb(v)} className={'text-xs px-2 py-0.5 rounded-full border ' + (ab === v ? 'bg-indigo-600 text-white border-indigo-600' : 'border-slate-300 text-slate-600')}>Variant {v}</button>
                    ))}
                  </div>
                  <p className="text-sm leading-relaxed">{title}</p>
                </Card>

                <Card title="5 Key Bullet Points" counter={out.bullets.length + '/5 bullets'} text={bulletText}>
                  <ul className="space-y-2.5">
                    {out.bullets.map((b, i) => (
                      <li key={i} className="text-sm">
                        <span className="font-semibold">{b.h}:</span> {b.b}
                        {b.solves && (
                          <div className="mt-1 inline-block text-[11px] bg-emerald-50 text-emerald-700 border border-emerald-200 rounded px-2 py-0.5">
                            Fixes complaint: “{b.solves.slice(0, 55)}{b.solves.length > 55 ? '…' : ''}”
                          </div>
                        )}
                      </li>
                    ))}
                  </ul>
                </Card>

                <Card title="Product Description" counter={out.desc.length + ' chars'} text={out.desc}>
                  <p className="text-sm whitespace-pre-line leading-relaxed">{out.desc}</p>
                </Card>

                <Card title="Backend Search Terms" counter={bytes(out.terms) + '/250 bytes'} over={bytes(out.terms) > 250} text={out.terms}>
                  <p className="text-sm text-slate-700 break-words">{out.terms}</p>
                  <p className="text-[11px] text-slate-500 mt-2">Comma-free, no repeats from the title.</p>
                </Card>
              </>
            )}
          </section>
        </main>
      )}

      <Footer />

      {authOpen && <AuthModal onClose={() => setAuthOpen(false)} />}

      {recovery && <NewPasswordModal onDone={(m) => { closeRecovery(); flash(m); }} onCancel={closeRecovery} />}

      {histOpen && user && (
        <HistoryModal
          userId={user.id}
          paid={paid}
          onClose={() => setHistOpen(false)}
          onOpen={(r) => { setOut(r.output); setAb('A'); setHistOpen(false); }}
          onDeleted={(id) => setHist((h) => h.filter((x) => x.id !== id))}
          onUpgrade={() => { setHistOpen(false); setModal(true); }}
          getToken={getToken}
          flash={flash}
        />
      )}

      {toast && <div className="fixed bottom-6 left-1/2 -translate-x-1/2 bg-slate-900 text-white text-sm rounded-lg px-4 py-2 z-40 max-w-[90vw] text-center">{toast}</div>}

      {modal && (
        <div className="fixed inset-0 z-30 bg-slate-900/60 flex items-center justify-center p-4" onClick={() => setModal(false)}>
          <div className="bg-white rounded-2xl max-w-xl w-full p-6 relative" onClick={(e) => e.stopPropagation()}>
            <button className="absolute right-4 top-4 text-slate-400" onClick={() => setModal(false)}><Ic n="x" c="w-5 h-5" /></button>
            <h2 className="text-xl font-bold">{user && credits !== null && credits <= 0 && !isPro ? 'You’re out of free credits' : 'Upgrade ListingPulse'}</h2>
            <p className="text-sm text-slate-500 mb-3">Write listings that rank and convert, in seconds.</p>
            {user && refCode && !isPro && (
              <p className="text-xs text-indigo-700 bg-indigo-50 rounded-lg p-2.5 mb-3">Not ready yet? Invite a friend and you both get +3 credits. Your invite link is in the dashboard sidebar.</p>
            )}
            <div className="flex items-center gap-2 text-xs mb-3">
              <button onClick={() => setAnnual(false)} className={'px-3 py-1 rounded-full ' + (!annual ? 'bg-slate-900 text-white' : 'bg-slate-100')}>Monthly</button>
              <button onClick={() => setAnnual(true)} className={'px-3 py-1 rounded-full ' + (annual ? 'bg-slate-900 text-white' : 'bg-slate-100')}>Annual · save 20%</button>
            </div>
            <div className="grid sm:grid-cols-2 gap-3">
              {PLANS.map(([n, p, fs]) => (
                <div key={n} className={'rounded-xl border p-4 ' + (n === 'Pro' ? 'border-indigo-500 ring-2 ring-indigo-200' : 'border-slate-200')}>
                  {n === 'Pro' && <div className="text-[10px] font-bold text-indigo-600 mb-1">MOST POPULAR</div>}
                  <div className="font-semibold">{n}</div>
                  <div className="text-3xl font-bold">${annual ? Math.round(p * 0.8) : p}<span className="text-sm font-normal text-slate-500">/mo</span></div>
                  <ul className="text-xs text-slate-600 my-3 space-y-1">
                    {fs.map((x) => <li key={x} className="flex gap-1.5"><Ic n="check" c="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />{x}</li>)}
                  </ul>
                  <button onClick={() => buy(n)} className={'w-full rounded-lg py-2 text-sm font-medium ' + (n === 'Pro' ? 'bg-indigo-600 text-white' : 'bg-slate-100 text-slate-800')}>Choose {n}</button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
