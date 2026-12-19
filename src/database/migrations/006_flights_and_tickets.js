// Flights, tickets, legs and baggage allowance.
//
// Foreign-key checks bypass row-level security, so references between tenant tables are composite
// (tenant_id, id): the database itself refuses to point at another company's row.
//
// Flight times are the airport's local wall-clock time, as printed on the ticket, stored as if UTC.

const TABLES = ['flights', 'tickets', 'ticket_legs', 'ticket_leg_baggage'];

const UP = `
  ALTER TABLE airlines      ADD CONSTRAINT airlines_tenant_id_key      UNIQUE (tenant_id, id);
  ALTER TABLE travelers     ADD CONSTRAINT travelers_tenant_id_key     UNIQUE (tenant_id, id);
  ALTER TABLE baggage_types ADD CONSTRAINT baggage_types_tenant_id_key UNIQUE (tenant_id, id);

  CREATE TABLE flights (
    id                  uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id           uuid NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    airline_id          uuid NOT NULL,
    flight_number       text NOT NULL CHECK (flight_number ~ '^[A-Z0-9]{1,8}$'),
    origin_country      char(2) NOT NULL REFERENCES countries(code),
    origin_city         text NOT NULL CHECK (length(btrim(origin_city)) BETWEEN 1 AND 100),
    origin_airport      char(3) CHECK (origin_airport ~ '^[A-Z]{3}$'),
    destination_country char(2) NOT NULL REFERENCES countries(code),
    destination_city    text NOT NULL CHECK (length(btrim(destination_city)) BETWEEN 1 AND 100),
    destination_airport char(3) CHECK (destination_airport ~ '^[A-Z]{3}$'),
    departs_at_local    timestamptz NOT NULL,
    arrives_at_local    timestamptz NOT NULL,
    notes               text,
    archived_at         timestamptz,
    created_at          timestamptz NOT NULL DEFAULT now(),
    updated_at          timestamptz NOT NULL DEFAULT now(),
    UNIQUE (tenant_id, id),
    FOREIGN KEY (tenant_id, airline_id) REFERENCES airlines (tenant_id, id),
    -- Local times in two time zones: arrival may read earlier than departure, but not by much.
    CHECK (arrives_at_local > departs_at_local - interval '12 hours')
  );
  CREATE INDEX flights_tenant_departs_idx ON flights (tenant_id, departs_at_local);
  CREATE INDEX flights_tenant_archived_idx ON flights (tenant_id, archived_at);
  CREATE INDEX flights_airline_idx ON flights (airline_id);
  CREATE UNIQUE INDEX flights_active_unique_idx
    ON flights (tenant_id, airline_id, flight_number, departs_at_local) WHERE archived_at IS NULL;

  CREATE TABLE tickets (
    id                 uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id          uuid NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    traveler_id        uuid NOT NULL,
    booking_ref        text,
    cost_amount        bigint CHECK (cost_amount >= 0),
    cost_currency      char(3) CHECK (cost_currency ~ '^[A-Z]{3}$'),
    -- The part of the cost we pay ourselves: minor units, in cost_currency.
    paid_share_amount  bigint CHECK (paid_share_amount >= 0),
    notes              text,
    archived_at        timestamptz,
    created_at         timestamptz NOT NULL DEFAULT now(),
    updated_at         timestamptz NOT NULL DEFAULT now(),
    UNIQUE (tenant_id, id),
    FOREIGN KEY (tenant_id, traveler_id) REFERENCES travelers (tenant_id, id),
    CHECK ((cost_amount IS NULL) = (cost_currency IS NULL)),
    CHECK (paid_share_amount IS NULL OR (cost_amount IS NOT NULL AND paid_share_amount <= cost_amount))
  );
  CREATE INDEX tickets_tenant_created_idx ON tickets (tenant_id, created_at);
  CREATE INDEX tickets_tenant_archived_idx ON tickets (tenant_id, archived_at);
  CREATE INDEX tickets_traveler_idx ON tickets (traveler_id);

  CREATE TABLE ticket_legs (
    id         uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id  uuid NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    ticket_id  uuid NOT NULL,
    flight_id  uuid NOT NULL,
    created_at timestamptz NOT NULL DEFAULT now(),
    UNIQUE (tenant_id, id),
    -- Deferred so an update may swap the flights of two legs.
    CONSTRAINT ticket_legs_ticket_flight_key UNIQUE (ticket_id, flight_id) DEFERRABLE INITIALLY DEFERRED,
    FOREIGN KEY (tenant_id, ticket_id) REFERENCES tickets (tenant_id, id) ON DELETE CASCADE,
    FOREIGN KEY (tenant_id, flight_id) REFERENCES flights (tenant_id, id)
  );
  CREATE INDEX ticket_legs_flight_idx ON ticket_legs (flight_id);
  CREATE INDEX ticket_legs_tenant_idx ON ticket_legs (tenant_id);

  CREATE TABLE ticket_leg_baggage (
    id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id       uuid NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    ticket_leg_id   uuid NOT NULL,
    baggage_type_id uuid NOT NULL,
    pieces_total    integer NOT NULL CHECK (pieces_total BETWEEN 1 AND 20),
    pieces_mine     integer NOT NULL CHECK (pieces_mine >= 0),
    max_weight_kg   numeric(6,2) NOT NULL CHECK (max_weight_kg > 0),
    empty_weight_kg numeric(6,2) NOT NULL CHECK (empty_weight_kg >= 0),
    created_at      timestamptz NOT NULL DEFAULT now(),
    UNIQUE (ticket_leg_id, baggage_type_id),
    FOREIGN KEY (tenant_id, ticket_leg_id) REFERENCES ticket_legs (tenant_id, id) ON DELETE CASCADE,
    FOREIGN KEY (tenant_id, baggage_type_id) REFERENCES baggage_types (tenant_id, id),
    CHECK (pieces_mine <= pieces_total),
    CHECK (empty_weight_kg < max_weight_kg)
  );
  CREATE INDEX ticket_leg_baggage_tenant_idx ON ticket_leg_baggage (tenant_id);
  CREATE INDEX ticket_leg_baggage_type_idx ON ticket_leg_baggage (baggage_type_id);
`;

export async function up({ sequelize }) {
  await sequelize.transaction(async (transaction) => {
    const run = (sql) => sequelize.query(sql, { transaction });
    await run(UP);
    for (const t of TABLES) {
      await run(`
        ALTER TABLE ${t} ENABLE ROW LEVEL SECURITY;
        ALTER TABLE ${t} FORCE  ROW LEVEL SECURITY;
        CREATE POLICY ${t}_isolation ON ${t}
          USING      (tenant_id = app_tenant_id())
          WITH CHECK (tenant_id = app_tenant_id());
        GRANT SELECT, INSERT, UPDATE, DELETE ON ${t} TO shiply_app;
      `);
    }
  });
}

export async function down({ sequelize }) {
  await sequelize.query(`
    DROP TABLE IF EXISTS ticket_leg_baggage, ticket_legs, tickets, flights;
    ALTER TABLE airlines      DROP CONSTRAINT IF EXISTS airlines_tenant_id_key;
    ALTER TABLE travelers     DROP CONSTRAINT IF EXISTS travelers_tenant_id_key;
    ALTER TABLE baggage_types DROP CONSTRAINT IF EXISTS baggage_types_tenant_id_key;
  `);
}
