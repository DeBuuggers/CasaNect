BEGIN;

CREATE OR REPLACE PROCEDURE casanect.sp_update_guest_contact(
    p_actor_id bigint, p_guest_id bigint, p_first_name text, p_last_name text, p_email text, p_phone text
)
LANGUAGE plpgsql SECURITY DEFINER SET search_path=casanect,pg_temp AS $$
DECLARE v_guest guest_profiles%ROWTYPE;
BEGIN
    PERFORM int_require_staff(p_actor_id);
    SELECT * INTO v_guest FROM guest_profiles WHERE guest_id=p_guest_id FOR UPDATE;
    IF NOT FOUND THEN RAISE EXCEPTION 'Guest profile not found' USING ERRCODE='P0001'; END IF;
    IF v_guest.is_archived THEN RAISE EXCEPTION 'Archived guest contacts cannot be edited' USING ERRCODE='23514'; END IF;
    IF p_first_name IS NULL OR btrim(p_first_name)='' OR char_length(btrim(p_first_name))>100 OR
       p_last_name IS NULL OR btrim(p_last_name)='' OR char_length(btrim(p_last_name))>100 THEN
        RAISE EXCEPTION 'Enter a first and last name of up to 100 characters' USING ERRCODE='23514';
    END IF;
    IF p_phone IS NULL OR btrim(p_phone) !~ '^[0-9]{11}$' THEN
        RAISE EXCEPTION 'Enter an 11-digit phone number' USING ERRCODE='23514';
    END IF;
    IF (v_guest.user_id IS NOT NULL AND NULLIF(btrim(p_email),'') IS NULL) OR
       (NULLIF(btrim(p_email),'') IS NOT NULL AND (length(btrim(p_email))>254 OR btrim(p_email) !~* '^[A-Z0-9._%+\-]+@[A-Z0-9.\-]+\.[A-Z]{2,}$')) THEN
        RAISE EXCEPTION 'Enter a valid email address for a registered guest' USING ERRCODE='23514';
    END IF;
    CALL sp_update_user_profile(p_actor_id,p_first_name,p_last_name,p_email,p_phone,NULL,v_guest.user_id,
        CASE WHEN v_guest.user_id IS NULL THEN p_guest_id ELSE NULL END);
END $$;

ALTER PROCEDURE casanect.sp_update_guest_contact(bigint,bigint,text,text,text,text) OWNER TO casanect_dba;
REVOKE ALL ON PROCEDURE casanect.sp_update_guest_contact(bigint,bigint,text,text,text,text) FROM PUBLIC;
GRANT EXECUTE ON PROCEDURE casanect.sp_update_guest_contact(bigint,bigint,text,text,text,text) TO casanect_staff,casanect_manager,casanect_owner,casanect_super_admin;

COMMIT;
