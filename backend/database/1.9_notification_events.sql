BEGIN;

ALTER TABLE casanect.notifications DROP CONSTRAINT IF EXISTS ck_notif_event;
ALTER TABLE casanect.notifications ADD CONSTRAINT ck_notif_event CHECK (event_type IN (
    'new_reservation','payment_proof_uploaded','booking_confirmed','low_inventory','cash_discrepancy',
    'booking_cancelled','hold_expired','checkin_reminder','early_checkout_requested','early_checkout_reviewed',
    'qrph_hold_warning','pay_at_hotel_received','pay_at_hotel_reminder','payment_verified',
    'room_for_cleaning','room_cleaned','room_out_of_service','expense_submitted','expense_reviewed',
    'shift_closed','shift_reviewed','daily_lock','daily_override','staff_created','staff_role_changed',
    'staff_deactivated','stock_zero'
));
ALTER TABLE casanect.notifications DROP CONSTRAINT IF EXISTS ck_notif_entity;
ALTER TABLE casanect.notifications ADD CONSTRAINT ck_notif_entity CHECK (related_entity_type IS NULL OR related_entity_type IN (
    'reservation','payment','inventory_item','cash_shift','room','cash_movement','user'
));

CREATE OR REPLACE FUNCTION casanect.fn_get_unread_notification_count(p_actor_id bigint)
RETURNS bigint LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path=casanect,pg_temp AS $$
BEGIN
    PERFORM int_require_any(p_actor_id);
    RETURN (SELECT count(*) FROM notifications WHERE recipient_user_id=p_actor_id AND read_at IS NULL);
END $$;

CREATE OR REPLACE FUNCTION casanect.int_trg_notification_context()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=casanect,pg_temp AS $$
DECLARE v record; v_role text; v_amount numeric; v_reference text;
BEGIN
    SELECT r.role_name INTO v_role FROM users u JOIN roles r USING(role_id) WHERE u.user_id=NEW.recipient_user_id;
    IF NEW.reservation_id IS NOT NULL AND NEW.event_type IN ('new_reservation','payment_proof_uploaded','booking_cancelled','checkin_reminder') THEN
        SELECT r.booking_reference,r.payment_option,r.scheduled_start,r.scheduled_end,r.hold_expires_at,
               r.cancellation_reason,g.first_name || ' ' || g.last_name AS guest_name,
               rm.room_number,COALESCE(actor.first_name || ' ' || actor.last_name,'System') AS cancelled_by
        INTO v FROM reservations r JOIN guest_profiles g ON g.guest_id=r.guest_id
        LEFT JOIN users actor ON actor.user_id=r.cancelled_by
        LEFT JOIN LATERAL (SELECT a.room_id FROM reservation_room_assignments a WHERE a.reservation_id=r.reservation_id ORDER BY a.assignment_id DESC LIMIT 1) assignment ON true
        LEFT JOIN rooms rm ON rm.room_id=assignment.room_id WHERE r.reservation_id=NEW.reservation_id;
        IF FOUND AND NEW.event_type='new_reservation' AND v_role IN ('staff','manager','owner','super_admin') THEN
            NEW.message := format('%s Guest: %s. Room %s, %s to %s. Payment: %s. Hold until %s.',NEW.message,v.guest_name,COALESCE(v.room_number,'-'),
                to_char(v.scheduled_start AT TIME ZONE 'Asia/Manila','Mon DD, YYYY HH12:MI AM'),to_char(v.scheduled_end AT TIME ZONE 'Asia/Manila','Mon DD, YYYY HH12:MI AM'),
                upper(v.payment_option),COALESCE(to_char(v.hold_expires_at AT TIME ZONE 'Asia/Manila','Mon DD, YYYY HH12:MI AM'),'-'));
        ELSIF FOUND AND NEW.event_type='booking_cancelled' THEN
            NEW.message := format('%s Cancelled by: %s. Room %s, %s to %s.',NEW.message,v.cancelled_by,COALESCE(v.room_number,'-'),
                to_char(v.scheduled_start AT TIME ZONE 'Asia/Manila','Mon DD, YYYY HH12:MI AM'),to_char(v.scheduled_end AT TIME ZONE 'Asia/Manila','Mon DD, YYYY HH12:MI AM'));
        ELSIF FOUND AND NEW.event_type='checkin_reminder' THEN
            NEW.message := format('%s Room %s. Balance: PHP %s.',NEW.message,COALESCE(v.room_number,'-'),COALESCE(int_balance(NEW.reservation_id)::text,'-'));
        ELSIF FOUND AND NEW.event_type='payment_proof_uploaded' AND NEW.related_entity_type='payment' AND v_role IN ('staff','manager','owner','super_admin') THEN
            SELECT p.amount,p.reference_number INTO v_amount,v_reference FROM payments p WHERE p.payment_id=NEW.related_entity_id;
            NEW.message := format('%s Booking %s. Amount: PHP %s. Reference: %s. Hold until %s.',NEW.message,v.booking_reference,
                COALESCE(v_amount::text,'-'),COALESCE(v_reference,'-'),COALESCE(to_char(v.hold_expires_at AT TIME ZONE 'Asia/Manila','Mon DD, YYYY HH12:MI AM'),'-'));
        END IF;
    ELSIF NEW.event_type='cash_discrepancy' AND NEW.related_entity_type='cash_shift' THEN
        SELECT s.shift_id,s.expected_closing_cash,s.closing_cash,s.discrepancy_amount,s.discrepancy_reason,u.first_name || ' ' || u.last_name AS cashier
        INTO v FROM cash_shifts s JOIN users u ON u.user_id=s.user_id WHERE s.shift_id=NEW.related_entity_id;
        IF FOUND THEN NEW.message := format('%s Cashier: %s. Variance: PHP %s. Reason: %s.',NEW.message,v.cashier,v.discrepancy_amount,COALESCE(v.discrepancy_reason,'-')); END IF;
    END IF;
    RETURN NEW;
