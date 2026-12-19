/**
 * Roles become owner, admin, editor, customer. The old staff roles (dispatcher, warehouse, courier, viewer)
 * all become editor; the product has no production data yet.
 */
export async function up({ sequelize }) {
  await sequelize.query(`ALTER TABLE memberships DROP CONSTRAINT IF EXISTS memberships_role_check`);
  await sequelize.query(`ALTER TABLE invitations DROP CONSTRAINT IF EXISTS invitations_role_check`);
  await sequelize.query(
    `UPDATE memberships SET role = 'editor' WHERE role IN ('dispatcher', 'warehouse', 'courier', 'viewer')`,
  );
  await sequelize.query(
    `UPDATE invitations SET role = 'editor' WHERE role IN ('dispatcher', 'warehouse', 'courier', 'viewer')`,
  );
  await sequelize.query(
    `ALTER TABLE memberships ADD CONSTRAINT memberships_role_check CHECK (role IN ('owner', 'admin', 'editor', 'customer'))`,
  );
  await sequelize.query(
    `ALTER TABLE invitations ADD CONSTRAINT invitations_role_check CHECK (role IN ('admin', 'editor', 'customer'))`,
  );
}

export async function down({ sequelize }) {
  await sequelize.query(`ALTER TABLE memberships DROP CONSTRAINT IF EXISTS memberships_role_check`);
  await sequelize.query(`ALTER TABLE invitations DROP CONSTRAINT IF EXISTS invitations_role_check`);
  await sequelize.query(`UPDATE memberships SET role = 'viewer' WHERE role = 'customer'`);
  await sequelize.query(`UPDATE invitations SET role = 'viewer' WHERE role = 'customer'`);
  await sequelize.query(
    `ALTER TABLE memberships ADD CONSTRAINT memberships_role_check CHECK (role IN ('owner', 'admin', 'dispatcher', 'warehouse', 'courier', 'viewer'))`,
  );
  await sequelize.query(
    `ALTER TABLE invitations ADD CONSTRAINT invitations_role_check CHECK (role IN ('admin', 'dispatcher', 'warehouse', 'courier', 'viewer'))`,
  );
}
