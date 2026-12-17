'use client';

import { useEffect, useState, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import useModalShowHide from '@/hooks/use-modal-show-hide';
import ConfirmBox from '@/components/common/confirm-box';

import IUnitOfService from '@/services/interfaces/IUnitOfService';
import { container } from '@/config/ioc';
import { TYPES } from '@/config/types';
import { useSession } from 'next-auth/react';
import { UserStatusDto } from '@cms/types';

interface CheckUserStatusProps {
  logout: () => Promise<void>;
}

export default function CheckUserStatus({ logout }: CheckUserStatusProps) {
  const unitOfService = container.get<IUnitOfService>(TYPES.IUnitOfService);
  const { data: session } = useSession();
  const router = useRouter();
  const { showModal, openModal, closeModal } = useModalShowHide();
  const [showLoader, setShowLoader] = useState<boolean>(false);
  const [userStatus, setUserStatus] = useState<UserStatusDto | null>(null);
  const fetchUserStatus = useCallback(async () => {
    if (!session?.user?.usersId) return;
    try {
      const response = await unitOfService.UserListService.getById(session.user.usersId);
      if (response && response.status === 200 && response.data.data) {
        setUserStatus(response.data.data);
      }
    } catch (e) {
      // ignore network errors — don't treat a failed request as inactive
    }
  }, [session?.user?.usersId, unitOfService.UserListService]);

  useEffect(() => {
    // One check a minute is enough to catch a deactivated account; the old 4s cadence was
    // ~900 requests/hour per open tab. A revoked session is caught immediately by the API's
    // 401 on the next real request anyway.
    fetchUserStatus();
    const interval = setInterval(fetchUserStatus, 60_000);
    return () => clearInterval(interval);
  }, [fetchUserStatus]);

  // Removed unused effect for roles

  const logoutRef = async () => {
    setShowLoader(true);
    await logout();
  };

  useEffect(() => {
    if (userStatus) {
      if (!userStatus.isActive) {
        if (!showModal) openModal(0);
      } else {
        if (showModal) closeModal(true);
        if (!userStatus.isEmailVerified) {
          router.push('/verify-email');
        }
      }
    }
  }, [userStatus, showModal, openModal, closeModal, router]);

  return (
    <>
      <ConfirmBox
        isOpen={showModal}
        variant="informative"
        heading="Account deactivated"
        bodyText="This account is no longer active. Sign in again, or contact an administrator if you think this is a mistake."
        noButtonText="Close"
        yesButtonText="Log in again"
        loading={showLoader}
        onClose={() => closeModal(true)}
        onSubmit={() => {
          void logoutRef();
        }}
      />
    </>
  );
}
