BEGIN;

ALTER TABLE casanect.payments ADD COLUMN IF NOT EXISTS late_qrph_reviewed_by bigint REFERENCES casanect.users(user_id);
ALTER TABLE casanect.payments ADD COLUMN IF NOT EXISTS late_qrph_reviewed_at timestamptz;
ALTER TABLE casanect.payments ADD COLUMN IF NOT EXISTS late_qrph_review_note text;
CREATE UNIQUE INDEX IF NOT EXISTS uq_payments_qrph_confirmed_ref ON casanect.payments (lower(reference_number))
WHERE method='qrph' AND (status IN ('pending','verified') OR late_qrph_reviewed_at IS NOT NULL);

DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid='casanect.payments'::regclass AND conname='ck_payments_late_qrph_review') THEN
        ALTER TABLE casanect.payments ADD CONSTRAINT ck_payments_late_qrph_review CHECK (
            (late_qrph_reviewed_by IS NULL AND late_qrph_reviewed_at IS NULL AND late_qrph_review_note IS NULL)
            OR (method='qrph' AND late_qrph_reviewed_by IS NOT NULL AND late_qrph_reviewed_at IS NOT NULL
                AND NULLIF(btrim(late_qrph_review_note), '') IS NOT NULL)
        );
    END IF;
END $$;

CREATE OR REPLACE FUNCTION casanect.int_trg_payment_guard()
RETURNS trigger LANGUAGE plpgsql SET search_path = casanect, pg_temp AS $$
BEGIN
    IF (NEW.folio_id, NEW.method, NEW.amount, NEW.amount_tendered, NEW.reference_number, NEW.proof_url,
        NEW.shift_id, NEW.recorded_by, NEW.recorded_at)
       IS DISTINCT FROM
       (OLD.folio_id, OLD.method, OLD.amount, OLD.amount_tendered, OLD.reference_number, OLD.proof_url,
        OLD.shift_id, OLD.recorded_by, OLD.recorded_at) THEN
        RAISE EXCEPTION 'Payment details cannot be edited';
    END IF;
    IF OLD.status IN ('rejected','refunded') THEN
        RAISE EXCEPTION 'A % payment cannot be modified', OLD.status;
    END IF;
    IF OLD.status='verified' AND
       (NEW.verified_by, NEW.verified_at) IS DISTINCT FROM (OLD.verified_by, OLD.verified_at) THEN
        RAISE EXCEPTION 'Verification audit details cannot be modified';
    END IF;
    IF NEW.status<>OLD.status AND NOT (
        (OLD.status='pending' AND NEW.status IN ('verified','rejected','cancelled'))
        OR (OLD.status='pending' AND NEW.status='refunded' AND OLD.method='qrph')
        OR (OLD.status='verified' AND NEW.status='refunded')
        OR (OLD.status='cancelled' AND NEW.status IN ('verified','refunded') AND OLD.method='qrph')
        OR (OLD.status='cancelled' AND NEW.status='rejected' AND OLD.method='qrph'
            AND OLD.status_reason='Payment hold expired' AND OLD.late_qrph_reviewed_at IS NULL)
    ) THEN
        RAISE EXCEPTION 'A payment cannot move from % to %', OLD.status, NEW.status;
    END IF;
    RETURN NEW;
END $$;

CREATE OR REPLACE FUNCTION casanect.int_trg_late_qrph_review_guard()
RETURNS trigger LANGUAGE plpgsql SET search_path = casanect, pg_temp AS $$
BEGIN
    IF OLD.late_qrph_reviewed_at IS NOT NULL AND
       (NEW.late_qrph_reviewed_by, NEW.late_qrph_reviewed_at, NEW.late_qrph_review_note)
       IS DISTINCT FROM (OLD.late_qrph_reviewed_by, OLD.late_qrph_reviewed_at, OLD.late_qrph_review_note) THEN
        RAISE EXCEPTION 'The QRPh review cannot be changed' USING ERRCODE='23514';
    END IF;
    IF OLD.late_qrph_reviewed_at IS NOT NULL AND NEW.status='rejected' THEN
        RAISE EXCEPTION 'The payment was confirmed as received; review its refund instead' USING ERRCODE='23514';
    END IF;
    RETURN NEW;
END $$;

DROP TRIGGER IF EXISTS trg_payments_late_qrph_review_guard ON casanect.payments;
CREATE TRIGGER trg_payments_late_qrph_review_guard BEFORE UPDATE ON casanect.payments
FOR EACH ROW EXECUTE FUNCTION casanect.int_trg_late_qrph_review_guard();

CREATE OR REPLACE FUNCTION casanect.int_trg_day_lock()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = casanect, pg_temp AS $$
DECLARE
    v_date date;
    v_financial_entry boolean;
BEGIN
    IF TG_TABLE_NAME='payments' THEN
        IF NEW.method='cash' THEN
            v_financial_entry := NEW.status NOT IN ('cancelled','rejected');
        ELSIF TG_OP='INSERT' THEN
            v_financial_entry := NEW.status IN ('verified','refunded');
        ELSE
            v_financial_entry := (NEW.status IN ('verified','refunded') AND NEW.status IS DISTINCT FROM OLD.status)
                OR (OLD.late_qrph_reviewed_at IS NULL AND NEW.late_qrph_reviewed_at IS NOT NULL);
        END IF;
        IF NOT v_financial_entry THEN RETURN NEW; END IF;
        v_date := fn_business_date();
    ELSIF TG_TABLE_NAME='cash_movements' THEN
        IF NEW.movement_type IN ('day_lock','lock_override') THEN RETURN NEW; END IF;
        v_date := NEW.business_date;
    ELSE
        IF TG_OP='UPDATE' AND NEW.status='reviewed' AND OLD.status='closed' THEN RETURN NEW; END IF;
        v_date := NEW.business_date;
    END IF;
    PERFORM pg_advisory_xact_lock(hashtext('casanect.day_lock'), (v_date-DATE '2000-01-01')::integer);
    IF int_is_day_locked(v_date) THEN
        RAISE EXCEPTION 'Records for % are locked. A super admin override is required.', v_date USING ERRCODE='23514';
    END IF;
    RETURN NEW;
