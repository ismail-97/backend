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
  | 'TOO_MANY_REQUESTS';

export class ApiError extends HttpException {
  constructor(
    status: number,
    readonly code: ErrorCode,
  ) {
    super({ statusCode: status, code }, status);
  }
}
