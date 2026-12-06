import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

// Delete one of the signed-in user's own saved listings. (Browsers have no delete rights on the table.)
export async function DELETE(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    if (!/^[\w-]{1,64}$/.test(id)) return NextResponse.json({ error: 'Invalid listing.' }, { status: 400 });

    const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const secret = process.env.SUPABASE_SECRET_KEY;
    if (!url || !secret) return NextResponse.json({ error: 'Service is temporarily unavailable.' }, { status: 500 });

    const token = (req.headers.get('authorization') || '').replace(/^Bearer\s+/i, '').trim();
    if (!token) return NextResponse.json({ error: 'Please sign in first.' }, { status: 401 });

    const admin = createClient(url, secret, { auth: { autoRefreshToken: false, persistSession: false } });
    const { data: u, error: authErr } = await admin.auth.getUser(token);
    if (authErr || !u?.user) return NextResponse.json({ error: 'Session expired. Please sign in again.' }, { status: 401 });

    // user_id filter => a user can only ever delete their own rows
    const { data, error } = await admin.from('listings').delete().eq('id', id).eq('user_id', u.user.id).select('id');
    if (error) {
      console.error('delete listing failed', error.message);
      return NextResponse.json({ error: 'Could not delete this listing.' }, { status: 500 });
    }
    if (!data || data.length === 0) return NextResponse.json({ error: 'Listing not found.' }, { status: 404 });
    return NextResponse.json({ ok: true });
  } catch (e) {
    console.error('delete listing crashed', e);
    return NextResponse.json({ error: 'Something went wrong.' }, { status: 500 });
  }
}