END $$;

DROP TRIGGER IF EXISTS trg_payments_noncash_day_lock ON casanect.payments;

CREATE OR REPLACE FUNCTION casanect.fn_get_late_qrph_reviews(p_actor_id bigint, p_reservation_id bigint DEFAULT NULL)
RETURNS TABLE(payment_id bigint, reviewed_at timestamptz, reviewer_name text, review_note text)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = casanect, pg_temp AS $$
BEGIN
    PERFORM int_require_staff(p_actor_id);
    RETURN QUERY
    SELECT p.payment_id, p.late_qrph_reviewed_at, concat_ws(' ', u.first_name, u.last_name), p.late_qrph_review_note
    FROM payments p JOIN folios f ON f.folio_id=p.folio_id
    LEFT JOIN users u ON u.user_id=p.late_qrph_reviewed_by
    WHERE p.method='qrph' AND p.late_qrph_reviewed_at IS NOT NULL
      AND (p_reservation_id IS NULL OR f.reservation_id=p_reservation_id);
END $$;

CREATE OR REPLACE PROCEDURE casanect.sp_review_expired_qrph_payment(p_actor_id bigint, p_payment_id bigint, p_note text)
LANGUAGE plpgsql SECURITY DEFINER SET search_path = casanect, pg_temp AS $$
DECLARE
    v_reservation_id bigint;
    v_res reservations%ROWTYPE;
    v_payment payments%ROWTYPE;
BEGIN
    PERFORM int_require_staff(p_actor_id);
    PERFORM int_set_actor(p_actor_id);
    IF NULLIF(btrim(p_note), '') IS NULL OR length(p_note)>500 THEN
        RAISE EXCEPTION 'Explain how the QRPh payment was confirmed' USING ERRCODE='23514';
    END IF;
    SELECT f.reservation_id INTO v_reservation_id
    FROM payments p JOIN folios f ON f.folio_id=p.folio_id WHERE p.payment_id=p_payment_id;
    IF NOT FOUND THEN RAISE EXCEPTION 'Payment not found' USING ERRCODE='23514'; END IF;
    v_res := int_lock_reservation(v_reservation_id);
    SELECT * INTO v_payment FROM payments WHERE payment_id=p_payment_id FOR UPDATE;
    IF v_res.status IS DISTINCT FROM 'Cancelled' OR v_res.cancellation_reason IS DISTINCT FROM 'Payment hold expired'
       OR v_payment.method IS DISTINCT FROM 'qrph' OR v_payment.status IS DISTINCT FROM 'cancelled'
       OR v_payment.status_reason IS DISTINCT FROM 'Payment hold expired' OR NULLIF(btrim(v_payment.proof_url), '') IS NULL THEN
        RAISE EXCEPTION 'Only expired QRPh proofs can be reviewed here' USING ERRCODE='23514';
    END IF;
    IF v_payment.late_qrph_reviewed_at IS NOT NULL THEN
        RAISE EXCEPTION 'This payment has already been reviewed' USING ERRCODE='23514';
    END IF;
    UPDATE payments SET late_qrph_reviewed_by=p_actor_id, late_qrph_reviewed_at=now(), late_qrph_review_note=btrim(p_note)
    WHERE payment_id=p_payment_id;
END $$;

ALTER FUNCTION casanect.int_trg_late_qrph_review_guard() OWNER TO casanect_dba;
ALTER FUNCTION casanect.int_trg_payment_guard() OWNER TO casanect_dba;
ALTER FUNCTION casanect.int_trg_day_lock() OWNER TO casanect_dba;
ALTER FUNCTION casanect.fn_get_late_qrph_reviews(bigint,bigint) OWNER TO casanect_dba;
ALTER PROCEDURE casanect.sp_review_expired_qrph_payment(bigint,bigint,text) OWNER TO casanect_dba;
REVOKE ALL ON FUNCTION casanect.int_trg_payment_guard() FROM PUBLIC;
REVOKE ALL ON FUNCTION casanect.int_trg_late_qrph_review_guard() FROM PUBLIC;
REVOKE ALL ON FUNCTION casanect.int_trg_day_lock() FROM PUBLIC;
REVOKE ALL ON FUNCTION casanect.fn_get_late_qrph_reviews(bigint,bigint) FROM PUBLIC;
REVOKE ALL ON PROCEDURE casanect.sp_review_expired_qrph_payment(bigint,bigint,text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION casanect.fn_get_late_qrph_reviews(bigint,bigint) TO casanect_staff,casanect_manager,casanect_owner,casanect_super_admin;
GRANT EXECUTE ON PROCEDURE casanect.sp_review_expired_qrph_payment(bigint,bigint,text) TO casanect_staff,casanect_manager,casanect_owner,casanect_super_admin;

COMMIT;
