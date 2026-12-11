import PostsListingWrapper from '@/components/features/posts/listing-wrapper';
import config from '@/config';
import { Metadata } from 'next';

export const metadata: Metadata = {
  title: `Posts - ${config.appName}`,
};

export default function AdminPostsPage() {
  return <PostsListingWrapper />;
}
