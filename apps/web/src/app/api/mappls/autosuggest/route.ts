import { authOptions } from '@/app/api/auth/[...nextauth]/options';
import { autosuggest, isMapplsConfigured, MapplsError } from '@/lib/mappls';
import { getServerSession } from 'next-auth';
import { NextRequest, NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

/**
 * Place suggestions for the booking form's pickup and drop boxes.
 *
 * Proxied rather than called from the browser because the Mappls REST key signs billable
 * requests: in the page it would be readable by anyone who opens devtools and usable by
 * anyone at all. A session is required for the same reason — an open proxy is the key.
 */
export async function GET(request: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session?.user) {
    return NextResponse.json({ success: false, message: 'Unauthorized' }, { status: 401 });
  }

  if (!isMapplsConfigured()) {
    return NextResponse.json({ success: false, message: 'Map lookup is not configured' }, { status: 503 });
  }

  const query = (request.nextUrl.searchParams.get('query') ?? '').trim();
  // Below three characters every query matches half of India; the call is not worth making.
  if (query.length < 3) {
    return NextResponse.json({ success: true, message: 'Query too short', data: [] });
  }

  const location = request.nextUrl.searchParams.get('location') ?? undefined;

  try {
    const places = await autosuggest(query, location);
    return NextResponse.json({ success: true, message: 'Places found', data: places });
  } catch (error) {
    const status = error instanceof MapplsError ? error.status : 502;
    const message = error instanceof MapplsError ? error.message : 'Place search failed';
    return NextResponse.json({ success: false, message, data: [] }, { status });
  }
}
