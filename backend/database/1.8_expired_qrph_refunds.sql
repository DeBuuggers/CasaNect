BEGIN;

ALTER TABLE casanect.payments ADD COLUMN IF NOT EXISTS refund_reference text;
ALTER TABLE casanect.payments ADD COLUMN IF NOT EXISTS refund_authorized_by bigint REFERENCES casanect.users(user_id);
ALTER TABLE casanect.payments ADD COLUMN IF NOT EXISTS refund_authorized_at timestamptz;
ALTER TABLE casanect.payments ADD COLUMN IF NOT EXISTS refund_authorization_reason text;
ALTER TABLE casanect.payments ADD COLUMN IF NOT EXISTS refund_authorization_cancel_reason text;
CREATE INDEX IF NOT EXISTS idx_payments_received_event ON casanect.payments ((COALESCE(late_qrph_reviewed_at,verified_at)))
WHERE status IN ('verified','refunded') OR late_qrph_reviewed_at IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_payments_refund_event ON casanect.payments (refunded_at) WHERE status='refunded';
CREATE INDEX IF NOT EXISTS idx_payments_replacement ON casanect.payments (folio_id,method,status_reason)
WHERE status_reason LIKE 'Replaces payment %';

DO $$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM pg_constraint WHERE conrelid='casanect.payments'::regclass AND conname='ck_qrph_refund_authorization') THEN
        ALTER TABLE casanect.payments ADD CONSTRAINT ck_qrph_refund_authorization CHECK (
            (refund_authorized_by IS NULL AND refund_authorized_at IS NULL AND refund_authorization_reason IS NULL)
            OR (method='qrph' AND late_qrph_reviewed_at IS NOT NULL AND refund_authorized_by IS NOT NULL
                AND refund_authorized_at IS NOT NULL AND NULLIF(btrim(refund_authorization_reason),'') IS NOT NULL)
        );
    END IF;
    IF NOT EXISTS(SELECT 1 FROM pg_constraint WHERE conrelid='casanect.payments'::regclass AND conname='ck_qrph_refund_reference') THEN
        ALTER TABLE casanect.payments ADD CONSTRAINT ck_qrph_refund_reference CHECK (
            refund_reference IS NULL OR (method='qrph' AND status='refunded' AND NULLIF(btrim(refund_reference),'') IS NOT NULL)
        );
    END IF;
END $$;

CREATE OR REPLACE FUNCTION casanect.int_trg_qrph_refund_guard()
RETURNS trigger LANGUAGE plpgsql SET search_path=casanect,pg_temp AS $$
BEGIN
    IF OLD.refund_authorized_at IS NOT NULL AND NEW.refund_authorized_at IS NOT NULL AND
       (NEW.refund_authorized_by,NEW.refund_authorized_at,NEW.refund_authorization_reason)
       IS DISTINCT FROM (OLD.refund_authorized_by,OLD.refund_authorized_at,OLD.refund_authorization_reason) THEN
        RAISE EXCEPTION 'The refund authorization cannot be edited' USING ERRCODE='23514';
    END IF;
    IF OLD.refund_authorized_at IS NOT NULL AND NEW.refund_authorized_at IS NULL
       AND NULLIF(btrim(NEW.refund_authorization_cancel_reason),'') IS NULL THEN
        RAISE EXCEPTION 'A cancellation reason is required' USING ERRCODE='23514';
    END IF;
    IF OLD.refund_authorized_at IS NOT NULL AND NEW.status='verified' THEN
        RAISE EXCEPTION 'Cancel the refund authorization before restoring this booking' USING ERRCODE='23514';
    END IF;
    RETURN NEW;
END $$;
DROP TRIGGER IF EXISTS trg_payments_qrph_refund_guard ON casanect.payments;
CREATE TRIGGER trg_payments_qrph_refund_guard BEFORE UPDATE ON casanect.payments
FOR EACH ROW EXECUTE FUNCTION casanect.int_trg_qrph_refund_guard();

