CREATE OR REPLACE FUNCTION casanect.fn_get_checkout_inspection(p_actor_id bigint,p_reservation_id bigint)
RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path=casanect,pg_temp
AS $$
DECLARE v_result jsonb;
BEGIN
    PERFORM int_require_staff(p_actor_id);
    SELECT jsonb_build_object('key_returned',i.key_returned,'room_condition',i.room_condition,'notes',i.notes,'inspected_at',i.inspected_at)
    INTO v_result FROM checkout_inspections i WHERE i.reservation_id=p_reservation_id;
    RETURN v_result;
END
$$;

CREATE OR REPLACE PROCEDURE casanect.sp_inspect_checkout_checked(
    p_actor_id bigint,p_reservation_id bigint,p_key_returned boolean,p_room_condition text,p_notes text,INOUT p_inspection_id bigint DEFAULT NULL
)
LANGUAGE plpgsql SECURITY DEFINER SET search_path=casanect,pg_temp
AS $$
DECLARE v_res reservations%ROWTYPE;
BEGIN
    PERFORM int_require_staff(p_actor_id);
    v_res := int_lock_reservation(p_reservation_id);
    IF p_key_returned IS NULL OR p_room_condition NOT IN ('good','needs_attention','damaged') THEN
        RAISE EXCEPTION 'Complete the key and room condition inspection' USING ERRCODE='23514';
    END IF;
    IF EXISTS(SELECT 1 FROM payments p JOIN folios f USING(folio_id) WHERE f.reservation_id=p_reservation_id AND p.status='pending') THEN
        RAISE EXCEPTION 'Resolve the pending payment before checkout inspection' USING ERRCODE='23514';
    END IF;
    CALL sp_record_checkout_inspection(p_actor_id,p_reservation_id,p_key_returned,p_room_condition,p_notes,p_inspection_id);
END
$$;

ALTER FUNCTION casanect.fn_get_checkout_inspection(bigint,bigint) OWNER TO casanect_dba;
ALTER PROCEDURE casanect.sp_inspect_checkout_checked(bigint,bigint,boolean,text,text,bigint) OWNER TO casanect_dba;
REVOKE ALL ON FUNCTION casanect.fn_get_checkout_inspection(bigint,bigint) FROM PUBLIC;
REVOKE ALL ON PROCEDURE casanect.sp_inspect_checkout_checked(bigint,bigint,boolean,text,text,bigint) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION casanect.fn_get_checkout_inspection(bigint,bigint) TO casanect_staff;
GRANT EXECUTE ON PROCEDURE casanect.sp_inspect_checkout_checked(bigint,bigint,boolean,text,text,bigint) TO casanect_staff;
