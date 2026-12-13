<?php

declare(strict_types=1);
require_once __DIR__ . '/../helpers/api.php';
api_start();
$actor = api_actor(['guest', 'staff', 'manager', 'owner', 'super_admin']);
try {
    if ($_SERVER['REQUEST_METHOD'] === 'GET') {
        $offset = isset($_GET['offset']) ? api_nonnegative_int($_GET['offset'], 1000000) : 0;
        $rows = with_database_role($actor['role_name'], function (PDO $db) use ($actor, $offset) {
            $stmt = $db->prepare('SELECT * FROM casanect.fn_get_notifications(CAST(? AS bigint),50,CAST(? AS integer))');
            $stmt->execute([$actor['user_id'], $offset]);
            return $stmt->fetchAll(PDO::FETCH_ASSOC);
        });
        api_response(200, ['notifications' => $rows, 'unread_count' => $rows ? (int)$rows[0]['unread_count'] : 0, 'next_offset' => count($rows) === 50 ? $offset + 50 : null]);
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