END $$;
DROP TRIGGER IF EXISTS trg_notifications_context ON casanect.notifications;
CREATE TRIGGER trg_notifications_context BEFORE INSERT ON casanect.notifications FOR EACH ROW EXECUTE FUNCTION casanect.int_trg_notification_context();

CREATE OR REPLACE FUNCTION casanect.int_trg_notify_room_history()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=casanect,pg_temp AS $$
DECLARE v_number text; v_event text; v_title text; v_roles text[];
BEGIN
    IF NEW.old_status IS NULL OR NEW.old_status IS NOT DISTINCT FROM NEW.new_status THEN RETURN NEW; END IF;
    IF NEW.new_status='For Cleaning' THEN v_event:='room_for_cleaning';v_title:='Room needs cleaning';v_roles:=ARRAY['staff','manager'];
    ELSIF NEW.old_status='For Cleaning' AND NEW.new_status='Available' THEN v_event:='room_cleaned';v_title:='Room is ready';v_roles:=ARRAY['staff','manager'];
    ELSIF NEW.new_status='Out of Service' THEN v_event:='room_out_of_service';v_title:='Room out of service';v_roles:=ARRAY['manager'];
    ELSE RETURN NEW; END IF;
    SELECT room_number INTO v_number FROM rooms WHERE room_id=NEW.room_id;
    PERFORM int_notify_roles(v_roles,v_event,v_title,format('Room %s: %s to %s. %s',v_number,NEW.old_status,NEW.new_status,COALESCE(NEW.reason,'')),NULL,'room',NEW.room_id,NEW.history_id::text);
    RETURN NEW;
END $$;
DROP TRIGGER IF EXISTS trg_room_status_history_notify ON casanect.room_status_history;
CREATE TRIGGER trg_room_status_history_notify AFTER INSERT ON casanect.room_status_history FOR EACH ROW EXECUTE FUNCTION casanect.int_trg_notify_room_history();

