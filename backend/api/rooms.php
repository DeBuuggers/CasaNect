<?php

declare(strict_types=1);
require_once __DIR__ . '/../helpers/api.php';
require_once __DIR__ . '/../helpers/public_rooms.php';
api_start();
$actor = api_actor(['staff', 'manager', 'owner', 'super_admin']);
try {
    $action = $_GET['action'] ?? $_POST['action'] ?? 'list';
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
                $room['photos'] = json_decode($room['photos'], true);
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
            $stmt = $db->prepare('SELECT * FROM casanect.fn_get_room_status_history(CAST(? AS bigint), CAST(? AS integer), 100)');
            $stmt->execute([$actor['user_id'], $id]);
            return $stmt->fetchAll(PDO::FETCH_ASSOC);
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
    if ($action === 'create' || $action === 'update') {
        $number = api_string($_POST['room_number'] ?? '', 'room number', 30);
        $type = api_id($_POST['room_type_id'] ?? null);
        $description = api_string($_POST['description'] ?? '', 'description', 1000, false);
        $featured = api_bool($_POST['is_featured'] ?? 'false');
        $photos = array_values(array_filter(array_map('trim', explode("\n", api_string($_POST['photos'] ?? '', 'photos', 4000, false) ?? '')), 'strlen'));
        if (count($photos) > 20) throw new InvalidArgumentException('Enter at most 20 photo paths.');
        $id = $action === 'update' ? api_id($_POST['room_id'] ?? null) : null;
        $active = $action === 'update' ? api_bool($_POST['is_active'] ?? null) : true;
        with_database_role($actor['role_name'], function (PDO $db) use ($actor, $action, $id, $number, $type, $description, $photos, $featured, $active): void {
            if ($action === 'create') {
                $stmt = $db->prepare('CALL casanect.sp_create_room(CAST(? AS bigint), CAST(? AS text), CAST(? AS integer), CAST(? AS text), CAST(? AS text[]), CAST(? AS boolean), NULL::integer)');
                $stmt->execute([$actor['user_id'], $number, $type, $description, api_text_array($photos), $featured ? 'true' : 'false']);
            } else {
                $stmt = $db->prepare('CALL casanect.sp_update_room(CAST(? AS bigint), CAST(? AS integer), CAST(? AS text), CAST(? AS integer), CAST(? AS text), CAST(? AS text[]), CAST(? AS boolean), CAST(? AS boolean))');
                $stmt->execute([$actor['user_id'], $id, $number, $type, $description, api_text_array($photos), $featured ? 'true' : 'false', $active ? 'true' : 'false']);
            }
        });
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
