export const SUPPORT_EMAIL = 'support@listingpulse.com';

// NOTE: update these texts (business name, payment provider, fair-use limit) before going live with payments.
export const LEGAL: Record<'terms' | 'privacy' | 'refund' | 'support', { t: string; p: string[] }> = {
  terms: { t: 'Terms of Service', p: [
    'Last updated: December 2026. By using ListingPulse (the “Service”) you agree to these terms.',
    'The Service generates AI-assisted product listing copy (titles, bullet points, descriptions and search terms) for Amazon, Walmart and similar marketplaces. You are responsible for reviewing all output for accuracy, trademark and marketplace-policy compliance before publishing.',
    'You must be 18 or older and may not use the Service for unlawful, misleading or infringing content. We may suspend accounts that abuse the Service.',
    'Subscriptions renew monthly or annually until cancelled. You can cancel at any time and keep access until the end of the paid period. Credits have no cash value.',
    '“Unlimited” plans are subject to fair use (currently up to 150 listings per day) and automated or bulk abuse is not permitted.',
    'Referral program: when someone you invite signs up with your link, confirms their email and generates their first listing, you both receive 3 bonus credits (up to 10 rewarded referrals per account). Self-referrals, duplicate or alias accounts and other abuse void the credits.',
    'The Service is provided “as is”. We do not guarantee rankings, sales or marketplace approval, and our liability is limited to the amount you paid in the previous 3 months.',
    'Payments are handled by our Merchant of Record, Paddle, who manages billing, taxes and invoices.',
  ] },
  privacy: { t: 'Privacy Policy', p: [
    'Last updated: December 2026. This policy explains what ListingPulse collects and why.',
    'We collect your email address, account and billing status, and the product details you enter (product names, specs, keywords and review text) in order to generate listings and operate the Service.',
    'Your inputs are processed by AI and hosting providers solely to deliver results. We do not sell your personal data or use your product inputs to advertise to you.',
    'If you sign up through a referral link, we store which account referred you so the bonus credits can be granted.',
    'Payment details are collected and processed by Paddle; we never see or store your full card number.',
    'We keep account data while your account is active and delete it within 30 days of a verified deletion request, except where law requires us to retain records.',
    `You can request access, correction or deletion of your data at any time by emailing ${SUPPORT_EMAIL}.`,
  ] },
  refund: { t: 'Refund Policy', p: [
    'We want you to be happy with ListingPulse. If you are not, here is how refunds work.',
    `14-day money-back guarantee: if you are not satisfied with your first paid subscription, email ${SUPPORT_EMAIL} within 14 days of purchase for a full refund, no questions asked.`,
    'After 14 days, you can cancel at any time to stop future renewals; we do not provide partial refunds for unused time in a billing period unless required by law.',
    'Refunds are returned to your original payment method through Paddle and usually appear within 5 to 10 business days.',
    'Free credits cannot be refunded or exchanged for cash.',
  ] },
  support: { t: 'Support', p: [
    `Need help, have a billing question or want to request a refund? Email us at ${SUPPORT_EMAIL}.`,
    'We reply within one business day, Monday to Friday. Please include the email address used for your account.',
  ] },
};
