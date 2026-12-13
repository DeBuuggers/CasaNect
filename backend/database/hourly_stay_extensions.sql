ALTER TABLE casanect.folio_items ADD COLUMN IF NOT EXISTS operation_key text;
CREATE UNIQUE INDEX IF NOT EXISTS uq_folio_items_operation_key ON casanect.folio_items(operation_key) WHERE operation_key IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_folio_items_hourly_extensions ON casanect.folio_items(folio_item_id DESC) WHERE item_type='extension' AND operation_key IS NOT NULL;

CREATE OR REPLACE FUNCTION casanect.fn_get_hour_extension_rate(p_actor_id bigint)
RETURNS numeric LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path=casanect,pg_temp
AS $$
DECLARE v_rate numeric;
BEGIN
    PERFORM int_require_staff(p_actor_id);
    SELECT amount INTO v_rate FROM add_ons WHERE add_on_code='ADD_EXTENSION' AND is_active AND amount_type='fixed';
    IF NOT FOUND THEN RAISE EXCEPTION 'The hourly extension rate is unavailable' USING ERRCODE='23514'; END IF;
    RETURN v_rate;
END
$$;

CREATE OR REPLACE PROCEDURE casanect.sp_extend_stay_hours(
    p_actor_id bigint,p_reservation_id bigint,p_hours integer,p_expected_rate numeric,p_operation_key text,
    INOUT p_folio_item_id bigint DEFAULT NULL
)
LANGUAGE plpgsql SECURITY DEFINER SET search_path=casanect,pg_temp
AS $$
DECLARE
    v_res reservations%ROWTYPE; v_assignment reservation_room_assignments%ROWTYPE;
    v_existing folio_items%ROWTYPE; v_add_on add_ons%ROWTYPE; v_new_end timestamptz;
BEGIN
    PERFORM int_require_staff(p_actor_id);
    PERFORM int_set_actor(p_actor_id);
    IF p_hours IS NULL OR p_hours NOT BETWEEN 1 AND 24 OR p_expected_rate IS NULL OR p_expected_rate<0
       OR p_operation_key IS NULL OR p_operation_key !~ '^[a-f0-9]{32}$' THEN
        RAISE EXCEPTION 'Enter 1 to 24 whole hours and a valid request' USING ERRCODE='23514';
    END IF;
    v_res := int_lock_reservation(p_reservation_id);
    SELECT * INTO v_existing FROM folio_items WHERE operation_key=p_operation_key;
    IF FOUND THEN
        IF v_existing.folio_id<>int_folio_id(p_reservation_id) OR v_existing.quantity<>p_hours
           OR v_existing.created_by<>p_actor_id OR v_existing.unit_price<>p_expected_rate OR v_existing.item_type<>'extension' THEN
            RAISE EXCEPTION 'This request key was already used for another operation' USING ERRCODE='23505';
        END IF;
        p_folio_item_id := v_existing.folio_item_id;
        RETURN;
    END IF;
    IF v_res.status<>'Checked-In' THEN RAISE EXCEPTION 'Hourly extensions are available for checked-in stays only' USING ERRCODE='23514'; END IF;
    IF EXISTS(SELECT 1 FROM checkout_inspections WHERE reservation_id=p_reservation_id) THEN
        RAISE EXCEPTION 'This stay already has a checkout inspection' USING ERRCODE='23514';
    END IF;
    IF EXISTS(SELECT 1 FROM payments p JOIN folios f USING(folio_id) WHERE f.reservation_id=p_reservation_id AND p.status='pending') THEN
        RAISE EXCEPTION 'Resolve the pending payment before extending this stay' USING ERRCODE='23514';
    END IF;
    SELECT * INTO v_add_on FROM add_ons WHERE add_on_code='ADD_EXTENSION' AND is_active AND amount_type='fixed';
    IF NOT FOUND THEN RAISE EXCEPTION 'The hourly extension rate is unavailable' USING ERRCODE='23514'; END IF;
    IF v_add_on.amount IS DISTINCT FROM p_expected_rate THEN RAISE EXCEPTION 'The hourly rate changed. Refresh and try again.' USING ERRCODE='23514'; END IF;
    SELECT * INTO v_assignment FROM reservation_room_assignments WHERE reservation_id=p_reservation_id AND is_blocking FOR UPDATE;
    IF NOT FOUND OR v_assignment.ends_at IS DISTINCT FROM v_res.scheduled_end THEN
        RAISE EXCEPTION 'This booking has no matching active room assignment' USING ERRCODE='23514';
    END IF;
    v_new_end := v_res.scheduled_end + make_interval(hours=>p_hours);
    UPDATE reservation_room_assignments SET ends_at=v_new_end WHERE assignment_id=v_assignment.assignment_id;
    UPDATE reservations SET scheduled_end=v_new_end WHERE reservation_id=p_reservation_id;
    INSERT INTO folio_items(folio_id,item_type,description,add_on_id,quantity,unit_price,created_by,operation_key)
    VALUES(int_folio_id(p_reservation_id),'extension',format('Hourly extension (+%s hour%s)',p_hours,CASE WHEN p_hours=1 THEN '' ELSE 's' END),v_add_on.add_on_id,p_hours,v_add_on.amount,p_actor_id,p_operation_key)
    RETURNING folio_item_id INTO p_folio_item_id;
