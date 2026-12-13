<?php
declare(strict_types=1);
require_once __DIR__ . '/../config/connect.php';
require_once __DIR__ . '/../helpers/session.php';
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

function staff_payments(PDO $db, int $actor, ?int $reservation): array
{
    $stmt = $db->prepare('SELECT * FROM casanect.fn_get_payments(CAST(? AS bigint), NULL::text, CAST(? AS bigint), 200)');
    $stmt->execute([$actor, $reservation]);
    return $stmt->fetchAll(PDO::FETCH_ASSOC);
}

$user = $_SESSION['user'] ?? null;
if (!is_array($user) || !isset($user['user_id'], $user['role_name'])) payment_response(401, ['message' => 'Please log in first.']);
$action = $_GET['action'] ?? $_POST['action'] ?? '';
$staff = in_array($user['role_name'], ['staff', 'manager', 'owner', 'super_admin'], true);
$storedPath = null;
try {
    if ($_SERVER['REQUEST_METHOD'] === 'GET' && $action === 'list' && $staff) {
        $rows = with_database_role($user['role_name'], fn(PDO $db) => staff_payments($db, (int) $user['user_id'], null));
        foreach ($rows as &$row) unset($row['proof_url']);
        unset($row);
        payment_response(200, ['payments' => $rows]);
    }
    if ($_SERVER['REQUEST_METHOD'] === 'GET' && $action === 'proof' && $staff) {
        $reservation = payment_id($_GET['reservation_id'] ?? null);
        $payment = payment_id($_GET['payment_id'] ?? null);
        $rows = with_database_role($user['role_name'], fn(PDO $db) => staff_payments($db, (int) $user['user_id'], $reservation));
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
    if ($action === 'verify' && $staff) {
        $payment = payment_id($_POST['payment_id'] ?? null);
        $reservation = payment_id($_POST['reservation_id'] ?? null);
        with_database_role($user['role_name'], function (PDO $db) use ($user, $payment, $reservation): void {
            $eligible = false;
            foreach (staff_payments($db, (int) $user['user_id'], $reservation) as $row) {
                if ((int) $row['payment_id'] === $payment && $row['method'] === 'qrph' && $row['status'] === 'pending') $eligible = true;
            }
            if (!$eligible) throw new DomainException('This QRPh payment is not pending verification.');
            $stmt = $db->prepare('CALL casanect.sp_verify_payment(CAST(? AS bigint), CAST(? AS bigint), true, NULL::text)');
            $stmt->execute([$user['user_id'], $payment]);
        });
        payment_response(200, ['message' => 'Payment verified.']);
    }
    if ($action !== 'submit' || $user['role_name'] !== 'guest') payment_response(403, ['message' => 'You cannot perform this action.']);
    $reservation = payment_id($_POST['reservation_id'] ?? null);
    $reference = $_POST['reference_number'] ?? '';
    if (!is_string($reference) || trim($reference) === '' || mb_strlen($reference) > 100) throw new InvalidArgumentException('Enter the payment transaction reference number.');
    $reference = trim($reference);
    $file = $_FILES['proof'] ?? null;
    if (!is_array($file) || ($file['error'] ?? UPLOAD_ERR_NO_FILE) !== UPLOAD_ERR_OK || !isset($file['size'], $file['tmp_name']) || $file['size'] < 1 || $file['size'] > 5 * 1024 * 1024 || !is_uploaded_file($file['tmp_name'])) {
        throw new InvalidArgumentException('Upload a payment screenshot up to 5 MB.');
    }
    $types = ['image/jpeg' => 'jpg', 'image/png' => 'png', 'image/webp' => 'webp'];
    $mime = (new finfo(FILEINFO_MIME_TYPE))->file($file['tmp_name']);
    $dimensions = @getimagesize($file['tmp_name']);
    if (!isset($types[$mime]) || !$dimensions || $dimensions[0] * $dimensions[1] > 50000000) throw new InvalidArgumentException('Use a valid JPEG, PNG or WebP image.');
    $result = with_database_role('guest', function (PDO $db) use ($user, $reservation, $reference, $file, $types, $mime, &$storedPath) {
        $stmt = $db->prepare('SELECT casanect.fn_get_reservation_detail(CAST(? AS bigint), CAST(? AS bigint))');
        $stmt->execute([$user['user_id'], $reservation]);
        $booking = json_decode((string) $stmt->fetchColumn(), true);
        if (!$booking || $booking['payment_option'] !== 'qrph' || $booking['status'] !== 'Pending') throw new DomainException('This booking cannot accept QRPh proof.');
        $stmt = $db->prepare('SELECT now() < CAST(? AS timestamptz)');
        $stmt->execute([$booking['hold_expires_at']]);
        if (!$stmt->fetchColumn()) throw new DomainException('The payment window has expired. Please contact the hotel if you already paid.');
        $safeReference = preg_replace('/[^A-Za-z0-9_-]/', '-', $booking['booking_reference']);
        if ($safeReference === '' || strlen($safeReference) > 100) throw new RuntimeException('Invalid booking reference');
        $filename = $safeReference . '-' . bin2hex(random_bytes(16)) . '.' . $types[$mime];
        $storedPath = __DIR__ . '/../uploads/qrph/' . $filename;
        if (!move_uploaded_file($file['tmp_name'], $storedPath)) throw new RuntimeException('Could not save payment proof');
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
    if (in_array($e->getCode(), ['23514', 'P0001', '23P01'], true)) payment_response(409, ['message' => 'This payment cannot be submitted or verified in its current state. Refresh the page.']);
    error_log('Payment request failed: ' . $e->getMessage());
    payment_response(503, ['message' => 'Payment service is temporarily unavailable.']);
} catch (Throwable $e) {
    if ($storedPath && is_file($storedPath)) unlink($storedPath);
    error_log('Payment request failed: ' . $e->getMessage());
    payment_response(503, ['message' => 'Payment service is temporarily unavailable.']);
}