CREATE OR REPLACE FUNCTION casanect.int_trg_notify_cash_movement()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=casanect,pg_temp AS $$
DECLARE v_user bigint; v_name text;
BEGIN
    IF TG_OP='INSERT' AND NEW.movement_type='expense' THEN
        SELECT first_name || ' ' || last_name INTO v_name FROM users WHERE user_id=NEW.created_by;
        PERFORM int_notify_roles(ARRAY['manager','owner'],'expense_submitted','Expense awaiting review',
            format('%s submitted %s: PHP %s.',COALESCE(v_name,'Staff'),NEW.category,NEW.amount),NULL,'cash_movement',NEW.movement_id);
    ELSIF TG_OP='UPDATE' AND OLD.movement_type='expense' AND OLD.status='pending' AND NEW.status IN ('approved','rejected') THEN
        SELECT user_id INTO v_user FROM cash_shifts WHERE shift_id=NEW.shift_id;
        PERFORM int_notify(v_user,'expense_reviewed','Expense reviewed',format('Your expense %s was %s.%s',NEW.movement_id,NEW.status,
            CASE WHEN NEW.review_reason IS NULL THEN '' ELSE ' Reason: ' || NEW.review_reason END),NULL,'cash_movement',NEW.movement_id,NEW.status);
    ELSIF TG_OP='INSERT' AND NEW.movement_type IN ('day_lock','lock_override') THEN
        PERFORM int_notify_roles(ARRAY['owner','super_admin'],CASE WHEN NEW.movement_type='day_lock' THEN 'daily_lock' ELSE 'daily_override' END,
            CASE WHEN NEW.movement_type='day_lock' THEN 'Daily records locked' ELSE 'Daily records override' END,
            format('Business date %s: %s.%s',NEW.business_date,replace(NEW.movement_type,'_',' '),CASE WHEN NEW.reason IS NULL THEN '' ELSE ' Reason: ' || NEW.reason END),
            NULL,'cash_movement',NEW.movement_id);
    END IF;
    RETURN NEW;
END $$;
DROP TRIGGER IF EXISTS trg_cash_movements_notify ON casanect.cash_movements;
CREATE TRIGGER trg_cash_movements_notify AFTER INSERT OR UPDATE ON casanect.cash_movements FOR EACH ROW EXECUTE FUNCTION casanect.int_trg_notify_cash_movement();

CREATE OR REPLACE FUNCTION casanect.int_trg_notify_cash_shift()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=casanect,pg_temp AS $$
DECLARE v_name text;
BEGIN
    IF OLD.status='open' AND NEW.status='closed' AND NEW.closing_cash=NEW.expected_closing_cash THEN
        SELECT first_name || ' ' || last_name INTO v_name FROM users WHERE user_id=NEW.user_id;
        PERFORM int_notify_roles(ARRAY['manager','owner'],'shift_closed','Cash shift ready for review',
            format('%s closed shift %s with PHP %s.',COALESCE(v_name,'Cashier'),NEW.shift_id,NEW.closing_cash),NULL,'cash_shift',NEW.shift_id);
    ELSIF OLD.status='closed' AND NEW.status='reviewed' THEN
        PERFORM int_notify(NEW.user_id,'shift_reviewed','Cash shift reviewed',format('Shift %s was reviewed.%s',NEW.shift_id,
            CASE WHEN NEW.review_notes IS NULL THEN '' ELSE ' Notes: ' || NEW.review_notes END),NULL,'cash_shift',NEW.shift_id);
    END IF;
    RETURN NEW;
END $$;
DROP TRIGGER IF EXISTS trg_cash_shifts_notify ON casanect.cash_shifts;
CREATE TRIGGER trg_cash_shifts_notify AFTER UPDATE OF status ON casanect.cash_shifts FOR EACH ROW EXECUTE FUNCTION casanect.int_trg_notify_cash_shift();

CREATE OR REPLACE FUNCTION casanect.int_trg_notify_stock_zero()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=casanect,pg_temp AS $$
DECLARE v_stock integer; v_name text;
BEGIN
    IF NEW.movement_type<>'issue' THEN RETURN NEW; END IF;
    SELECT current_stock,item_name INTO v_stock,v_name FROM inventory_items WHERE item_id=NEW.item_id;
    IF v_stock=0 THEN
        PERFORM int_notify_roles(ARRAY['manager'],'stock_zero','Item out of stock',format('%s has reached zero stock.',v_name),NULL,'inventory_item',NEW.item_id,NEW.movement_id::text);
    END IF;
    RETURN NEW;
END $$;
DROP TRIGGER IF EXISTS trg_inventory_notify_zero ON casanect.inventory_movements;
CREATE TRIGGER trg_inventory_notify_zero AFTER INSERT ON casanect.inventory_movements FOR EACH ROW EXECUTE FUNCTION casanect.int_trg_notify_stock_zero();

