BEGIN;
CREATE OR REPLACE FUNCTION casanect.int_extra_guest_pricing_with_ages(p_room_type_id integer, p_adults integer, p_child_ages integer[])
RETURNS TABLE (extra_persons integer, unit_price numeric, total_charge numeric)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path=casanect,pg_temp
AS $$
DECLARE v_extra integer; v_rate numeric;
BEGIN
    IF p_adults IS NULL OR p_adults < 1 OR EXISTS (SELECT 1 FROM unnest(COALESCE(p_child_ages,'{}'::integer[])) AS age WHERE age IS NULL OR age NOT BETWEEN 0 AND 17) THEN
        RAISE EXCEPTION 'Invalid adults or child ages' USING ERRCODE='23514';
    END IF;
    SELECT e.extra_persons, e.unit_price INTO v_extra,v_rate
    FROM int_extra_guest_pricing(p_room_type_id,p_adults,cardinality(COALESCE(p_child_ages,'{}'::integer[]))) e;
    IF v_extra IS NULL OR v_rate IS NULL THEN RAISE EXCEPTION 'Room type or extra guest rate is unavailable'; END IF;
    IF v_extra > 0 AND EXISTS (SELECT 1 FROM unnest(COALESCE(p_child_ages,'{}'::integer[])) AS age WHERE age BETWEEN 0 AND 5) THEN
        v_extra := v_extra - 1;
    END IF;
    RETURN QUERY SELECT v_extra,v_rate,v_extra*v_rate;
END
$$;

CREATE OR REPLACE FUNCTION casanect.fn_calculate_extra_guest_charge(p_room_type_id integer, p_adults integer, p_child_ages integer[])
RETURNS TABLE (extra_persons integer, unit_price numeric, total_charge numeric)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path=casanect,pg_temp
AS $$ SELECT * FROM int_extra_guest_pricing_with_ages(p_room_type_id,p_adults,p_child_ages) $$;

ALTER FUNCTION casanect.int_extra_guest_pricing_with_ages(integer,integer,integer[]) OWNER TO casanect_dba;
ALTER FUNCTION casanect.fn_calculate_extra_guest_charge(integer,integer,integer[]) OWNER TO casanect_dba;
REVOKE ALL ON FUNCTION casanect.int_extra_guest_pricing_with_ages(integer,integer,integer[]) FROM PUBLIC;
REVOKE ALL ON FUNCTION casanect.fn_calculate_extra_guest_charge(integer,integer,integer[]) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION casanect.fn_calculate_extra_guest_charge(integer,integer,integer[]) TO casanect_guest,casanect_staff,casanect_manager,casanect_owner,casanect_super_admin;

DO $$
DECLARE v_definition text; v_pattern text; v_replacement text;
BEGIN
    SELECT pg_get_functiondef('casanect.fn_check_room_availability(integer,text,date,integer,integer,integer[])'::regprocedure) INTO v_definition;
    IF v_definition !~* 'FROM[[:space:]]+(casanect[.])?int_extra_guest_pricing_with_ages[[:space:]]*\([[:space:]]*v_room[.]room_type_id[[:space:]]*,[[:space:]]*p_adults[[:space:]]*,[[:space:]]*p_child_ages[[:space:]]*\)' THEN
        v_pattern := 'FROM[[:space:]]+(casanect[.])?fn_calculate_extra_guest_charge[[:space:]]*\([[:space:]]*v_room[.]room_type_id[[:space:]]*,[[:space:]]*p_adults[[:space:]]*,[[:space:]]*v_kids[[:space:]]*\)';
        v_replacement := 'FROM int_extra_guest_pricing_with_ages(v_room.room_type_id, p_adults, p_child_ages)';
        IF regexp_count(v_definition,v_pattern,1,'i') <> 1 THEN RAISE EXCEPTION 'Unexpected availability routine; migration not applied'; END IF;
        EXECUTE regexp_replace(v_definition,v_pattern,v_replacement,'i');
    END IF;
    SELECT pg_get_functiondef('casanect.sp_update_reservation_guests(bigint,bigint,integer,integer[])'::regprocedure) INTO v_definition;
    IF v_definition !~* 'FROM[[:space:]]+(casanect[.])?int_extra_guest_pricing_with_ages[[:space:]]*\([[:space:]]*v_type_id[[:space:]]*,[[:space:]]*p_adults[[:space:]]*,[[:space:]]*p_child_ages[[:space:]]*\)' THEN
        v_pattern := 'FROM[[:space:]]+(casanect[.])?int_extra_guest_pricing[[:space:]]*\([[:space:]]*v_type_id[[:space:]]*,[[:space:]]*p_adults[[:space:]]*,[[:space:]]*cardinality[[:space:]]*\([[:space:]]*COALESCE[[:space:]]*\([[:space:]]*p_child_ages[[:space:]]*,[[:space:]]*''\{\}''([[:space:]]*::[[:space:]]*integer\[\])?[[:space:]]*\)[[:space:]]*\)[[:space:]]*\)';
        v_replacement := 'FROM int_extra_guest_pricing_with_ages(v_type_id, p_adults, p_child_ages)';
        IF regexp_count(v_definition,v_pattern,1,'i') <> 1 THEN RAISE EXCEPTION 'Unexpected guest update routine; migration not applied'; END IF;
        EXECUTE regexp_replace(v_definition,v_pattern,v_replacement,'i');
    END IF;
END
$$;

COMMIT;
