import { NextResponse } from 'next/server';
import { isDisposableEmail } from '../../../../lib/listing-utils';

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const email: string = body?.user?.email || '';

    if (isDisposableEmail(email)) {
      return NextResponse.json(
        {
          error: {
            http_code: 403,
            message: 'Temporary or disposable email addresses are not allowed. Please use a real email address.',
          },
        },
        { status: 403 }
      );
    }

    return NextResponse.json({}, { status: 200 });
  } catch {
    return NextResponse.json({}, { status: 200 });
  }
}
