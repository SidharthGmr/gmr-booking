import { authOptions } from '@/app/api/auth/[...nextauth]/options';
import { autosuggest, GeoLookupError, isGeoConfigured } from '@/lib/geo';
import { getServerSession } from 'next-auth';
import { NextRequest, NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

/**
 * Place suggestions for the booking form's pickup and drop boxes.
 *
 * Proxied rather than called from the browser even though the upstream needs no key:
 * Nominatim's usage policy is enforced per client, and one server honouring it is the only
 * arrangement that holds when twenty tabs are open. A session is required so the proxy is
 * not a free geocoder for the internet.
 */
export async function GET(request: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session?.user) {
    return NextResponse.json({ success: false, message: 'Unauthorized' }, { status: 401 });
  }

  if (!isGeoConfigured()) {
    return NextResponse.json({ success: false, message: 'Place search is not configured' }, { status: 503 });
  }

  const query = (request.nextUrl.searchParams.get('query') ?? '').trim();
  // Below three characters every query matches half the country; the call is not worth making.
  if (query.length < 3) {
    return NextResponse.json({ success: true, message: 'Query too short', data: [] });
  }

  const location = request.nextUrl.searchParams.get('location') ?? undefined;

  try {
    const places = await autosuggest(query, location);
    return NextResponse.json({ success: true, message: 'Places found', data: places });
  } catch (error) {
    const status = error instanceof GeoLookupError ? error.status : 502;
    const message = error instanceof GeoLookupError ? error.message : 'Place search failed';
    return NextResponse.json({ success: false, message, data: [] }, { status });
  }
}
