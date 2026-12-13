CREATE OR REPLACE PROCEDURE casanect.sp_record_desk_payment_checked(
    p_actor_id bigint,p_reservation_id bigint,p_method text,p_amount numeric,p_amount_tendered numeric,
    p_reference_number text,INOUT p_payment_id bigint DEFAULT NULL
)
LANGUAGE plpgsql SECURITY DEFINER SET search_path=casanect,pg_temp
AS $$
DECLARE v_res reservations%ROWTYPE;
BEGIN
    PERFORM int_require_staff(p_actor_id);
    v_res := int_lock_reservation(p_reservation_id);
    IF p_method='cash' THEN
        PERFORM 1 FROM cash_shifts s WHERE s.shift_id=int_open_shift(p_actor_id) AND s.status='open' FOR UPDATE;
        IF NOT FOUND THEN RAISE EXCEPTION 'Open a cash shift before recording cash payments' USING ERRCODE='23514'; END IF;
    END IF;
    IF p_method NOT IN ('cash','card','debit') OR p_amount IS NULL OR p_amount<=0 OR p_amount>int_balance(p_reservation_id) THEN
        RAISE EXCEPTION 'Enter a payment within the balance due and choose cash, credit card or debit' USING ERRCODE='23514';
    END IF;
    CALL sp_record_payment(p_actor_id,p_reservation_id,p_method,p_amount,p_amount_tendered,p_reference_number,NULL,p_payment_id);
END
$$;

ALTER PROCEDURE casanect.sp_record_desk_payment_checked(bigint,bigint,text,numeric,numeric,text,bigint) OWNER TO casanect_dba;
REVOKE ALL ON PROCEDURE casanect.sp_record_desk_payment_checked(bigint,bigint,text,numeric,numeric,text,bigint) FROM PUBLIC;
GRANT EXECUTE ON PROCEDURE casanect.sp_record_desk_payment_checked(bigint,bigint,text,numeric,numeric,text,bigint) TO casanect_staff;
