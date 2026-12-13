CREATE OR REPLACE PROCEDURE casanect.sp_upsert_discount_type(
    p_actor_id bigint, p_discount_type_id integer, p_code text, p_name text,
    p_percent numeric, p_fixed numeric, p_is_active boolean, INOUT p_out_id integer DEFAULT NULL
)
LANGUAGE plpgsql SECURITY DEFINER SET search_path=casanect,pg_temp
AS $$
BEGIN
    PERFORM int_require_manager(p_actor_id);
    PERFORM int_set_actor(p_actor_id);
    IF NULLIF(btrim(p_code),'') IS NULL OR NULLIF(btrim(p_name),'') IS NULL OR p_percent IS NULL OR p_fixed IS NULL
       OR p_percent < 0 OR p_percent > 100 OR p_fixed < 0 OR ((p_percent > 0) = (p_fixed > 0)) OR p_is_active IS NULL THEN
        RAISE EXCEPTION 'Enter a valid discount code, name and either a percentage or fixed amount' USING ERRCODE='23514';
    END IF;
    IF p_discount_type_id IS NULL THEN
        INSERT INTO discount_types(discount_code,discount_name,discount_percent,discount_fixed,is_active)
        VALUES (upper(btrim(p_code)),btrim(p_name),p_percent,p_fixed,p_is_active) RETURNING discount_type_id INTO p_out_id;
    ELSE
        UPDATE discount_types SET discount_code=upper(btrim(p_code)),discount_name=btrim(p_name),discount_percent=p_percent,
            discount_fixed=p_fixed,is_active=p_is_active WHERE discount_type_id=p_discount_type_id RETURNING discount_type_id INTO p_out_id;
        IF NOT FOUND THEN RAISE EXCEPTION 'Discount type not found' USING ERRCODE='23514'; END IF;
    END IF;
END
$$;

CREATE OR REPLACE PROCEDURE casanect.sp_apply_discount_checked(p_actor_id bigint,p_reservation_id bigint,p_discount_id integer)
LANGUAGE plpgsql SECURITY DEFINER SET search_path=casanect,pg_temp
AS $$
DECLARE v_res reservations%ROWTYPE;
BEGIN
    PERFORM int_require_staff(p_actor_id);
    v_res := int_lock_reservation(p_reservation_id);
    IF v_res.status NOT IN ('Pending','Confirmed','Checked-In','To Be Reviewed') THEN RAISE EXCEPTION 'This bill cannot be changed' USING ERRCODE='23514'; END IF;
    IF EXISTS(SELECT 1 FROM payments p JOIN folios f USING(folio_id) WHERE f.reservation_id=p_reservation_id AND p.status='pending') THEN
        RAISE EXCEPTION 'Resolve the pending payment before changing this bill' USING ERRCODE='23514';
    END IF;
    CALL sp_apply_discount(p_actor_id,p_reservation_id,p_discount_id);
    IF int_balance(p_reservation_id)<0 THEN RAISE EXCEPTION 'This discount would create a paid credit; resolve the payment first' USING ERRCODE='23514'; END IF;
END
$$;

CREATE OR REPLACE PROCEDURE casanect.sp_update_folio_options_checked(p_actor_id bigint,p_reservation_id bigint,p_receipt_type text)
LANGUAGE plpgsql SECURITY DEFINER SET search_path=casanect,pg_temp
AS $$
DECLARE v_res reservations%ROWTYPE;
BEGIN
    PERFORM int_require_staff(p_actor_id);
    v_res := int_lock_reservation(p_reservation_id);
    IF v_res.status NOT IN ('Pending','Confirmed','Checked-In','To Be Reviewed') THEN RAISE EXCEPTION 'This bill cannot be changed' USING ERRCODE='23514'; END IF;
    IF EXISTS(SELECT 1 FROM payments p JOIN folios f USING(folio_id) WHERE f.reservation_id=p_reservation_id AND p.status='pending') THEN
        RAISE EXCEPTION 'Resolve the pending payment before changing this bill' USING ERRCODE='23514';
    END IF;
    CALL sp_update_folio_options(p_actor_id,p_reservation_id,p_receipt_type);
    IF int_balance(p_reservation_id)<0 THEN RAISE EXCEPTION 'This receipt option would create a paid credit; resolve the payment first' USING ERRCODE='23514'; END IF;
END
$$;

ALTER PROCEDURE casanect.sp_upsert_discount_type(bigint,integer,text,text,numeric,numeric,boolean,integer) OWNER TO casanect_dba;
ALTER PROCEDURE casanect.sp_apply_discount_checked(bigint,bigint,integer) OWNER TO casanect_dba;
ALTER PROCEDURE casanect.sp_update_folio_options_checked(bigint,bigint,text) OWNER TO casanect_dba;
REVOKE ALL ON PROCEDURE casanect.sp_upsert_discount_type(bigint,integer,text,text,numeric,numeric,boolean,integer) FROM PUBLIC;
REVOKE ALL ON PROCEDURE casanect.sp_apply_discount_checked(bigint,bigint,integer) FROM PUBLIC;
REVOKE ALL ON PROCEDURE casanect.sp_update_folio_options_checked(bigint,bigint,text) FROM PUBLIC;
GRANT EXECUTE ON PROCEDURE casanect.sp_upsert_discount_type(bigint,integer,text,text,numeric,numeric,boolean,integer) TO casanect_manager;
GRANT EXECUTE ON PROCEDURE casanect.sp_apply_discount_checked(bigint,bigint,integer) TO casanect_staff;
GRANT EXECUTE ON PROCEDURE casanect.sp_update_folio_options_checked(bigint,bigint,text) TO casanect_staff;
