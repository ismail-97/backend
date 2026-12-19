// Price lists, invoices, payments and the rates people confirmed.
//
// Money is stored in minor units. An invoice and its lines are a frozen copy: later changes to a
// price list never alter them. Payments are voided, never deleted.

const CURRENCY = `~ '^[A-Z]{3}$'`;

const tenantId = 'tenant_id uuid NOT NULL REFERENCES tenants(id) ON DELETE CASCADE';

// What the application may do besides reading. Frozen records cannot be rewritten.
const TABLES = {
  price_lists: 'INSERT, UPDATE',
  price_list_versions: 'INSERT',
  price_list_items: 'INSERT',
  invoices: 'INSERT, UPDATE',
  invoice_lines: 'INSERT',
  payments: 'INSERT, UPDATE',
  exchange_rates: 'INSERT',
};

const UP = `
  CREATE TABLE price_lists (
    id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    ${tenantId},
    name        text NOT NULL,
    currency    char(3) NOT NULL CHECK (currency ${CURRENCY}),
    is_default  boolean NOT NULL DEFAULT false,
    archived_at timestamptz,
    created_at  timestamptz NOT NULL DEFAULT now(),
    updated_at  timestamptz NOT NULL DEFAULT now(),
    UNIQUE (tenant_id, id)
  );
  CREATE UNIQUE INDEX price_lists_name_key
    ON price_lists (tenant_id, lower(name)) WHERE archived_at IS NULL;
  CREATE UNIQUE INDEX price_lists_default_key
    ON price_lists (tenant_id) WHERE is_default AND archived_at IS NULL;
  CREATE INDEX price_lists_tenant_name_idx ON price_lists (tenant_id, name);
  CREATE INDEX price_lists_tenant_archived_idx ON price_lists (tenant_id, archived_at);

  CREATE TABLE price_list_versions (
    id             uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    ${tenantId},
    price_list_id  uuid NOT NULL,
    effective_from date NOT NULL,
    created_by     uuid NOT NULL REFERENCES users(id),
    created_at     timestamptz NOT NULL DEFAULT clock_timestamp(),
    UNIQUE (tenant_id, id),
    FOREIGN KEY (tenant_id, price_list_id) REFERENCES price_lists (tenant_id, id)
  );
  CREATE INDEX price_list_versions_current_idx
    ON price_list_versions (price_list_id, effective_from DESC, created_at DESC);
  CREATE INDEX price_list_versions_tenant_idx ON price_list_versions (tenant_id);

  CREATE TABLE price_list_items (
    id                  uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    ${tenantId},
    version_id          uuid NOT NULL,
    -- NULL is the catch-all for categories without their own price.
    category_id         uuid,
    origin_country      char(2) REFERENCES countries(code),
    destination_country char(2) REFERENCES countries(code),
    unit                text NOT NULL CHECK (unit IN ('kg', 'unit')),
    amount              bigint NOT NULL CHECK (amount >= 0),
    FOREIGN KEY (tenant_id, version_id) REFERENCES price_list_versions (tenant_id, id),
    FOREIGN KEY (tenant_id, category_id) REFERENCES categories (tenant_id, id),
    CHECK ((origin_country IS NULL) = (destination_country IS NULL))
  );
  CREATE UNIQUE INDEX price_list_items_key ON price_list_items
    (version_id, category_id, origin_country, destination_country) NULLS NOT DISTINCT;
  CREATE INDEX price_list_items_category_idx ON price_list_items (category_id);
  CREATE INDEX price_list_items_tenant_idx ON price_list_items (tenant_id);

  ALTER TABLE customers ADD COLUMN price_list_id uuid;
  ALTER TABLE customers ADD CONSTRAINT customers_price_list_fkey
    FOREIGN KEY (tenant_id, price_list_id) REFERENCES price_lists (tenant_id, id);
  CREATE INDEX customers_price_list_idx ON customers (price_list_id);

  -- Line prices and discounts or fees entered by hand before the first payment.
  ALTER TABLE shipments ADD COLUMN manual_pricing jsonb;

  CREATE TABLE invoices (
    id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    ${tenantId},
    number      integer NOT NULL CHECK (number > 0),
    shipment_id uuid NOT NULL,
    currency    char(3) NOT NULL CHECK (currency ${CURRENCY}),
    total       bigint NOT NULL CHECK (total > 0),
    created_by  uuid NOT NULL REFERENCES users(id),
    created_at  timestamptz NOT NULL DEFAULT now(),
    -- Set when every payment on it was voided, which unlocks the shipment's price.
    voided_at   timestamptz,
    UNIQUE (tenant_id, id),
    UNIQUE (tenant_id, number),
    FOREIGN KEY (tenant_id, shipment_id) REFERENCES shipments (tenant_id, id)
  );
  CREATE UNIQUE INDEX invoices_live_key ON invoices (shipment_id) WHERE voided_at IS NULL;
  CREATE INDEX invoices_shipment_idx ON invoices (shipment_id);

  CREATE TABLE invoice_lines (
    id            uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    ${tenantId},
    invoice_id    uuid NOT NULL,
    kind          text NOT NULL CHECK (kind IN ('item', 'adjustment')),
    label         text NOT NULL,
    description   text,
    unit          text CHECK (unit IN ('kg', 'unit')),
    quantity      integer,
    weight_kg     numeric(8,2),
    unit_amount   bigint,
    amount        bigint NOT NULL,
    position      integer NOT NULL,
    FOREIGN KEY (tenant_id, invoice_id) REFERENCES invoices (tenant_id, id)
  );
  CREATE INDEX invoice_lines_invoice_idx ON invoice_lines (invoice_id);
  CREATE INDEX invoice_lines_tenant_idx ON invoice_lines (tenant_id);

  CREATE TABLE payments (
    id             uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    ${tenantId},
    shipment_id    uuid NOT NULL,
    invoice_id     uuid NOT NULL,
    -- What was handed over.
    amount         bigint NOT NULL CHECK (amount > 0),
    currency       char(3) NOT NULL CHECK (currency ${CURRENCY}),
    -- What it settles on the invoice.
    invoice_amount bigint NOT NULL CHECK (invoice_amount > 0),
    -- What it is worth in the company's currency at the time.
    base_amount    bigint NOT NULL CHECK (base_amount >= 0),
    base_currency  char(3) NOT NULL CHECK (base_currency ${CURRENCY}),
    -- The rates as the person confirmed them: [{ from, to, rate }].
    rates          jsonb NOT NULL,
    paid_on        date NOT NULL,
    note           text,
    created_by     uuid NOT NULL REFERENCES users(id),
    created_at     timestamptz NOT NULL DEFAULT clock_timestamp(),
    voided_at      timestamptz,
    voided_by      uuid REFERENCES users(id),
    void_reason    text,
    FOREIGN KEY (tenant_id, shipment_id) REFERENCES shipments (tenant_id, id),
    FOREIGN KEY (tenant_id, invoice_id) REFERENCES invoices (tenant_id, id),
    CHECK ((voided_at IS NULL) = (voided_by IS NULL))
  );
  CREATE INDEX payments_shipment_idx ON payments (shipment_id, created_at);
  CREATE INDEX payments_invoice_idx ON payments (invoice_id);
  CREATE INDEX payments_tenant_created_idx ON payments (tenant_id, created_at);

  CREATE TABLE exchange_rates (
    id            uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    ${tenantId},
    from_currency char(3) NOT NULL CHECK (from_currency ${CURRENCY}),
    to_currency   char(3) NOT NULL CHECK (to_currency ${CURRENCY}),
    -- One unit of from_currency is this many of to_currency.
    rate          numeric(18,8) NOT NULL CHECK (rate > 0),
    created_by    uuid NOT NULL REFERENCES users(id),
    created_at    timestamptz NOT NULL DEFAULT clock_timestamp(),
    CHECK (from_currency <> to_currency)
  );
  CREATE INDEX exchange_rates_pair_idx
    ON exchange_rates (tenant_id, from_currency, to_currency, created_at DESC);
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
  await sequelize.query(`
    DROP TABLE IF EXISTS exchange_rates, payments, invoice_lines, invoices;
    ALTER TABLE shipments DROP COLUMN IF EXISTS manual_pricing;
    ALTER TABLE customers DROP COLUMN IF EXISTS price_list_id;
    DROP TABLE IF EXISTS price_list_items, price_list_versions, price_lists;
  `);
}
