// Files on shipments, tickets, travelers and payments, and the internal chat on shipments.
//
// The bytes live in S3-compatible storage; a row is the only way to reach them. Files are archived,
// never deleted, and messages cannot be rewritten.

const tenantId = 'tenant_id uuid NOT NULL REFERENCES tenants(id) ON DELETE CASCADE';

const TARGETS = ['shipment', 'ticket', 'traveler', 'payment'];

const TABLES = {
  attachments: 'INSERT, UPDATE',
  shipment_messages: 'INSERT',
  shipment_read_state: 'INSERT, UPDATE',
};

const UP = `
  ALTER TABLE payments ADD CONSTRAINT payments_tenant_id_key UNIQUE (tenant_id, id);

  CREATE TABLE attachments (
    id           uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    ${tenantId},
    target_type  text NOT NULL CHECK (target_type IN (${TARGETS.map((t) => `'${t}'`).join(', ')})),
    shipment_id  uuid,
    ticket_id    uuid,
    traveler_id  uuid,
    payment_id   uuid,
    file_name    text NOT NULL,
    content_type text NOT NULL,
    size         integer NOT NULL CHECK (size > 0),
    storage_key  text NOT NULL UNIQUE,
    -- Whether the customer sees it in the portal.
    shared       boolean NOT NULL DEFAULT false,
    -- NULL until storage confirms the upload; such rows are never listed.
    uploaded_at  timestamptz,
    created_by   uuid NOT NULL REFERENCES users(id),
    created_at   timestamptz NOT NULL DEFAULT clock_timestamp(),
    updated_at   timestamptz NOT NULL DEFAULT now(),
    archived_at  timestamptz,
    FOREIGN KEY (tenant_id, shipment_id) REFERENCES shipments (tenant_id, id),
    FOREIGN KEY (tenant_id, ticket_id) REFERENCES tickets (tenant_id, id),
    FOREIGN KEY (tenant_id, traveler_id) REFERENCES travelers (tenant_id, id),
    FOREIGN KEY (tenant_id, payment_id) REFERENCES payments (tenant_id, id),
    CHECK (num_nonnulls(shipment_id, ticket_id, traveler_id, payment_id) = 1),
    CHECK (${TARGETS.map((t) => `(target_type = '${t}') = (${t}_id IS NOT NULL)`).join(' AND ')}),
    CHECK (NOT shared OR target_type = 'shipment')
  );
  ${TARGETS.map(
    (t) => `CREATE INDEX attachments_${t}_idx ON attachments (${t}_id, created_at)
    WHERE ${t}_id IS NOT NULL;`,
  ).join('\n  ')}
  CREATE INDEX attachments_tenant_idx ON attachments (tenant_id);

  CREATE TABLE shipment_messages (
    id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    ${tenantId},
    shipment_id uuid NOT NULL,
    author_id   uuid NOT NULL REFERENCES users(id),
    body        text NOT NULL CHECK (char_length(body) BETWEEN 1 AND 4000),
    created_at  timestamptz NOT NULL DEFAULT clock_timestamp(),
    FOREIGN KEY (tenant_id, shipment_id) REFERENCES shipments (tenant_id, id)
  );
  CREATE INDEX shipment_messages_shipment_idx ON shipment_messages (shipment_id, created_at);
  CREATE INDEX shipment_messages_tenant_idx ON shipment_messages (tenant_id);

  CREATE TABLE shipment_read_state (
    ${tenantId},
    shipment_id  uuid NOT NULL,
    user_id      uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    last_read_at timestamptz NOT NULL,
    PRIMARY KEY (shipment_id, user_id),
    FOREIGN KEY (tenant_id, shipment_id) REFERENCES shipments (tenant_id, id)
  );
  CREATE INDEX shipment_read_state_tenant_idx ON shipment_read_state (tenant_id);
`;

export async function up({ sequelize }) {
  await sequelize.transaction(async (transaction) => {
    const run = (sql) => sequelize.query(sql, { transaction });
    await run(UP);
    for (const [t, writes] of Object.entries(TABLES)) {
      await run(`
        ALTER TABLE ${t} ENABLE ROW LEVEL SECURITY;
        ALTER TABLE ${t} FORCE  ROW LEVEL SECURITY;
        CREATE POLICY ${t}_isolation ON ${t}
          USING      (tenant_id = app_tenant_id())
          WITH CHECK (tenant_id = app_tenant_id());
        GRANT SELECT, ${writes} ON ${t} TO shiply_app;
      `);
    }
  });
}

export async function down({ sequelize }) {
  await sequelize.query(
    `DROP TABLE IF EXISTS shipment_read_state, shipment_messages, attachments;
     ALTER TABLE payments DROP CONSTRAINT IF EXISTS payments_tenant_id_key;`,
  );
}
