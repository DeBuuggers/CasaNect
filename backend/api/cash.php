<?php

declare(strict_types=1);
require_once __DIR__ . '/../helpers/api.php';
require_once __DIR__ . '/../helpers/image_upload.php';
api_start();
$actor = api_actor(['staff', 'manager', 'owner', 'super_admin']);
$storedPath = null;
try {
    $action = $_GET['action'] ?? $_POST['action'] ?? 'list';
    if ($_SERVER['REQUEST_METHOD'] === 'GET' && $action === 'payment_events') {
        $from = api_date($_GET['from'] ?? null);
        $to = api_date($_GET['to'] ?? null);
        $start = new DateTimeImmutable($from);
        $end = new DateTimeImmutable($to);
        if ($start > $end || $start->diff($end)->days > 365) throw new InvalidArgumentException('Choose a date range of up to 366 days.');
        $report = with_database_role($actor['role_name'], function (PDO $db) use ($actor, $from, $to) {
            $stmt = $db->prepare("WITH events AS MATERIALIZED (SELECT * FROM casanect.fn_get_payment_events(CAST(? AS bigint),CAST(? AS date),CAST(? AS date))) SELECT COALESCE(json_agg(events ORDER BY occurred_at DESC,payment_id DESC,event_type),'[]'::json) AS events,COALESCE(sum(amount) FILTER (WHERE event_type='payment'),0) AS payments_total,COALESCE(sum(amount) FILTER (WHERE event_type='refund'),0) AS refunds_total,COALESCE(sum(CASE WHEN event_type='payment' THEN amount ELSE -amount END),0) AS net_received FROM events");
            $stmt->execute([$actor['user_id'], $from, $to]);
            $row = $stmt->fetch(PDO::FETCH_ASSOC);
            $row['events'] = json_decode($row['events'], true);
            return $row;
        });
        api_response(200, $report);
    }
    if ($_SERVER['REQUEST_METHOD'] === 'GET' && $action === 'hourly_extensions') {
        $before = ($_GET['before_id'] ?? '') === '' ? null : api_id($_GET['before_id']);
        $rows = with_database_role($actor['role_name'], function (PDO $db) use ($actor, $before) {
            $stmt = $db->prepare('SELECT * FROM casanect.fn_get_hour_extension_charges(CAST(? AS bigint),CAST(? AS bigint),50)');
            $stmt->execute([$actor['user_id'], $before]);
            return $stmt->fetchAll(PDO::FETCH_ASSOC);
        });
        api_response(200, ['extensions' => $rows, 'next_before_id' => count($rows) === 50 ? end($rows)['folio_item_id'] : null]);
    }
    if ($_SERVER['REQUEST_METHOD'] === 'GET' && $action === 'receipt') {
        $id = api_id($_GET['movement_id'] ?? null);
        $filename = with_database_role($actor['role_name'], function (PDO $db) use ($actor, $id) {
            $stmt = $db->prepare('SELECT casanect.fn_get_expense_receipt_path(CAST(? AS bigint),CAST(? AS bigint))');
            $stmt->execute([$actor['user_id'], $id]);
            return $stmt->fetchColumn();
        });
        if (!is_string($filename) || !preg_match('/^[a-f0-9]{32}\.(jpg|png|webp)$/D', $filename, $matches)) api_response(404, ['message' => 'Receipt not found.']);
        $path = __DIR__ . '/../uploads/expenses/' . $filename;
        if (!is_file($path)) api_response(404, ['message' => 'Receipt not found.']);
        header('Content-Type: ' . ['jpg' => 'image/jpeg', 'png' => 'image/png', 'webp' => 'image/webp'][$matches[1]]);
        header('X-Content-Type-Options: nosniff');
        header('Content-Disposition: inline; filename="expense-receipt.' . $matches[1] . '"');
        readfile($path);
        exit;
    }
    if ($_SERVER['REQUEST_METHOD'] === 'GET' && $action === 'list') {
        $data = with_database_role($actor['role_name'], function (PDO $db) use ($actor) {
            $stmt = $db->prepare('SELECT casanect.fn_get_my_cash_shift(CAST(? AS bigint)),casanect.fn_business_date()');
            $stmt->execute([$actor['user_id']]);
            $info = $stmt->fetch(PDO::FETCH_NUM);
            $db->exec('RESET ROLE');
            $stmt = $db->prepare("SELECT s.shift_id, u.first_name || ' ' || u.last_name AS cashier_name, s.business_date, s.opened_at, s.opening_cash, s.closed_at, s.closing_cash, s.expected_closing_cash, s.discrepancy_amount, s.discrepancy_reason, s.status, s.reviewed_at, s.review_notes, casanect.int_is_day_locked(s.business_date) AS is_day_locked FROM casanect.cash_shifts s JOIN casanect.users u ON u.user_id = s.user_id WHERE (CAST(? AS boolean) = false OR s.user_id = CAST(? AS bigint)) ORDER BY COALESCE(s.reviewed_at, s.closed_at, s.opened_at) DESC, s.shift_id DESC");
            $stmt->execute([$actor['role_name'] === 'staff' ? 'true' : 'false', $actor['user_id']]);
            $shifts = $stmt->fetchAll(PDO::FETCH_ASSOC);
            $stmt = $db->prepare('SELECT m.* FROM casanect.cash_movements m WHERE (CAST(? AS boolean) = false OR EXISTS (SELECT 1 FROM casanect.cash_shifts s WHERE s.shift_id = m.shift_id AND s.user_id = CAST(? AS bigint))) ORDER BY m.movement_id DESC');
            $stmt->execute([$actor['role_name'] === 'staff' ? 'true' : 'false', $actor['user_id']]);
            $movements = $stmt->fetchAll(PDO::FETCH_ASSOC);
            $db->exec('SET LOCAL ROLE casanect_' . $actor['role_name']);
            foreach ($movements as &$movement) {
                $movement['has_receipt'] = !empty($movement['receipt_photo_url']);
                unset($movement['receipt_photo_url']);
            }
            unset($movement);
            return ['my_shift' => json_decode((string)$info[0], true), 'business_date' => $info[1], 'shifts' => $shifts, 'movements' => $movements];
        });
        $data['can_manage'] = in_array($actor['role_name'], ['manager', 'owner', 'super_admin'], true);
        $data['can_audit'] = in_array($actor['role_name'], ['owner', 'super_admin'], true);
        $data['can_override'] = $actor['role_name'] === 'super_admin';
        api_response(200, $data);
    }
    if ($_SERVER['REQUEST_METHOD'] === 'GET' && $action === 'audit') {
        if (!in_array($actor['role_name'], ['owner', 'super_admin'], true)) api_response(403, ['message' => 'Owner access is required.']);
        $before = ($_GET['before_id'] ?? '') === '' ? null : api_id($_GET['before_id']);
        $table = api_string($_GET['table'] ?? '', 'table', 100, false);
        $rows = with_database_role($actor['role_name'], function (PDO $db) use ($actor, $before, $table) {
            $stmt = $db->prepare('SELECT * FROM casanect.fn_get_audit_logs(CAST(? AS bigint),CAST(? AS text),NULL::text,NULL::bigint,CAST(? AS bigint),11)');
            $stmt->execute([$actor['user_id'], $table, $before]);
            return $stmt->fetchAll(PDO::FETCH_ASSOC);
        });
        $hasMore = count($rows) > 10;
        if ($hasMore) array_pop($rows);
        api_response(200, ['logs' => $rows, 'next_before_id' => $hasMore ? end($rows)['audit_id'] : null]);
    }
    if ($_SERVER['REQUEST_METHOD'] !== 'POST') api_response(405, ['message' => 'Method not allowed.']);
    api_csrf();
    if ($action === 'open' || $action === 'close') {
        $amount = api_money($_POST['amount'] ?? null);
        $reason = api_string($_POST['reason'] ?? '', 'discrepancy reason', 500, false);
        with_database_role($actor['role_name'], function (PDO $db) use ($actor, $action, $amount, $reason): void {
            if ($action === 'open') {
                $stmt = $db->prepare('CALL casanect.sp_open_cash_shift(CAST(? AS bigint),CAST(? AS numeric),NULL::bigint)');
                $stmt->execute([$actor['user_id'], $amount]);
            } else {
                $stmt = $db->prepare('CALL casanect.sp_close_cash_shift(CAST(? AS bigint),CAST(? AS numeric),CAST(? AS text))');
                $stmt->execute([$actor['user_id'], $amount, $reason]);
            }
        });
        api_response(200, ['message' => $action === 'open' ? 'Cash shift opened.' : 'Cash shift closed.']);
    }
    if ($action === 'expense') {
        $category = api_string($_POST['category'] ?? '', 'category', 100);
        $amount = api_money($_POST['amount'] ?? null);
        $description = api_string($_POST['description'] ?? '', 'description', 1000, false);
        $file = $_FILES['receipt'] ?? null;
        $ext = image_upload_extension($file);
        $upload = image_upload_store($file, 'expenses', $ext);
        $filename = $upload['filename'];
        $storedPath = $upload['path'];
        with_database_role($actor['role_name'], function (PDO $db) use ($actor, $category, $amount, $description, $filename): void {
            $stmt = $db->prepare('CALL casanect.sp_submit_expense_checked(CAST(? AS bigint),CAST(? AS text),CAST(? AS numeric),CAST(? AS text),CAST(? AS text),NULL::bigint)');
            $stmt->execute([$actor['user_id'], $category, $amount, $description, $filename]);
        });
        api_response(201, ['message' => 'Expense submitted for review.']);
    }
    if (!in_array($actor['role_name'], ['manager', 'owner', 'super_admin'], true)) api_response(403, ['message' => 'Manager access is required.']);
    if ($action === 'review_shift') {
        $id = api_id($_POST['shift_id'] ?? null);
        $notes = api_string($_POST['notes'] ?? '', 'review notes', 500, false);
        with_database_role($actor['role_name'], function (PDO $db) use ($actor, $id, $notes): void {
            $stmt = $db->prepare('CALL casanect.sp_review_cash_shift(CAST(? AS bigint),CAST(? AS bigint),CAST(? AS text))');
            $stmt->execute([$actor['user_id'], $id, $notes]);
        });
        api_response(200, ['message' => 'Cash shift reviewed.']);
    }
    if ($action === 'review_expense' || $action === 'override_review_expense') {
        $id = api_id($_POST['movement_id'] ?? null);
        $approve = api_bool($_POST['approve'] ?? null);
        $reason = api_string($_POST['reason'] ?? '', 'review reason', 500, !$approve);
        if ($action === 'override_review_expense' && $actor['role_name'] !== 'super_admin') api_response(403, ['message' => 'Super admin access is required.']);
        $date = $action === 'override_review_expense' ? api_date($_POST['business_date'] ?? null) : null;
        $override = $action === 'override_review_expense' ? api_string($_POST['override_reason'] ?? '', 'override reason', 500) : null;
        with_database_role($actor['role_name'], function (PDO $db) use ($actor, $action, $id, $approve, $reason, $date, $override): void {
            if ($action === 'override_review_expense') {
                $stmt = $db->prepare('CALL casanect.sp_review_locked_expense(CAST(? AS bigint),CAST(? AS date),CAST(? AS bigint),CAST(? AS boolean),CAST(? AS text),CAST(? AS text))');
                $stmt->execute([$actor['user_id'], $date, $id, $approve ? 'true' : 'false', $reason, $override]);
            } else {
                $stmt = $db->prepare('CALL casanect.sp_review_expense(CAST(? AS bigint),CAST(? AS bigint),CAST(? AS boolean),CAST(? AS text))');
                $stmt->execute([$actor['user_id'], $id, $approve ? 'true' : 'false', $reason]);
            }
        });
        api_response(200, ['message' => 'Expense reviewed.']);
    }
    if ($action === 'lock' || $action === 'override') {
        $date = api_date($_POST['business_date'] ?? null);
        if ($action === 'override' && $actor['role_name'] !== 'super_admin') api_response(403, ['message' => 'Super admin access is required.']);
        $reason = $action === 'override' ? api_string($_POST['reason'] ?? '', 'override reason', 500) : null;
        with_database_role($actor['role_name'], function (PDO $db) use ($actor, $date, $action, $reason): void {
            $stmt = $db->prepare('SELECT CAST(? AS date)<=casanect.fn_business_date()');
            $stmt->execute([$date]);
            if (!$stmt->fetchColumn()) throw new InvalidArgumentException('Cannot lock a future business date.');
            if ($action === 'lock') {
                $stmt = $db->prepare('CALL casanect.sp_lock_daily_records_checked(CAST(? AS bigint),CAST(? AS date))');
                $stmt->execute([$actor['user_id'], $date]);
            } else {
                $stmt = $db->prepare('CALL casanect.sp_begin_lock_override_checked(CAST(? AS bigint),CAST(? AS date),CAST(? AS text))');
                $stmt->execute([$actor['user_id'], $date, $reason]);
            }
        });
        api_response(200, ['message' => $action === 'lock' ? 'Daily records locked.' : 'Override started. Lock the day again after corrections.']);
    }
    api_response(400, ['message' => 'Invalid request.']);
} catch (Throwable $error) {
    if ($storedPath && is_file($storedPath)) unlink($storedPath);
    api_error($error);
}
