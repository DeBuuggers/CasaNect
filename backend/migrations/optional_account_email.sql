BEGIN;

ALTER TABLE casanect.users ALTER COLUMN email DROP NOT NULL;

CREATE OR REPLACE PROCEDURE casanect.sp_register_guest(
    p_first_name text, p_last_name text, p_email text, p_phone text, p_password text,
    INOUT p_user_id bigint DEFAULT NULL, INOUT p_guest_id bigint DEFAULT NULL
)
LANGUAGE plpgsql SECURITY DEFINER SET search_path = casanect, pg_temp AS $$
DECLARE
    v_role_id smallint;
    v_phone text := btrim(COALESCE(p_phone, ''));
    v_email text := NULLIF(lower(btrim(p_email)), '');
BEGIN
    SELECT role_id INTO v_role_id FROM roles WHERE role_name = 'guest';
    IF v_role_id IS NULL THEN RAISE EXCEPTION 'Guest role is not seeded'; END IF;

    INSERT INTO users (role_id, first_name, last_name, email, phone, password)
    VALUES (v_role_id, btrim(p_first_name), btrim(p_last_name), v_email, v_phone, p_password)
    RETURNING user_id INTO p_user_id;

    PERFORM int_set_actor(p_user_id);
    SELECT gp.guest_id INTO p_guest_id FROM guest_profiles gp
    WHERE gp.phone = v_phone AND gp.user_id IS NULL AND NOT gp.is_archived
    ORDER BY gp.guest_id ASC LIMIT 1 FOR UPDATE;

    IF p_guest_id IS NOT NULL THEN
        UPDATE guest_profiles SET user_id = p_user_id, first_name = btrim(p_first_name),
            last_name = btrim(p_last_name), email = v_email WHERE guest_id = p_guest_id;
    ELSE
        INSERT INTO guest_profiles (user_id, first_name, last_name, email, phone, created_by)
        VALUES (p_user_id, btrim(p_first_name), btrim(p_last_name), v_email, v_phone, p_user_id)
        RETURNING guest_id INTO p_guest_id;
    END IF;
END $$;

CREATE OR REPLACE PROCEDURE casanect.sp_update_guest_contact(
    p_actor_id bigint, p_guest_id bigint, p_first_name text, p_last_name text, p_email text, p_phone text
)
LANGUAGE plpgsql SECURITY DEFINER SET search_path = casanect, pg_temp AS $$
DECLARE v_guest guest_profiles%ROWTYPE;
BEGIN
    PERFORM int_require_staff(p_actor_id);
    SELECT * INTO v_guest FROM guest_profiles WHERE guest_id = p_guest_id FOR UPDATE;
    IF NOT FOUND THEN RAISE EXCEPTION 'Guest profile not found' USING ERRCODE = 'P0001'; END IF;
    IF v_guest.is_archived THEN RAISE EXCEPTION 'Archived guest contacts cannot be edited' USING ERRCODE = '23514'; END IF;
    IF p_first_name IS NULL OR btrim(p_first_name) = '' OR char_length(btrim(p_first_name)) > 100 OR
       p_last_name IS NULL OR btrim(p_last_name) = '' OR char_length(btrim(p_last_name)) > 100 THEN
        RAISE EXCEPTION 'Enter a first and last name of up to 100 characters' USING ERRCODE = '23514';
    END IF;
    IF p_phone IS NULL OR btrim(p_phone) !~ '^[0-9]{11}$' THEN
        RAISE EXCEPTION 'Enter an 11-digit phone number' USING ERRCODE = '23514';
    END IF;
    IF NULLIF(btrim(p_email), '') IS NOT NULL AND
       (length(btrim(p_email)) > 254 OR btrim(p_email) !~* '^[A-Z0-9._%+\-]+@[A-Z0-9.\-]+\.[A-Z]{2,}$') THEN
        RAISE EXCEPTION 'Enter a valid email address' USING ERRCODE = '23514';
    END IF;
    CALL sp_update_user_profile(p_actor_id, p_first_name, p_last_name, NULLIF(btrim(p_email), ''), p_phone,
        NULL, v_guest.user_id, CASE WHEN v_guest.user_id IS NULL THEN p_guest_id ELSE NULL END);
END $$;

ALTER PROCEDURE casanect.sp_update_guest_contact(bigint,bigint,text,text,text,text) OWNER TO casanect_dba;
REVOKE ALL ON PROCEDURE casanect.sp_update_guest_contact(bigint,bigint,text,text,text,text) FROM PUBLIC;
GRANT EXECUTE ON PROCEDURE casanect.sp_update_guest_contact(bigint,bigint,text,text,text,text)
    TO casanect_staff, casanect_manager, casanect_owner, casanect_super_admin;

COMMIT;
