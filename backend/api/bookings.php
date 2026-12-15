<?php
declare(strict_types=1);
require_once __DIR__ . '/../config/connect.php';
require_once __DIR__ . '/../helpers/session.php';
require_once __DIR__ . '/../helpers/api.php';
require_once __DIR__ . '/../helpers/late_booking.php';
start_app_session();
header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');

function booking_response(int $status, array $result): void
{
    http_response_code($status);
    echo json_encode($result);
    exit;
}

function booking_input(array $input): array
{
    $packages = ['overnight' => 'OVERNIGHT', 'day' => 'DAY_10HR', 'night' => 'NIGHT_10HR'];
    $package = $input['package'] ?? '';
    $date = $input['date'] ?? '';
    $room = filter_var($input['room_id'] ?? null, FILTER_VALIDATE_INT);
    $nights = filter_var($input['nights'] ?? null, FILTER_VALIDATE_INT);
    $adults = filter_var($input['adults'] ?? null, FILTER_VALIDATE_INT);
    $ages = $input['ages'] ?? [];
    $addons = $input['addons'] ?? [];
    $receipt = $input['receipt_type'] ?? 'digital';
    if (!is_string($package) || !isset($packages[$package]) || !is_string($date) ||
        !preg_match('/^\d{4}-\d{2}-\d{2}$/D', $date) || !DateTimeImmutable::createFromFormat('!Y-m-d', $date) ||
        DateTimeImmutable::createFromFormat('!Y-m-d', $date)->format('Y-m-d') !== $date ||
        !$room || $room < 1 || !$nights || $nights < 1 || $nights > 60 ||
        ($package !== 'overnight' && $nights !== 1) || !$adults || $adults < 1 || $adults > 20 || !is_array($ages) || count($ages) > 20 || !is_array($addons) || count($addons) > 3 || !in_array($receipt, ['digital', 'physical'], true)) {
        throw new InvalidArgumentException('Check the room, dates, package and guest counts.');
    }
    $children = [];
    foreach ($ages as $age) {
        $age = filter_var($age, FILTER_VALIDATE_INT);
        if ($age === false || $age < 0 || $age > 17) throw new InvalidArgumentException('Enter each child’s age.');
        $children[] = $age;
    }
    $selected = [];
    foreach ($addons as $code => $quantity) {
        $quantity = filter_var($quantity, FILTER_VALIDATE_INT);
        if (!in_array($code, ['ADD_EXTRA_BED', 'ADD_TOOTHBRUSH', 'ADD_SLIPPERS'], true) || !$quantity || $quantity < 1 || $quantity > 20 || ($code === 'ADD_EXTRA_BED' && $quantity > 1)) {
            throw new InvalidArgumentException('Check your add-on quantities.');
        }
        $selected[$code] = $quantity;
    }
    return ['room' => $room, 'package' => $packages[$package], 'date' => $date, 'nights' => $nights, 'adults' => $adults, 'ages' => '{' . implode(',', $children) . '}', 'addons' => $selected, 'receipt_type' => $receipt];
}

function booking_receipt_rate(PDO $db): string
{
    $db->exec('RESET ROLE');
    $rate = (string) $db->query("SELECT casanect.int_lookup_fee('PHYSICAL_RECEIPT_FEE')")->fetchColumn();
    $db->exec('SET LOCAL ROLE casanect_guest');
    if (!is_numeric($rate) || (float) $rate < 0 || (float) $rate > 100) throw new RuntimeException('Receipt fee unavailable');
    return $rate;
}

function booking_window_open(array $quote, string $checkInDate): bool
{
    $today = (new DateTimeImmutable('now', new DateTimeZone('Asia/Manila')))->format('Y-m-d');
    return $checkInDate >= $today && !empty($quote['ends_at']) && new DateTimeImmutable($quote['ends_at']) > new DateTimeImmutable('now');
}

