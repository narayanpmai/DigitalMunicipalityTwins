-- =============================================================================
-- Municipal Digital Twins v2.0 — Read-Only NULL tenant_id Audit Script (MT-005 / DB-002)
-- STRICTLY READ-ONLY: Does NOT modify any data or schema.
-- Run against a STAGING clone or read-replica before tightening OR tenant_id IS NULL.
-- =============================================================================

DO $$
DECLARE
    r RECORD;
    null_cnt BIGINT;
    total_cnt BIGINT;
BEGIN
    RAISE NOTICE 'Table Name | NULL tenant_id Rows | Total Rows';
    RAISE NOTICE '------------------------------------------------------------';
    FOR r IN
        SELECT c.table_name
        FROM information_schema.columns c
        JOIN information_schema.tables t
          ON t.table_schema = c.table_schema
         AND t.table_name = c.table_name
        WHERE c.table_schema = 'public'
          AND t.table_type = 'BASE TABLE'
          AND c.column_name = 'tenant_id'
        ORDER BY c.table_name
    LOOP
        EXECUTE format('SELECT COUNT(*) FILTER (WHERE tenant_id IS NULL), COUNT(*) FROM public.%I', r.table_name)
        INTO null_cnt, total_cnt;

        IF null_cnt > 0 THEN
            RAISE NOTICE '% | % | %', rpad(r.table_name, 36), null_cnt, total_cnt;
        END IF;
    END LOOP;
END $$;

-- Summary check: ensure Master Palika (panchpokhari) exists and inspect distinct tenants
SELECT id, subdomain, name_en, is_active
FROM public.tenants
ORDER BY subdomain;

-- Check users with NULL or empty tenant_id (excluding central super_admin / it_admin)
SELECT id, email, role, tenant_id, "isActive"
FROM public.users
WHERE (tenant_id IS NULL OR btrim(tenant_id) = '')
  AND role NOT IN ('super_admin')
ORDER BY role, email;
