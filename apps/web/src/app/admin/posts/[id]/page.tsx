import PostEditor from '@/components/features/posts/editor';
import config from '@/config';
import { Metadata } from 'next';

interface AdminPostEditorPageProps {
  params: {
    id: string;
  };
}

export function generateMetadata({ params }: AdminPostEditorPageProps): Metadata {
  const id = Number(params.id);
  return {
    title: `${id > 0 ? 'Edit Post' : 'Add Post'} - ${config.appName}`,
  };
}

export default function AdminPostEditorPage({ params }: AdminPostEditorPageProps) {
  // The route is shared: /admin/posts/0 renders the create form, /admin/posts/12 edits post 12.
  const id = Number(params.id);

  return (
    <div className="mx-auto w-full max-w-5xl space-y-4">
      <PostEditor id={Number.isFinite(id) ? id : 0} />
    </div>
  );
}
