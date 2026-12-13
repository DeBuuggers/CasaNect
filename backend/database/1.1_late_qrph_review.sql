BEGIN;

CREATE OR REPLACE PROCEDURE casanect.sp_verify_payment(
    p_actor_id bigint, p_payment_id bigint, p_approve boolean DEFAULT true, p_reason text DEFAULT NULL
)
LANGUAGE plpgsql SECURITY DEFINER SET search_path = casanect, pg_temp AS $$
DECLARE
    v_pay payments%ROWTYPE;
    v_res reservations%ROWTYPE;
    v_rid bigint;
    v_assignment bigint;
    v_late boolean;
BEGIN
    PERFORM int_require_staff(p_actor_id);
    PERFORM int_set_actor(p_actor_id);
    SELECT f.reservation_id INTO v_rid FROM payments p JOIN folios f ON f.folio_id = p.folio_id
    WHERE p.payment_id = p_payment_id;
    IF NOT FOUND THEN RAISE EXCEPTION 'Payment not found' USING ERRCODE = '23514'; END IF;
    v_res := int_lock_reservation(v_rid);
    PERFORM int_expire_holds(v_rid);
    SELECT * INTO v_res FROM reservations WHERE reservation_id = v_rid;
    SELECT * INTO v_pay FROM payments WHERE payment_id = p_payment_id FOR UPDATE;
    v_late := v_pay.method = 'qrph' AND v_pay.proof_url IS NOT NULL
        AND v_res.status = 'Cancelled' AND v_res.cancellation_reason = 'Payment hold expired'
        AND v_pay.status = 'cancelled' AND v_pay.status_reason = 'Payment hold expired';
    IF v_pay.status <> 'pending' AND NOT v_late THEN
        RAISE EXCEPTION 'This payment cannot be reviewed in its current state' USING ERRCODE = '23514';
    END IF;
    IF NOT COALESCE(p_approve, true) THEN
        IF NULLIF(btrim(p_reason), '') IS NULL THEN RAISE EXCEPTION 'Enter a rejection reason' USING ERRCODE = '23514'; END IF;
        UPDATE payments SET status = 'rejected', status_reason = btrim(p_reason),
            verified_by = p_actor_id, verified_at = now() WHERE payment_id = p_payment_id;
        PERFORM int_notify_guest(v_res.guest_id, 'payment_proof_uploaded', 'Payment proof rejected',
            format('Your payment for %s was rejected: %s', v_res.booking_reference, btrim(p_reason)),
            v_rid, 'payment', p_payment_id, 'rejected');
        RETURN;
    END IF;
    IF v_late THEN
        SELECT a.assignment_id INTO v_assignment FROM reservation_room_assignments a
        JOIN rooms room ON room.room_id = a.room_id
        WHERE a.reservation_id = v_rid AND room.is_active AND room.status <> 'Out of Service'
        ORDER BY a.assignment_id DESC LIMIT 1;
        IF v_assignment IS NULL OR v_res.scheduled_end <= now() THEN
            RAISE EXCEPTION 'The original room is unavailable. Keep the booking cancelled and review the payment manually.' USING ERRCODE = '23514';
        END IF;
        BEGIN
            UPDATE reservations SET status = 'Pending', cancellation_reason = NULL,
                cancelled_at = NULL, cancelled_by = NULL WHERE reservation_id = v_rid;
            UPDATE reservation_room_assignments SET is_blocking = true, released_at = NULL WHERE assignment_id = v_assignment;
        EXCEPTION WHEN exclusion_violation OR check_violation THEN
            RAISE EXCEPTION 'The original room or reserved add-ons are unavailable. Keep the booking cancelled and review the payment manually.' USING ERRCODE = '23514';
        END;
    ELSIF v_res.status = 'Cancelled' THEN
        RAISE EXCEPTION 'This booking is cancelled' USING ERRCODE = '23514';
    END IF;
    UPDATE payments SET status = 'verified', status_reason = NULL, verified_by = p_actor_id, verified_at = now()
    WHERE payment_id = p_payment_id;
    IF v_pay.method = 'cash' THEN
        INSERT INTO cash_movements (shift_id, movement_type, amount, payment_id, description, created_by)
        VALUES (v_pay.shift_id, 'cash_in', v_pay.amount, p_payment_id, 'Cash payment for ' || v_res.booking_reference, p_actor_id);
    END IF;
    IF (v_res.status = 'Pending' OR v_late) AND int_balance(v_rid) <= 0 THEN
        CALL sp_confirm_reservation(p_actor_id, v_rid);
    END IF;
END $$;

COMMIT;
