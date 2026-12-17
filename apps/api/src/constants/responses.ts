import { CustomResponse, PlainDto } from '@cms/types';

/**
 * `createdById` / `updatedById` / `deletedById` are required FKs, so a token carrying no
 * userId cannot write. That is a malformed token rather than a bad request, hence 401.
 * Keeping one copy is what stops the wording drifting per route - the web client matches
 * on this message.
 */
export const MISSING_USER_ID: CustomResponse<PlainDto> = {
  success: false,
  message: 'User not identified on the request token.',
};
