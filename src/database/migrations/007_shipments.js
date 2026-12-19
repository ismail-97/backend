// Shipments, their item lines and status history.
//
// A shipment rides exactly one ticket leg. The delivery address and phone are copies, so editing the
// customer later does not rewrite where an old shipment went.

const TABLES = ['shipments', 'shipment_items', 'shipment_status_history'];

const STATUSES = `('drafted', 'prepared', 'on_way', 'arrived', 'ready_to_deliver', 'delivered')`;

const UP = `
  ALTER TABLE customers  ADD CONSTRAINT customers_tenant_id_key  UNIQUE (tenant_id, id);
  ALTER TABLE categories ADD CONSTRAINT categories_tenant_id_key UNIQUE (tenant_id, id);

  CREATE TABLE shipments (
    id                    uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id             uuid NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    -- Per company, for people to quote on the phone.
    number                integer NOT NULL CHECK (number > 0),
    customer_id           uuid NOT NULL,
    ticket_leg_id         uuid NOT NULL,
    status                text NOT NULL DEFAULT 'drafted' CHECK (status IN ${STATUSES}),
    payment_status        text NOT NULL DEFAULT 'unpaid'
                          CHECK (payment_status IN ('unpaid', 'partial', 'paid')),
    delivery_country_code char(2) REFERENCES countries(code),
    delivery_city         text,
    delivery_line         text,
    delivery_notes        text,
    delivery_phone        text,
    notes                 text,
    created_by            uuid NOT NULL REFERENCES users(id),
    archived_at           timestamptz,
    created_at            timestamptz NOT NULL DEFAULT now(),
    updated_at            timestamptz NOT NULL DEFAULT now(),
    UNIQUE (tenant_id, id),
    UNIQUE (tenant_id, number),
    FOREIGN KEY (tenant_id, customer_id) REFERENCES customers (tenant_id, id),
    -- No cascade: a leg that carries shipments cannot be removed.
    FOREIGN KEY (tenant_id, ticket_leg_id) REFERENCES ticket_legs (tenant_id, id),
    CHECK ((delivery_line IS NULL) = (delivery_country_code IS NULL))
  );
  CREATE INDEX shipments_tenant_status_idx ON shipments (tenant_id, status, created_at);
  CREATE INDEX shipments_tenant_created_idx ON shipments (tenant_id, created_at);
  CREATE INDEX shipments_tenant_archived_idx ON shipments (tenant_id, archived_at);
  CREATE INDEX shipments_customer_idx ON shipments (customer_id);
  CREATE INDEX shipments_leg_idx ON shipments (ticket_leg_id);

  CREATE TABLE shipment_items (
    id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id   uuid NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    shipment_id uuid NOT NULL,
    category_id uuid NOT NULL,
    description text,
    quantity    integer NOT NULL CHECK (quantity BETWEEN 1 AND 100000),
    -- Weight of the whole line, not of one unit.
    weight_kg   numeric(8,2) NOT NULL CHECK (weight_kg > 0),
    position    integer NOT NULL,
    FOREIGN KEY (tenant_id, shipment_id) REFERENCES shipments (tenant_id, id) ON DELETE CASCADE,
    FOREIGN KEY (tenant_id, category_id) REFERENCES categories (tenant_id, id)
  );
  CREATE INDEX shipment_items_shipment_idx ON shipment_items (shipment_id);
  CREATE INDEX shipment_items_category_idx ON shipment_items (category_id);
  CREATE INDEX shipment_items_tenant_idx ON shipment_items (tenant_id);

  CREATE TABLE shipment_status_history (
    id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id   uuid NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    shipment_id uuid NOT NULL,
    from_status text CHECK (from_status IN ${STATUSES}),
    to_status   text NOT NULL CHECK (to_status IN ${STATUSES}),
    changed_by  uuid NOT NULL REFERENCES users(id),
    changed_at  timestamptz NOT NULL DEFAULT clock_timestamp(),
    FOREIGN KEY (tenant_id, shipment_id) REFERENCES shipments (tenant_id, id) ON DELETE CASCADE
  );
  CREATE INDEX shipment_status_history_shipment_idx
    ON shipment_status_history (shipment_id, changed_at);
  CREATE INDEX shipment_status_history_tenant_idx ON shipment_status_history (tenant_id);
`;

export async function up({ sequelize }) {
  await sequelize.transaction(async (transaction) => {
    const run = (sql) => sequelize.query(sql, { transaction });
    await run(UP);
    for (const t of TABLES) {
      // History is append-only for the application.
      const writes = t === 'shipment_status_history' ? 'INSERT' : 'INSERT, UPDATE, DELETE';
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
  await sequelize.query(`
    DROP TABLE IF EXISTS shipment_status_history, shipment_items, shipments;
    ALTER TABLE customers  DROP CONSTRAINT IF EXISTS customers_tenant_id_key;
    ALTER TABLE categories DROP CONSTRAINT IF EXISTS categories_tenant_id_key;
  `);
}