CREATE OR REPLACE FUNCTION casanect.int_trg_notify_user_access()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=casanect,pg_temp AS $$
DECLARE v_old_role text; v_new_role text; v_event text; v_title text; v_suffix text;
BEGIN
    SELECT role_name INTO v_new_role FROM roles WHERE role_id=NEW.role_id;
    IF TG_OP='INSERT' THEN
        IF v_new_role='guest' THEN RETURN NEW; END IF;
        v_event:='staff_created';v_title:='Staff account created';
    ELSE
        SELECT role_name INTO v_old_role FROM roles WHERE role_id=OLD.role_id;
        IF OLD.role_id IS DISTINCT FROM NEW.role_id THEN v_event:='staff_role_changed';v_title:='Account role changed';
        ELSIF OLD.is_active AND NOT NEW.is_active AND v_old_role<>'guest' THEN v_event:='staff_deactivated';v_title:='Staff account deactivated';
        ELSE RETURN NEW; END IF;
    END IF;
    v_suffix:=txid_current()::text || ':' || to_char(clock_timestamp(),'YYYYMMDDHH24MISSUS');
    PERFORM int_notify_roles(ARRAY['owner','super_admin'],v_event,v_title,
        format('%s %s: %s%s.',NEW.first_name,NEW.last_name,v_new_role,CASE WHEN v_old_role IS NULL THEN '' ELSE ' (previously ' || v_old_role || ')' END),
        NULL,'user',NEW.user_id,v_suffix);
    IF v_event='staff_role_changed' AND NEW.is_active THEN
        PERFORM int_notify(NEW.user_id,v_event,v_title,format('Your account role is now %s.',v_new_role),NULL,'user',NEW.user_id,v_suffix);
    END IF;
    RETURN NEW;
END $$;
DROP TRIGGER IF EXISTS trg_users_notify_access ON casanect.users;
CREATE TRIGGER trg_users_notify_access AFTER INSERT OR UPDATE OF role_id,is_active ON casanect.users FOR EACH ROW EXECUTE FUNCTION casanect.int_trg_notify_user_access();

CREATE OR REPLACE FUNCTION casanect.int_trg_notify_partial_payment()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=casanect,pg_temp AS $$
DECLARE v_res reservations%ROWTYPE;
BEGIN
    IF OLD.status IS NOT DISTINCT FROM NEW.status OR NEW.status<>'verified' THEN RETURN NEW; END IF;
    SELECT r.* INTO v_res FROM reservations r JOIN folios f ON f.reservation_id=r.reservation_id WHERE f.folio_id=NEW.folio_id;
    IF FOUND AND int_balance(v_res.reservation_id)>0 THEN
        PERFORM int_notify_guest(v_res.guest_id,'payment_verified','Payment verified',
            format('Payment of PHP %s for booking %s was verified. Remaining balance: PHP %s.',NEW.amount,v_res.booking_reference,int_balance(v_res.reservation_id)),
            v_res.reservation_id,'payment',NEW.payment_id);
    END IF;
    RETURN NEW;
END $$;
DROP TRIGGER IF EXISTS trg_payments_notify_partial ON casanect.payments;
CREATE TRIGGER trg_payments_notify_partial AFTER UPDATE OF status ON casanect.payments FOR EACH ROW EXECUTE FUNCTION casanect.int_trg_notify_partial_payment();

ALTER FUNCTION casanect.fn_get_unread_notification_count(bigint) OWNER TO casanect_dba;
REVOKE ALL ON FUNCTION casanect.fn_get_unread_notification_count(bigint) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION casanect.fn_get_unread_notification_count(bigint) TO casanect_guest,casanect_staff,casanect_manager,casanect_owner,casanect_super_admin;

DO $$
DECLARE v_name text;
BEGIN
    FOREACH v_name IN ARRAY ARRAY['int_trg_notification_context','int_trg_notify_room_history','int_trg_notify_cash_movement',
        'int_trg_notify_cash_shift','int_trg_notify_stock_zero','int_trg_notify_user_access','int_trg_notify_partial_payment'] LOOP
        EXECUTE format('ALTER FUNCTION casanect.%I() OWNER TO casanect_dba',v_name);
        EXECUTE format('REVOKE ALL ON FUNCTION casanect.%I() FROM PUBLIC',v_name);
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
                          WHERE f.reservation_id = r.reservation_id AND p.status = 'verified')
        ORDER BY r.reservation_id FOR UPDATE SKIP LOCKED
    LOOP
        PERFORM int_notify_guest(v_r.guest_id, 'qrph_hold_warning', 'QRPh hold expires soon',
            format('The QRPh hold for %s expires in 5 minutes or less. If you have submitted proof, please contact the front desk; the hold still expires if payment remains unverified. Otherwise, upload proof before it expires.', v_r.booking_reference),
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

COMMIT;