function booking_quote(PDO $db, array $data): array
{
    $stmt = $db->prepare('SELECT * FROM casanect.fn_check_room_availability(CAST(? AS integer), CAST(? AS text), CAST(? AS date), CAST(? AS integer), CAST(? AS integer), CAST(? AS integer[]))');
    $stmt->execute([$data['room'], $data['package'], $data['date'], $data['nights'], $data['adults'], $data['ages']]);
    $quote = $stmt->fetch(PDO::FETCH_ASSOC);
    if (!$quote) throw new RuntimeException('Availability unavailable');
    $quote['booking_open'] = booking_window_open($quote, $data['date']);
    if (($quote['unavailable_reason'] ?? null) === 'Already booked for those dates') {
        $quote['unavailable_reason'] = 'Sorry, your desired room has been claimed by another guest.';
    }
    $catalog = $db->query('SELECT * FROM casanect.fn_guest_booking_addons()')->fetchAll(PDO::FETCH_ASSOC);
    $items = [];
    $amount = '0.00';
    foreach ($catalog as $item) {
        $code = $item['add_on_code'];
        if (!isset($data['addons'][$code])) continue;
        $quantity = $data['addons'][$code];
        if ($item['available_stock'] !== null && $quantity > (int) $item['available_stock']) throw new DomainException($item['add_on_name'] . ' does not have enough stock.');
        $item['quantity'] = $quantity;
        $item['line_total'] = bcmul((string) $item['amount'], (string) $quantity, 2);
        $amount = bcadd($amount, $item['line_total'], 2);
        $items[] = $item;
    }
    if (count($items) !== count($data['addons'])) throw new DomainException('One or more selected add-ons are unavailable.');
    $quote['addon_items'] = $items;
    $quote['addon_total'] = $amount;
    $quote['additional_charge_total'] = bcadd((string) $quote['extra_guest_charge'], $amount, 2);
    $quote['total'] = bcadd((string) $quote['total'], $amount, 2);
    $quote['receipt_fee'] = '0.00';
    if ($data['receipt_type'] === 'physical') {
        $rate = booking_receipt_rate($db);
        $stmt = $db->prepare('SELECT round(CAST(? AS numeric) * CAST(? AS numeric) / 100, 2)');
        $stmt->execute([$quote['total'], $rate]);
        $quote['receipt_fee'] = (string) $stmt->fetchColumn();
        $quote['total'] = bcadd($quote['total'], $quote['receipt_fee'], 2);
    }
    return $quote;
}

