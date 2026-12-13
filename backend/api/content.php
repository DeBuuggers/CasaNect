<?php

declare(strict_types=1);
require_once __DIR__ . '/../helpers/api.php';
api_start();
try {
    if ($_SERVER['REQUEST_METHOD'] === 'GET') {
        $admin = ($_GET['admin'] ?? '') === '1';
        $actor = $admin ? api_actor(['super_admin']) : null;
        $type = api_string($_GET['type'] ?? '', 'content type', 20, false);
        if ($type !== null && !in_array($type, ['announcement', 'about_us'], true)) throw new InvalidArgumentException('Choose a valid content type.');
        $content = with_database_role($admin ? 'super_admin' : 'guest', function (PDO $db) use ($actor, $type, $admin) {
            $stmt = $db->prepare('SELECT * FROM casanect.fn_get_announcements(CAST(? AS text), CAST(? AS boolean), CAST(? AS bigint))');
            $stmt->execute([$type, $admin ? 'true' : 'false', $actor['user_id'] ?? null]);
            return $stmt->fetchAll(PDO::FETCH_ASSOC);
        });
        api_response(200, ['content' => $content]);
    }
    if ($_SERVER['REQUEST_METHOD'] !== 'POST') api_response(405, ['message' => 'Method not allowed.']);
    $actor = api_actor(['super_admin']);
    api_csrf();
    $action = $_POST['action'] ?? '';
    if ($action === 'save') {
        $id = ($_POST['announcement_id'] ?? '') === '' ? null : api_id($_POST['announcement_id']);
        $type = $_POST['type'] ?? '';
        if (!in_array($type, ['announcement', 'about_us'], true)) throw new InvalidArgumentException('Choose a valid content type.');
        $title = api_string($_POST['title'] ?? '', 'title', 180);
        $body = api_string($_POST['body'] ?? '', 'content', 10000);
        $order = filter_var($_POST['display_order'] ?? '0', FILTER_VALIDATE_INT);
        if ($order === false || $order < 0 || $order > 10000) throw new InvalidArgumentException('Enter a valid display order.');
        $publish = api_string($_POST['publish_at'] ?? '', 'publish date', 25, false);
        $expires = api_string($_POST['expires_at'] ?? '', 'expiry date', 25, false);
        foreach ([$publish, $expires] as $value) {
            if ($value !== null && (!preg_match('/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/D', $value) || !DateTimeImmutable::createFromFormat('!Y-m-d\TH:i', $value, new DateTimeZone('Asia/Manila')) || DateTimeImmutable::createFromFormat('!Y-m-d\TH:i', $value, new DateTimeZone('Asia/Manila'))->format('Y-m-d\TH:i') !== $value)) throw new InvalidArgumentException('Enter a valid date and time.');
        }
        if ($publish && $expires && $expires <= $publish) throw new InvalidArgumentException('Expiry must be after publication.');
        $saved = with_database_role('super_admin', function (PDO $db) use ($actor, $id, $type, $title, $body, $order, $publish, $expires) {
            $stmt = $db->prepare('CALL casanect.sp_upsert_announcement(CAST(? AS bigint), CAST(? AS bigint), CAST(? AS text), CAST(? AS text), CAST(? AS text), CAST(? AS integer), CAST(? AS timestamptz), CAST(? AS timestamptz), NULL::bigint)');
            $stmt->execute([$actor['user_id'], $id, $type, $title, $body, $order, $publish ? $publish . ':00+08:00' : null, $expires ? $expires . ':00+08:00' : null]);
            return $stmt->fetch(PDO::FETCH_ASSOC);
        });
        api_response(200, ['message' => 'Content saved.', 'id' => $saved['p_out_id']]);
    }
    if ($action === 'archive') {
        $id = api_id($_POST['announcement_id'] ?? null);
        with_database_role('super_admin', function (PDO $db) use ($actor, $id): void {
            $stmt = $db->prepare('CALL casanect.sp_archive_announcement(CAST(? AS bigint), CAST(? AS bigint))');
            $stmt->execute([$actor['user_id'], $id]);
        });
        api_response(200, ['message' => 'Content archived.']);
    }
    api_response(400, ['message' => 'Invalid request.']);
} catch (Throwable $error) {
    api_error($error);
}
