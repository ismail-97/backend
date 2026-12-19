/**
 * Master data: countries (global, seeded), per-company reference lists, customers and travelers with their
 * phones and addresses, and the link from a customer login to its customer record.
 * Every tenant table ships with RLS, grants and an isolation policy in this file.
 */

// ISO 3166-1 alpha-2. Names come from the runtime's ICU data in en, ar and tr.
const COUNTRY_CODES = (
  'AD AE AF AG AI AL AM AO AQ AR AS AT AU AW AX AZ BA BB BD BE BF BG BH BI BJ BL BM BN BO BQ BR BS BT BV BW BY BZ ' +
  'CA CC CD CF CG CH CI CK CL CM CN CO CR CU CV CW CX CY CZ DE DJ DK DM DO DZ EC EE EG EH ER ES ET FI FJ FK FM FO ' +
  'FR GA GB GD GE GF GG GH GI GL GM GN GP GQ GR GS GT GU GW GY HK HM HN HR HT HU ID IE IL IM IN IO IQ IR IS IT JE ' +
  'JM JO JP KE KG KH KI KM KN KP KR KW KY KZ LA LB LC LI LK LR LS LT LU LV LY MA MC MD ME MF MG MH MK ML MM MN MO ' +
  'MP MQ MR MS MT MU MV MW MX MY MZ NA NC NE NF NG NI NL NO NP NR NU NZ OM PA PE PF PG PH PK PL PM PN PR PS PT PW ' +
  'PY QA RE RO RS RU RW SA SB SC SD SE SG SH SI SJ SK SL SM SN SO SR SS ST SV SX SY SZ TC TD TF TG TH TJ TK TL TM ' +
  'TN TO TR TT TV TW TZ UA UG UM US UY UZ VA VC VE VG VI VN VU WF WS YE YT ZA ZM ZW'
).split(' ');

const EUR = 'AT BE CY DE EE ES FI FR GR HR IE IT LT LU LV MT NL PT SI SK AD MC SM VA ME'.split(' ');
const CURRENCY = {
  EG: 'EGP', TR: 'TRY', US: 'USD', GB: 'GBP', SA: 'SAR', AE: 'AED', KW: 'KWD', QA: 'QAR', BH: 'BHD',
  OM: 'OMR', JO: 'JOD', LB: 'LBP', IQ: 'IQD', LY: 'LYD', MA: 'MAD', TN: 'TND', DZ: 'DZD', SD: 'SDG',
  SY: 'SYP', YE: 'YER', PS: 'ILS', IL: 'ILS', CN: 'CNY', JP: 'JPY', IN: 'INR', RU: 'RUB', CA: 'CAD',
  AU: 'AUD', CH: 'CHF', SE: 'SEK', NO: 'NOK', DK: 'DKK', PL: 'PLN', CZ: 'CZK', HU: 'HUF', RO: 'RON',
  BG: 'BGN', UA: 'UAH', AZ: 'AZN', GE: 'GEL', KZ: 'KZT', PK: 'PKR', IR: 'IRR', AF: 'AFN', BD: 'BDT',
  BR: 'BRL', MX: 'MXN', ZA: 'ZAR', NG: 'NGN', KE: 'KES', ET: 'ETB', ID: 'IDR', MY: 'MYR', TH: 'THB',
  SG: 'SGD', KR: 'KRW', PH: 'PHP', VN: 'VND', NZ: 'NZD', AR: 'ARS', LK: 'LKR', NP: 'NPR',
  ...Object.fromEntries(EUR.map((c) => [c, 'EUR'])),
};

/** Tenant-owned tables: tenant_id, RLS forced, one isolation policy, and runtime grants. */
const TENANT_TABLES = [
  'categories',
  'airlines',
  'baggage_types',
  'customers',
  'customer_phones',
  'customer_addresses',
  'travelers',
  'traveler_phones',
];

const nameTable = (name, extra = '') => `
  CREATE TABLE ${name} (
    id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id   uuid NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    name        text NOT NULL CHECK (length(btrim(name)) BETWEEN 1 AND 100),
    ${extra}
    archived_at timestamptz,
    created_at  timestamptz NOT NULL DEFAULT now(),
    updated_at  timestamptz NOT NULL DEFAULT now()
  );
  CREATE INDEX ${name}_tenant_name_idx ON ${name} (tenant_id, lower(name));
  CREATE INDEX ${name}_tenant_archived_idx ON ${name} (tenant_id, archived_at);
`;

