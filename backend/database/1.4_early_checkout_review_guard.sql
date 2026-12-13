BEGIN;

CREATE OR REPLACE FUNCTION casanect.int_trg_early_checkout_review_guard()
RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = casanect, pg_temp AS $$
DECLARE
    v_status text;
    v_review text;
BEGIN
    IF TG_TABLE_NAME = 'reservations' THEN
        v_status := OLD.status;
        v_review := OLD.early_checkout_status;
    ELSE
        SELECT r.status, r.early_checkout_status INTO v_status, v_review
        FROM reservations r WHERE r.reservation_id = NEW.reservation_id;
    END IF;

    IF v_status = 'To Be Reviewed' AND v_review IS DISTINCT FROM 'approved' THEN
        RAISE EXCEPTION 'Approve the early checkout request before inspection or checkout' USING ERRCODE = '23514';
    END IF;
    RETURN NEW;
END $$;

ALTER FUNCTION casanect.int_trg_early_checkout_review_guard() OWNER TO casanect_dba;
REVOKE ALL ON FUNCTION casanect.int_trg_early_checkout_review_guard() FROM PUBLIC;

DROP TRIGGER IF EXISTS trg_early_checkout_review_guard ON casanect.reservations;
CREATE TRIGGER trg_early_checkout_review_guard
    BEFORE UPDATE OF status ON casanect.reservations
    FOR EACH ROW WHEN (NEW.status = 'Completed')
    EXECUTE FUNCTION casanect.int_trg_early_checkout_review_guard();

DROP TRIGGER IF EXISTS trg_early_checkout_inspection_guard ON casanect.checkout_inspections;
CREATE TRIGGER trg_early_checkout_inspection_guard
    BEFORE INSERT ON casanect.checkout_inspections
    FOR EACH ROW EXECUTE FUNCTION casanect.int_trg_early_checkout_review_guard();

COMMIT;