END
$$;

CREATE OR REPLACE FUNCTION casanect.int_trg_hour_extension_void_guard()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=casanect,pg_temp
AS $$
BEGIN
    IF NOT OLD.is_void AND NEW.is_void AND OLD.item_type='extension' AND OLD.operation_key IS NOT NULL THEN
        RAISE EXCEPTION 'An hourly extension cannot be voided separately from its stay dates' USING ERRCODE='23514';
    END IF;
    RETURN NEW;
END
$$;
DROP TRIGGER IF EXISTS trg_hour_extension_void_guard ON casanect.folio_items;
CREATE TRIGGER trg_hour_extension_void_guard BEFORE UPDATE OF is_void ON casanect.folio_items
FOR EACH ROW EXECUTE FUNCTION casanect.int_trg_hour_extension_void_guard();

CREATE OR REPLACE FUNCTION casanect.fn_get_hour_extension_charges(p_actor_id bigint,p_before_id bigint DEFAULT NULL,p_limit integer DEFAULT 50)
RETURNS TABLE(folio_item_id bigint,recorded_at timestamptz,booking_reference text,guest_name text,hours integer,unit_rate numeric,amount numeric,is_void boolean,balance numeric)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path=casanect,pg_temp
AS $$
BEGIN
    PERFORM int_require_staff(p_actor_id);
    RETURN QUERY SELECT i.folio_item_id,i.created_at,r.booking_reference,g.first_name||' '||g.last_name,
        i.quantity,i.unit_price,i.line_total,i.is_void,t.balance
    FROM folio_items i JOIN folios f ON f.folio_id=i.folio_id JOIN reservations r ON r.reservation_id=f.reservation_id
    JOIN guest_profiles g ON g.guest_id=r.guest_id CROSS JOIN LATERAL int_folio_totals(f.folio_id) t
    WHERE i.item_type='extension' AND i.operation_key IS NOT NULL AND (p_before_id IS NULL OR i.folio_item_id<p_before_id)
    ORDER BY i.folio_item_id DESC LIMIT LEAST(GREATEST(COALESCE(p_limit,50),1),100);
END
$$;

ALTER FUNCTION casanect.fn_get_hour_extension_rate(bigint) OWNER TO casanect_dba;
ALTER PROCEDURE casanect.sp_extend_stay_hours(bigint,bigint,integer,numeric,text,bigint) OWNER TO casanect_dba;
ALTER FUNCTION casanect.int_trg_hour_extension_void_guard() OWNER TO casanect_dba;
ALTER FUNCTION casanect.fn_get_hour_extension_charges(bigint,bigint,integer) OWNER TO casanect_dba;
REVOKE ALL ON FUNCTION casanect.fn_get_hour_extension_rate(bigint) FROM PUBLIC;
REVOKE ALL ON PROCEDURE casanect.sp_extend_stay_hours(bigint,bigint,integer,numeric,text,bigint) FROM PUBLIC;
REVOKE ALL ON FUNCTION casanect.int_trg_hour_extension_void_guard() FROM PUBLIC;
REVOKE ALL ON FUNCTION casanect.fn_get_hour_extension_charges(bigint,bigint,integer) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION casanect.fn_get_hour_extension_rate(bigint) TO casanect_staff;
GRANT EXECUTE ON PROCEDURE casanect.sp_extend_stay_hours(bigint,bigint,integer,numeric,text,bigint) TO casanect_staff;
GRANT EXECUTE ON FUNCTION casanect.fn_get_hour_extension_charges(bigint,bigint,integer) TO casanect_staff;
