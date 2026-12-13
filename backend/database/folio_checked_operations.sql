CREATE OR REPLACE PROCEDURE casanect.sp_add_folio_item_checked(
    p_actor_id bigint, p_reservation_id bigint, p_add_on_id bigint,
    p_quantity integer, p_operation_key text, INOUT p_folio_item_id bigint DEFAULT NULL
)
LANGUAGE plpgsql SECURITY DEFINER SET search_path = casanect, pg_temp
AS $$
DECLARE
    v_res reservations%ROWTYPE;
BEGIN
    PERFORM int_require_staff(p_actor_id);
    v_res := int_lock_reservation(p_reservation_id);
    IF p_quantity IS NULL OR p_quantity NOT BETWEEN 1 AND 100 OR NULLIF(btrim(p_operation_key), '') IS NULL THEN
        RAISE EXCEPTION 'Enter a valid quantity and operation key' USING ERRCODE = '23514';
    END IF;
    IF NOT EXISTS (SELECT 1 FROM add_ons WHERE add_on_id=p_add_on_id AND is_active AND kind='add_on' AND NOT is_system) THEN
        RAISE EXCEPTION 'Select an active add-on' USING ERRCODE = '23514';
    END IF;
    IF EXISTS (SELECT 1 FROM add_ons a LEFT JOIN inventory_items i ON i.item_id=a.linked_inventory_item_id
               WHERE a.add_on_id=p_add_on_id AND a.linked_inventory_item_id IS NOT NULL AND COALESCE(i.is_active,false)=false) THEN
        RAISE EXCEPTION 'The linked inventory item is inactive' USING ERRCODE = '23514';
    END IF;
    IF EXISTS (SELECT 1 FROM payments p JOIN folios f USING(folio_id) WHERE f.reservation_id=p_reservation_id AND p.status='pending') THEN
        RAISE EXCEPTION 'Resolve the pending payment before changing this bill' USING ERRCODE = '23514';
    END IF;
    CALL sp_add_in_stay_item(p_actor_id,p_reservation_id,'add_on',NULL,p_quantity,NULL,p_add_on_id,p_operation_key,p_folio_item_id);
END
$$;

CREATE OR REPLACE PROCEDURE casanect.sp_void_folio_item_checked(
    p_actor_id bigint, p_reservation_id bigint, p_folio_item_id bigint, p_reason text
)
LANGUAGE plpgsql SECURITY DEFINER SET search_path = casanect, pg_temp
AS $$
DECLARE
    v_res reservations%ROWTYPE;
BEGIN
    PERFORM int_require_staff(p_actor_id);
    v_res := int_lock_reservation(p_reservation_id);
    IF v_res.status NOT IN ('Pending','Confirmed','Checked-In','To Be Reviewed') THEN
        RAISE EXCEPTION 'This bill cannot be changed' USING ERRCODE = '23514';
    END IF;
    IF NOT EXISTS (SELECT 1 FROM folio_items i JOIN folios f USING(folio_id) WHERE i.folio_item_id=p_folio_item_id AND f.reservation_id=p_reservation_id AND NOT i.is_void) THEN
        RAISE EXCEPTION 'Select an active line from this bill' USING ERRCODE = '23514';
    END IF;
    IF EXISTS (SELECT 1 FROM payments p JOIN folios f USING(folio_id) WHERE f.reservation_id=p_reservation_id AND p.status='pending') THEN
        RAISE EXCEPTION 'Resolve the pending payment before changing this bill' USING ERRCODE = '23514';
    END IF;
    CALL sp_void_folio_item(p_actor_id,p_folio_item_id,p_reason);
    IF int_balance(p_reservation_id) < 0 THEN
        RAISE EXCEPTION 'Voiding this line would create a paid credit; resolve the payment first' USING ERRCODE = '23514';
    END IF;
END
$$;

ALTER PROCEDURE casanect.sp_add_folio_item_checked(bigint,bigint,bigint,integer,text,bigint) OWNER TO casanect_dba;
ALTER PROCEDURE casanect.sp_void_folio_item_checked(bigint,bigint,bigint,text) OWNER TO casanect_dba;
REVOKE ALL ON PROCEDURE casanect.sp_add_folio_item_checked(bigint,bigint,bigint,integer,text,bigint) FROM PUBLIC;
REVOKE ALL ON PROCEDURE casanect.sp_void_folio_item_checked(bigint,bigint,bigint,text) FROM PUBLIC;
GRANT EXECUTE ON PROCEDURE casanect.sp_add_folio_item_checked(bigint,bigint,bigint,integer,text,bigint) TO casanect_staff;
GRANT EXECUTE ON PROCEDURE casanect.sp_void_folio_item_checked(bigint,bigint,bigint,text) TO casanect_staff;
