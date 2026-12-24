import GetAllUsersListingWrapper from '@/components/features/get-all-users/listing-wrapper';
import config from '@/config';
import { Metadata } from 'next';

export const metadata: Metadata = {
  title: `User Control - ${config.appName}`,
};

/**
 * The super admin's own address, the way admins get /admin and drivers /driver: the
 * user-control room - every account, with role, password and activation in reach.
 */
export default function SuperAdminPage() {
  return <GetAllUsersListingWrapper />;
}
