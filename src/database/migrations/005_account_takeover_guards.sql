-- Pre-hijacking defences.
-- 1) The invitation lookup also says whether the invited address belongs to a VERIFIED account. An unverified
--    account was never proven to belong to anyone, so the invitation link (which proves the address) may replace it.
-- 2) A narrow way to purge accounts that were never verified, together with the empty company they created:
--    all of them older than a cut-off (housekeeping), or the one with a given address (an invitation replacing it).

DROP FUNCTION IF EXISTS invitation_by_token(text);
CREATE FUNCTION invitation_by_token(p_hash text)
RETURNS TABLE (
  id uuid, tenant_id uuid, tenant_name text, email citext, role text, customer_id uuid,
  inviter_name text, expires_at timestamptz, accepted_at timestamptz, revoked_at timestamptz,
  account_exists boolean, account_verified boolean
)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT i.id, i.tenant_id, t.name, i.email, i.role, i.customer_id, u.full_name,
         i.expires_at, i.accepted_at, i.revoked_at,
         EXISTS (SELECT 1 FROM users x WHERE x.email = i.email),
         EXISTS (SELECT 1 FROM users x WHERE x.email = i.email AND x.email_verified_at IS NOT NULL)
  FROM invitations i
  JOIN tenants t ON t.id = i.tenant_id
  JOIN users u ON u.id = i.invited_by
  WHERE i.token_hash = p_hash
$$;
REVOKE ALL ON FUNCTION invitation_by_token(text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION invitation_by_token(text) TO shiply_app;

-- Memberships are hidden by RLS from a caller with no tenant context, hence SECURITY DEFINER: the function
-- only ever deletes never-verified users created before p_before (optionally one address), and a company only
-- when every one of its members is among them.
CREATE FUNCTION purge_unverified_accounts(p_before timestamptz, p_email citext DEFAULT NULL)
RETURNS TABLE (users_deleted bigint, tenants_deleted bigint)
LANGUAGE sql SECURITY DEFINER SET search_path = public AS $$
  WITH doomed AS (
    SELECT id FROM users
    WHERE email_verified_at IS NULL AND created_at < p_before AND (p_email IS NULL OR email = p_email)
  ),
  doomed_tenants AS (
    SELECT DISTINCT m.tenant_id
    FROM memberships m JOIN doomed d ON d.id = m.user_id
    WHERE NOT EXISTS (
      SELECT 1 FROM memberships o WHERE o.tenant_id = m.tenant_id AND o.user_id NOT IN (SELECT id FROM doomed)
    )
  ),
  gone_tenants AS (
    DELETE FROM tenants WHERE id IN (SELECT tenant_id FROM doomed_tenants) RETURNING id
  ),
  gone_users AS (
    DELETE FROM users WHERE id IN (SELECT id FROM doomed) RETURNING id
  )
  SELECT (SELECT count(*) FROM gone_users), (SELECT count(*) FROM gone_tenants)
$$;
REVOKE ALL ON FUNCTION purge_unverified_accounts(timestamptz, citext) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION purge_unverified_accounts(timestamptz, citext) TO shiply_app;
