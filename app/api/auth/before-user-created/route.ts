import { NextResponse } from 'next/server';
import { isDisposableEmail } from '../../../../lib/listing-utils';

const ALLOWED_PROVIDERS = new Set([
  'gmail.com',
  'googlemail.com',
  'outlook.com',
  'hotmail.com',
  'live.com',
  'msn.com',
  'yahoo.com',
  'ymail.com',
  'icloud.com',
  'me.com',
  'mac.com',
  'proton.me',
  'protonmail.com',
  'zoho.com',
  'aol.com',
]);

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const email: string = body?.user?.email || '';
    const domain = email.split('@')[1]?.toLowerCase().trim() || '';

    const isAllowed =
      domain &&
      !isDisposableEmail(email) &&
      (ALLOWED_PROVIDERS.has(domain) || domain.endsWith('.edu') || domain.endsWith('.gov'));

    if (!isAllowed) {
      return NextResponse.json(
        {
          error: {
            http_code: 403,
            message: 'Please sign up with a standard email provider (Gmail, Outlook, Yahoo, iCloud, Proton, or .edu/.gov).',
          },
        },
        { status: 403 }
      );
    }

    return NextResponse.json({}, { status: 200 });
  } catch {
    return NextResponse.json(
      {
        error: {
          http_code: 400,
          message: 'Unable to verify email provider.',
        },
      },
      { status: 400 }
    );
  }
}
