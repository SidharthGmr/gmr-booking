import { AccountProfileScreen } from '@/components/taxi/account-profile';
import { DriverProfileCard } from '@/components/taxi/driver/profile-card';

export default function DriverProfilePage() {
  return (
    <AccountProfileScreen>
      <DriverProfileCard />
    </AccountProfileScreen>
  );
}
