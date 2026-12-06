# Changes in this patch

## Security / abuse
- `app/api/generate/route.ts`: credits are reserved atomically (compare-and-swap) BEFORE generating, refunded on any failure.
- Server-side input validation (lengths, >=2 specs, allowed marketplace/tone). Prompt marks user fields as data.
- Rate limits: 6 generations/minute per user; Pro "unlimited" capped at 150/day (edit constants at top of route).
- Profile creation uses `ignoreDuplicates` so it can never reset credits. Browser no longer inserts into `profiles`.
- Errors no longer leak DB/Gemini internals to the browser (logged server-side instead).
- `supabase/security.sql`: RLS read-own-only + signup trigger. YOU MUST RUN THIS in the Supabase SQL editor.

## Bugs
- Titles trim at word boundary; backend search terms are enforced to <=249 bytes, de-duplicated, title words removed.
- Banned-word check uses whole words ("secure" no longer trips "cure"). "Fixes complaint" only shown if the quote really appears in the pasted reviews.
- Gemini: JSON schema, API key in header, falls through to next model on 400/404/5xx/timeouts too.
- Starter plan: handled as a credit plan (your billing webhook must set `credits = 50` each billing period).
- Lint/type errors fixed; unused `@anthropic-ai/sdk` removed; Geist font now actually applied.

## Site
- Real titles/description/OpenGraph, `sitemap.xml`, `robots.txt`.
- `/terms`, `/privacy`, `/refund`, `/support` are real pages (text in `lib/legal.ts`); footer links to them.
- Forgot-password flow + new-password screen. FAQ on landing. Pricing copy now matches what each plan really gets.

## Still to do (not changed)
- Supabase dashboard: enable Captcha protection (Auth > Attack Protection) with your Turnstile secret, confirm email on, add your site URL to redirect URLs (needed for password reset).
- Add your legal business name/address to the legal text; confirm support@ email works on your own domain.
- Payments webhook must verify signatures and set `plan`/`credits` server-side only.
- Confirm current Amazon/Walmart title limits (route uses 200 / 100) and that the Gemini model names are still valid.

---
# Round 2: audit tool, referrals, full history

- **Free Listing Audit** at `/audit` (no signup, runs fully in the browser, zero AI cost): title/bullet/keyword/search-term checks, score, and a button that carries the listing into the generator. Rules live in `lib/audit.ts`.
- **Referral credits:** invite link in the dashboard sidebar; both people get +3 credits after the invited user confirms email AND creates a first listing. Max 10 rewarded referrals per person; alias/same-inbox self-referrals are blocked. **Run `supabase/referrals.sql`** (the app works without it, the referral card just stays hidden).
- **Full history:** "View all history" modal with search, marketplace filter, load-more, open and delete (delete goes through `/api/listings/[id]`). Free plan sees the last 5 and an upgrade prompt; Starter/Pro see everything. (Gating is in the UI; the data is still readable by its owner via RLS.)
- **Password reset fix:** reset links now carry `?reset=1`, the popup only appears if the link really signed the person in, it has a Cancel button, and the URL is cleaned afterwards. Add `https://YOUR-SITE/**` and `http://localhost:3000/**` to Supabase Redirect URLs.
- Terms/Privacy mention the referral program; sitemap, footer and nav link to the audit tool.
