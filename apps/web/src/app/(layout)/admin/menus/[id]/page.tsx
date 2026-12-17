import MenuEditor from '@/components/features/menus/editor';
import config from '@/config';
import { Metadata } from 'next';

interface AdminMenuEditorPageProps {
  params: {
    id: string;
  };
}

export function generateMetadata({ params }: AdminMenuEditorPageProps): Metadata {
  const id = Number(params.id);
  return {
    title: `${id > 0 ? 'Edit Menu' : 'Add Menu'} - ${config.appName}`,
  };
}

export default function AdminMenuEditorPage({ params }: AdminMenuEditorPageProps) {
  // The route is shared: /admin/menus/0 renders the create form, /admin/menus/7 edits menu 7.
  const id = Number(params.id);

  return (
    <div className="mx-auto w-full max-w-4xl space-y-4">
      <MenuEditor id={Number.isFinite(id) ? id : 0} />
    </div>
  );
}