CREATE OR REPLACE PROCEDURE casanect.sp_authorize_expired_qrph_refund(
    p_actor_id bigint, p_payment_id bigint, p_reason text
)
LANGUAGE plpgsql SECURITY DEFINER SET search_path=casanect,pg_temp AS $$
DECLARE
    v_reservation_id bigint;
    v_res reservations%ROWTYPE;
    v_payment payments%ROWTYPE;
    v_message text;
    v_can_restore boolean := false;
    v_date date := fn_business_date();
BEGIN
    PERFORM int_require_manager(p_actor_id);
    PERFORM int_set_actor(p_actor_id);
    IF NULLIF(btrim(p_reason),'') IS NULL OR length(btrim(p_reason))>500 THEN
        RAISE EXCEPTION 'Enter the reason for authorizing this refund' USING ERRCODE='23514';
    END IF;
    SELECT f.reservation_id INTO v_reservation_id FROM payments p
    JOIN folios f ON f.folio_id=p.folio_id WHERE p.payment_id=p_payment_id;
    IF NOT FOUND THEN RAISE EXCEPTION 'Payment not found' USING ERRCODE='23514'; END IF;
    v_res := int_lock_reservation(v_reservation_id);
    SELECT * INTO v_payment FROM payments WHERE payment_id=p_payment_id FOR UPDATE;
    IF v_res.status IS DISTINCT FROM 'Cancelled' OR v_res.cancellation_reason IS DISTINCT FROM 'Payment hold expired'
       OR v_payment.method IS DISTINCT FROM 'qrph' OR v_payment.status IS DISTINCT FROM 'cancelled'
       OR v_payment.status_reason IS DISTINCT FROM 'Payment hold expired'
       OR v_payment.late_qrph_reviewed_at IS NULL OR NULLIF(btrim(v_payment.proof_url),'') IS NULL THEN
        RAISE EXCEPTION 'Confirm the expired QRPh payment before recording a refund' USING ERRCODE='23514';
    END IF;
    IF v_payment.refund_authorized_at IS NOT NULL THEN
        RAISE EXCEPTION 'This refund is already authorized' USING ERRCODE='23514';
    END IF;
    PERFORM pg_advisory_xact_lock(hashtext('casanect.day_lock'),(v_date-DATE '2000-01-01')::integer);
    IF int_is_day_locked(v_date) THEN
        RAISE EXCEPTION 'Records for % are locked. A super admin override is required.',v_date USING ERRCODE='23514';
    END IF;
    BEGIN
        CALL sp_verify_payment(p_actor_id,p_payment_id,true,NULL);
        RAISE EXCEPTION USING ERRCODE='ZX001', MESSAGE='Restoration available';
    EXCEPTION
        WHEN SQLSTATE 'ZX001' THEN v_can_restore := true;
        WHEN check_violation THEN
            GET STACKED DIAGNOSTICS v_message=MESSAGE_TEXT;
            IF v_message NOT IN (
                'The original room is unavailable. Keep the booking cancelled and review the payment manually.',
                'The original room or reserved add-ons are unavailable. Keep the booking cancelled and review the payment manually.'
            ) THEN RAISE; END IF;
    END;
    IF v_can_restore THEN
        RAISE EXCEPTION 'The original room and add-ons are available. Restore the booking instead.' USING ERRCODE='23514';
    END IF;
    UPDATE payments SET refund_authorized_by=p_actor_id,refund_authorized_at=now(),
        refund_authorization_reason=btrim(p_reason),refund_authorization_cancel_reason=NULL
    WHERE payment_id=p_payment_id;
END $$;

