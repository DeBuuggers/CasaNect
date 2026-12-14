<?php

declare(strict_types=1);
require_once __DIR__ . '/../config/connect.php';
require_once __DIR__ . '/../helpers/session.php';
require_once __DIR__ . '/../helpers/image_upload.php';
start_app_session();
header('Cache-Control: no-store');

function payment_response(int $status, array $data): void
{
    http_response_code($status);
    header('Content-Type: application/json; charset=utf-8');
    echo json_encode($data);
    exit;
}

function payment_id($value): int
{
    $id = filter_var($value, FILTER_VALIDATE_INT);
    if (!$id || $id < 1) throw new InvalidArgumentException('Invalid booking or payment.');
    return $id;
}

function payment_amount($value, string $label): string
{
    if (!is_string($value) || !preg_match('/^\d{1,9}(?:\.\d{1,2})?$/D', $value)) throw new InvalidArgumentException('Enter a valid ' . $label . '.');
    return $value;
}

function staff_payments(PDO $db, int $actor, ?int $reservation, ?int $payment = null, ?int $before = null): array
{
    $stmt = $db->prepare('SELECT * FROM casanect.fn_get_payments_page(CAST(? AS bigint),CAST(? AS bigint),51,CAST(? AS bigint),CAST(? AS bigint))');
    $stmt->execute([$actor, $before, $reservation, $payment]);
    return $stmt->fetchAll(PDO::FETCH_ASSOC);
}

