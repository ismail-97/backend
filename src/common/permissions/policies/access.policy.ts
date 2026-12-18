import { Policy } from '@nestjs/authorization';
import type { Principal } from '../../../auth/auth.types.js';
import { roleAllows } from '../utils/role-allows.js';

/** Role-based route checks: `@Can(AccessPolicy, 'manageTeam')`. Routes that declare nothing are denied. */
@Policy()
export class AccessPolicy {
  viewMoney(user: Principal | null) {
    return !!user && roleAllows(user.role, 'viewMoney');
  }
  manageTeam(user: Principal | null) {
    return !!user && roleAllows(user.role, 'manageTeam');
  }
  manageSettings(user: Principal | null) {
    return !!user && roleAllows(user.role, 'manageSettings');
  }
  writeOperations(user: Principal | null) {
    return !!user && roleAllows(user.role, 'writeOperations');
  }
}