CREATE OR REPLACE FUNCTION casanect.fn_get_payments_page(
    p_actor_id bigint,p_before_id bigint DEFAULT NULL,p_limit integer DEFAULT 51,
    p_reservation_id bigint DEFAULT NULL,p_payment_id bigint DEFAULT NULL
)
RETURNS TABLE(payment_id bigint,reservation_id bigint,booking_reference text,guest_name text,method text,
              amount numeric,amount_tendered numeric,change_given numeric,reference_number text,proof_url text,
              status text,status_reason text,recorded_at timestamptz,verified_at timestamptz,reservation_status text,
              hold_expires_at timestamptz,late_reviewed_at timestamptz,late_reviewer_name text,late_review_note text,
              refund_authorized_at timestamptz,refund_authorizer_name text,refund_authorization_reason text,
              refunded_at timestamptz,refunder_name text,refund_reference text,refund_reason text)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path=casanect,pg_temp AS $$
BEGIN
    PERFORM int_require_staff(p_actor_id);
    RETURN QUERY SELECT p.payment_id,f.reservation_id,r.booking_reference,g.first_name || ' ' || g.last_name,
        p.method,p.amount,p.amount_tendered,p.change_given,p.reference_number,p.proof_url,p.status,p.status_reason,
        p.recorded_at,p.verified_at,r.status,r.hold_expires_at,p.late_qrph_reviewed_at,
        NULLIF(concat_ws(' ',reviewer.first_name,reviewer.last_name),''),p.late_qrph_review_note,
        p.refund_authorized_at,NULLIF(concat_ws(' ',a.first_name,a.last_name),''),p.refund_authorization_reason,
        p.refunded_at,NULLIF(concat_ws(' ',b.first_name,b.last_name),''),p.refund_reference,p.refund_reason
    FROM payments p JOIN folios f ON f.folio_id=p.folio_id JOIN reservations r ON r.reservation_id=f.reservation_id
    JOIN guest_profiles g ON g.guest_id=r.guest_id LEFT JOIN users reviewer ON reviewer.user_id=p.late_qrph_reviewed_by
    LEFT JOIN users a ON a.user_id=p.refund_authorized_by LEFT JOIN users b ON b.user_id=p.refunded_by
    WHERE (p_reservation_id IS NULL OR f.reservation_id=p_reservation_id)
      AND (p_payment_id IS NULL OR p.payment_id=p_payment_id)
      AND (p_before_id IS NULL OR p.payment_id<p_before_id)
    ORDER BY p.payment_id DESC LIMIT LEAST(GREATEST(COALESCE(p_limit,51),1),101);
END $$;

CREATE OR REPLACE PROCEDURE casanect.sp_cancel_qrph_refund_authorization(
    p_actor_id bigint,p_payment_id bigint,p_reason text
)
LANGUAGE plpgsql SECURITY DEFINER SET search_path=casanect,pg_temp AS $$
DECLARE v_reservation_id bigint; v_payment payments%ROWTYPE;
BEGIN
    PERFORM int_require_manager(p_actor_id);
    PERFORM int_set_actor(p_actor_id);
    IF NULLIF(btrim(p_reason),'') IS NULL OR length(btrim(p_reason))>500 THEN
        RAISE EXCEPTION 'Enter a reason for cancelling the authorization' USING ERRCODE='23514';
    END IF;
    SELECT f.reservation_id INTO v_reservation_id FROM payments p JOIN folios f ON f.folio_id=p.folio_id WHERE p.payment_id=p_payment_id;
    IF NOT FOUND THEN RAISE EXCEPTION 'Payment not found' USING ERRCODE='23514'; END IF;
    PERFORM int_lock_reservation(v_reservation_id);
    SELECT * INTO v_payment FROM payments WHERE payment_id=p_payment_id FOR UPDATE;
    IF v_payment.status IS DISTINCT FROM 'cancelled' OR v_payment.refund_authorized_at IS NULL THEN
        RAISE EXCEPTION 'There is no pending refund authorization to cancel' USING ERRCODE='23514';
    END IF;
    UPDATE payments SET refund_authorized_by=NULL,refund_authorized_at=NULL,refund_authorization_reason=NULL,
        refund_authorization_cancel_reason=btrim(p_reason) WHERE payment_id=p_payment_id;
END $$;