$action = $_GET['action'] ?? $_POST['action'] ?? '';
$user = $_SESSION['user'] ?? null;
try {
    if ($action === 'calendar' && $_SERVER['REQUEST_METHOD'] === 'GET') {
        $month = $_GET['month'] ?? '';
        if (!is_string($month) || !preg_match('/^\d{4}-(0[1-9]|1[0-2])$/D', $month)) {
            throw new InvalidArgumentException('Choose a valid calendar month.');
        }
        $data = booking_input([
            'room_id' => $_GET['room_id'] ?? null,
            'package' => $_GET['package'] ?? '',
            'date' => $month . '-01',
            'nights' => $_GET['nights'] ?? '1',
            'adults' => '1',
        ]);
        $days = with_database_role('guest', function (PDO $db) use ($data) {
            $db->exec('RESET ROLE');
            $stmt = $db->prepare("SELECT to_char(d.day, 'YYYY-MM-DD') AS date, q.is_available, (d.day::date >= (now() AT TIME ZONE 'Asia/Manila')::date AND q.ends_at > now()) AS is_future, COALESCE(single_day.unavailable_reason = 'Already booked for those dates', false) AND EXISTS (SELECT 1 FROM casanect.reservation_room_assignments a JOIN casanect.reservations r ON r.reservation_id = a.reservation_id WHERE a.room_id = CAST(? AS integer) AND a.is_blocking AND a.stay_period && tstzrange(single_day.starts_at, single_day.ends_at, '[)') AND r.status NOT IN ('Cancelled', 'Completed') AND (r.status <> 'Pending' OR r.hold_expires_at > now() OR EXISTS (SELECT 1 FROM casanect.folios f JOIN casanect.payments p ON p.folio_id = f.folio_id WHERE f.reservation_id = r.reservation_id AND (p.status = 'verified' OR (p.method = 'qrph' AND p.status = 'pending')))) AND (r.status <> 'Pending' OR r.payment_option <> 'qrph' OR EXISTS (SELECT 1 FROM casanect.folios f JOIN casanect.payments p ON p.folio_id = f.folio_id WHERE f.reservation_id = r.reservation_id AND p.method = 'qrph'))) AS is_booked, COALESCE(single_day.unavailable_reason = 'Already booked for those dates', false) AS is_unavailable FROM generate_series(CAST(? AS date), CAST(? AS date) + interval '1 month - 1 day', interval '1 day') AS d(day) CROSS JOIN LATERAL casanect.fn_check_room_availability(CAST(? AS integer), CAST(? AS text), CAST(d.day AS date), CAST(? AS integer), 1, '{}'::integer[]) AS q CROSS JOIN LATERAL casanect.fn_check_room_availability(CAST(? AS integer), CAST(? AS text), CAST(d.day AS date), 1, 1, '{}'::integer[]) AS single_day ORDER BY d.day");
            $stmt->execute([$data['room'], $data['date'], $data['date'], $data['room'], $data['package'], $data['nights'], $data['room'], $data['package']]);
            $rows = $stmt->fetchAll(PDO::FETCH_ASSOC);
            $db->exec('SET LOCAL ROLE casanect_guest');
            return $rows;
        });
        booking_response(200, ['days' => $days]);
    }
    if ($action === 'quote' && $_SERVER['REQUEST_METHOD'] === 'GET') {
        $data = booking_input($_GET);
        $quote = with_database_role('guest', fn(PDO $db) => booking_quote($db, $data));
        booking_response(200, ['quote' => $quote]);
    }
    if ($action === 'available' && $_SERVER['REQUEST_METHOD'] === 'GET') {
        $data = booking_input(array_merge($_GET, ['room_id' => '1']));
        $rooms = with_database_role('guest', function (PDO $db) use ($data) {
            $stmt = $db->prepare('SELECT room_id,room_number,type_name,max_occupancy,starts_at,ends_at,total FROM casanect.fn_get_available_rooms(CAST(? AS text),CAST(? AS date),CAST(? AS integer),CAST(? AS integer),CAST(? AS integer[])) WHERE fits_occupancy AND starts_at > now()');
            $stmt->execute([$data['package'], $data['date'], $data['nights'], $data['adults'], $data['ages']]);
            return $stmt->fetchAll(PDO::FETCH_ASSOC);
        });
        booking_response(200, ['rooms' => $rooms]);
    }
    if (!is_array($user) || !isset($user['user_id'], $user['role_name'])) booking_response(401, ['message' => 'Please log in first.']);
    $staff = in_array($user['role_name'], ['staff','manager','owner','super_admin'], true);
    if ($action === 'hourly_rate' && $_SERVER['REQUEST_METHOD'] === 'GET') {
        if (!$staff) booking_response(403, ['message' => 'Staff access is required.']);
        $rate = with_database_role($user['role_name'], function (PDO $db) use ($user) {
            $stmt = $db->prepare('SELECT casanect.fn_get_hour_extension_rate(CAST(? AS bigint))');
            $stmt->execute([$user['user_id']]);
            return $stmt->fetchColumn();
        });
        booking_response(200, ['hourly_rate' => $rate]);
    }
    if ($action === 'detail' && $_SERVER['REQUEST_METHOD'] === 'GET') {
        $id = api_id($_GET['reservation_id'] ?? null);
        $detail = with_database_role($user['role_name'], function (PDO $db) use ($user, $id) {
            $stmt = $db->prepare('SELECT casanect.fn_get_reservation_detail(CAST(? AS bigint), CAST(? AS bigint))');
            $stmt->execute([$user['user_id'], $id]);
            $detail = json_decode((string) $stmt->fetchColumn(), true);
            if (!$detail) return null;
            $stmt = $db->prepare('SELECT casanect.fn_get_folio_balance(CAST(? AS bigint), CAST(? AS bigint))');
            $stmt->execute([$user['user_id'], $id]);
            $detail['balance'] = $stmt->fetchColumn();
            if (in_array($user['role_name'], ['staff','manager','owner','super_admin'], true)) {
                $stmt = $db->prepare('SELECT casanect.fn_get_checkout_inspection(CAST(? AS bigint),CAST(? AS bigint))');
                $stmt->execute([$user['user_id'], $id]);
                $detail['inspection'] = json_decode((string) $stmt->fetchColumn(), true);
                $db->exec('RESET ROLE');
                $stmt = $db->prepare('SELECT f.discount_type_id, f.discount_percent, d.discount_code, d.discount_name FROM casanect.folios f LEFT JOIN casanect.discount_types d ON d.discount_type_id = f.discount_type_id WHERE f.reservation_id = CAST(? AS bigint)');
                $stmt->execute([$id]);
                $discount = $stmt->fetch(PDO::FETCH_ASSOC);
                $rates = $db->query("SELECT add_on_code, amount FROM casanect.add_ons WHERE add_on_code IN ('ADD_EXTENSION', 'LOST_KEY') AND is_active AND amount_type = 'fixed'")->fetchAll(PDO::FETCH_KEY_PAIR);
                $db->exec('SET LOCAL ROLE casanect_' . $user['role_name']);
                if ($discount && isset($detail['bill']) && is_array($detail['bill'])) $detail['bill'] = array_merge($detail['bill'], $discount);
                $detail['charge_rates'] = $rates;
            }
            return $detail;
        });
        if (!$detail) booking_response(404, ['message' => 'Booking not found.']);
        booking_response(200, ['booking' => $detail]);
    }
    if ($action === 'receipt' && $_SERVER['REQUEST_METHOD'] === 'GET') {
        if (!$staff) booking_response(403, ['message' => 'Staff access is required.']);
        $id = api_id($_GET['reservation_id'] ?? null);
        $receipt = with_database_role($user['role_name'], function (PDO $db) use ($user, $id) {
            $stmt = $db->prepare('SELECT casanect.fn_get_receipt_details(CAST(? AS bigint),CAST(? AS bigint))');
            $stmt->execute([$user['user_id'], $id]);
            return json_decode((string) $stmt->fetchColumn(), true);
        });
        booking_response(200, ['receipt' => $receipt]);
    }
    if ($action === 'mine' && $_SERVER['REQUEST_METHOD'] === 'GET' && $user['role_name'] === 'guest') {
        $rows = with_database_role('guest', function (PDO $db) use ($user) {
            $stmt = $db->prepare("SELECT h.*, CASE WHEN h.status = 'Cancelled' THEN casanect.fn_get_reservation_detail(CAST(? AS bigint), h.reservation_id)->>'cancellation_reason' END AS cancellation_reason FROM casanect.fn_get_guest_history(CAST(? AS bigint), NULL::bigint) h WHERE h.status = 'Cancelled' OR h.payment_option <> 'qrph' OR EXISTS (SELECT 1 FROM jsonb_array_elements(COALESCE(casanect.fn_get_reservation_detail(CAST(? AS bigint), h.reservation_id)->'payments', '[]'::jsonb)) p WHERE p->>'method' = 'qrph')");
            $stmt->execute([$user['user_id'], $user['user_id'], $user['user_id']]);
            return $stmt->fetchAll(PDO::FETCH_ASSOC);
        });
        booking_response(200, ['reservations' => $rows]);
    }
    if ($action === 'admin_list' && $_SERVER['REQUEST_METHOD'] === 'GET' && in_array($user['role_name'], ['staff', 'manager', 'owner', 'super_admin'], true)) {
        require_once __DIR__ . '/../helpers/reservation-list.php';
        $rows = with_database_role($user['role_name'], function (PDO $db) use ($user) {
            return visible_staff_reservations($db, (int) $user['user_id']);
        });
        booking_response(200, ['reservations' => $rows]);
    }
    if ($action === 'walkin' && $_SERVER['REQUEST_METHOD'] === 'POST' && $staff) {
        api_csrf();
        $data = booking_input($_POST);
        if ($data['addons']) throw new InvalidArgumentException('Walk-in add-ons are handled by staff during the stay.');
        $payment = $_POST['payment'] ?? '';
        if (!in_array($payment, ['cash','card_debit'], true)) throw new InvalidArgumentException('Choose cash or card at the hotel.');
        $guestId = ($_POST['guest_id'] ?? '') === '' ? null : api_id($_POST['guest_id']);
        $first = $last = $phone = $email = null;
        if ($guestId === null) {
            $first = api_string($_POST['first_name'] ?? '', 'first name', 100);
            $last = api_string($_POST['last_name'] ?? '', 'last name', 100);
            $phone = api_string($_POST['phone'] ?? '', 'phone number', 11);
            if (!preg_match('/^[0-9]{11}$/D', $phone)) throw new InvalidArgumentException('Enter an 11-digit phone number.');
            $email = api_string($_POST['email'] ?? '', 'email address', 254, false);
            if ($email !== null && (!filter_var($email, FILTER_VALIDATE_EMAIL) || !preg_match('/^[A-Z0-9._%+\-]+@[A-Z0-9.\-]+\.[A-Z]{2,}$/iD', $email))) throw new InvalidArgumentException('Enter a valid email address.');
        }
        $created = with_database_role($user['role_name'], function (PDO $db) use ($user, $data, $payment, $guestId, $first, $last, $phone, $email) {
            $db->query('SELECT pg_advisory_xact_lock(1512419201)');
            $stmt = $db->prepare('SELECT * FROM casanect.fn_check_room_availability(CAST(? AS integer),CAST(? AS text),CAST(? AS date),CAST(? AS integer),CAST(? AS integer),CAST(? AS integer[]))');
            $stmt->execute([$data['room'],$data['package'],$data['date'],$data['nights'],$data['adults'],$data['ages']]);
            $quote = $stmt->fetch(PDO::FETCH_ASSOC);
            if ($quote && !$quote['is_available'] && ($quote['unavailable_reason'] ?? '') === 'Already booked for those dates') throw new DomainException('Sorry, your desired room has been claimed by another guest.');
            if (!$quote || !$quote['is_available'] || !$quote['fits_occupancy']) throw new DomainException('The room is unavailable or does not fit the guest count.');
            if (new DateTimeImmutable($quote['starts_at']) <= new DateTimeImmutable('now')) throw new DomainException('Choose a future check-in time.');
            $stmt = $db->prepare("CALL casanect.sp_create_reservation(CAST(? AS bigint),CAST(? AS text),CAST(? AS date),CAST(? AS integer),CAST(? AS integer),CAST(? AS integer[]),CAST(? AS integer),CAST(? AS text),'walk_in'::text,CAST(? AS bigint),CAST(? AS text),CAST(? AS text),CAST(? AS text),CAST(? AS text),NULL::bigint,NULL::text)");
            $stmt->execute([$user['user_id'],$data['package'],$data['date'],$data['nights'],$data['adults'],$data['ages'],$data['room'],$payment,$guestId,$first,$last,$phone,$email]);
            return $stmt->fetch(PDO::FETCH_ASSOC);
        });
        booking_response(201, ['message' => 'Walk-in reservation created.', 'booking' => $created]);
    }
    if ($_SERVER['REQUEST_METHOD'] === 'POST' && in_array($action, ['cancel','request_early','confirm','check_in','guests','extend','extend_hours','review_early','inspect','checkout'], true)) {
        api_csrf();
        $id = api_id($_POST['reservation_id'] ?? null);
        if ($action === 'request_early' && $user['role_name'] !== 'guest') booking_response(403, ['message' => 'Only the guest can request early checkout.']);
        if (!in_array($action, ['cancel','request_early'], true) && !$staff) booking_response(403, ['message' => 'Staff access is required.']);
        $arguments = [$user['user_id'], $id];
        $sql = '';
        if ($action === 'cancel') {
            $sql = 'CALL casanect.sp_cancel_reservation(CAST(? AS bigint), CAST(? AS bigint), CAST(? AS text))';
            $arguments[] = api_string($_POST['reason'] ?? '', 'cancellation reason', 1000);
        } elseif ($action === 'request_early') $sql = 'CALL casanect.sp_request_early_checkout(CAST(? AS bigint), CAST(? AS bigint))';
        elseif ($action === 'confirm') $sql = 'CALL casanect.sp_confirm_reservation(CAST(? AS bigint), CAST(? AS bigint))';
        elseif ($action === 'check_in') $sql = 'CALL casanect.sp_check_in(CAST(? AS bigint), CAST(? AS bigint))';
        elseif ($action === 'checkout') $sql = 'CALL casanect.sp_complete_checkout(CAST(? AS bigint), CAST(? AS bigint))';
        elseif ($action === 'inspect') {
            $key = api_bool($_POST['key_returned'] ?? null);
            $condition = $_POST['room_condition'] ?? '';
            if (!in_array($condition, ['good','needs_attention','damaged'], true)) throw new InvalidArgumentException('Choose a room condition.');
            $notes = api_string($_POST['notes'] ?? '', 'inspection notes', 1000, false);
            $sql = 'CALL casanect.sp_inspect_checkout_checked(CAST(? AS bigint),CAST(? AS bigint),CAST(? AS boolean),CAST(? AS text),CAST(? AS text),NULL::bigint)';
            $arguments[] = $key ? 'true' : 'false'; $arguments[] = $condition; $arguments[] = $notes;
        }
        elseif ($action === 'guests') {
            $adults = api_id($_POST['adults'] ?? null); $ages = $_POST['ages'] ?? [];
            if ($adults > 20 || !is_array($ages) || count($ages) > 20) throw new InvalidArgumentException('Check the guest counts.');
            $children = []; foreach ($ages as $age) { $age = filter_var($age, FILTER_VALIDATE_INT); if ($age === false || $age < 0 || $age > 17) throw new InvalidArgumentException('Child ages must be between 0 and 17.'); $children[] = $age; }
            $sql = 'CALL casanect.sp_update_reservation_guests(CAST(? AS bigint), CAST(? AS bigint), CAST(? AS integer), CAST(? AS integer[]))';
            $arguments[] = $adults; $arguments[] = '{' . implode(',', $children) . '}';
        } elseif ($action === 'extend') {
            $nights = api_id($_POST['nights'] ?? null); if ($nights > 60) throw new InvalidArgumentException('Enter a valid number of nights.');
            $sql = 'CALL casanect.sp_extend_stay(CAST(? AS bigint), CAST(? AS bigint), CAST(? AS integer))'; $arguments[] = $nights;
        } elseif ($action === 'extend_hours') {
            $hours = api_id($_POST['hours'] ?? null);
            if ($hours > 24) throw new InvalidArgumentException('Enter 1 to 24 whole hours.');
            $rate = api_money($_POST['expected_rate'] ?? null);
            $key = api_string($_POST['operation_key'] ?? '', 'request key', 32);
            if (!preg_match('/^[a-f0-9]{32}$/D', $key)) throw new InvalidArgumentException('Invalid extension request.');
            $sql = 'CALL casanect.sp_extend_stay_hours(CAST(? AS bigint),CAST(? AS bigint),CAST(? AS integer),CAST(? AS numeric),CAST(? AS text),NULL::bigint)';
            $arguments[] = $hours; $arguments[] = $rate; $arguments[] = $key;
        } elseif ($action === 'review_early') {
            $approve = api_bool($_POST['approve'] ?? null);
            $reason = api_string($_POST['reason'] ?? '', 'review reason', 1000, !$approve);
            $sql = 'CALL casanect.sp_review_early_checkout(CAST(? AS bigint), CAST(? AS bigint), CAST(? AS boolean), CAST(? AS text))';
            $arguments[] = $approve ? 'true' : 'false'; $arguments[] = $reason;
        }
        with_database_role($user['role_name'], function (PDO $db) use ($sql, $arguments, $action, $user, $id): void {
            if (in_array($action, ['extend', 'extend_hours'], true)) {
                $db->query('SELECT pg_advisory_xact_lock(1512419201)');
                $db->exec('RESET ROLE');
                $alreadyApplied = false;
                if ($action === 'extend_hours') {
                    $lookup = $db->prepare('SELECT EXISTS (SELECT 1 FROM casanect.folio_items WHERE operation_key = CAST(? AS text))');
                    $lookup->execute([$arguments[4]]);
                    $alreadyApplied = in_array($lookup->fetchColumn(), [true, 1, '1', 't', 'true'], true);
                }
                if (!$alreadyApplied) {
                    $current = $db->prepare('SELECT r.scheduled_end, a.room_id FROM casanect.reservations r JOIN casanect.reservation_room_assignments a ON a.reservation_id = r.reservation_id AND a.is_blocking WHERE r.reservation_id = CAST(? AS bigint) FOR UPDATE OF r, a');
                    $current->execute([$id]);
                    $assignment = $current->fetch(PDO::FETCH_ASSOC);
                    if (!$assignment) throw new DomainException('This reservation has no active room assignment.');
                    $interval = $action === 'extend_hours' ? '1 hour' : '1 day';
                    $check = $db->prepare("WITH desired AS (SELECT CAST(? AS timestamptz) AS original_end, CAST(? AS timestamptz) + CAST(? AS integer) * interval '$interval' AS new_end) SELECT EXISTS (SELECT 1 FROM casanect.reservation_room_assignments a JOIN casanect.reservations r ON r.reservation_id = a.reservation_id CROSS JOIN desired d WHERE a.room_id = CAST(? AS integer) AND a.reservation_id <> CAST(? AS bigint) AND a.is_blocking AND a.starts_at >= d.original_end AND (a.starts_at < d.new_end + interval '1 hour' OR (CAST(? AS boolean) AND (a.starts_at AT TIME ZONE 'Asia/Manila')::date = (d.new_end AT TIME ZONE 'Asia/Manila')::date)) AND r.status NOT IN ('Cancelled', 'Completed') AND (r.status <> 'Pending' OR r.hold_expires_at > now() OR EXISTS (SELECT 1 FROM casanect.folios f JOIN casanect.payments p ON p.folio_id = f.folio_id WHERE f.reservation_id = r.reservation_id AND (p.status = 'verified' OR (p.method = 'qrph' AND p.status = 'pending' AND p.proof_url IS NOT NULL)))))");
                    $check->execute([$assignment['scheduled_end'], $assignment['scheduled_end'], $arguments[2], $assignment['room_id'], $id, $action === 'extend' ? 'true' : 'false']);
                    if (in_array($check->fetchColumn(), [true, 1, '1', 't', 'true'], true)) {
                        throw new DomainException($action === 'extend' ? 'Cannot extend this stay: another guest is scheduled to check in to this room during the extension or on the new check-out date.' : 'Cannot extend this stay: at least one hour is needed for cleaning before the next guest checks in.');
                    }
                }
                $db->exec('SET LOCAL ROLE casanect_' . $user['role_name']);
            }
            $stmt = $db->prepare($sql);
            $stmt->execute($arguments);
            if ($action === 'cancel' && $user['role_name'] === 'guest') {
                $stmt = $db->prepare('SELECT casanect.fn_get_reservation_detail(CAST(? AS bigint), CAST(? AS bigint))');
                $stmt->execute([$user['user_id'], $id]);
                $detail = json_decode((string) $stmt->fetchColumn(), true);
                if (!$detail || empty($detail['booking_reference']) || !isset($detail['cancellation_reason']) || trim((string) $detail['cancellation_reason']) === '') throw new RuntimeException('Could not prepare the cancellation notification.');
                $message = sprintf('Booking %s was cancelled. Reason: %s', $detail['booking_reference'], $detail['cancellation_reason']);
                $db->exec('RESET ROLE');
                $stmt = $db->prepare("SELECT casanect.int_notify_roles(ARRAY['owner','super_admin']::text[], 'booking_cancelled', 'Booking cancelled', CAST(? AS text), CAST(? AS bigint), 'reservation', CAST(? AS bigint), NULL::text, NULL::bigint)");
                $stmt->execute([$message, $id, $id]);
            }
        });
        booking_response(200, ['message' => 'Booking updated.']);
    }
    if ($action !== 'create' || $_SERVER['REQUEST_METHOD'] !== 'POST' || $user['role_name'] !== 'guest') booking_response(403, ['message' => 'You cannot perform this action.']);
    if (!isset($_POST['csrf'], $_SESSION['csrf']) || !is_string($_POST['csrf']) || !hash_equals($_SESSION['csrf'], $_POST['csrf'])) booking_response(403, ['message' => 'Your session expired. Refresh the page and try again.']);
    $data = booking_input($_POST);
    $payment = $_POST['payment'] ?? '';
    if (!in_array($payment, ['cash', 'card_debit', 'qrph'], true)) throw new InvalidArgumentException('Choose an available payment method.');
    $booking = with_database_role('guest', function (PDO $db) use ($user, $data, $payment) {
        $db->query('SELECT pg_advisory_xact_lock(1512419201)');
        $quote = booking_quote($db, $data);
        if (!$quote['is_available'] || !$quote['fits_occupancy']) throw new DomainException('This room is unavailable for the selected stay or guest count.');
        if (!booking_window_open($quote, $data['date'])) throw new DomainException('The selected stay has already ended. Please choose another date or package.');
        if ($payment !== 'qrph' && new DateTimeImmutable($quote['starts_at']) <= new DateTimeImmutable('now')) {
            $result = create_late_pay_at_hotel_booking($db, (int) $user['user_id'], $data, $payment, $quote);
        } else {
            $stmt = $db->prepare("CALL casanect.sp_create_reservation(CAST(? AS bigint), CAST(? AS text), CAST(? AS date), CAST(? AS integer), CAST(? AS integer), CAST(? AS integer[]), CAST(? AS integer), CAST(? AS text), 'online'::text, NULL::bigint, NULL::text, NULL::text, NULL::text, NULL::text, NULL::bigint, NULL::text)");
            $stmt->execute([$user['user_id'], $data['package'], $data['date'], $data['nights'], $data['adults'], $data['ages'], $data['room'], $payment]);
            $result = $stmt->fetch(PDO::FETCH_ASSOC);
        }
        if (!$result || empty($result['p_reservation_id'])) throw new RuntimeException('Reservation result missing');
        if ($data['addons']) {
            $stmt = $db->prepare('CALL casanect.sp_reserve_booking_addons(CAST(? AS bigint), CAST(? AS bigint), CAST(? AS jsonb))');
            $stmt->execute([$user['user_id'], $result['p_reservation_id'], json_encode((object) $data['addons'])]);
        }
        if ($data['receipt_type'] === 'physical') {
            $db->exec('RESET ROLE');
            $stmt = $db->prepare("UPDATE casanect.folios f SET receipt_type = 'physical', receipt_fee_percent = casanect.int_lookup_fee('PHYSICAL_RECEIPT_FEE') FROM casanect.reservations r JOIN casanect.guest_profiles g ON g.guest_id = r.guest_id WHERE f.reservation_id = r.reservation_id AND r.reservation_id = CAST(? AS bigint) AND g.user_id = CAST(? AS bigint) AND r.created_by = CAST(? AS bigint) AND r.source = 'online' AND r.status = 'Pending' AND r.hold_expires_at > now() AND f.finalized_at IS NULL AND NOT EXISTS (SELECT 1 FROM casanect.payments p WHERE p.folio_id = f.folio_id)");
            $stmt->execute([$result['p_reservation_id'], $user['user_id'], $user['user_id']]);
            if ($stmt->rowCount() !== 1) throw new DomainException('The receipt option could not be saved. Please try again.');
            $db->exec('SET LOCAL ROLE casanect_guest');
        }
        $stmt = $db->prepare('SELECT casanect.fn_get_reservation_detail(CAST(? AS bigint), CAST(? AS bigint))');
        $stmt->execute([$user['user_id'], $result['p_reservation_id']]);
        $result['details'] = json_decode((string) $stmt->fetchColumn(), true);
        return $result;
    });
    booking_response(201, ['booking' => $booking]);
} catch (InvalidArgumentException $e) {
    booking_response(422, ['message' => $e->getMessage()]);
} catch (DomainException $e) {
    booking_response(409, ['message' => $e->getMessage()]);
} catch (PDOException $e) {
    if ($e->getCode() === '23P01') {
        $detail = $e->errorInfo[2] ?? '';
        $claimed = str_contains($detail, 'Already booked for those dates') || str_contains($detail, 'ex_room_no_overlap');
        booking_response(409, ['message' => $claimed ? 'Sorry, your desired room has been claimed by another guest.' : 'This room is unavailable for the selected stay. Please choose another room or time.']);
    }
    if ($e->getCode() === '23505') booking_response(409, ['message' => 'This request was already used for a different operation. Refresh and try again.']);
    if (in_array($e->getCode(), ['23514', 'P0001'], true)) api_error($e);
    if ($e->getCode() === '42501') booking_response(403, ['message' => 'Your account cannot access this booking.']);
    error_log('Booking request failed: ' . $e->getMessage());
    booking_response(503, ['message' => 'Booking is temporarily unavailable. Please try again later.']);
} catch (Throwable $e) {
    error_log('Booking request failed: ' . $e->getMessage());
    booking_response(503, ['message' => 'Booking is temporarily unavailable. Please try again later.']);
}
