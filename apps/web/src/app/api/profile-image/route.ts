import { authOptions } from '@/app/api/auth/[...nextauth]/options';
import cloudinary from '@/lib/cloudinary';
import { getServerSession } from 'next-auth';
import { NextRequest, NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

const MAX_SIZE_MB = 5;
const ALLOWED = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];

/**
 * A signed-in person's own profile photo.
 *
 * Separate from /api/admin-media/upload on purpose. That route is the back-office media
 * library and is restricted to SUPER_ADMIN and ADMIN, so a rider or driver session is
 * refused there. Widening it would have let every account write into the shared library
 * and have its files appear in /admin/media; this route instead grants exactly one thing,
 * to everyone who is signed in: replacing their own avatar.
 *
 * Three things keep that grant narrow:
 *   - the folder comes only from the session's user id, never from the request, so one
 *     account cannot write into another's namespace;
 *   - `resource_type: 'image'` rather than 'auto', so a file that is really markup or a
 *     script cannot be stored and later served as an active document;
 *   - the MIME type and size are re-checked here. The client checks them too, but that is
 *     a courtesy to the user, not a control - anything can POST to this route.
 */
export async function POST(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    const userId = (session?.user as { userId?: string; id?: string } | undefined)?.userId ?? (session?.user as { id?: string } | undefined)?.id;

    if (!session?.user || !userId) {
      return NextResponse.json({ success: false, message: 'Unauthorized' }, { status: 401 });
    }

    const formData = await req.formData();
    const file = formData.get('file');
    if (!(file instanceof File)) {
      return NextResponse.json({ success: false, message: 'No file uploaded' }, { status: 400 });
    }

    if (!ALLOWED.includes(file.type)) {
      return NextResponse.json({ success: false, message: 'Please choose a JPG, PNG, WEBP or GIF image.' }, { status: 400 });
    }
    if (file.size > MAX_SIZE_MB * 1024 * 1024) {
      return NextResponse.json({ success: false, message: `That image is larger than ${MAX_SIZE_MB}MB.` }, { status: 400 });
    }

    const buffer = Buffer.from(await file.arrayBuffer());

    const result = await new Promise<{ secure_url?: string; public_id?: string }>((resolve, reject) => {
      const stream = cloudinary.uploader.upload_stream(
        {
          folder: `assets/profile_${userId}`,
          resource_type: 'image',
          // One photo per account: the id is fixed, so a new upload replaces the old file
          // instead of leaving every previous avatar behind in the account's folder.
          public_id: 'avatar',
          overwrite: true,
          invalidate: true,
          transformation: [{ width: 512, height: 512, crop: 'fill', gravity: 'face' }],
        },
        (error, uploaded) => (error ? reject(error) : resolve(uploaded as { secure_url?: string; public_id?: string }))
      );
      stream.end(buffer);
    });

    return NextResponse.json({ success: true, message: 'Photo uploaded successfully', data: result });
  } catch (error) {
    // Logged, not returned: a Cloudinary error can name the account and its folders.
    console.error('Profile image upload error:', error);
    return NextResponse.json({ success: false, message: 'We could not upload that photo.' }, { status: 500 });
  }
}
