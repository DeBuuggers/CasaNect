<?php

declare(strict_types=1);
require_once __DIR__ . '/../helpers/api.php';
require_once __DIR__ . '/../helpers/public_rooms.php';
require_once __DIR__ . '/../helpers/image_upload.php';
function room_affected_reservations(PDO $db, int $actorId, int $roomId): array
{
    $stmt = $db->prepare('SELECT room_number FROM casanect.fn_get_rooms(CAST(? AS bigint), false) WHERE room_id = CAST(? AS integer)');
    $stmt->execute([$actorId, $roomId]);
    $number = $stmt->fetchColumn();
    if ($number === false) throw new DomainException('Room not found.');
    $stmt = $db->prepare('SELECT reservation_id, booking_reference, guest_name, room_number, status, scheduled_start, scheduled_end FROM casanect.fn_get_reservations(CAST(? AS bigint), NULL::text, NULL::text, NULL::date, NULL::date, 200, CAST(? AS integer))');
    $affected = []; $offset = 0;
    do {
        $stmt->execute([$actorId, $offset]);
        $page = $stmt->fetchAll(PDO::FETCH_ASSOC);
        foreach ($page as $booking) {
            if ((string) $booking['room_number'] !== (string) $number) continue;
            if (in_array($booking['status'], ['Checked-In', 'To Be Reviewed'], true) || (in_array($booking['status'], ['Pending', 'Confirmed'], true) && new DateTimeImmutable($booking['scheduled_end']) > new DateTimeImmutable('now'))) $affected[] = $booking;
        }
        $offset += count($page);
    } while (count($page) === 200);
    return $affected;
}
api_start();
$actor = api_actor(['staff', 'manager', 'owner', 'super_admin']);
try {
    $action = $_GET['action'] ?? $_POST['action'] ?? 'list';
    if ($_SERVER['REQUEST_METHOD'] === 'GET' && $action === 'affected') {
        $id = api_id($_GET['room_id'] ?? null);
        $affected = with_database_role($actor['role_name'], fn(PDO $db) => room_affected_reservations($db, (int) $actor['user_id'], $id));
        api_response(200, ['reservations' => $affected]);
    }
    if ($_SERVER['REQUEST_METHOD'] === 'GET' && $action === 'list') {
        $data = with_database_role($actor['role_name'], function (PDO $db) use ($actor) {
            $stmt = $db->prepare('SELECT r.*, array_to_json(r.photos) AS photos, array_to_json(r.amenities) AS amenities FROM casanect.fn_get_rooms(CAST(? AS bigint), false) r');
            $stmt->execute([$actor['user_id']]);
            $rooms = $stmt->fetchAll(PDO::FETCH_ASSOC);
            if (in_array($actor['role_name'], ['manager', 'owner', 'super_admin'], true)) {
                $stmt = $db->prepare('SELECT t.*, array_to_json(t.amenities) AS amenities FROM casanect.fn_get_room_types_admin(CAST(? AS bigint)) t');
                $stmt->execute([$actor['user_id']]);
            } else {
                $stmt = $db->query('SELECT t.*, array_to_json(t.amenities) AS amenities FROM casanect.fn_get_room_types() t');
            }
            $types = $stmt->fetchAll(PDO::FETCH_ASSOC);
            foreach ($rooms as &$room) {
                $room['photos'] = public_room_photos($room, json_decode($room['photos'], true) ?: []);
                $room['amenities'] = json_decode($room['amenities'], true);
            }
            unset($room);
            foreach ($types as &$type) $type['amenities'] = json_decode($type['amenities'], true);
            unset($type);
            $featuredRoomIds = array_map(static fn(array $room) => (int) $room['room_id'], public_featured_rooms(public_room_catalog($db)));
            return ['rooms' => $rooms, 'types' => $types, 'featured_room_ids' => $featuredRoomIds];
        });
        $data['can_manage'] = in_array($actor['role_name'], ['manager', 'owner', 'super_admin'], true);
        api_response(200, $data);
    }
    if ($_SERVER['REQUEST_METHOD'] === 'GET' && $action === 'history') {
        $id = api_id($_GET['room_id'] ?? null);
        $rows = with_database_role($actor['role_name'], function (PDO $db) use ($actor, $id) {
            $db->exec('RESET ROLE');
            $stmt = $db->prepare("SELECT h.history_id, r.room_number, h.old_status, h.new_status, h.reason, h.checklist, u.first_name || ' ' || u.last_name AS changed_by_name, h.changed_at FROM casanect.room_status_history h JOIN casanect.rooms r ON r.room_id = h.room_id LEFT JOIN casanect.users u ON u.user_id = h.changed_by WHERE h.room_id = CAST(? AS integer) ORDER BY h.changed_at DESC, h.history_id DESC");
            $stmt->execute([$id]);
            $history = $stmt->fetchAll(PDO::FETCH_ASSOC);
            $db->exec('SET LOCAL ROLE casanect_' . $actor['role_name']);
            if (in_array($actor['role_name'], ['owner', 'super_admin'], true)) {
                $before = null;
                do {
                    $audit = $db->prepare("SELECT audit_id, old_data, new_data, occurred_at FROM casanect.fn_get_audit_logs(CAST(? AS bigint), 'rooms', CAST(? AS text), NULL::bigint, CAST(? AS bigint), 500)");
                    $audit->execute([$actor['user_id'], (string) $id, $before]);
                    $page = $audit->fetchAll(PDO::FETCH_ASSOC);
                    foreach ($page as $entry) {
                        $old = json_decode((string) $entry['old_data'], true);
                        $new = json_decode((string) $entry['new_data'], true);
                        if (!is_array($old) || !is_array($new) || !array_key_exists('is_active', $old) || !array_key_exists('is_active', $new) || $old['is_active'] === $new['is_active']) continue;
                        $history[] = ['old_status' => $old['is_active'] ? 'Active' : 'Inactive', 'new_status' => $new['is_active'] ? 'Active' : 'Inactive', 'changed_at' => $entry['occurred_at'], 'reason' => null, 'changed_by_name' => null];
                    }
                    if ($page) $before = end($page)['audit_id'];
                } while (count($page) === 500);
                usort($history, static fn(array $a, array $b): int => strcmp($b['changed_at'], $a['changed_at']));
            }
            return $history;
        });
        api_response(200, ['history' => $rows]);
    }
    if ($_SERVER['REQUEST_METHOD'] !== 'POST') api_response(405, ['message' => 'Method not allowed.']);
    api_csrf();
    if ($action === 'status') {
        $id = api_id($_POST['room_id'] ?? null);
        $status = $_POST['status'] ?? '';
        if (!in_array($status, ['Available', 'For Cleaning', 'Out of Service'], true)) throw new InvalidArgumentException('Choose a valid room status.');
        $reason = api_string($_POST['reason'] ?? '', 'status reason', 1000, $status === 'Out of Service');
        with_database_role($actor['role_name'], function (PDO $db) use ($actor, $id, $status, $reason): void {
            $db->query('SELECT pg_advisory_xact_lock(1512419201)');
            if ($status === 'Out of Service' && room_affected_reservations($db, (int) $actor['user_id'], $id)) throw new DomainException('Resolve the affected reservations before marking this room Out of Service.');
            $stmt = $db->prepare('CALL casanect.sp_update_room_status(CAST(? AS bigint), CAST(? AS integer), CAST(? AS text), CAST(? AS text))');
            $stmt->execute([$actor['user_id'], $id, $status, $reason]);
        });
        api_response(200, ['message' => 'Room status updated.']);
    }
    if ($action === 'clean') {
        $id = api_id($_POST['room_id'] ?? null);
        $items = ['room_cleaned', 'linens_changed', 'amenities_checked'];
        $checklist = [];
        foreach ($items as $item) {
            if (!api_bool($_POST[$item] ?? 'false')) throw new InvalidArgumentException('Complete every cleaning checklist item.');
            $checklist[$item] = true;
        }
        with_database_role($actor['role_name'], function (PDO $db) use ($actor, $id, $checklist): void {
            $stmt = $db->prepare('CALL casanect.sp_complete_cleaning(CAST(? AS bigint), CAST(? AS integer), CAST(? AS jsonb))');
            $stmt->execute([$actor['user_id'], $id, json_encode($checklist)]);
        });
        api_response(200, ['message' => 'Cleaning completed; room is available.']);
    }
    if (!in_array($actor['role_name'], ['manager', 'owner', 'super_admin'], true)) api_response(403, ['message' => 'Manager access is required.']);
    if ($action === 'set_active') {
        $id = api_id($_POST['room_id'] ?? null);
        $active = api_bool($_POST['is_active'] ?? null);
        with_database_role($actor['role_name'], function (PDO $db) use ($actor, $id, $active): void {
            $db->query('SELECT pg_advisory_xact_lock(1512419201)');
            $stmt = $db->prepare('SELECT room_number, room_type_id, description, status, is_active, is_featured, array_to_json(photos) AS photos FROM casanect.fn_get_rooms(CAST(? AS bigint), false) WHERE room_id = CAST(? AS integer)');
            $stmt->execute([$actor['user_id'], $id]);
            $room = $stmt->fetch(PDO::FETCH_ASSOC);
            if (!$room) throw new DomainException('Room not found.');
            $currentlyActive = in_array($room['is_active'], [true, 1, '1', 't', 'true'], true);
            if ($currentlyActive === $active) return;
            $featured = in_array($room['is_featured'], [true, 1, '1', 't', 'true'], true);
            if (!$active) {
                if ($room['status'] === 'Occupied') throw new DomainException('This room is occupied. Complete the stay before marking it inactive.');
                if (room_affected_reservations($db, (int) $actor['user_id'], $id)) throw new DomainException('Resolve the affected reservations before marking this room inactive.');
            } elseif ($featured) {
                $catalog = public_room_catalog($db);
                $count = count(array_filter($catalog, static fn(array $item) => (int) $item['room_id'] !== $id && in_array($item['is_featured'], [true, 1, '1', 't', 'true'], true)));
                if ($count >= 5) throw new DomainException('Featured Rooms is full. Unfeature another room before reactivating this featured room.');
            }
            $photos = json_decode((string) $room['photos'], true) ?: [];
            $stmt = $db->prepare('CALL casanect.sp_update_room(CAST(? AS bigint), CAST(? AS integer), CAST(? AS text), CAST(? AS integer), CAST(? AS text), CAST(? AS text[]), CAST(? AS boolean), CAST(? AS boolean))');
            $stmt->execute([$actor['user_id'], $id, $room['room_number'], $room['room_type_id'], $room['description'], api_text_array($photos), $featured ? 'true' : 'false', $active ? 'true' : 'false']);
        });
        api_response(200, ['message' => $active ? 'Room marked as active.' : 'Room marked as inactive.']);
    }
    if ($action === 'create' || $action === 'update') {
        $number = api_string($_POST['room_number'] ?? '', 'room number', 30);
        $type = api_id($_POST['room_type_id'] ?? null);
        $featured = api_bool($_POST['is_featured'] ?? 'false');
        $id = $action === 'update' ? api_id($_POST['room_id'] ?? null) : null;
        $file = $_FILES['photo'] ?? null;
        $extension = $file && ($file['error'] ?? UPLOAD_ERR_NO_FILE) !== UPLOAD_ERR_NO_FILE ? image_upload_extension($file) : null;
        $storedPath = null;
        try {
            with_database_role($actor['role_name'], function (PDO $db) use ($actor, $action, $id, $number, $type, $featured, $file, $extension, &$storedPath): void {
                $db->query('SELECT pg_advisory_xact_lock(1512419201)');
                $description = null; $photos = []; $active = true;
                if ($action === 'update') {
                    $stmt = $db->prepare('SELECT description, is_active, is_featured, array_to_json(photos) AS photos FROM casanect.fn_get_rooms(CAST(? AS bigint), false) WHERE room_id = CAST(? AS integer)');
                    $stmt->execute([$actor['user_id'], $id]);
                    $current = $stmt->fetch(PDO::FETCH_ASSOC);
                    if (!$current) throw new DomainException('Room not found.');
                    $description = $current['description'];
                    $photos = json_decode((string) $current['photos'], true) ?: [];
                    $active = in_array($current['is_active'], [true, 1, '1', 't', 'true'], true);
                }
                if ($featured && !$active) throw new DomainException('Only active rooms can be featured.');
                if ($featured) {
                    $catalog = public_room_catalog($db);
                    $count = count(array_filter($catalog, static fn(array $room) => (int) $room['room_id'] !== $id && in_array($room['is_featured'], [true, 1, '1', 't', 'true'], true)));
                    if ($count >= 5) throw new DomainException('Featured Rooms is full. Unfeature a room before adding another.');
                }
                if ($extension !== null) {
                    if (count($photos) >= 20) throw new DomainException('This room already has the maximum of 20 photos.');
                    $uploaded = image_upload_store_room($file, $extension); $storedPath = $uploaded['path'];
                    array_unshift($photos, $uploaded['url']);
                }
                if ($action === 'create') {
                    $stmt = $db->prepare('CALL casanect.sp_create_room(CAST(? AS bigint), CAST(? AS text), CAST(? AS integer), CAST(? AS text), CAST(? AS text[]), CAST(? AS boolean), NULL::integer)');
                    $stmt->execute([$actor['user_id'], $number, $type, $description, api_text_array($photos), $featured ? 'true' : 'false']);
                } else {
                    $stmt = $db->prepare('CALL casanect.sp_update_room(CAST(? AS bigint), CAST(? AS integer), CAST(? AS text), CAST(? AS integer), CAST(? AS text), CAST(? AS text[]), CAST(? AS boolean), CAST(? AS boolean))');
                    $stmt->execute([$actor['user_id'], $id, $number, $type, $description, api_text_array($photos), $featured ? 'true' : 'false', $active ? 'true' : 'false']);
                }
            });
        } catch (Throwable $error) {
            if ($storedPath && is_file($storedPath)) unlink($storedPath);
            throw $error;
        }
        api_response(200, ['message' => $action === 'create' ? 'Room created.' : 'Room updated.']);
    }
    if ($action === 'type') {
        $id = api_id($_POST['room_type_id'] ?? null);
        $name = api_string($_POST['type_name'] ?? '', 'room type name', 100);
        $description = api_string($_POST['description'] ?? '', 'description', 1000, false);
        $base = api_id($_POST['base_occupancy'] ?? null);
        $max = api_id($_POST['max_occupancy'] ?? null);
        if ($max < $base || $max > 100) throw new InvalidArgumentException('Check occupancy limits.');
        $rates = [];
        foreach (['rate_1_2_nights', 'rate_3plus_nights', 'rate_10hr_promo'] as $key) {
            $value = $_POST[$key] ?? '';
            if (!is_string($value) || !preg_match('/^\d{1,9}(?:\.\d{1,2})?$/D', $value)) throw new InvalidArgumentException('Enter valid non-negative rates.');
            $rates[] = $value;
        }
        with_database_role($actor['role_name'], function (PDO $db) use ($actor, $id, $name, $description, $base, $max, $rates): void {
            $stmt = $db->prepare('SELECT is_active, array_to_json(amenities) AS amenities FROM casanect.fn_get_room_types_admin(CAST(? AS bigint)) WHERE room_type_id = CAST(? AS integer)');
            $stmt->execute([$actor['user_id'], $id]);
            $current = $stmt->fetch(PDO::FETCH_ASSOC);
            if (!$current) throw new DomainException('Room type not found.');
            $amenities = json_decode((string) $current['amenities'], true);
            if (!is_array($amenities)) throw new RuntimeException('Could not read room type amenities.');
            $active = in_array($current['is_active'], [true, 1, '1', 't', 'true'], true);
            $stmt = $db->prepare('CALL casanect.sp_update_room_type(CAST(? AS bigint), CAST(? AS integer), CAST(? AS text), CAST(? AS text), CAST(? AS integer), CAST(? AS integer), CAST(? AS numeric), CAST(? AS numeric), CAST(? AS numeric), CAST(? AS text[]), CAST(? AS boolean))');
            $stmt->execute([$actor['user_id'], $id, $name, $description, $base, $max, ...$rates, api_text_array($amenities), $active ? 'true' : 'false']);
        });
        api_response(200, ['message' => 'Room type updated.']);
    }
    api_response(400, ['message' => 'Invalid request.']);
} catch (Throwable $error) {
    api_error($error);
}
