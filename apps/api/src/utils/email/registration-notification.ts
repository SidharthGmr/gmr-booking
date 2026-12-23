import { Role } from '@cms/types';
import env from '../../config/env';
import logger from '../logger';
import { dispatchEmailAsync } from './emailDispatcher.util';

/** The renderer does raw {{key}} replacement, so anything a signup typed is escaped here. */
const esc = (value: string | null | undefined): string =>
  String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

export interface RegistrationNotice {
  userId: string;
  name: string;
  email: string;
  role: string;
  phone?: string;
}

/**
 * How each role reads to an admin, and whether this email is a task or an FYI. The template
 * has no conditionals, so the wording is resolved here and travels as plain template data.
 */
const ROLE_COPY: Record<string, { label: string; action: string }> = {
  DRIVER: {
    label: 'Driver',
    action: 'Check their licence and vehicle details before they can be given bookings.',
  },
  CUSTOMER: { label: 'Customer', action: 'Nothing to do - they can book straight away.' },
  USER: { label: 'Customer', action: 'Nothing to do - they can book straight away.' },
  EDITOR: { label: 'Editor', action: 'They can write posts and categories.' },
  ADMIN: { label: 'Admin', action: 'This account has back-office access. Confirm it was expected.' },
  SUPER_ADMIN: { label: 'Super admin', action: 'This account has full access. Confirm it was expected.' },
};

/**
 * Tells the site's admins that somebody registered. Recipient: ADMIN_NOTIFY_EMAIL, else an
 * admin address the caller looked up. Never throws - the signup it reports has already
 * committed, and a mail failure must not surface to the person who just signed up.
 */
export const notifyAdminOfRegistration = async (notice: RegistrationNotice, fallbackRecipient?: string): Promise<void> => {
  try {
    const to = env.ADMIN_NOTIFY_EMAIL || fallbackRecipient;
    if (!to) {
      logger.warn('registration notification skipped - ADMIN_NOTIFY_EMAIL is not set and no admin user has an email', { userId: notice.userId });
      return;
    }

    const role = String(notice.role || '').toUpperCase() as Role;
    const copy = ROLE_COPY[role] ?? { label: notice.role || 'Member', action: 'Review the account in the admin.' };
    const siteUrl = (env.APP_PUBLIC_URL || '').replace(/\/$/, '');

    await dispatchEmailAsync({
      to,
      subject: `New ${copy.label.toLowerCase()} signup: ${notice.name} - ${env.APP_NAME}`,
      templateName: 'user-registered',
      templateData: {
        appName: env.APP_NAME,
        name: esc(notice.name || 'Someone'),
        email: esc(notice.email),
        phone: esc(notice.phone || 'Not given'),
        // A tel: link only helps when there is a number; otherwise it points at the admin
        // screen so the row is never a dead tap.
        phoneLink: notice.phone ? `tel:${encodeURIComponent(notice.phone)}` : `${siteUrl}/admin/users/`,
        mailtoLink: `mailto:${encodeURIComponent(notice.email)}`,
        roleLabel: copy.label,
        actionNote: copy.action,
        registeredAt: new Date().toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' }),
        adminUrl: `${siteUrl}/admin/users/`,
      },
    });

    logger.info('registration notification sent', { userId: notice.userId, role, to });
  } catch (error) {
    logger.error('registration notification failed', { userId: notice.userId, error: (error as Error)?.message });
  }
};
