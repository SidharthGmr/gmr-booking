import { authOptions } from '@/app/api/auth/[...nextauth]/options';
import { isMapplsConfigured, MapplsError, resolveELoc } from '@/lib/mappls';
import { getServerSession } from 'next-auth';
import { NextRequest, NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

/**
 * Resolve a Mappls place id (eLoc) to coordinates.
 *
 * The autosuggest proxy hands the pickers suggestions that carry an eLoc but no coordinates
 * (that is all the search endpoint returns); the picker calls this the moment a suggestion
 * is chosen, so one selection costs one lookup. Session-gated like the rest of the family -
 * the key signs billable requests.
 */
export async function GET(request: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session?.user) {
    return NextResponse.json({ success: false, message: 'Unauthorized' }, { status: 401 });
  }

  if (!isMapplsConfigured()) {
    return NextResponse.json({ success: false, message: 'Map lookup is not configured' }, { status: 503 });
  }

  const eloc = request.nextUrl.searchParams.get('eloc')?.trim() ?? '';
  if (!/^[A-Za-z0-9]{4,16}$/.test(eloc)) {
    return NextResponse.json({ success: false, message: 'eloc must be a Mappls place id' }, { status: 400 });
  }

  try {
    const point = await resolveELoc(eloc);
    return NextResponse.json({ success: true, message: 'Place located', data: point });
  } catch (error) {
    const status = error instanceof MapplsError ? error.status : 502;
    const message = error instanceof MapplsError ? error.message : 'Place lookup failed';
    return NextResponse.json({ success: false, message, data: null }, { status });
  }
}
