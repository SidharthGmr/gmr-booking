import { MapPinOff } from 'lucide-react';
import Link from 'next/link';
import { Button, EmptyState } from '@/components/ui';

export function NotFoundPage() {
  return (
    <div className="flex min-h-[70vh] items-center justify-center">
      <EmptyState
        icon={<MapPinOff className="h-6 w-6" />}
        title="Looks like a wrong turn"
        description="The page you’re looking for doesn’t exist or has moved."
        action={
          <Link href="/">
            <Button variant="dark">Back to home</Button>
          </Link>
        }
      />
    </div>
  );
}
