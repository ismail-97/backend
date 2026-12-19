import { HttpException } from '@nestjs/common';

/** Machine-readable codes. The frontend maps each one to a translated message (en/ar/tr). */
export type ErrorCode =
  | 'INVALID_CREDENTIALS'
  | 'EMAIL_NOT_VERIFIED'
  | 'EMAIL_TAKEN'
  | 'NOT_A_MEMBER'
  | 'NO_ACTIVE_MEMBERSHIP'
  | 'INVALID_TOKEN'
  | 'INVALID_SELECTION_TOKEN'
  | 'INVALID_REFRESH_TOKEN'
  /** Another request just spent this token (two tabs refreshing at once). Retry; the session is fine. */
  | 'REFRESH_RACE'
  | 'TOO_MANY_REQUESTS'
  | 'MEMBER_NOT_FOUND'
  | 'INVITATION_NOT_FOUND'
  | 'INVALID_INVITATION'
  | 'ALREADY_MEMBER'
  | 'ACCOUNT_EXISTS'
  | 'EMAIL_MISMATCH'
  | 'CANNOT_MODIFY_SELF'
  | 'CANNOT_MODIFY_MEMBER'
  | 'CANNOT_GRANT_ROLE'
  | 'CATEGORY_NOT_FOUND'
  | 'AIRLINE_NOT_FOUND'
  | 'BAGGAGE_TYPE_NOT_FOUND'
  | 'CUSTOMER_NOT_FOUND'
  | 'TRAVELER_NOT_FOUND'
  /** Another active record already has this name. */
  | 'NAME_TAKEN'
  | 'INVALID_DEFAULT'
  | 'UNKNOWN_COUNTRY'
  | 'PORTAL_ALREADY_INVITED';

export class ApiError extends HttpException {
  constructor(
    status: number,
    readonly code: ErrorCode,
  ) {
    super({ statusCode: status, code }, status);
  }
}