CREATE OR REPLACE PROCEDURE casanect.sp_refund_expired_qrph_payment(
    p_actor_id bigint,p_payment_id bigint,p_reference text,p_reason text
)
LANGUAGE plpgsql SECURITY DEFINER SET search_path=casanect,pg_temp AS $$
DECLARE v_reservation_id bigint; v_res reservations%ROWTYPE; v_payment payments%ROWTYPE;
BEGIN
    PERFORM int_require_manager(p_actor_id);
    PERFORM int_set_actor(p_actor_id);
    IF NULLIF(btrim(p_reference),'') IS NULL OR length(btrim(p_reference))>100
       OR NULLIF(btrim(p_reason),'') IS NULL OR length(btrim(p_reason))>500 THEN
        RAISE EXCEPTION 'Enter the completed refund reference and reason' USING ERRCODE='23514';
    END IF;
    SELECT f.reservation_id INTO v_reservation_id FROM payments p JOIN folios f ON f.folio_id=p.folio_id WHERE p.payment_id=p_payment_id;
    IF NOT FOUND THEN RAISE EXCEPTION 'Payment not found' USING ERRCODE='23514'; END IF;
    v_res := int_lock_reservation(v_reservation_id);
    SELECT * INTO v_payment FROM payments WHERE payment_id=p_payment_id FOR UPDATE;
    IF v_res.status IS DISTINCT FROM 'Cancelled' OR v_payment.status IS DISTINCT FROM 'cancelled'
       OR v_payment.method IS DISTINCT FROM 'qrph' OR v_payment.refund_authorized_at IS NULL THEN
        RAISE EXCEPTION 'Authorize the expired QRPh refund before recording it' USING ERRCODE='23514';
    END IF;
    UPDATE payments SET status='refunded',verified_by=late_qrph_reviewed_by,verified_at=late_qrph_reviewed_at,
        refunded_by=p_actor_id,refunded_at=now(),refund_reference=btrim(p_reference),refund_reason=btrim(p_reason)
    WHERE payment_id=p_payment_id;
END $$;

CREATE OR REPLACE FUNCTION casanect.fn_get_payment_events(p_actor_id bigint,p_from date,p_to date)
RETURNS TABLE(event_type text,payment_id bigint,reservation_id bigint,booking_reference text,
              method text,amount numeric,occurred_at timestamptz,actor_name text,reference text)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path=casanect,pg_temp AS $$
