import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/app/api/auth/[...nextauth]/options';

import cloudinary from '@/lib/cloudinary';
import { Roles } from '@cms/types';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return NextResponse.json({ success: false, message: 'Unauthorized' }, { status: 401 });
    }
    // Only back-office staff may touch the media account. A rider or driver session is a
    // valid session, which is why "signed in" alone was never enough here.
    if ((session.user as { role?: string }).role !== Roles.SUPER_ADMIN && (session.user as { role?: string }).role !== Roles.ADMIN) {
      return NextResponse.json({ success: false, message: 'Forbidden' }, { status: 403 });
    }
    const user = session.user as any;

    const isSuperAdmin = user.role === Roles.SUPER_ADMIN;

    // Super admin can view all admins' folders (under assets/)
    // Regular admin can only view their own folder (under assets/admin_${user.id}/)
    const prefix = isSuperAdmin ? 'assets/' : `assets/admin_${user.id}/`;

    const { resources } = await cloudinary.api.resources({
      type: 'upload',
      prefix: prefix,
      max_results: 500,
    });

    return NextResponse.json({
      success: true,
      images: resources,
      userFolder: prefix,
      isSuperAdmin,
    });
  } catch (error: any) {
    console.error('Cloudinary get-all error:', error);
    return NextResponse.json({ success: false, message: error.message || 'Failed to fetch images' }, { status: 500 });
  }
}
