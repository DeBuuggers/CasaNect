<?php

declare(strict_types=1);
require_once __DIR__ . '/../helpers/api.php';
api_start();
$actor = api_actor(['guest', 'staff', 'manager', 'owner', 'super_admin']);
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
            foreach ($rows as &$row) {
                if (($row['event_type'] ?? '') === 'payment_proof_uploaded') $row['message'] = preg_replace('/Reference: SCREENSHOT-[a-f0-9]{32}(?=\.)/', 'Payment reference: Not provided', $row['message']);
            }
            unset($row);
            return ['notifications' => $rows, 'unread_count' => $count, 'next_offset' => count($rows) === 50 ? $offset + 50 : null];
        });
        api_response(200, $data);
    }
    if ($_SERVER['REQUEST_METHOD'] !== 'POST') api_response(405, ['message' => 'Method not allowed.']);
    api_csrf();
    $action = $_POST['action'] ?? '';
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