BEGIN
    PERFORM int_require_staff(p_actor_id);
    IF p_from IS NULL OR p_to IS NULL OR p_from>p_to THEN
        RAISE EXCEPTION 'Choose a valid date range' USING ERRCODE='23514';
    END IF;
    IF EXISTS (
        SELECT 1 FROM payments p JOIN payments replacement
          ON replacement.folio_id=p.folio_id AND replacement.method=p.method
         AND replacement.status_reason='Replaces payment ' || p.payment_id::text
        WHERE p.status='refunded' AND p.refunded_at >= p_from::timestamp AT TIME ZONE 'Asia/Manila'
          AND p.refunded_at < (p_to+1)::timestamp AT TIME ZONE 'Asia/Manila'
        GROUP BY p.payment_id,p.amount
        HAVING count(*)>1 OR sum(replacement.amount)>p.amount
    ) THEN
        RAISE EXCEPTION 'A replacement payment requires manual accounting review' USING ERRCODE='23514';
    END IF;
    RETURN QUERY
    WITH events AS (
        SELECT 'payment'::text AS kind,p.payment_id,f.reservation_id,r.booking_reference,p.method,p.amount,
               COALESCE(p.late_qrph_reviewed_at,p.verified_at) AS happened_at,
               COALESCE(p.late_qrph_reviewed_by,p.verified_by) AS actor_id,p.reference_number AS ref
        FROM payments p JOIN folios f ON f.folio_id=p.folio_id JOIN reservations r ON r.reservation_id=f.reservation_id
        WHERE ((p.status IN ('verified','refunded') AND p.verified_at IS NOT NULL)
               OR (p.status='cancelled' AND p.late_qrph_reviewed_at IS NOT NULL))
          AND NOT EXISTS (SELECT 1 FROM payments parent WHERE parent.folio_id=p.folio_id AND parent.method=p.method
                          AND p.status_reason='Replaces payment ' || parent.payment_id::text)
        UNION ALL
        SELECT 'refund'::text,p.payment_id,f.reservation_id,r.booking_reference,p.method,
               p.amount-COALESCE(replacement.amount,0),p.refunded_at,p.refunded_by,p.refund_reference
        FROM payments p JOIN folios f ON f.folio_id=p.folio_id JOIN reservations r ON r.reservation_id=f.reservation_id
        LEFT JOIN LATERAL (SELECT child.amount FROM payments child
                           WHERE child.folio_id=p.folio_id AND child.method=p.method
                             AND child.status_reason='Replaces payment ' || p.payment_id::text LIMIT 1) replacement ON true
        WHERE p.status='refunded' AND p.refunded_at IS NOT NULL
    )
    SELECT e.kind,e.payment_id,e.reservation_id,e.booking_reference,e.method,e.amount,e.happened_at,
           NULLIF(concat_ws(' ',u.first_name,u.last_name),''),e.ref
    FROM events e LEFT JOIN users u ON u.user_id=e.actor_id
    WHERE e.happened_at >= p_from::timestamp AT TIME ZONE 'Asia/Manila'
      AND e.happened_at < (p_to+1)::timestamp AT TIME ZONE 'Asia/Manila'
    ORDER BY e.happened_at DESC,e.payment_id DESC,e.kind;
END $$;

CREATE OR REPLACE FUNCTION casanect.fn_get_daily_revenue(p_actor_id bigint,p_date date DEFAULT NULL)
RETURNS TABLE(business_date date,cash numeric,card numeric,debit numeric,qrph numeric,total numeric,payment_count bigint)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path=casanect,pg_temp AS $$
DECLARE v_date date := COALESCE(p_date,fn_business_date());
BEGIN
    PERFORM int_require_staff(p_actor_id);
    RETURN QUERY SELECT v_date,
        COALESCE(sum(e.amount) FILTER (WHERE e.method='cash'),0),
        COALESCE(sum(e.amount) FILTER (WHERE e.method='card'),0),
        COALESCE(sum(e.amount) FILTER (WHERE e.method='debit'),0),
        COALESCE(sum(e.amount) FILTER (WHERE e.method='qrph'),0),
        COALESCE(sum(e.amount),0),count(*)
    FROM fn_get_payment_events(p_actor_id,v_date,v_date) e WHERE e.event_type='payment';
END $$;

CREATE OR REPLACE FUNCTION casanect.fn_report_revenue(p_actor_id bigint,p_from date,p_to date)
RETURNS TABLE(business_date date,payment_count bigint,total numeric,running_total numeric)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path=casanect,pg_temp AS $$
BEGIN
    PERFORM int_require_manager(p_actor_id);
    RETURN QUERY
    SELECT d.day,d.n,d.amount,sum(d.amount) OVER (ORDER BY d.day)
    FROM (SELECT (e.occurred_at AT TIME ZONE 'Asia/Manila')::date AS day,count(*) AS n,sum(e.amount) AS amount
          FROM fn_get_payment_events(p_actor_id,p_from,p_to) e WHERE e.event_type='payment' GROUP BY 1) d
    ORDER BY d.day;
END $$;

