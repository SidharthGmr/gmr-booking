import { MyPaymentsScreen } from '@/components/taxi/customer/payments';
import config from '@/config';
import { Metadata } from 'next';

export const metadata: Metadata = {
  title: `Payments List- ${config.appName}`,
};

export default function CustomerPaymentsPage() {
  return <MyPaymentsScreen />;
}
