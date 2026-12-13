BEGIN;

CREATE OR REPLACE FUNCTION casanect.int_expire_holds(p_reservation_id bigint DEFAULT NULL)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = casanect, pg_temp AS $$
DECLARE
    v_rec record;
    v_has_proof boolean;
BEGIN
    FOR v_rec IN
        SELECT r.reservation_id, r.booking_reference, r.guest_id, r.payment_option
        FROM reservations r
        WHERE r.status = 'Pending' AND r.hold_expires_at IS NOT NULL AND r.hold_expires_at <= now()
          AND (p_reservation_id IS NULL OR r.reservation_id = p_reservation_id)
          AND NOT EXISTS (
              SELECT 1 FROM folios f JOIN payments p ON p.folio_id = f.folio_id
              WHERE f.reservation_id = r.reservation_id AND p.status = 'verified'
          )
        ORDER BY r.reservation_id FOR UPDATE OF r SKIP LOCKED
    LOOP
        SELECT EXISTS (SELECT 1 FROM folios f JOIN payments p ON p.folio_id = f.folio_id
                       WHERE f.reservation_id = v_rec.reservation_id AND p.method = 'qrph'
                         AND p.status = 'pending' AND p.proof_url IS NOT NULL) INTO v_has_proof;
        UPDATE payments SET status = 'cancelled', status_reason = 'Payment hold expired'
        WHERE folio_id = (SELECT f.folio_id FROM folios f WHERE f.reservation_id = v_rec.reservation_id)
          AND status = 'pending';
        UPDATE reservation_room_assignments SET is_blocking = false, released_at = now()
        WHERE reservation_id = v_rec.reservation_id AND is_blocking;
        UPDATE reservations SET status = 'Cancelled', cancellation_reason = 'Payment hold expired',
            cancelled_at = now(), hold_warning_at = NULL, checkin_reminder_at = NULL
        WHERE reservation_id = v_rec.reservation_id;
        PERFORM int_notify_guest(v_rec.guest_id, 'hold_expired', 'Booking hold expired',
            format('The hold for booking %s has expired and the room was released.%s', v_rec.booking_reference,
                CASE WHEN v_has_proof THEN ' Please contact the hotel about your payment proof.' ELSE '' END),
            v_rec.reservation_id, 'reservation', v_rec.reservation_id);
        PERFORM int_notify_roles(ARRAY['staff','manager'], 'hold_expired', 'Booking hold expired',
            format('Booking %s expired and the room was released.%s', v_rec.booking_reference,
                CASE WHEN v_has_proof THEN ' QRPh proof requires staff review.' ELSE '' END),
            v_rec.reservation_id, 'reservation', v_rec.reservation_id);
    END LOOP;
END $$;

CREATE OR REPLACE PROCEDURE casanect.sp_run_scheduled_alerts()
LANGUAGE plpgsql SECURITY DEFINER SET search_path = casanect, pg_temp AS $$
DECLARE v_r reservations%ROWTYPE;
BEGIN
    PERFORM int_set_actor(NULL);
    FOR v_r IN SELECT * FROM reservations r
        WHERE r.status = 'Pending' AND r.payment_option = 'qrph' AND r.hold_expires_at > now()
          AND r.hold_expires_at <= now() + interval '5 minutes'
          AND NOT EXISTS (SELECT 1 FROM folios f JOIN payments p ON p.folio_id = f.folio_id
                          WHERE f.reservation_id = r.reservation_id AND p.status IN ('pending','verified'))
        ORDER BY r.reservation_id FOR UPDATE SKIP LOCKED
    LOOP
        PERFORM int_notify_guest(v_r.guest_id, 'qrph_hold_warning', 'QRPh hold expires soon',
            format('The QRPh hold for %s expires in 5 minutes or less. Upload your payment proof before it expires.', v_r.booking_reference),
            v_r.reservation_id, 'reservation', v_r.reservation_id, 'qrph_warn');
    END LOOP;
    FOR v_r IN SELECT * FROM reservations r
        WHERE r.status IN ('Pending','Confirmed') AND r.scheduled_start > now()
          AND r.scheduled_start <= now() + interval '24 hours'
        ORDER BY r.reservation_id FOR UPDATE SKIP LOCKED
    LOOP
        IF v_r.payment_option IN ('cash','card_debit') THEN
            PERFORM int_notify_guest(v_r.guest_id, 'pay_at_hotel_reminder', 'Pay-at-Hotel pre-arrival reminder',
                format('For booking %s, please arrive at least 45 minutes before check-in with a valid government ID%s.',
                    v_r.booking_reference, CASE WHEN v_r.payment_option = 'card_debit' THEN ' and your physical card' ELSE '' END),
                v_r.reservation_id, 'reservation', v_r.reservation_id, 'pay_hotel_rem');
        END IF;
        IF v_r.scheduled_start <= now() + interval '1 hour' THEN
            PERFORM int_notify_guest(v_r.guest_id, 'checkin_reminder', 'Check-in reminder',
                format('Booking %s is scheduled for %s. Please arrive at least 45 minutes early.',
                    v_r.booking_reference, to_char(v_r.scheduled_start AT TIME ZONE 'Asia/Manila', 'Mon DD, YYYY HH12:MI AM')),
                v_r.reservation_id, 'reservation', v_r.reservation_id, 'checkin_rem');
            PERFORM int_notify_roles(ARRAY['staff','manager'], 'checkin_reminder', 'Upcoming guest arrival',
                format('Booking %s is scheduled for %s.', v_r.booking_reference,
                    to_char(v_r.scheduled_start AT TIME ZONE 'Asia/Manila', 'Mon DD, YYYY HH12:MI AM')),
                v_r.reservation_id, 'reservation', v_r.reservation_id, 'staff_arr');
        END IF;
    END LOOP;
    FOR v_r IN SELECT * FROM reservations r
        WHERE r.status = 'Pending' AND r.payment_option IN ('cash','card_debit')
          AND r.hold_expires_at <= now() AND int_balance(r.reservation_id) > 0
          AND EXISTS (SELECT 1 FROM folios f JOIN payments p ON p.folio_id = f.folio_id
                      WHERE f.reservation_id = r.reservation_id AND p.status = 'verified')
        ORDER BY r.reservation_id FOR UPDATE SKIP LOCKED
    LOOP
        PERFORM int_notify_roles(ARRAY['staff','manager'], 'checkin_reminder', 'Partial payment requires review',
            format('Booking %s reached check-in with a partially verified payment. Review the remaining balance.', v_r.booking_reference),
            v_r.reservation_id, 'reservation', v_r.reservation_id, 'partial_payment_review');
    END LOOP;
END $$;

CREATE INDEX IF NOT EXISTS idx_res_scheduled_alerts ON casanect.reservations (scheduled_start)
    WHERE status IN ('Pending','Confirmed');

COMMIT;
