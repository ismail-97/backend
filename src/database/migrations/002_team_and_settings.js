import { DataTypes } from 'sequelize';

export async function up({ queryInterface, sequelize }) {
  await queryInterface.addColumn('tenants', 'base_currency', {
    type: DataTypes.TEXT,
    allowNull: false,
    defaultValue: 'EGP',
  });
  await sequelize.query(`ALTER TABLE tenants ADD CONSTRAINT tenants_base_currency_check CHECK (base_currency ~ '^[A-Z]{3}$')`);

  // At most one open invitation per email and company; re-inviting revokes the old one first.
  await sequelize.query(`
    CREATE UNIQUE INDEX invitations_open_email_idx ON invitations (tenant_id, email)
      WHERE accepted_at IS NULL AND revoked_at IS NULL
  `);
  await queryInterface.addIndex('invitations', ['tenant_id', 'created_at'], { name: 'invitations_tenant_created_idx' });
  await queryInterface.addIndex('memberships', ['tenant_id', 'created_at'], { name: 'memberships_tenant_created_idx' });
  await queryInterface.addIndex('memberships', ['user_id'], { name: 'memberships_user_idx' });

  // An invitation link is opened before any tenant is known, so RLS would hide the row. This function is the
  // single, narrow way to read one: by the hash of its secret token, returning only what the accept page needs.
  await sequelize.query(`
    CREATE FUNCTION invitation_by_token(p_hash text)
    RETURNS TABLE (
      id uuid, tenant_id uuid, tenant_name text, email citext, role text, inviter_name text,
      expires_at timestamptz, accepted_at timestamptz, revoked_at timestamptz, account_exists boolean
    )
    LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
      SELECT i.id, i.tenant_id, t.name, i.email, i.role, u.full_name,
             i.expires_at, i.accepted_at, i.revoked_at,
             EXISTS (SELECT 1 FROM users x WHERE x.email = i.email)
      FROM invitations i
      JOIN tenants t ON t.id = i.tenant_id
      JOIN users u ON u.id = i.invited_by
      WHERE i.token_hash = p_hash
    $$;
    REVOKE ALL ON FUNCTION invitation_by_token(text) FROM PUBLIC;
    GRANT EXECUTE ON FUNCTION invitation_by_token(text) TO shiply_app;
  `);
}

export async function down({ queryInterface, sequelize }) {
  await sequelize.query('DROP FUNCTION IF EXISTS invitation_by_token(text)');
  await queryInterface.removeIndex('memberships', 'memberships_user_idx');
  await queryInterface.removeIndex('memberships', 'memberships_tenant_created_idx');
  await queryInterface.removeIndex('invitations', 'invitations_tenant_created_idx');
  await sequelize.query('DROP INDEX IF EXISTS invitations_open_email_idx');
  await queryInterface.removeColumn('tenants', 'base_currency');
}
