import { Column, DataType, ForeignKey, Model, PrimaryKey, Table } from 'sequelize-typescript';
import { User } from './user.model.js';

/** Single-use email verification / password reset tokens. Only the hash is stored. */
@Table({ tableName: 'auth_tokens', underscored: true, updatedAt: false })
export class AuthToken extends Model {
  @PrimaryKey
  @Column({ type: DataType.UUID, defaultValue: DataType.UUIDV4 })
  id: string;

  @ForeignKey(() => User)
  @Column({ field: 'user_id', type: DataType.UUID })
  userId: string;

  @Column(DataType.TEXT)
  type: 'verify_email' | 'reset_password';

  @Column({ field: 'token_hash', type: DataType.TEXT })
  tokenHash: string;

  @Column({ field: 'expires_at', type: DataType.DATE })
  expiresAt: Date;

  @Column({ field: 'used_at', type: DataType.DATE })
  usedAt: Date | null;
}
