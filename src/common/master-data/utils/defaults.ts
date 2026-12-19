import { HttpStatus } from '@nestjs/common';
import { ApiError } from '../../api-error.js';

/**
 * Exactly one default once a list has any rows. If none is marked, the first row becomes the default;
 * more than one marked is a client error.
 */
export function normalizeDefaults<T extends { isDefault: boolean }>(items: readonly T[]): T[] {
  const marked = items.filter((i) => i.isDefault).length;
  if (marked > 1) throw new ApiError(HttpStatus.BAD_REQUEST, 'INVALID_DEFAULT');
  return items.map((item, index) => ({
    ...item,
    isDefault: marked === 1 ? item.isDefault : index === 0,
  }));
}
