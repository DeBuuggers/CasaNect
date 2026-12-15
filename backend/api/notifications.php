<?php

declare(strict_types=1);
require_once __DIR__ . '/../helpers/api.php';
api_start();
$actor = api_actor(['guest', 'staff', 'manager', 'owner', 'super_admin']);
if (isset($_SERVER['HTTP_X_NOTIFICATION_PORTAL'], $_SERVER['HTTP_X_NOTIFICATION_USER'])) {
    $portal = $_SERVER['HTTP_X_NOTIFICATION_PORTAL'];
    $expectedUser = $_SERVER['HTTP_X_NOTIFICATION_USER'];
    $expectedRole = $portal === 'client' ? $actor['role_name'] === 'guest' : ($portal === 'admin' && $actor['role_name'] !== 'guest');
    if (!$expectedRole || !hash_equals((string) $actor['user_id'], (string) $expectedUser)) {
        api_response(409, ['message' => 'Your account session has changed. Please refresh this page.', 'session_changed' => true]);
    }
}
try {
    if ($_SERVER['REQUEST_METHOD'] === 'GET') {
        $action = $_GET['action'] ?? 'list';
        if (!in_array($action, ['list','count'], true)) throw new InvalidArgumentException('Invalid notification action.');
        $offset = isset($_GET['offset']) ? api_nonnegative_int($_GET['offset'], 1000000) : 0;
        $data = with_database_role($actor['role_name'], function (PDO $db) use ($actor, $offset, $action) {
            $stmt = $db->prepare('SELECT casanect.fn_get_unread_notification_count(CAST(? AS bigint))');
            $stmt->execute([$actor['user_id']]);
            $count = (int) $stmt->fetchColumn();
            if ($action === 'count') return ['unread_count' => $count];
            $stmt = $db->prepare('SELECT * FROM casanect.fn_get_notifications(CAST(? AS bigint),50,CAST(? AS integer))');
            $stmt->execute([$actor['user_id'], $offset]);
            $rows = $stmt->fetchAll(PDO::FETCH_ASSOC);
            $details = [];
            $staff = in_array($actor['role_name'], ['staff', 'manager', 'owner', 'super_admin'], true);
            $booking = $staff ? $db->prepare('SELECT casanect.fn_get_reservation_detail(CAST(? AS bigint), CAST(? AS bigint))') : null;
            foreach ($rows as &$row) {
                if (($row['event_type'] ?? '') === 'payment_proof_uploaded') $row['message'] = preg_replace('/Reference: SCREENSHOT-[a-f0-9]{32}(?=\.)/', 'Payment reference: Not provided', $row['message']);
                if ($staff && ($row['event_type'] ?? '') === 'booking_cancelled' && !empty($row['reservation_id'])) {
                    $id = (string) $row['reservation_id'];
                    if (!array_key_exists($id, $details)) {
                        $booking->execute([$actor['user_id'], $id]);
                        $detail = json_decode((string) $booking->fetchColumn(), true);
                        $details[$id] = $detail['cancellation_reason'] ?? null;
                    }
                    $reason = $details[$id];
                    $message = (string) ($row['message'] ?? '');
                    if (is_string($reason) && $reason !== '' && (stripos($message, 'Reason: ') === false || str_contains($message, 'Reason: ' . $reason))) {
                        $row['cancellation_reason'] = $reason;
                    }
                }
            }
            unset($row);
            return ['notifications' => $rows, 'unread_count' => $count, 'next_offset' => count($rows) === 50 ? $offset + 50 : null];
        });
        api_response(200, $data);
    }
    if ($_SERVER['REQUEST_METHOD'] !== 'POST') api_response(405, ['message' => 'Method not allowed.']);
    api_csrf();
    $action = $_POST['action'] ?? '';
    if ($action === 'read_all') {
        $marked = with_database_role($actor['role_name'], function (PDO $db) use ($actor): int {
            $list = $db->prepare('SELECT notification_id, read_at FROM casanect.fn_get_notifications(CAST(? AS bigint), 200, 0)');
            $read = $db->prepare('CALL casanect.sp_mark_notification_read(CAST(? AS bigint), CAST(? AS bigint))');
            $count = 0;
            do {
                $list->execute([$actor['user_id']]);
                $page = $list->fetchAll(PDO::FETCH_ASSOC);
                $unread = array_filter($page, static fn(array $row): bool => $row['read_at'] === null);
                foreach ($unread as $row) {
                    $read->execute([$actor['user_id'], $row['notification_id']]);
                    $count++;
                }
            } while (count($unread) === 200);
            return $count;
        });
        api_response(200, ['message' => 'Notifications marked as read.', 'marked_count' => $marked]);
    }
    if ($action === 'delete_all') {
        $deleted = with_database_role($actor['role_name'], function (PDO $db) use ($actor): int {
            $list = $db->prepare('SELECT notification_id FROM casanect.fn_get_notifications(CAST(? AS bigint), 200, 0)');
            $delete = $db->prepare('CALL casanect.sp_delete_notification(CAST(? AS bigint), CAST(? AS bigint))');
            $count = 0;
            do {
                $list->execute([$actor['user_id']]);
                $ids = $list->fetchAll(PDO::FETCH_COLUMN);
                foreach ($ids as $id) {
                    $delete->execute([$actor['user_id'], $id]);
                    $count++;
                }
            } while (count($ids) === 200);
            return $count;
        });
        api_response(200, ['message' => 'Notifications removed.', 'deleted_count' => $deleted]);
    }
    if (!in_array($action, ['read', 'delete'], true)) throw new InvalidArgumentException('Invalid notification action.');
    $id = api_id($_POST['notification_id'] ?? null);
    $function = $action === 'read' ? 'sp_mark_notification_read' : 'sp_delete_notification';
    with_database_role($actor['role_name'], function (PDO $db) use ($actor, $function, $id): void {
        $stmt = $db->prepare("CALL casanect.$function(CAST(? AS bigint),CAST(? AS bigint))");
        $stmt->execute([$actor['user_id'], $id]);
    });
    api_response(200, ['message' => $action === 'read' ? 'Notification marked as read.' : 'Notification removed.']);
} catch (Throwable $error) {
    api_error($error);
}
