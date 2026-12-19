import type { InvitableRole, MembershipRole } from '../../database/models/roles.js';

export interface MemberView {
  id: string;
  userId: string;
  fullName: string;
  email: string;
  role: MembershipRole;
  status: 'active' | 'suspended';
  joinedAt: Date;
}

export type InvitationStatus = 'pending' | 'expired' | 'accepted' | 'revoked';

export interface InvitationView {
  id: string;
  email: string;
  role: InvitableRole;
  status: InvitationStatus;
  invitedBy: string;
  createdAt: Date;
  expiresAt: Date;
}