CREATE OR REPLACE FUNCTION casanect.int_trg_financial_day_snapshot()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=casanect,pg_temp AS $$
DECLARE v_payments numeric; v_refunds numeric;
BEGIN
    IF NEW.created_by IS NULL THEN RAISE EXCEPTION 'A day lock requires an actor' USING ERRCODE='23514'; END IF;
    SELECT COALESCE(sum(e.amount) FILTER (WHERE e.event_type='payment'),0),
           COALESCE(sum(e.amount) FILTER (WHERE e.event_type='refund'),0)
    INTO v_payments,v_refunds FROM fn_get_payment_events(NEW.created_by,NEW.business_date,NEW.business_date) e;
    NEW.snapshot := COALESCE(NEW.snapshot,'{}'::jsonb) || jsonb_build_object(
        'confirmed_payments',v_payments,'completed_refunds',v_refunds,'net_received',v_payments-v_refunds
    );
    RETURN NEW;
END $$;
DROP TRIGGER IF EXISTS trg_cash_movements_financial_snapshot ON casanect.cash_movements;
CREATE TRIGGER trg_cash_movements_financial_snapshot BEFORE INSERT ON casanect.cash_movements
FOR EACH ROW WHEN (NEW.movement_type='day_lock') EXECUTE FUNCTION casanect.int_trg_financial_day_snapshot();

ALTER FUNCTION casanect.int_trg_qrph_refund_guard() OWNER TO casanect_dba;
ALTER FUNCTION casanect.int_trg_financial_day_snapshot() OWNER TO casanect_dba;
ALTER FUNCTION casanect.fn_get_payments_page(bigint,bigint,integer,bigint,bigint) OWNER TO casanect_dba;
ALTER PROCEDURE casanect.sp_authorize_expired_qrph_refund(bigint,bigint,text) OWNER TO casanect_dba;
ALTER PROCEDURE casanect.sp_cancel_qrph_refund_authorization(bigint,bigint,text) OWNER TO casanect_dba;
ALTER PROCEDURE casanect.sp_refund_expired_qrph_payment(bigint,bigint,text,text) OWNER TO casanect_dba;
ALTER FUNCTION casanect.fn_get_payment_events(bigint,date,date) OWNER TO casanect_dba;
ALTER FUNCTION casanect.fn_get_daily_revenue(bigint,date) OWNER TO casanect_dba;
ALTER FUNCTION casanect.fn_report_revenue(bigint,date,date) OWNER TO casanect_dba;
REVOKE ALL ON FUNCTION casanect.int_trg_qrph_refund_guard() FROM PUBLIC;
REVOKE ALL ON FUNCTION casanect.int_trg_financial_day_snapshot() FROM PUBLIC;
REVOKE ALL ON FUNCTION casanect.fn_get_payments_page(bigint,bigint,integer,bigint,bigint) FROM PUBLIC;
REVOKE ALL ON PROCEDURE casanect.sp_authorize_expired_qrph_refund(bigint,bigint,text) FROM PUBLIC;
REVOKE ALL ON PROCEDURE casanect.sp_cancel_qrph_refund_authorization(bigint,bigint,text) FROM PUBLIC;
REVOKE ALL ON PROCEDURE casanect.sp_refund_expired_qrph_payment(bigint,bigint,text,text) FROM PUBLIC;
REVOKE ALL ON FUNCTION casanect.fn_get_payment_events(bigint,date,date) FROM PUBLIC;
GRANT EXECUTE ON PROCEDURE casanect.sp_authorize_expired_qrph_refund(bigint,bigint,text) TO casanect_manager,casanect_owner,casanect_super_admin;
GRANT EXECUTE ON PROCEDURE casanect.sp_cancel_qrph_refund_authorization(bigint,bigint,text) TO casanect_manager,casanect_owner,casanect_super_admin;
GRANT EXECUTE ON PROCEDURE casanect.sp_refund_expired_qrph_payment(bigint,bigint,text,text) TO casanect_manager,casanect_owner,casanect_super_admin;
GRANT EXECUTE ON FUNCTION casanect.fn_get_payment_events(bigint,date,date) TO casanect_staff,casanect_manager,casanect_owner,casanect_super_admin;
GRANT EXECUTE ON FUNCTION casanect.fn_get_payments_page(bigint,bigint,integer,bigint,bigint) TO casanect_staff,casanect_manager,casanect_owner,casanect_super_admin;

COMMIT;
