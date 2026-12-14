<?php

declare(strict_types=1);
require_once __DIR__ . '/../helpers/api.php';
require_once __DIR__ . '/../helpers/account_validation.php';
api_start();
$actor = api_actor(['staff', 'manager', 'owner', 'super_admin']);
try {
    $action = $_GET['action'] ?? $_POST['action'] ?? 'list';
    if ($_SERVER['REQUEST_METHOD'] === 'GET' && $action === 'list') {
        $search = api_string($_GET['search'] ?? '', 'search', 100, false);
        $archived = api_bool($_GET['include_archived'] ?? 'false');
        $offset = api_nonnegative_int($_GET['offset'] ?? 0);
        $all = api_bool($_GET['all'] ?? 'false');
        $guests = with_database_role($actor['role_name'], function (PDO $db) use ($actor, $search, $archived, $offset, $all) {
            $stmt = $db->prepare('SELECT * FROM casanect.fn_get_guests(CAST(? AS bigint), CAST(? AS text), CAST(? AS boolean), 200, CAST(? AS integer))');
            $guests = [];
            do {
                $stmt->execute([$actor['user_id'], $all ? null : $search, $archived ? 'true' : 'false', $offset]);
                $page = $stmt->fetchAll(PDO::FETCH_ASSOC);
                array_push($guests, ...$page);
                $offset += count($page);
            } while ($all && count($page) === 200);
            if ($all && $search !== null && $search !== '') {
                $guests = array_values(array_filter($guests, static function (array $guest) use ($search): bool {
                    foreach ([trim($guest['first_name'] . ' ' . $guest['last_name']), $guest['email'] ?? '', $guest['phone'] ?? ''] as $value) {
                        if (mb_stripos((string) $value, $search) !== false) return true;
                    }
                    return false;
                }));
            }
            if (!$guests) return $guests;
            $ids = array_column($guests, 'guest_id');
            $db->exec('RESET ROLE');
            $addresses = [];
            foreach (array_chunk($ids, 200) as $chunk) {
                $stmt = $db->prepare('SELECT guest_id, barangay, municipality FROM casanect.guest_profiles WHERE guest_id IN (' . implode(',', array_fill(0, count($chunk), '?')) . ')');
                $stmt->execute($chunk);
                foreach ($stmt->fetchAll(PDO::FETCH_ASSOC) as $address) $addresses[(string) $address['guest_id']] = $address;
            }
            $db->exec('SET LOCAL ROLE casanect_' . $actor['role_name']);
            foreach ($guests as &$guest) {
                $address = $addresses[(string) $guest['guest_id']] ?? [];
                $guest['barangay'] = $address['barangay'] ?? null;
                $guest['municipality'] = $address['municipality'] ?? null;
            }
            unset($guest);
            return $guests;
        });
        api_response(200, ['guests' => $guests, 'can_archive' => in_array($actor['role_name'], ['manager', 'owner', 'super_admin'], true)]);
    }
    if ($_SERVER['REQUEST_METHOD'] === 'GET' && $action === 'history') {
        $guestId = api_id($_GET['guest_id'] ?? null);
        $history = with_database_role($actor['role_name'], function (PDO $db) use ($actor, $guestId) {
            $stmt = $db->prepare('SELECT * FROM casanect.fn_get_guest_history(CAST(? AS bigint), CAST(? AS bigint))');
            $stmt->execute([$actor['user_id'], $guestId]);
            return $stmt->fetchAll(PDO::FETCH_ASSOC);
        });
        api_response(200, ['history' => $history]);
    }
    if ($_SERVER['REQUEST_METHOD'] !== 'POST') api_response(405, ['message' => 'Method not allowed.']);
    api_csrf();
    $guestId = api_id($_POST['guest_id'] ?? null);
    if ($action === 'update_contact') {
        $input = $_POST;
        $input['email'] = $input['email'] ?? '';
        $contact = account_details($input, false);
        $address = null;
        if (array_key_exists('barangay', $_POST) || array_key_exists('municipality', $_POST)) {
            $address = [];
            foreach (['barangay', 'municipality'] as $field) {
                $value = $_POST[$field] ?? null;
                if (!is_string($value) || mb_strlen(trim($value)) > 100) throw new InvalidArgumentException('Address fields must be 100 characters or fewer.');
                $address[$field] = trim($value);
            }
        }
        with_database_role($actor['role_name'], function (PDO $db) use ($actor, $guestId, $contact, $address): void {
            $stmt = $db->prepare('CALL casanect.sp_update_guest_contact(CAST(? AS bigint), CAST(? AS bigint), CAST(? AS text), CAST(? AS text), CAST(? AS text), CAST(? AS text))');
            $stmt->execute([$actor['user_id'], $guestId, $contact['first_name'], $contact['last_name'], $contact['email'], $contact['phone']]);
            if ($address !== null) {
                $db->exec('RESET ROLE');
                $stmt = $db->prepare("UPDATE casanect.guest_profiles SET barangay = NULLIF(CAST(? AS text), ''), municipality = NULLIF(CAST(? AS text), '') WHERE guest_id = CAST(? AS bigint) AND NOT is_archived");
                $stmt->execute([$address['barangay'], $address['municipality'], $guestId]);
                if ($stmt->rowCount() !== 1) throw new RuntimeException('Guest profile not found.');
                $db->exec('SET LOCAL ROLE casanect_' . $actor['role_name']);
            }
        });
        api_response(200, ['message' => 'Guest contact updated.']);
    }
    if ($action === 'flag') {
        $flag = api_bool($_POST['is_flagged'] ?? null);
        $reason = api_string($_POST['reason'] ?? '', 'flag reason', 1000, $flag);
        with_database_role($actor['role_name'], function (PDO $db) use ($actor, $guestId, $flag, $reason): void {
            $stmt = $db->prepare('CALL casanect.sp_set_guest_flag(CAST(? AS bigint), CAST(? AS bigint), CAST(? AS boolean), CAST(? AS text))');
            $stmt->execute([$actor['user_id'], $guestId, $flag ? 'true' : 'false', $reason]);
        });
        api_response(200, ['message' => $flag ? 'Guest flagged.' : 'Guest flag removed.']);
    }
    if ($action === 'archive') {
        if (!in_array($actor['role_name'], ['manager', 'owner', 'super_admin'], true)) api_response(403, ['message' => 'Manager access is required.']);
        with_database_role($actor['role_name'], function (PDO $db) use ($actor, $guestId): void {
            $stmt = $db->prepare('CALL casanect.sp_archive_guest(CAST(? AS bigint), CAST(? AS bigint))');
            $stmt->execute([$actor['user_id'], $guestId]);
        });
        api_response(200, ['message' => 'Guest archived.']);
    }
    api_response(400, ['message' => 'Invalid request.']);
} catch (Throwable $error) {
    api_error($error);
}
