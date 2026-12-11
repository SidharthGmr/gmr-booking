import { authOptions } from '@/app/api/auth/[...nextauth]/options';
import { isMapplsConfigured, MapplsError, routeGeometry } from '@/lib/mappls';
import { getServerSession } from 'next-auth';
import { NextRequest, NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

/**
 * The driven route between two points, for the booking map to draw.
 *
 * Same stance as the autosuggest proxy: the Mappls key signs billable requests, so it stays
 * on the server and the browser talks to this route with its session. The response is the
 * trimmed shape the map needs - distance, time, path - never Mappls' raw payload, so the
 * contract here cannot silently grow a dependency on their response format.
 *
 * The numbers are informational. Fares are quoted and settled by the API from coordinates;
 * nothing a browser learns here is ever accepted back as a price input.
 */
export async function GET(request: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session?.user) {
    return NextResponse.json({ success: false, message: 'Unauthorized' }, { status: 401 });
  }

  if (!isMapplsConfigured()) {
    return NextResponse.json({ success: false, message: 'Map lookup is not configured' }, { status: 503 });
  }

  const point = (latKey: string, lngKey: string) => {
    const latitude = Number(request.nextUrl.searchParams.get(latKey));
    const longitude = Number(request.nextUrl.searchParams.get(lngKey));
    const valid = Number.isFinite(latitude) && Number.isFinite(longitude) && Math.abs(latitude) <= 90 && Math.abs(longitude) <= 180;
    return valid ? { latitude, longitude } : null;
  };

  const from = point('fromLat', 'fromLng');
  const to = point('toLat', 'toLng');
  if (!from || !to) {
    return NextResponse.json({ success: false, message: 'fromLat, fromLng, toLat and toLng are required coordinates' }, { status: 400 });
  }

  try {
    const route = await routeGeometry(from, to);
    return NextResponse.json({ success: true, message: 'Route found', data: route });
  } catch (error) {
    const status = error instanceof MapplsError ? error.status : 502;
    const message = error instanceof MapplsError ? error.message : 'Route lookup failed';
    return NextResponse.json({ success: false, message, data: null }, { status });
  }
}
