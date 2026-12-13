CREATE OR REPLACE FUNCTION casanect.fn_get_my_cash_shift(p_actor_id bigint)
RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path=casanect,pg_temp
AS $$
DECLARE v_shift cash_shifts%ROWTYPE;
BEGIN
    PERFORM int_require_staff(p_actor_id);
    SELECT * INTO v_shift FROM cash_shifts WHERE user_id=p_actor_id AND status='open';
    IF NOT FOUND THEN RETURN NULL; END IF;
    RETURN jsonb_build_object('shift_id',v_shift.shift_id,'business_date',v_shift.business_date,'opening_cash',v_shift.opening_cash,
        'opened_at',v_shift.opened_at,'expected_cash',fn_get_cash_shift_balance(p_actor_id,v_shift.shift_id));
END
$$;

CREATE OR REPLACE FUNCTION casanect.fn_get_expense_receipt_path(p_actor_id bigint,p_movement_id bigint)
RETURNS text LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path=casanect,pg_temp
AS $$
DECLARE v_role text; v_path text;
BEGIN
    v_role := int_require_staff(p_actor_id);
    SELECT m.receipt_photo_url INTO v_path FROM cash_movements m JOIN cash_shifts s ON s.shift_id=m.shift_id
    WHERE m.movement_id=p_movement_id AND m.movement_type='expense' AND (v_role<>'staff' OR s.user_id=p_actor_id);
    RETURN v_path;
END
$$;

CREATE OR REPLACE PROCEDURE casanect.sp_review_locked_expense(
    p_actor_id bigint,p_business_date date,p_movement_id bigint,p_approve boolean,p_reason text,p_override_reason text
)
LANGUAGE plpgsql SECURITY DEFINER SET search_path=casanect,pg_temp
AS $$
DECLARE v_date date; v_snapshot jsonb;
BEGIN
    PERFORM int_require_super_admin(p_actor_id);
    PERFORM pg_advisory_xact_lock(hashtext('casanect.day_lock'),(p_business_date-DATE '2000-01-01')::integer);
    SELECT business_date INTO v_date FROM cash_movements WHERE movement_id=p_movement_id AND movement_type='expense' FOR UPDATE;
    IF NOT FOUND OR v_date IS DISTINCT FROM p_business_date OR NOT int_is_day_locked(v_date) THEN
        RAISE EXCEPTION 'Select an expense from the specified locked day' USING ERRCODE='23514';
    END IF;
    CALL sp_begin_lock_override(p_actor_id,p_business_date,p_override_reason);
    CALL sp_review_expense(p_actor_id,p_movement_id,p_approve,p_reason);
    SELECT to_jsonb(r) INTO v_snapshot FROM fn_get_daily_revenue(p_actor_id,p_business_date) r;
    INSERT INTO cash_movements(movement_type,amount,status,snapshot,business_date,created_by)
    VALUES('day_lock',0,'posted',v_snapshot,p_business_date,p_actor_id);
END
$$;

CREATE OR REPLACE PROCEDURE casanect.sp_lock_daily_records_checked(p_actor_id bigint,p_business_date date)
LANGUAGE plpgsql SECURITY DEFINER SET search_path=casanect,pg_temp
AS $$
BEGIN
    PERFORM int_require_manager(p_actor_id);
    IF p_business_date IS NULL OR p_business_date>fn_business_date() THEN
        RAISE EXCEPTION 'Choose today or an earlier business date' USING ERRCODE='23514';
    END IF;
    PERFORM pg_advisory_xact_lock(hashtext('casanect.day_lock'),(p_business_date-DATE '2000-01-01')::integer);
    IF int_is_day_locked(p_business_date) THEN RAISE EXCEPTION 'Daily records are already locked' USING ERRCODE='23514'; END IF;
    CALL sp_lock_daily_records(p_actor_id,p_business_date);
END
$$;

CREATE OR REPLACE PROCEDURE casanect.sp_begin_lock_override_checked(p_actor_id bigint,p_business_date date,p_reason text)
LANGUAGE plpgsql SECURITY DEFINER SET search_path=casanect,pg_temp
AS $$
BEGIN
    PERFORM int_require_super_admin(p_actor_id);
    IF p_business_date IS NULL THEN RAISE EXCEPTION 'Choose a business date' USING ERRCODE='23514'; END IF;
    PERFORM pg_advisory_xact_lock(hashtext('casanect.day_lock'),(p_business_date-DATE '2000-01-01')::integer);
    IF NOT int_is_day_locked(p_business_date) THEN RAISE EXCEPTION 'Daily records are not locked' USING ERRCODE='23514'; END IF;
    CALL sp_begin_lock_override(p_actor_id,p_business_date,p_reason);
END
$$;

ALTER FUNCTION casanect.fn_get_my_cash_shift(bigint) OWNER TO casanect_dba;
ALTER FUNCTION casanect.fn_get_expense_receipt_path(bigint,bigint) OWNER TO casanect_dba;
ALTER PROCEDURE casanect.sp_review_locked_expense(bigint,date,bigint,boolean,text,text) OWNER TO casanect_dba;
ALTER PROCEDURE casanect.sp_lock_daily_records_checked(bigint,date) OWNER TO casanect_dba;
ALTER PROCEDURE casanect.sp_begin_lock_override_checked(bigint,date,text) OWNER TO casanect_dba;
REVOKE ALL ON FUNCTION casanect.fn_get_my_cash_shift(bigint) FROM PUBLIC;
REVOKE ALL ON FUNCTION casanect.fn_get_expense_receipt_path(bigint,bigint) FROM PUBLIC;
REVOKE ALL ON PROCEDURE casanect.sp_review_locked_expense(bigint,date,bigint,boolean,text,text) FROM PUBLIC;
REVOKE ALL ON PROCEDURE casanect.sp_lock_daily_records_checked(bigint,date) FROM PUBLIC;
REVOKE ALL ON PROCEDURE casanect.sp_begin_lock_override_checked(bigint,date,text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION casanect.fn_get_my_cash_shift(bigint) TO casanect_staff;
GRANT EXECUTE ON FUNCTION casanect.fn_get_expense_receipt_path(bigint,bigint) TO casanect_staff;
GRANT EXECUTE ON PROCEDURE casanect.sp_review_locked_expense(bigint,date,bigint,boolean,text,text) TO casanect_super_admin;
GRANT EXECUTE ON PROCEDURE casanect.sp_lock_daily_records_checked(bigint,date) TO casanect_manager;
GRANT EXECUTE ON PROCEDURE casanect.sp_begin_lock_override_checked(bigint,date,text) TO casanect_super_admin;
