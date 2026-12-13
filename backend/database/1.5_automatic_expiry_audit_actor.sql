BEGIN;

CREATE OR REPLACE FUNCTION casanect.int_expire_holds(p_reservation_id bigint DEFAULT NULL)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = casanect, pg_temp AS $$
DECLARE
    v_rec record;
    v_has_proof boolean;
    v_previous_actor bigint := int_current_actor();
BEGIN
    PERFORM int_set_actor(NULL);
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
    PERFORM int_set_actor(v_previous_actor);
END $$;

COMMIT;
