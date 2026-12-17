import { authOptions } from '@/app/api/auth/[...nextauth]/options';
import { GeoLookupError, isGeoConfigured, routeDistance } from '@/lib/geo';
import { getServerSession } from 'next-auth';
import { NextRequest, NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

const coordinate = (value: string | null, limit: number): number | null => {
  if (value == null || value.trim() === '') return null;
  const parsed = Number(value);
  return Number.isFinite(parsed) && Math.abs(parsed) <= limit ? parsed : null;
};

/**
 * Road distance and driving time between the pickup and drop points.
 *
 * The booking form fills its estimated distance from this, and the fare is quoted against
 * that figure - so it is an authenticated call like the search proxy beside it.
 */
export async function GET(request: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session?.user) {
    return NextResponse.json({ success: false, message: 'Unauthorized' }, { status: 401 });
  }

  if (!isGeoConfigured()) {
    return NextResponse.json({ success: false, message: 'Routing is not configured' }, { status: 503 });
  }

  const params = request.nextUrl.searchParams;
  const fromLat = coordinate(params.get('fromLat'), 90);
  const fromLng = coordinate(params.get('fromLng'), 180);
  const toLat = coordinate(params.get('toLat'), 90);
  const toLng = coordinate(params.get('toLng'), 180);

  if (fromLat == null || fromLng == null || toLat == null || toLng == null) {
    return NextResponse.json({ success: false, message: 'Both points need a latitude and a longitude' }, { status: 400 });
  }

  try {
    const route = await routeDistance({ latitude: fromLat, longitude: fromLng }, { latitude: toLat, longitude: toLng });
    return NextResponse.json({ success: true, message: 'Distance found', data: route });
  } catch (error) {
    const status = error instanceof GeoLookupError ? error.status : 502;
    const message = error instanceof GeoLookupError ? error.message : 'Distance lookup failed';
    return NextResponse.json({ success: false, message, data: null }, { status });
  }
}
