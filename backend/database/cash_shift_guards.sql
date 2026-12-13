CREATE OR REPLACE PROCEDURE casanect.sp_close_cash_shift(p_actor_id bigint,p_closing_cash numeric,p_discrepancy_reason text DEFAULT NULL)
LANGUAGE plpgsql SECURITY DEFINER SET search_path=casanect,pg_temp
AS $$
DECLARE v_shift bigint; v_expected numeric;
BEGIN
    PERFORM int_require_staff(p_actor_id);
    PERFORM int_set_actor(p_actor_id);
    v_shift := int_open_shift(p_actor_id);
    PERFORM 1 FROM cash_shifts s WHERE s.shift_id=v_shift AND s.status='open' FOR UPDATE;
    IF NOT FOUND THEN RAISE EXCEPTION 'This cash shift is no longer open' USING ERRCODE='23514'; END IF;
    IF p_closing_cash IS NULL OR p_closing_cash < 0 THEN RAISE EXCEPTION 'Enter the counted closing cash' USING ERRCODE='23514'; END IF;
    IF EXISTS(SELECT 1 FROM cash_movements cm WHERE cm.shift_id=v_shift AND cm.movement_type='expense' AND cm.status='pending') THEN
        RAISE EXCEPTION 'All expenses in this shift must be reviewed before closing' USING ERRCODE='23514';
    END IF;
    IF EXISTS(SELECT 1 FROM payments p WHERE p.shift_id=v_shift AND p.method='cash' AND p.status='pending') THEN
        RAISE EXCEPTION 'Verify or reject pending cash payments before closing the shift' USING ERRCODE='23514';
    END IF;
    v_expected := fn_get_cash_shift_balance(p_actor_id,v_shift);
    IF p_closing_cash<>v_expected AND NULLIF(btrim(p_discrepancy_reason),'') IS NULL THEN
        RAISE EXCEPTION 'Cash count differs from expected (%). Explain the discrepancy.',v_expected USING ERRCODE='23514';
    END IF;
    UPDATE cash_shifts SET status='closed',closed_at=now(),closing_cash=p_closing_cash,expected_closing_cash=v_expected,
        discrepancy_reason=NULLIF(btrim(p_discrepancy_reason),'') WHERE shift_id=v_shift;
    IF p_closing_cash<>v_expected THEN
        PERFORM int_notify_roles(ARRAY['manager','owner'],'cash_discrepancy','Cash shift discrepancy',
            format('Shift %s: expected %s, counted %s.',v_shift,v_expected,p_closing_cash),NULL,'cash_shift',v_shift,NULL,p_actor_id);
    END IF;
END
$$;
ALTER PROCEDURE casanect.sp_close_cash_shift(bigint,numeric,text) OWNER TO casanect_dba;

CREATE OR REPLACE PROCEDURE casanect.sp_submit_expense_checked(
    p_actor_id bigint,p_category text,p_amount numeric,p_description text,p_receipt_photo_url text,INOUT p_movement_id bigint DEFAULT NULL
)
LANGUAGE plpgsql SECURITY DEFINER SET search_path=casanect,pg_temp
AS $$
DECLARE v_shift bigint;
BEGIN
    PERFORM int_require_staff(p_actor_id);
    v_shift := int_open_shift(p_actor_id);
    PERFORM 1 FROM cash_shifts s WHERE s.shift_id=v_shift AND s.status='open' FOR UPDATE;
    IF NOT FOUND THEN RAISE EXCEPTION 'Open a cash shift before submitting an expense' USING ERRCODE='23514'; END IF;
    CALL sp_submit_expense(p_actor_id,p_category,p_amount,p_description,p_receipt_photo_url,p_movement_id);
END
$$;
ALTER PROCEDURE casanect.sp_submit_expense_checked(bigint,text,numeric,text,text,bigint) OWNER TO casanect_dba;
REVOKE ALL ON PROCEDURE casanect.sp_submit_expense_checked(bigint,text,numeric,text,text,bigint) FROM PUBLIC;
GRANT EXECUTE ON PROCEDURE casanect.sp_submit_expense_checked(bigint,text,numeric,text,text,bigint) TO casanect_staff;
