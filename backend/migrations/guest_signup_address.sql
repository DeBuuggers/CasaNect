BEGIN;

ALTER TABLE casanect.guest_profiles
    ADD COLUMN IF NOT EXISTS municipality text,
    ADD COLUMN IF NOT EXISTS barangay text;

CREATE OR REPLACE PROCEDURE casanect.sp_register_guest_with_address(
    p_first_name text, p_last_name text, p_email text, p_phone text, p_password text,
    p_municipality text, p_barangay text,
    INOUT p_user_id bigint DEFAULT NULL, INOUT p_guest_id bigint DEFAULT NULL
)
LANGUAGE plpgsql SECURITY DEFINER SET search_path = casanect, pg_temp AS $$
BEGIN
    IF p_municipality IS NULL OR btrim(p_municipality) = '' OR char_length(btrim(p_municipality)) > 100 THEN
        RAISE EXCEPTION 'Enter a city or municipality of up to 100 characters' USING ERRCODE = '23514';
    END IF;
    IF p_barangay IS NOT NULL AND char_length(btrim(p_barangay)) > 100 THEN
        RAISE EXCEPTION 'Enter a barangay of up to 100 characters' USING ERRCODE = '23514';
    END IF;

    CALL sp_register_guest(p_first_name, p_last_name, p_email, p_phone, p_password, p_user_id, p_guest_id);
    UPDATE guest_profiles
    SET municipality = btrim(p_municipality), barangay = NULLIF(btrim(p_barangay), '')
    WHERE guest_id = p_guest_id;
END $$;

ALTER PROCEDURE casanect.sp_register_guest_with_address(text,text,text,text,text,text,text,bigint,bigint) OWNER TO casanect_dba;
REVOKE ALL ON PROCEDURE casanect.sp_register_guest_with_address(text,text,text,text,text,text,text,bigint,bigint) FROM PUBLIC;
GRANT EXECUTE ON PROCEDURE casanect.sp_register_guest_with_address(text,text,text,text,text,text,text,bigint,bigint) TO casanect_guest;

COMMIT;