$user = $_SESSION['user'] ?? null;
if (!is_array($user) || !isset($user['user_id'], $user['role_name'])) payment_response(401, ['message' => 'Please log in first.']);
$action = $_GET['action'] ?? $_POST['action'] ?? '';
$staff = in_array($user['role_name'], ['staff', 'manager', 'owner', 'super_admin'], true);
$storedPath = null;
try {
    if ($_SERVER['REQUEST_METHOD'] === 'GET' && $action === 'list' && $staff) {
        $before = ($_GET['before_id'] ?? '') === '' ? null : payment_id($_GET['before_id']);
        $payment = ($_GET['payment_id'] ?? '') === '' ? null : payment_id($_GET['payment_id']);
        if ($payment !== null && $before !== null) throw new InvalidArgumentException('Choose a payment or a page, not both.');
        $rows = with_database_role($user['role_name'], fn(PDO $db) => staff_payments($db, (int) $user['user_id'], null, $payment, $before));
        $hasMore = count($rows) > 50;
        if ($hasMore) array_pop($rows);
        foreach ($rows as &$row) {
            $row['has_proof'] = !empty($row['proof_url']);
            if ($row['method'] === 'qrph' && preg_match('/^SCREENSHOT-[a-f0-9]{32}$/D', (string) $row['reference_number'])) $row['reference_number'] = 'Not provided';
            unset($row['proof_url']);
        }
        unset($row);
        payment_response(200, ['payments' => $rows, 'next_before_id' => $hasMore ? end($rows)['payment_id'] : null, 'can_manage_refunds' => in_array($user['role_name'], ['manager','owner','super_admin'], true)]);
    }
    if ($_SERVER['REQUEST_METHOD'] === 'GET' && $action === 'proof' && $staff) {
        $reservation = payment_id($_GET['reservation_id'] ?? null);
        $payment = payment_id($_GET['payment_id'] ?? null);
        $rows = with_database_role($user['role_name'], fn(PDO $db) => staff_payments($db, (int) $user['user_id'], $reservation, $payment));
        $filename = null;
        foreach ($rows as $row) if ((int) $row['payment_id'] === $payment) $filename = $row['proof_url'];
        if (!is_string($filename) || !preg_match('/^[A-Za-z0-9_-]+-[a-f0-9]{32}\.(jpg|png|webp)$/D', $filename, $matches)) payment_response(404, ['message' => 'Proof not found.']);
        $path = __DIR__ . '/../uploads/qrph/' . $filename;
        if (!is_file($path)) payment_response(404, ['message' => 'Proof not found.']);
        header('Content-Type: ' . ['jpg' => 'image/jpeg', 'png' => 'image/png', 'webp' => 'image/webp'][$matches[1]]);
        header('X-Content-Type-Options: nosniff');
        header('Content-Disposition: inline; filename="payment-proof.' . $matches[1] . '"');
        readfile($path);
        exit;
    }
    if ($_SERVER['REQUEST_METHOD'] !== 'POST') payment_response(403, ['message' => 'You cannot perform this action.']);
    if (!isset($_POST['csrf'], $_SESSION['csrf']) || !is_string($_POST['csrf']) || !hash_equals($_SESSION['csrf'], $_POST['csrf'])) payment_response(403, ['message' => 'Your session expired. Refresh the page and try again.']);
    if ($action === 'refund_unavailable_room' && $staff) {
        if (!in_array($user['role_name'], ['manager', 'owner', 'super_admin'], true)) payment_response(403, ['message' => 'Manager access is required.']);
        $reservation = payment_id($_POST['reservation_id'] ?? null);
        $payment = payment_id($_POST['payment_id'] ?? null);
        with_database_role($user['role_name'], function (PDO $db) use ($user, $reservation, $payment): void {
            $db->query('SELECT pg_advisory_xact_lock(1512419201)');
            $stmt = $db->prepare('SELECT casanect.fn_get_reservation_detail(CAST(? AS bigint), CAST(? AS bigint))');
            $stmt->execute([$user['user_id'], $reservation]);
            $booking = json_decode((string) $stmt->fetchColumn(), true);
            if (!$booking || !in_array($booking['status'] ?? '', ['Pending', 'Confirmed'], true) || empty($booking['scheduled_end']) || new DateTimeImmutable($booking['scheduled_end']) <= new DateTimeImmutable('now')) throw new DomainException('This reservation is not eligible for this refund.');
            $stmt = $db->prepare('SELECT room_number, status, is_active FROM casanect.fn_get_rooms(CAST(? AS bigint), false) WHERE room_number = CAST(? AS text)');
            $stmt->execute([$user['user_id'], $booking['room_number']]);
            $room = $stmt->fetch(PDO::FETCH_ASSOC);
            $active = $room && in_array($room['is_active'], [true, 1, '1', 't', 'true'], true);
            $resolvingRoomIssue = ($_POST['room_issue'] ?? '') === 'true';
            if (!$room || ($active && $room['status'] !== 'Out of Service' && !$resolvingRoomIssue)) throw new DomainException('The reserved room is currently active and in service.');
            $eligible = false;
            foreach (staff_payments($db, (int) $user['user_id'], $reservation, $payment) as $item) if ((int) $item['payment_id'] === $payment && $item['status'] === 'verified') $eligible = true;
            if (!$eligible) throw new DomainException('Only a verified payment for this reservation can be refunded.');
            $stmt = $db->prepare('CALL casanect.sp_refund_payment(CAST(? AS bigint), CAST(? AS bigint), CAST(? AS text))');
            $stmt->execute([$user['user_id'], $payment, 'Room unavailable']);
        });
        payment_response(200, ['message' => 'Completed refund recorded. The reservation must be handled separately.']);
    }
    if ($action === 'record' && $staff) {
        $reservation = payment_id($_POST['reservation_id'] ?? null);
        $method = $_POST['method'] ?? '';
        if (!in_array($method, ['cash', 'card', 'debit'], true)) throw new InvalidArgumentException('Choose cash, credit card or debit.');
        $amount = payment_amount($_POST['amount'] ?? null, 'payment amount');
        $tendered = $method === 'cash' ? payment_amount($_POST['amount_tendered'] ?? null, 'cash received') : null;
        $reference = $_POST['reference_number'] ?? '';
        if (!is_string($reference) || mb_strlen(trim($reference)) > 100) throw new InvalidArgumentException('Enter a valid reference number.');
        $result = with_database_role($user['role_name'], function (PDO $db) use ($user, $reservation, $method, $amount, $tendered, $reference) {
            $stmt = $db->prepare('CALL casanect.sp_record_desk_payment_checked(CAST(? AS bigint),CAST(? AS bigint),CAST(? AS text),CAST(? AS numeric),CAST(? AS numeric),CAST(? AS text),NULL::bigint)');
            $stmt->execute([$user['user_id'], $reservation, $method, $amount, $tendered, trim($reference) ?: null]);
            return $stmt->fetch(PDO::FETCH_ASSOC);
        });
        payment_response(201, ['message' => 'Payment recorded and awaiting verification.', 'payment_id' => $result['p_payment_id']]);
    }
    if ($action === 'review_expired_qrph' && $staff) {
        $payment = payment_id($_POST['payment_id'] ?? null);
        $note = $_POST['note'] ?? '';
        if (!is_string($note) || trim($note) === '' || mb_strlen(trim($note)) > 500) throw new InvalidArgumentException('Explain how the QRPh payment was confirmed.');
        with_database_role($user['role_name'], function (PDO $db) use ($user, $payment, $note): void {
            $stmt = $db->prepare('CALL casanect.sp_review_expired_qrph_payment(CAST(? AS bigint),CAST(? AS bigint),CAST(? AS text))');
            $stmt->execute([$user['user_id'], $payment, trim($note)]);
        });
        payment_response(200, ['message' => 'Funds confirmed. The booking remains cancelled and no refund has been recorded.']);
    }
    if (in_array($action, ['authorize_refund','cancel_refund_authorization','record_refund'], true) && $staff) {
        if (!in_array($user['role_name'], ['manager','owner','super_admin'], true)) payment_response(403, ['message' => 'Manager access is required.']);
        $payment = payment_id($_POST['payment_id'] ?? null);
        $reason = $_POST['reason'] ?? '';
        if (!is_string($reason) || trim($reason) === '' || mb_strlen(trim($reason)) > 500) throw new InvalidArgumentException('Enter a reason of up to 500 characters.');
        $reference = $_POST['refund_reference'] ?? '';
        if ($action === 'record_refund' && (!is_string($reference) || trim($reference) === '' || mb_strlen(trim($reference)) > 100)) throw new InvalidArgumentException('Enter the completed refund reference.');
        with_database_role($user['role_name'], function (PDO $db) use ($user, $action, $payment, $reason, $reference): void {
            if ($action === 'record_refund') {
                $stmt = $db->prepare('CALL casanect.sp_refund_expired_qrph_payment(CAST(? AS bigint),CAST(? AS bigint),CAST(? AS text),CAST(? AS text))');
                $stmt->execute([$user['user_id'], $payment, trim($reference), trim($reason)]);
            } else {
                $sql = $action === 'authorize_refund' ? 'CALL casanect.sp_authorize_expired_qrph_refund(CAST(? AS bigint),CAST(? AS bigint),CAST(? AS text))' : 'CALL casanect.sp_cancel_qrph_refund_authorization(CAST(? AS bigint),CAST(? AS bigint),CAST(? AS text))';
                $stmt = $db->prepare($sql);
                $stmt->execute([$user['user_id'], $payment, trim($reason)]);
            }
        });
        $messages = ['authorize_refund' => 'Refund authorized. Record it only after the money has been returned.', 'cancel_refund_authorization' => 'Refund authorization cancelled.', 'record_refund' => 'Completed refund recorded.'];
        payment_response(200, ['message' => $messages[$action]]);
    }
    if ($action === 'verify' && $staff) {
        $payment = payment_id($_POST['payment_id'] ?? null);
        $reservation = payment_id($_POST['reservation_id'] ?? null);
        $decision = $_POST['decision'] ?? 'approve';
        if (!in_array($decision, ['approve', 'reject'], true)) throw new InvalidArgumentException('Choose approve or reject.');
        $reason = $_POST['reason'] ?? '';
        if (!is_string($reason) || mb_strlen(trim($reason)) > 500 || ($decision === 'reject' && trim($reason) === '')) throw new InvalidArgumentException('Enter a reason for rejecting the payment.');
        with_database_role($user['role_name'], function (PDO $db) use ($user, $payment, $reservation, $decision, $reason): void {
            $eligible = false;
            foreach (staff_payments($db, (int) $user['user_id'], $reservation, $payment) as $row) {
                $expiredProof = $row['method'] === 'qrph' && $row['status'] === 'cancelled'
                    && $row['status_reason'] === 'Payment hold expired' && $row['reservation_status'] === 'Cancelled'
                    && !empty($row['proof_url']);
                if ((int) $row['payment_id'] === $payment && ($row['status'] === 'pending' || $expiredProof)) $eligible = true;
            }
            if (!$eligible) throw new DomainException('This payment is not available for verification.');
            $stmt = $db->prepare('CALL casanect.sp_verify_payment(CAST(? AS bigint), CAST(? AS bigint), CAST(? AS boolean), CAST(? AS text))');
            $stmt->execute([$user['user_id'], $payment, $decision === 'approve' ? 'true' : 'false', trim($reason) ?: null]);
        });
        payment_response(200, ['message' => $decision === 'approve' ? 'Payment verified.' : 'Payment rejected.']);
    }
    if ($action !== 'submit' || $user['role_name'] !== 'guest') payment_response(403, ['message' => 'You cannot perform this action.']);
    $reservation = payment_id($_POST['reservation_id'] ?? null);
    $reference = $_POST['reference_number'] ?? '';
    if (!is_string($reference) || trim($reference) === '') throw new InvalidArgumentException('Enter your transaction reference number.');
    $reference = trim($reference);
    if (mb_strlen($reference, 'UTF-8') > 100) throw new InvalidArgumentException('The transaction reference must be 100 characters or fewer.');
    $file = $_FILES['proof'] ?? null;
    $extension = image_upload_extension($file);
    $result = with_database_role('guest', function (PDO $db) use ($user, $reservation, $reference, $file, $extension, &$storedPath) {
        $stmt = $db->prepare('SELECT casanect.fn_get_reservation_detail(CAST(? AS bigint), CAST(? AS bigint))');
        $stmt->execute([$user['user_id'], $reservation]);
        $booking = json_decode((string) $stmt->fetchColumn(), true);
        if (!$booking || $booking['payment_option'] !== 'qrph' || $booking['status'] !== 'Pending') throw new DomainException('This booking cannot accept QRPh proof.');
        $stmt = $db->prepare('SELECT now() < CAST(? AS timestamptz)');
        $stmt->execute([$booking['hold_expires_at']]);
        if (!$stmt->fetchColumn()) throw new DomainException('The payment window has expired. Please contact the hotel if you already paid.');
        $safeReference = preg_replace('/[^A-Za-z0-9_-]/', '-', $booking['booking_reference']);
        if ($safeReference === '' || strlen($safeReference) > 100) throw new RuntimeException('Invalid booking reference');
        $upload = image_upload_store($file, 'qrph', $extension, $safeReference . '-');
        $filename = $upload['filename'];
        $storedPath = $upload['path'];
        $stmt = $db->prepare('SELECT casanect.fn_get_folio_balance(CAST(? AS bigint), CAST(? AS bigint))');
        $stmt->execute([$user['user_id'], $reservation]);
        $balance = $stmt->fetchColumn();
        $stmt = $db->prepare("CALL casanect.sp_record_payment(CAST(? AS bigint), CAST(? AS bigint), 'qrph'::text, CAST(? AS numeric), NULL::numeric, CAST(? AS text), CAST(? AS text), NULL::bigint)");
        $stmt->execute([$user['user_id'], $reservation, $balance, $reference, $filename]);
        return $stmt->fetch(PDO::FETCH_ASSOC);
    });
    payment_response(201, ['message' => 'Payment proof submitted and pending staff verification.', 'payment_id' => $result['p_payment_id']]);
} catch (InvalidArgumentException $e) {
    if ($storedPath && is_file($storedPath)) unlink($storedPath);
    payment_response(422, ['message' => $e->getMessage()]);
} catch (DomainException $e) {
    if ($storedPath && is_file($storedPath)) unlink($storedPath);
    payment_response(409, ['message' => $e->getMessage()]);
} catch (PDOException $e) {
    if ($storedPath && is_file($storedPath)) unlink($storedPath);
    if ($e->getCode() === '42501') payment_response(403, ['message' => 'You cannot access this payment.']);
    if ($e->getCode() === '23505') payment_response(409, ['message' => 'This payment reference or proof was already submitted.']);
    if (in_array($e->getCode(), ['23514', 'P0001'], true)) {
        $detail = $e->errorInfo[2] ?? '';
        $message = preg_match('/ERROR:\s*([^\r\n]+)/', $detail, $match) ? trim($match[1]) : 'This payment cannot be processed in its current state.';
        payment_response(409, ['message' => $message]);
    }
    if ($e->getCode() === '23P01') payment_response(409, ['message' => 'This room is no longer available.']);
    error_log('Payment request failed: ' . $e->getMessage());
    payment_response(503, ['message' => 'Payment service is temporarily unavailable.']);
} catch (Throwable $e) {
    if ($storedPath && is_file($storedPath)) unlink($storedPath);
    error_log('Payment request failed: ' . $e->getMessage());
    payment_response(503, ['message' => 'Payment service is temporarily unavailable.']);
}