export async function up({ sequelize }) {
  const run = (sql) => sequelize.query(sql);

  // ---------------------------------------------------------------- countries (global)
  await run(`
    CREATE TABLE countries (
      code             char(2) PRIMARY KEY,
      name_en          text NOT NULL,
      name_ar          text NOT NULL,
      name_tr          text NOT NULL,
      default_currency char(3)
    );
    CREATE INDEX countries_name_en_idx ON countries (lower(name_en));
  `);
  const names = (locale) => {
    const dn = new Intl.DisplayNames([locale], { type: 'region' });
    return { of: (code) => { try { return dn.of(code); } catch { return undefined; } } };
  };
  const en = names('en');
  const ar = names('ar');
  const tr = names('tr');
  for (const code of COUNTRY_CODES) {
    await sequelize.query(
      `INSERT INTO countries (code, name_en, name_ar, name_tr, default_currency)
       VALUES (:code, :en, :ar, :tr, :currency)`,
      {
        replacements: {
          code,
          en: en.of(code) ?? code,
          ar: ar.of(code) ?? code,
          tr: tr.of(code) ?? code,
          currency: CURRENCY[code] ?? null,
        },
      },
    );
  }

  // ---------------------------------------------------------------- reference lists
  await run(nameTable('categories'));
  await run(nameTable('airlines', `iata_code text CHECK (iata_code ~ '^[A-Z0-9]{2,3}$'),`));
  await run(
    nameTable(
      'baggage_types',
      `default_max_weight_kg   numeric(6,2) CHECK (default_max_weight_kg > 0),
       default_empty_weight_kg numeric(6,2) CHECK (default_empty_weight_kg >= 0),`,
    ),
  );

  // ---------------------------------------------------------------- customers and travelers
  await run(nameTable('customers', `notes text,`));
  await run(nameTable('travelers', `id_note text, notes text,`));

  await run(`
    CREATE TABLE customer_phones (
      id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      tenant_id   uuid NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
      customer_id uuid NOT NULL REFERENCES customers(id) ON DELETE CASCADE,
      number      text NOT NULL CHECK (length(btrim(number)) BETWEEN 4 AND 30),
      label       text,
      is_whatsapp boolean NOT NULL DEFAULT false,
      is_default  boolean NOT NULL DEFAULT false,
      created_at  timestamptz NOT NULL DEFAULT now()
    );
    CREATE INDEX customer_phones_customer_idx ON customer_phones (customer_id);
    CREATE INDEX customer_phones_tenant_idx ON customer_phones (tenant_id);
    CREATE UNIQUE INDEX customer_phones_one_default_idx ON customer_phones (customer_id) WHERE is_default;

    CREATE TABLE customer_addresses (
      id           uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      tenant_id    uuid NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
      customer_id  uuid NOT NULL REFERENCES customers(id) ON DELETE CASCADE,
      label        text,
      country_code char(2) NOT NULL REFERENCES countries(code),
      city         text,
      line         text NOT NULL CHECK (length(btrim(line)) >= 1),
      notes        text,
      is_default   boolean NOT NULL DEFAULT false,
      created_at   timestamptz NOT NULL DEFAULT now()
    );
    CREATE INDEX customer_addresses_customer_idx ON customer_addresses (customer_id);
    CREATE INDEX customer_addresses_tenant_idx ON customer_addresses (tenant_id);
    CREATE UNIQUE INDEX customer_addresses_one_default_idx ON customer_addresses (customer_id) WHERE is_default;

    CREATE TABLE traveler_phones (
      id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      tenant_id   uuid NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
      traveler_id uuid NOT NULL REFERENCES travelers(id) ON DELETE CASCADE,
      number      text NOT NULL CHECK (length(btrim(number)) BETWEEN 4 AND 30),
      label       text,
      is_whatsapp boolean NOT NULL DEFAULT false,
      is_default  boolean NOT NULL DEFAULT false,
      created_at  timestamptz NOT NULL DEFAULT now()
    );
    CREATE INDEX traveler_phones_traveler_idx ON traveler_phones (traveler_id);
    CREATE INDEX traveler_phones_tenant_idx ON traveler_phones (tenant_id);
    CREATE UNIQUE INDEX traveler_phones_one_default_idx ON traveler_phones (traveler_id) WHERE is_default;
  `);

  // Names are unique among the active rows of a company (case-insensitive); archived rows free the name.
  for (const t of ['categories', 'airlines', 'baggage_types', 'customers', 'travelers']) {
    await run(
      `CREATE UNIQUE INDEX ${t}_active_name_idx ON ${t} (tenant_id, lower(btrim(name))) WHERE archived_at IS NULL`,
    );
  }

  // ---------------------------------------------------------------- RLS and grants
  for (const t of TENANT_TABLES) {
    await run(`
      ALTER TABLE ${t} ENABLE ROW LEVEL SECURITY;
      ALTER TABLE ${t} FORCE  ROW LEVEL SECURITY;
      CREATE POLICY ${t}_isolation ON ${t}
        USING      (tenant_id = app_tenant_id())
        WITH CHECK (tenant_id = app_tenant_id());
      GRANT SELECT, INSERT, UPDATE, DELETE ON ${t} TO shiply_app;
    `);
  }
  await run(`GRANT SELECT ON countries TO shiply_app`);

  // ---------------------------------------------------------------- default baggage types
  // A trigger gives every company (existing and future) the four standard types; they stay editable.
  await run(`
    CREATE FUNCTION seed_baggage_types() RETURNS trigger
    LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
    BEGIN
      INSERT INTO baggage_types (tenant_id, name)
      VALUES (NEW.id, 'Big'), (NEW.id, 'Medium'), (NEW.id, 'Cabin'), (NEW.id, 'Backpack');
      RETURN NEW;
    END $$;
    REVOKE ALL ON FUNCTION seed_baggage_types() FROM PUBLIC;
    CREATE TRIGGER tenants_seed_baggage_types AFTER INSERT ON tenants
      FOR EACH ROW EXECUTE FUNCTION seed_baggage_types();

    INSERT INTO baggage_types (tenant_id, name)
    SELECT t.id, n.name FROM tenants t CROSS JOIN (VALUES ('Big'), ('Medium'), ('Cabin'), ('Backpack')) AS n(name);
  `);

  // ---------------------------------------------------------------- customer portal link
  await run(`
    ALTER TABLE memberships ADD COLUMN customer_id uuid REFERENCES customers(id);
    ALTER TABLE invitations ADD COLUMN customer_id uuid REFERENCES customers(id) ON DELETE CASCADE;
    ALTER TABLE invitations DROP CONSTRAINT IF EXISTS invitations_role_check;
    ALTER TABLE invitations ADD CONSTRAINT invitations_role_check
      CHECK (role IN ('admin', 'editor', 'customer'));
    ALTER TABLE memberships ADD CONSTRAINT memberships_customer_link_check
      CHECK ((role = 'customer') = (customer_id IS NOT NULL));
    ALTER TABLE invitations ADD CONSTRAINT invitations_customer_link_check
      CHECK ((role = 'customer') = (customer_id IS NOT NULL));
    -- One login per customer, and one open invitation per customer.
    CREATE UNIQUE INDEX memberships_customer_idx ON memberships (customer_id) WHERE customer_id IS NOT NULL;
    CREATE UNIQUE INDEX invitations_open_customer_idx ON invitations (customer_id)
      WHERE customer_id IS NOT NULL AND accepted_at IS NULL AND revoked_at IS NULL;
  `);

  // The accept page also needs the customer link, so the token lookup returns it.
  await run(`
    DROP FUNCTION IF EXISTS invitation_by_token(text);
    CREATE FUNCTION invitation_by_token(p_hash text)
    RETURNS TABLE (
      id uuid, tenant_id uuid, tenant_name text, email citext, role text, customer_id uuid,
      inviter_name text, expires_at timestamptz, accepted_at timestamptz, revoked_at timestamptz,
      account_exists boolean
    )
    LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
      SELECT i.id, i.tenant_id, t.name, i.email, i.role, i.customer_id, u.full_name,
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

export async function down({ sequelize }) {
  const run = (sql) => sequelize.query(sql);
  await run(`
    DROP FUNCTION IF EXISTS invitation_by_token(text);
    DROP INDEX IF EXISTS invitations_open_customer_idx;
    DROP INDEX IF EXISTS memberships_customer_idx;
    ALTER TABLE invitations DROP CONSTRAINT IF EXISTS invitations_customer_link_check;
    ALTER TABLE memberships DROP CONSTRAINT IF EXISTS memberships_customer_link_check;
    DELETE FROM invitations WHERE role = 'customer';
    DELETE FROM memberships WHERE role = 'customer';
    ALTER TABLE invitations DROP COLUMN customer_id;
    ALTER TABLE memberships DROP COLUMN customer_id;
    DROP TRIGGER IF EXISTS tenants_seed_baggage_types ON tenants;
    DROP FUNCTION IF EXISTS seed_baggage_types();
    DROP TABLE IF EXISTS traveler_phones, customer_addresses, customer_phones, travelers, customers,
      baggage_types, airlines, categories, countries;
  `);
  await run(`
    ALTER TABLE invitations DROP CONSTRAINT IF EXISTS invitations_role_check;
    ALTER TABLE invitations ADD CONSTRAINT invitations_role_check CHECK (role IN ('admin', 'editor', 'customer'));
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
